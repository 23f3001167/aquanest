# Firebase setup (when credentials are available)

The app is currently built against the REST API in `server/` so it runs without
any Firebase project. To move to Firebase, follow these steps.

## 1. Create the project
- console.firebase.google.com → Add project → "aquanest-prod".
- Add an Android app with package `in.aquanest.store`, download `google-services.json`
  into `mobile/`.
- Add a Web app, copy the config into `mobile/src/lib/firebase.ts`.

## 2. Authentication
- Enable Email/Password.
- Replace `signUp`/`signIn` in `mobile/src/context/AppContext.tsx` with
  `createUserWithEmailAndPassword` / `signInWithEmailAndPassword`.
- Map Firebase UID to the REST user row (or move users into Firestore).

## 3. Firestore (collections, mirror of the REST schema)
- `users/{uid}` — profile, role, dealerStatus, referralCode, referredBy
- `products/{id}` — read-only mirror of `server/src/data/catalog.js`
- `orders/{id}` — with subcollection `events`
- `carts/{uid}` — optional, for cross-device cart
- `service_requests/{id}`
- `notifications/{uid}/items/{id}`

Security rules: customers read/write only their own docs; admins (custom claim
`role: admin`) read everything.

## 4. Storage
- Product images already ship in the bundle; user uploads (profile photos,
  service photos) go to `gs://aquanest-prod.appspot.com/users/{uid}/...`.

## 5. Cloud Messaging (FCM)
- `mobile/src/lib/push.ts` already requests permission and reads the Expo push
  token. Replace `getExpoPushTokenAsync` with `getToken(messaging)` once
  `google-services.json` is present, and POST the token to `/api/devices`.
- The API's `pushNotification` helper becomes a call to the FCM send API
  (or to Expo's push service if keeping Expo Go).

## 6. Vercel
Set `NEXT_PUBLIC_API_URL` to the deployed API (or to the Firebase Functions URL
if you migrate the API).
