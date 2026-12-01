<#
  keep-admin-live.ps1 — keeps the AquaNest submission surfaces reachable.

  What it does, in order:
    1. Makes sure the API is answering on http://127.0.0.1:4000 (starts it if not).
    2. Makes sure the public Cloudflare tunnel to that API is answering. If it is
       not, it restarts the tunnel and reads the new URL from the tunnel log.
    3. If the tunnel URL changed, it re-points the Vercel project
       (NEXT_PUBLIC_API_URL), redeploys the admin panel, and updates the URL in
       README.md and scripts/verify-submission.mjs.

  Run every few minutes by the scheduled task "AquaNest admin keep-live".
  Safe to run by hand: when everything is healthy it exits without touching
  a running process.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Continue'
$ProgressPreference    = 'SilentlyContinue'

$root      = 'C:\Users\hp\OneDrive\Desktop\Califnco-WaterCare'
$serverDir = Join-Path $root 'server'
$adminDir  = Join-Path $root 'admin'
$logDir    = Join-Path $root 'scripts\logs'
$stateFile = Join-Path $root 'scripts\.admin-live-url'
$lockFile  = Join-Path $logDir  'watchdog.lock'
$tunnelLog = Join-Path $logDir  'tunnel.log'
$tunnelOut = Join-Path $logDir  'tunnel.out.log'
$deployLog = Join-Path $logDir  'deploy.log'
$watchLog  = Join-Path $logDir  'watchdog.log'

