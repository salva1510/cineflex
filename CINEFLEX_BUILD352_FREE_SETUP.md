# CineFlex Build 352.0 — Free-tier push sender setup

This GitHub Actions workflow polls every 30 minutes for newly imported titles and recent TMDB releases, then sends Web Push notifications through Firebase Cloud Messaging HTTP v1 using Firebase Admin SDK.

## Required GitHub repository secrets

Open **Settings → Secrets and variables → Actions → New repository secret** and add:

- `FIREBASE_SERVICE_ACCOUNT`: the full JSON contents of a Firebase/GCP service account with Firebase Admin / Cloud Datastore user permissions for Firestore and permission to send Firebase Cloud Messaging messages.
- `TMDB_API_KEY`: TMDB API key used by CineFlex.

Never commit service-account JSON or paste it into chat. The VAPID public key is already configured in the website client; it is not a server credential.

## Run

Open **Actions → CineFlex New Movie Push Notifications → Run workflow**.

The first run may fail until both secrets are configured and the service account has the required IAM permissions.

## Notes

- GitHub Actions has usage limits; this is not a guarantee of unlimited free execution.
- This job does not deploy Firebase Cloud Functions and does not require the Firebase Blaze plan.
- Admin imports are read from Firestore `importedContent` documents with `tmdbId` and `mediaType` fields.
- TMDB release discovery is best-effort and may miss titles outside the recent date window.
- A Firestore ledger prevents repeat notifications for the same TMDB type and ID.
- FCM push requires the user to be signed in, enable notifications, and keep a valid browser/PWA subscription.
- Confirm your Firestore rules allow the signed-in user to manage only their own `users/{uid}/notificationDevices/{deviceId}` documents.
