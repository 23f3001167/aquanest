# Submission recording — shot list

Target: a single screen recording, 6–9 minutes, showing app → admin → Firestore
sync. Record on a device running Expo Go (or the web build) plus the admin in
a browser side by side.

1. **Welcome & sign in** (20s) — open the app, show the warm ivory theme, sign in
   as `demo@aquanest.in`. Toggle dark mode briefly.
2. **Catalogue** (30s) — scroll the 56-SKU catalogue, open a purifier, zoom the
   image (lightbox), check delivery by pin code.
3. **Cart + checkout** (45s) — add 2 items, apply a referral code, show the free-
   shipping progress bar, checkout with Razorpay test mode, pay with the UPI
   sheet, land on the success screen.
4. **Order history** (20s) — open the order, show the status timeline.
5. **Service booking** (30s) — book a repair, pin an address on the OSM map,
   pick a slot, submit.
6. **Dealer flow** (30s) — sign out, sign in as `dealer@aquanest.in`, show
   wholesale prices and MOQ, place a bulk order.
7. **Admin panel** (90s) — open the Vercel URL, sign in, show the overview
   (revenue chart, top products, low stock), open Orders, move the customer
   order placed→confirmed→shipped, open Dealers and approve the pending dealer,
   open Service desk and assign a technician.
8. **Sync proof** (30s) — switch back to the app, pull to refresh, show the
   order status changed and the notification received.
9. **AI automation** (60s) — open `automation/artifacts/last-run.json` and the
   generated image, show the caption, then the n8n workflow canvas and the Google
   Sheet row. Mention the daily 09:00 IST cron.
10. **Bonus callouts** (15s) — dark mode, image zoom, referral, WhatsApp Status.

## Links to include in the submission email
- Admin panel (Vercel) URL — "Anyone with the link can view"
- Google Drive folder with APK/IPA, recording, docs — "Anyone with the link can view"
- GitHub repo (optional)
- Automation artefacts folder