$tunnelExe = 'C:\Users\hp\AppData\Local\npm-cache\_npx\8a26fc3a61fe4212\node_modules\cloudflared\bin\cloudflared.exe'

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Write-Log([string]$message) {
  Add-Content -Path $watchLog -Value ('{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $message)
  if ((Get-Item $watchLog).Length -gt 512KB) {
    Get-Content $watchLog -Tail 300 | Set-Content $watchLog
  }
}

$script:watchLog = $watchLog

function Test-Api {
  try {
    $r = Invoke-WebRequest 'http://127.0.0.1:4000/api/health' -UseBasicParsing -TimeoutSec 6
    return ($r.StatusCode -eq 200)
  } catch { return $false }
}

function Test-Public([string]$url) {
  if ([string]::IsNullOrWhiteSpace($url)) { return $false }
  try {
    $r = Invoke-WebRequest (($url.TrimEnd('/')) + '/api/health') -UseBasicParsing -TimeoutSec 15
    return ($r.StatusCode -eq 200)
  } catch { return $false }
}

# --- single instance -------------------------------------------------------
if (Test-Path $lockFile) {
  $age = (Get-Date) - (Get-Item $lockFile).LastWriteTime
  if ($age.TotalMinutes -lt 20) { exit 0 }
}
Set-Content -Path $lockFile -Value $PID

try {
  # --- 1. API -------------------------------------------------------------
  if (-not (Test-Api)) {
    Write-Log 'API not answering on 4000 - starting it'
    Start-Process -FilePath 'node' -ArgumentList 'src/index.js' -WorkingDirectory $serverDir -WindowStyle Hidden
    for ($i = 0; $i -lt 25; $i++) {
      Start-Sleep -Seconds 1
      if (Test-Api) { break }
    }
    if (Test-Api) { Write-Log 'API started' } else { Write-Log 'API did NOT start' }
  }

  # --- 2. tunnel ----------------------------------------------------------
  $storedUrl = ''
  if (Test-Path $stateFile) { $storedUrl = (Get-Content $stateFile -Raw).Trim() }

  $tunnels = @(Get-CimInstance Win32_Process -Filter "Name='cloudflared.exe'" -ErrorAction SilentlyContinue |
               Where-Object { $_.CommandLine -match 'localhost:4000' })

  $publicOk = Test-Public $storedUrl
  if (-not $publicOk -and $tunnels.Count -gt 0) {
    # do not throw away a working tunnel over one slow or blipped request
    Start-Sleep -Seconds 5
    $publicOk = Test-Public $storedUrl
    if (-not $publicOk) {
      Start-Sleep -Seconds 10
      $publicOk = Test-Public $storedUrl
    }
  }

  if (-not $publicOk) {
    Write-Log ("public endpoint not answering (stored url: '{0}') - restarting tunnel" -f $storedUrl)

    foreach ($t in $tunnels) { Stop-Process -Id $t.ProcessId -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 3

    Remove-Item $tunnelLog, $tunnelOut -Force -ErrorAction SilentlyContinue
    Start-Process -FilePath $tunnelExe `
      -ArgumentList 'tunnel', '--url', 'http://localhost:4000', '--no-autoupdate' `
      -WindowStyle Hidden -RedirectStandardError $tunnelLog -RedirectStandardOutput $tunnelOut

    $newUrl = ''
    for ($i = 0; $i -lt 45; $i++) {
      Start-Sleep -Seconds 2
      if (Test-Path $tunnelLog) {
        $hit = Select-String -Path $tunnelLog -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -ErrorAction SilentlyContinue |
               Select-Object -First 1
        if ($hit) { $newUrl = $hit.Matches[0].Value; break }
      }
    }

    # a fresh quick tunnel can take a few seconds before DNS and the edge agree
    if ($newUrl) {
      for ($i = 0; $i -lt 25; $i++) {
        if (Test-Public $newUrl) { break }
        Start-Sleep -Seconds 3
      }
    }

    if (-not $newUrl) {
      Write-Log 'tunnel did not report a URL - leaving it for the next run'
    } elseif (Test-Public $newUrl) {
      Write-Log ('tunnel is up at ' + $newUrl)
      Set-Content -Path $stateFile -Value $newUrl

      # --- 3. follow the URL change into the deployment -------------------
      if ($storedUrl -ne $newUrl) {
        Write-Log ('URL changed from "' + $storedUrl + '" to "' + $newUrl + '" - redeploying admin')

        $readme   = Join-Path $root 'README.md'
        $verifier = Join-Path $root 'scripts\verify-submission.mjs'
        $docs     = @(
          (Join-Path $root 'docs\vercel-deploy.md'),
          (Join-Path $root 'docs\firebase-setup.md'),
          (Join-Path $root 'automation\README.md'),
          (Join-Path $root 'LIVE-UPDATE.md'),
          (Join-Path $root 'docs\submission-shot-list.md')
        )
        if ($storedUrl) {
          foreach ($f in (@($readme, $verifier) + $docs)) {
            if (Test-Path $f) {
              (Get-Content $f -Raw).Replace($storedUrl, $newUrl) | Set-Content $f -NoNewline
            }
          }
        }

        $gitDir   = Join-Path $root '.git'
        $gitAside = Join-Path $root '.git.deploy-aside'
        Push-Location $adminDir
        try {
          & npx --yes vercel env add NEXT_PUBLIC_API_URL --environment production --force --value $newUrl --yes *>> $deployLog
          if (Test-Path $gitDir) { Rename-Item -Path $gitDir -NewName $gitAside -ErrorAction SilentlyContinue }
          & npx --yes vercel --prod --yes *>> $deployLog
          Write-Log 'admin redeploy finished (see scripts/logs/deploy.log)'
        } catch {
          Write-Log ('admin redeploy failed: ' + $_.Exception.Message)
        } finally {
          if ((Test-Path $gitAside) -and -not (Test-Path $gitDir)) {
            Rename-Item -Path $gitAside -NewName $gitDir -ErrorAction SilentlyContinue
          }
          Pop-Location
        }
      }
    } else {
      Write-Log ('tunnel reported ' + $newUrl + ' but it is not answering yet')
    }
  } else {
    # healthy: only refresh the state file if it is missing
    if (-not (Test-Path $stateFile)) { Set-Content -Path $stateFile -Value $storedUrl }
  }
}
finally {
  Remove-Item $lockFile -Force -ErrorAction SilentlyContinue
}
