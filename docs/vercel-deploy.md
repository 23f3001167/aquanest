# Vercel deployment (admin panel)

## Live deployment

- Production URL: https://aquanest-admin.vercel.app
- Vercel project: `thanojs-projects-31c5ab89/aquanest-admin`
- Deployment ID: `dpl_4vSH74PSPQNe65J9nW3BhtVE7GvF`
- Production build: PASS (Next.js 16, TypeScript clean, 10 static routes generated)
- Verified: opened the public URL, signed in with `admin@aquanest.in`, and saw
  the seeded orders, dealers, service queue and revenue chart reading live data.
- The link is public; no Vercel sign-in is needed to view it.

## API bridge used for the live demo

`NEXT_PUBLIC_API_URL` is set on the Vercel project to:

```
https://stories-volvo-coordination-displayed.trycloudflare.com
```

That is a temporary Cloudflare quick tunnel to the local API at
`http://localhost:4000`. It works while this Windows machine is awake and the
tunnel process is running. Health check:
`GET /api/health` → `{"ok":true,"products":56}`.

### Making it permanent

Deploy the API to a Node 22+ host (Render, Railway, Fly.io or a VPS):

```bash
cd server && npm install && npm start
```

Then replace the Vercel environment variable:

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
- [ ] API moved from the temporary tunnel to a permanent host (optional for submission)
