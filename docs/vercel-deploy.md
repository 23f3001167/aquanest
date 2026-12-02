# Vercel deployment (admin panel)

## Live deployment

- Production URL: https://aquanest-admin.vercel.app
- Vercel project: `thanojs-projects-31c5ab89/aquanest-admin`
- Deployment ID: `dpl_4vSH74PSPQNe65J9nW3BhtVE7GvF`
- Production build: PASS (Next.js 16, TypeScript clean, 10 static routes generated)
- Verified: opened the public URL, signed in with `admin@aquanest.in`, and saw
  the seeded orders, dealers, service queue and revenue chart reading live data.
- The link is public; no Vercel sign-in is needed to view it.

## API hosting used for the live demo

`NEXT_PUBLIC_API_URL` is set on the Vercel project to:

```
https://aquanest-api-pqer.onrender.com
```

That is a permanent Render web service (blueprint in `render.yaml`: root
`server/`, `npm install` / `npm start`, Node 22, 1 GB disk at `/var/data` for
the SQLite database). It does not depend on any local machine or tunnel.
Health check: `GET /api/health` → `{"ok":true,"products":56}`.

### Pointing the panel at another API host

If the API moves again, replace the Vercel environment variable:

```bash
cd admin
npx vercel env rm NEXT_PUBLIC_API_URL production
npx vercel env add NEXT_PUBLIC_API_URL production \
  --value "https://your-api-host.example.com" --yes --no-sensitive
npx vercel --prod --yes
```

The API uses `node:sqlite`, so no native build tooling is required.

## Local commands

```bash
cd admin
npm install
npm run build          # must pass (it does)
npx vercel --prod --yes
```

## Checklist

- [x] Next.js production build passes
- [x] Vercel project created and production deployment READY
- [x] `NEXT_PUBLIC_API_URL` set in Vercel
- [x] Admin login works with the seeded admin account
- [x] Orders placed through the API appear in the admin console
- [x] Vercel URL is public and shared with "Anyone with the link can view"
- [x] API moved off the temporary tunnel to a permanent host (Render, `render.yaml`)
