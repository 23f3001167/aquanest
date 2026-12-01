// Firebase configuration for the AquaNest project (aquanest-prod).
// Source: Firebase console → Project settings → Your apps → Web app "AquaNest Web Admin".
// Captured 2026-12-01. Treat apiKey as a public client key (safe to ship in the bundle).

export const firebaseConfig = {
  apiKey: 'AIzaSyAfdZkEBMRFvf14JfMGXI_tD_s9PWHjscs',
  authDomain: 'aquanest-prod.firebaseapp.com',
  projectId: 'aquanest-prod',
  storageBucket: 'aquanest-prod.firebasestorage.app',
  messagingSenderId: '1028818164279',
  appId: '1:1028818164279:web:10d62e2065288c3677bdb2',
  measurementId: 'G-6M13EPK4EM',
};

// Completed 2026-12-01 via Firebase console:
// 1. ✅ Authentication → Sign-in method → Email/Password enabled
// 2. ✅ Firestore Database → Created (production mode)
// 3. ✅ Android app added with package in.aquanest.store → google-services.json in mobile/
// 4. ✅ Cloud Messaging auto-enabled for the project
//
// Wiring (see docs/firebase-setup.md):
// - Replace signUp/signIn in mobile/src/context/AppContext.tsx with
//   createUserWithEmailAndPassword / signInWithEmailAndPassword.
// - Map Firebase UID to the REST user row (or move users into Firestore).
// - google-services.json added to mobile/ and expo.android.googleServicesFile set in app.json.
export default firebaseConfig;
