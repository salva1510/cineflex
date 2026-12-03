# CineFlex Build 352.0 — Free-tier push sender setup

The scheduled GitHub Actions workflow authenticates to Google Cloud using GitHub OIDC and Workload Identity Federation (WIF). It does not use a downloaded service-account JSON key and does not require Firebase Blaze / Cloud Functions.

## Required GitHub repository secret

Open **Settings → Secrets and variables → Actions → New repository secret** and add:

- `TMDB_API_KEY`: the TMDB API key used by CineFlex.

No `FIREBASE_SERVICE_ACCOUNT` secret is required. The workflow exchanges its GitHub OIDC token for short-lived Google Cloud credentials using the WIF provider and service account configured for this repository.

## Run

Open **Actions → CineFlex New Movie Push Notifications → Run workflow**.

The first run validates WIF authentication, Firestore access, FCM send permissions, and the TMDB API key.

## Notes

- GitHub Actions usage is subject to GitHub plan limits; this is not unlimited free execution.
- The workflow scans every 30 minutes.
- Admin imports are read from Firestore `importedContent` documents with `tmdbId` and `mediaType` fields.
- TMDB discovery is best-effort and scans recent releases.
- A Firestore ledger prevents repeat notifications for the same TMDB type and ID.
- FCM push requires a signed-in user to enable notifications and maintain a valid browser/PWA subscription.
