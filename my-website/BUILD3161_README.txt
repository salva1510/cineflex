CINEFLEX ULTIMATE PRO — BUILD 316.1
====================================

STAGE 3: PROFILE LOCK + KIDS PARENT GATE
- Added optional 4–6 digit PIN to each profile.
- PIN is salted and SHA-256 hashed before it is saved; the plain PIN is not stored.
- PIN-protected profiles ask for the PIN before switching into them.
- When the active profile is marked Kids and has a PIN, leaving that Kids profile requires the same parent PIN.
- Existing profiles without a PIN continue to work normally.
- Leaving the PIN field blank while editing an existing profile preserves its current PIN hash.
- Existing profile documents are updated with merge writes; other profile fields are retained.

SECURITY SCOPE
- This is an in-app profile privacy gate for shared-device use, not a replacement for account authentication or Firestore Security Rules.
- A signed-in account owner can still access their own account data through authorized Firebase access. Do not use the profile PIN as a high-security secret.
- The PIN prompt uses the browser prompt UI; test it on the intended TV browser/remote before relying on it there.

VALIDATION
- profiles.js JavaScript syntax checked.
- service-worker.js syntax checked.
- Confirmed profile PIN editor markup is present on both the homepage-generated modal and standalone profiles page.
- Confirmed service worker cache version is cineflex-316.1-profile-pin.
