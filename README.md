# AquaNest · water care, end to end

A complete Round 1 submission for the Califnco technical assignment: an Android
e-commerce app for water purifiers (customer + dealer + admin), an admin panel
that is Vercel-ready, a daily Instagram AI automation, and the full supporting
stack.

## What is in this folder

```
Califnco-WaterCare/
├── mobile/        Expo (React Native) app — customer, dealer and shared flows
├── server/        Node + Express REST API (node:sqlite, no native deps)
├── admin/         Next.js 16 admin panel (deployed live on Vercel)
├── automation/    Daily Instagram AI workflow (n8n JSON + Node cron script)
├── server/test/   API smoke + end-to-end tests (node:test)
├── scripts/       Image sourcing / asset generation helpers
├── docs/          Architecture, Firebase setup, Vercel deploy, submission shot list
└── automation/artifacts/   Dry-run output (caption + image) for the recording
```

## Brand and palette
Own brand **AquaNest**. Warm ivory `#F7F2EA`, ink `#1B1712`, copper `#B96A3D`,
forest `#24402F`. Fraunces (serif) + Inter (sans). Dark mode is warm charcoal,
not blue. No blue/navy anywhere in the app.

## Demo accounts
| Role     | Email                  | Password     |
|----------|------------------------|--------------|
| Admin    | admin@aquanest.in      | Admin@123    |
| Customer | demo@aquanest.in       | Demo@1234    |
| Dealer   | dealer@aquanest.in     | Dealer@1234  |
| Pending  | imran@aquahub.in       | Dealer@1234  |

## Run locally
```bash
# API
cd server && npm install && npm start          # http://localhost:4000

# Mobile (Expo)
cd mobile && npm install && npx expo start      # scan QR with Expo Go

# Admin
cd admin && npm install && npm run dev          # http://localhost:3000
```

## Product catalogue
56 SKUs in `server/src/data/catalog.js` (single source of truth): purifiers,
dispensers, pumps, filters and spares, each with MRP, retail price, dealer price,
MOQ, stock, specs, highlights and a real product photo in
`mobile/assets/products/` (squared to 900×900).

## Features
- Customer: browse/search/filter, product detail with image zoom, cart with
  referral code, checkout (Razorpay test mode + COD), order history with live
  status, service booking, profile, addresses pinned on an OpenStreetMap map,
  push notifications, dark mode, referral sharing.
- Dealer: separate login, role `Dealer`, wholesale pricing, MOQ enforcement,
  bulk orders, order history, dealer application flow.
- Admin: overview with revenue chart, orders with status transitions, dealer
  approve/reject/suspend, service desk with technician assignment, customer list,
  notification log. Every admin action pushes a notification to the customer.

## Free alternatives used
- Maps: OpenStreetMap tiles + Nominatim (no key).
- Payments: Razorpay test mode.
- Email: EmailJS (outbox fallback).
- SMS: TextBee (outbox fallback).

## AI automation
See `automation/README.md`. Daily Instagram post with AI caption (Groq/Gemini)
and AI image (Hugging Face / Pollinations), uploaded to Cloudinary/ImgBB,
published via Meta Graph API, logged to Google Sheets. Bonus: WhatsApp Status
via WAHA. Dry run writes `automation/artifacts/last-run.json`.

## Tests
```bash
cd server && npm test                      # 26 API tests (needs API on :4000)
cd server && node --test test/api.test.js  # 14 isolated end-to-end tests only
cd admin && npm run build                  # Next.js production build
cd mobile && npm run typecheck             # TypeScript check (larger Node stack)
cd mobile && npx expo export --platform web # asset/bundle check
cd automation && npm install && npm run run # automation dry run
```
Full results: `TEST-RESULTS.md`.

## Deployment
- Admin panel: **live at https://aquanest-admin.vercel.app** (public link, no
  sign-in needed). `NEXT_PUBLIC_API_URL` is set in Vercel to a temporary
  Cloudflare bridge pointing at the local API on port 4000. The bridge stays up
  while this machine is on; for a permanent deployment, host `server/` on Render,
  Railway, Fly.io or a VPS and change that one Vercel environment variable.
- Keep-live watchdog: a scheduled task runs `scripts/keep-admin-live.ps1` every
  five minutes. It restarts the API or the Cloudflare bridge if either stops, and
  if the bridge comes back on a new URL it updates the Vercel variable, redeploys
  the admin panel and rewrites that URL in the docs, so the public links keep
  working across restarts. Its log is `scripts/logs/watchdog.log`.
- Mobile: Expo Go for recording; production APK via EAS (`eas build`).

