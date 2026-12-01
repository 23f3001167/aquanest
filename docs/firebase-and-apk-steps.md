# Firebase + APK — exact steps

## 1. Firebase / Firestore / FCM

### Create the project
1. Open https://console.firebase.google.com/ and click **Add project**.
2. Name it `aquanest-prod` (or any name) and finish the wizard.
3. In **Build → Authentication → Sign-in method**, enable **Email/Password**.
4. In **Build → Firestore Database**, click **Create database**, choose production mode, and pick a region close to India (for example `asia-south1`).

### Add the Web app
1. In **Project settings → Your apps**, click the Web icon `</>`.
2. Register it as `AquaNest Web`.
3. Copy the `firebaseConfig` object: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`.
4. Paste that config to me in chat. It is safe to share; it is not a secret like a password.

### Add the Android app
1. In **Project settings → Your apps**, click the Android icon.
2. Android package name: **`in.aquanest.store`** (already set in `mobile/app.json`).
3. Nickname: `AquaNest`. Do not change the package name.
4. Download **`google-services.json`** and attach it to me in chat.
5. I will place it at:
   `C:\Users\hp\OneDrive\Desktop\Califnco-WaterCare\mobile\google-services.json`

### Cloud Messaging
1. In **Project settings → Cloud Messaging**, confirm Cloud Messaging is enabled.
2. The existing app code already requests notification permission; I will swap the Expo push token for the FCM token once `google-services.json` is present.

### Admin-side Firestore writes
If you want the admin panel to write directly to Firestore, create a service account in **Project settings → Service accounts → Generate new private key**. Do **not** paste that JSON in chat; use a secure credential card when I ask for it.

### What I do after you send the files
- Wire Firebase Auth, Firestore and FCM into the app.
- Mirror `users`, `products`, `orders`, `service_requests` and `notifications`.
- Add security rules.
- Update the recording script so the Firestore shot is truthful.

---

## 2. Android APK

Local check result: **no Java and no Android SDK** on this machine, but **EAS CLI 27.11.0 is installed**, and it is currently **not logged in**. The easiest path is an EAS cloud build.

I already created `mobile/eas.json` with an Android **APK** build profile.

### Steps
1. Open PowerShell and run:
   ```powershell
   cd "C:\Users\hp\OneDrive\Desktop\Califnco-WaterCare\mobile"
   npx eas-cli login
   ```
   Sign in with your Expo account. If you do not have one, create it at https://expo.dev/signup.

2. Link the project:
   ```powershell
   npx eas-cli init
   ```
   Accept the prompts. This fills `extra.eas.projectId` in `app.json`.

3. Build the APK:
   ```powershell
   npx eas-cli build --platform android --profile production
   ```
   Choose the default build when asked. The build runs in the cloud, so no local Android SDK is needed.

4. When it finishes, EAS prints a build page and download link. Download the `.apk`.

5. Upload the APK to the public Drive folder:
   https://drive.google.com/drive/folders/16I6ls3PFQ3RroszD_ggkLrT5zO5G_2Zl
   Set it to **Anyone with the link can view** and paste the link in the form.

### Local build alternative
Only if you want to build on this machine: install Android Studio plus JDK 17, set `ANDROID_HOME` to the SDK folder, then run:
```powershell
cd "C:\Users\hp\OneDrive\Desktop\Califnco-WaterCare\mobile"
npx expo run:android --variant release
```
EAS is simpler and does not need those installs.

---

## 3. AI captions (already done)

- `automation/.env` contains a working `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.6-flash`.
- The key was verified with a real API call (HTTP 200, model response "OK"). The file is gitignored and must not be uploaded or shared.
- `automation/node/run.js` now calls Gemini first, then Groq as fallback, then the built-in template.
- `automation/artifacts/gemini-caption-preview.txt` was generated from the real product without republishing today's post.
- Today's already-published Instagram post still honestly shows the template caption; tomorrow's scheduled 9:00 AM India-time run will use Gemini.
- No image-generation token is configured, so the image source remains the matching bundled product photo.
