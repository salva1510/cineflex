const admin = require("firebase-admin");

const projectId = process.env.FIREBASE_PROJECT_ID;
const tmdbKey = process.env.TMDB_API_KEY;
if (!projectId || !tmdbKey) throw new Error("Missing FIREBASE_PROJECT_ID or TMDB_API_KEY.");

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "{}");
if (!serviceAccount.client_email || !serviceAccount.private_key) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT secret must contain a service-account JSON object.");
}
admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId });
const db = admin.firestore();
const messaging = admin.messaging();
const now = admin.firestore.Timestamp.now();

function mediaKey(type, id) { return `tmdb:${type}:${id}`; }
function titleOf(item, type) { return item.title || item.name || (type === "tv" ? "New series" : "New movie"); }
function movieUrl(type, id) {
  const params = new URLSearchParams({ id: String(id), type });
  return `https://cineflex.online/watch.html?${params.toString()}`;
}
async function sendToSubscribers(item, type, key, source) {
  const ledger = db.collection("cineflexPushLedger").doc(key.replace(/[^a-zA-Z0-9_-]/g, "_"));
  const existing = await ledger.get();
  if (existing.exists) return { skipped: true };
  const devices = await db.collectionGroup("notificationDevices").where("enabled", "==", true).get();
  const tokens = [];
  devices.forEach(doc => {
    const token = doc.data().token;
    if (typeof token === "string" && token.length > 20) tokens.push({ token, ref: doc.ref });
  });
  const unique = [...new Map(tokens.map(x => [x.token, x])).values()];
  if (!unique.length) {
    await ledger.set({ key, source, title: titleOf(item, type), status: "no-subscribers", createdAt: now });
    return { sent: 0 };
  }
  const url = movieUrl(type, item.id || item.tmdbId);
  let success = 0;
  const dead = [];
  for (let i = 0; i < unique.length; i += 400) {
    const batch = unique.slice(i, i + 400);
    const result = await messaging.sendEachForMulticast({
      tokens: batch.map(x => x.token),
      notification: {
        title: `New on CineFlex: ${titleOf(item, type)}`,
        body: (item.overview || "A new title is now available to discover on CineFlex.").slice(0, 150)
      },
      data: {
        title: titleOf(item, type),
        mediaType: type,
        tmdbId: String(item.id || item.tmdbId),
        url,
        tag: key
      },
      webpush: { fcmOptions: { link: url }, notification: { tag: key, renotify: false } }
    });
    success += result.successCount;
    result.responses.forEach((r, index) => {
      if (!r.success && ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(r.error?.code)) dead.push(batch[index].ref);
    });
  }
  const batch = db.batch();
  dead.forEach(ref => batch.delete(ref));
  batch.set(ledger, { key, source, title: titleOf(item, type), status: "sent", sentCount: success, createdAt: now });
  await batch.commit();
  console.log(`Push ${key}: sent=${success}, expiredTokens=${dead.length}`);
  return { sent: success };
}

async function notifyAdminImports() {
  const snap = await db.collection("importedContent").orderBy("importedAt", "desc").limit(40).get();
  for (const doc of snap.docs.reverse()) {
    const x = doc.data();
    if (!x.tmdbId || !["movie", "tv"].includes(x.mediaType)) continue;
    const key = mediaKey(x.mediaType, x.tmdbId);
    await sendToSubscribers({ ...x, id: x.tmdbId }, x.mediaType, key, "admin-import");
  }
}

async function discoverTmdb(type) {
  const url = new URL(`https://api.themoviedb.org/3/${type === "tv" ? "discover/tv" : "discover/movie"}`);
  url.searchParams.set("api_key", tmdbKey);
  url.searchParams.set("sort_by", type === "tv" ? "first_air_date.desc" : "primary_release_date.desc");
  url.searchParams.set("include_adult", "false");
  url.searchParams.set("page", "1");
  const response = await fetch(url);
  if (!response.ok) throw new Error(`TMDB ${type} request failed: HTTP ${response.status}`);
  const data = await response.json();
  const cutoff = Date.now() - 36 * 60 * 60 * 1000;
  for (const item of (data.results || []).slice(0, 20).reverse()) {
    const date = Date.parse(item.release_date || item.first_air_date || "");
    if (!Number.isFinite(date) || date < cutoff || date > Date.now() + 24 * 60 * 60 * 1000) continue;
    await sendToSubscribers(item, type, mediaKey(type, item.id), "tmdb-discovery");
  }
}

(async () => {
  await notifyAdminImports();
  await discoverTmdb("movie");
  await discoverTmdb("tv");
  console.log("CineFlex push scan completed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
