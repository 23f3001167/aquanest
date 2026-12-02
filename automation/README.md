# AquaNest · daily Instagram automation

## What it does
Every day at 09:00 IST the workflow picks one product from the 56-SKU catalogue,
generates an AI caption + hashtags, generates an AI product image, uploads it to
an image host, publishes it to Instagram through the Meta Graph API, logs the
result to Google Sheets and (bonus) pushes the same creative to WhatsApp Status
through WAHA.

## Two implementations, same contract
- `n8n/workflow.json` — import into n8n (or Make.com) and fill the credentials.
- `node/run.js` — standalone Node script, runnable from cron or a GitHub Action.
  Dry-runs when the Instagram credentials are missing and writes artefacts to
  `artifacts/`.

## Setup
1. Copy `automation/.env.example` to `automation/.env` and fill what you have.
2. For n8n: import `automation/n8n/workflow.json`, create credentials for Groq,
   Hugging Face, ImgBB, Instagram Graph and Google Sheets, then activate.
3. For the Node script: `cd automation/node && npm install && node run.js`.
   Schedule with cron: `0 9 * * * cd /path/automation/node && node run.js`.
4. For WhatsApp Status (bonus): run WAHA (`docker run -p 3000:3000 devlikeapro/waha`),
   scan the QR once, set WAHA_URL/WAHA_SESSION/WAHA_CHAT_ID=status@broadcast.

## Required third-party accounts (all free tiers)
- Meta developer app with Instagram Graph API (publish_content permission)
- Groq (free) or Gemini (free) for captions
- Hugging Face (free) for images, or Pollinations (no key)
- Cloudinary (free) or ImgBB (free) for image hosting
- Google Sheets via an Apps Script web app for logging

## Dry-run artefacts
`artifacts/last-run.json` and `artifacts/last-caption.txt` are written on every run
so the submission recording can show a real generated caption and image without
needing a live Instagram account.

## Live runs
Instagram and Google Sheets are connected in this environment, so the daily 09:00
India-time automation publishes for real and appends a log row.

### 2 Dec 2026 — AquaNest UV Slim

- Post: https://www.instagram.com/p/DgbnO_KIZAM/ (media ID `18118804619137021`)
- Log: https://docs.google.com/spreadsheets/d/1wc2c1c_T5MikzwLJUKPUgqFlNFMU0htN_hUptZmAxfM/edit (`Sheet1!A3:H3`)
- Caption: Gemini (`gemini-3.6-flash`); image: bundled product photo.

### 30 Nov 2026 — AquaNest Dispenser + RO

- Post: https://www.instagram.com/p/DgXKK7pIC-c/ (media ID `18002982804050786`)
- Log: same spreadsheet (`Sheet1!A1:H2`)
- Image URL: `https://aquanest-api-pqer.onrender.com/ig-assets/image-dispenser-ro.jpg`
  (served by `GET /ig-assets/<filename>` in `server/src/index.js`)
- Caption: built-in template. The original Gemini key returned 403
  `CONSUMER_SUSPENDED`, so that post does not claim an AI caption.
- A new Gemini key with `GEMINI_MODEL=gemini-3.6-flash` was verified (HTTP 200).
  `automation/.env` is gitignored. The script now calls Gemini first, then Groq,
  then the built-in template. `node node/gemini-preview.mjs` wrote
  `artifacts/gemini-caption-preview.txt` from the same product without republishing
  today's post. Groq remains only as the fallback provider.
- Image: matching product photo. No image-generation token is configured, so the
  bundled product photo remains the source.

The automation checks the IG publishing quota, publishes at most once per day,
verifies the sent media object, writes the real IDs into `artifacts/last-run.json`,
and only appends the sheet row when publishing succeeded.