## Daily automation
A daily automation runs every morning at 9:00 India time. It executes
`automation/node/run.js`, writes fresh caption/image artifacts, then publishes
through the connected Instagram Creator account and appends the result to the
shared Google Sheet. The public image URL for the creative is served by the API
route `/ig-assets/<filename>` on the Render-hosted API. Gemini
(`gemini-3.6-flash`) writes the caption with Groq as fallback; the creative is
the matching catalogue product photo.

- Latest post (2 Dec 2026, AquaNest UV Slim): https://www.instagram.com/p/DgbnO_KIZAM/
  — media ID `18118804619137021`, logged in `Sheet1!A3:H3`
- Earlier post (30 Nov 2026): https://www.instagram.com/p/DgXKK7pIC-c/
- Sheets log: https://docs.google.com/spreadsheets/d/1wc2c1c_T5MikzwLJUKPUgqFlNFMU0htN_hUptZmAxfM/edit

## Submission verifier
`node scripts/verify-submission.mjs` checks the API, public bridge, admin URL,
product images, Instagram/Sheets artifacts, docs and test report, then writes
`SUBMISSION-FORM-ANSWERS.md` and `SUBMISSION-PACKET.json`. If every required
check passes and `SUBMISSION_WEBHOOK` is set, it also POSTs the packet to that
submission URL. It refuses to auto-submit while Firebase sync, APK or recording
are still pending, so nothing false is claimed.

## Firebase
The app is built against the REST API so it runs without credentials. To switch
to Firebase, follow `docs/firebase-setup.md` (Auth, Firestore, FCM, Storage).

## Submission recording
Shot list in `docs/submission-shot-list.md`.

## Delivery links (Google Drive)
Everything below is shared as **Anyone with the link can view** (verified).

| Item | Link |
|------|------|
| Submission folder | https://drive.google.com/drive/folders/16I6ls3PFQ3RroszD_ggkLrT5zO5G_2Zl |
| Full source archive (`AquaNest-source.zip`, 5.3 MB) | https://drive.google.com/file/d/1Iys2msy4Fh0iIxmm863ZWw8p_fw5ZmxV/view |
| 56 product images | https://drive.google.com/file/d/1Z4G7iRHx1xEVJ2UJJvoHAzqpOb-YjtDH/view |
| Image sourcing sheets | https://drive.google.com/file/d/12-scA7B1vTetbybBvisS0Lczt1bAmYKv/view |
| Live deployment update (`LIVE-UPDATE.md`) | https://docs.google.com/document/d/1Qe1LOnFqtbq5oqMy7ohttPzxjDjBOVy3/edit |
| Instagram live result (`IG-LIVE-RESULT.md`) | https://drive.google.com/file/d/1L98NKwdrBauzFPGf1XC8Tswf1v5FJRAK/view |
| Instagram log sheet (`AquaNest IG log`) | https://docs.google.com/spreadsheets/d/1wc2c1c_T5MikzwLJUKPUgqFlNFMU0htN_hUptZmAxfM/edit |
| Android APK (`AquaNest-v1.0.0.apk`, 106 MB) | https://drive.google.com/file/d/14kD4j5aX7o6QUsCaKQLfnpI_iIAzQCmG/view |
| Screen recording (`Califnco-demo-recording.mp4`) | https://drive.google.com/file/d/1bF5JDDT7RivU67l5RxB2FluFpB4NOeWI/view |
| Test results (`TEST-RESULTS.md`, inside folder) | https://drive.google.com/drive/folders/16I6ls3PFQ3RroszD_ggkLrT5zO5G_2Zl |

The source archive excludes `node_modules`, `.next`, `dist`, `.git` and temporary
database files; the 56 product photos are supplied as a separate ZIP because of
Drive's per-file size limit for direct upload.

## Status
- Vercel live deploy: **DONE** — https://aquanest-admin.vercel.app (verified
  signed in with the seeded admin account and reading live API data).
- Firebase project `aquanest-prod`: **DONE** — `google-services.json` in `mobile/`,
  package `in.aquanest.store`; setup and migration guide included.
- Android APK: **DONE** — EAS production build (APK), published in the Drive folder.
- Instagram live posts: **DONE** — 30 Nov https://www.instagram.com/p/DgXKK7pIC-c/
  (media ID `18002982804050786`) and 2 Dec https://www.instagram.com/p/DgbnO_KIZAM/
  (media ID `18118804619137021`) on Creator account `44.unknown44`. Daily 9:00 AM
  India-time automation is active and both rows are in the public Sheets log.
- AI captions: Gemini (`gemini-3.6-flash`) generates the daily caption with Groq as
  fallback; verified with a live 200 response and a stored caption preview. The
  published creative is the matching catalogue product photo.
- Screen recording: **DONE** — `Califnco-demo-recording.mp4` in the Drive folder.
