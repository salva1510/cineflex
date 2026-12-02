CINEFLEX ULTIMATE PRO — BUILD 316.0
====================================

STAGE 1: PROFILE-AWARE WATCH SYNC
- Uses the existing Firebase Authentication session and existing users/{uid}/profiles/{profileId} documents.
- Saves Continue Watching and History arrays with bounded retention (24 resume entries, 60 history entries).
- Adds a profile-specific Continue Watching row to the homepage.
- Stores the selected movie or TV episode and latest update time.
- Existing profile fields are merged; unrelated profile data is not replaced.
- New sync JavaScript and CSS are included in the service-worker core asset cache.

STAGE 2 FOUNDATION: ADMIN ENGAGEMENT METRICS
- Admin dashboard now counts profile documents, Continue Watching entries, and saved History entries.
- Metrics use the existing Firestore collectionGroup('profiles') access path.

EXISTING FEATURES PRESERVED
- Existing profile selector, avatar management, profile creation, kids-profile flag, watchlist, and account flows remain in place.
- Existing movie detail pages, cast/recommendation UI, episode selection, auto-next, fullscreen, and player retry controls remain in place.
- Existing Firebase login, VIP membership, ads, TMDB catalog, and playback source configuration were not intentionally changed.

IMPORTANT LIMITATIONS
- The embedded streaming provider controls the actual video element. CineFlex cannot reliably read exact playback seconds, subtitle tracks, audio tracks, or stream quality from that cross-origin player.
- This build syncs the selected title and TV episode, not exact in-video timestamp.
- Firestore security rules must permit the signed-in user to read and merge-write their own users/{uid}/profiles/{profileId} document. Existing profile operations already use this document path.
- Test cross-device sync with the same Google account and profile on two devices before treating it as production-verified.

BUILD
- Bump: 316.0 Ultimate Pro
- New files:
  js/modules/ultimate-pro-sync316.js
  css/modules/ultimate-pro-sync316.css
