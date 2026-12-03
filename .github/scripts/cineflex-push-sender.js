const admin = require("firebase-admin");

const projectId = process.env.FIREBASE_PROJECT_ID;
const tmdbKey = process.env.TMDB_API_KEY;
if (!projectId || !tmdbKey) throw new Error("Missing FIREBASE_PROJECT_ID or TMDB_API_KEY.");

admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId });
const db = admin.firestore();
const messaging = admin.messaging();
const now = admin.firestore.Timestamp.now();

function mediaKey(type, id) { return `tmdb:${type}:${id}`; }
function titleOf(item, type) { return item.title || item.name || (type === "tv" ? "New series" : "New movie"); }
function movieUrl(type, id) {
  const params = new URLSearchParams({ id: String(id), type });
  return `https://cineflex.online/watch.html?${params.toString()}`;
}

async function loadSubscribersOnce() {
  console.log("Firestore: loading enabled notification devices (single query).");
  const snap = await db.collectionGroup("notificationDevices").where("enabled", "==", true).get();
  const unique = new Map();
  snap.forEach(doc => {
    const token = doc.data().token;
    if (typeof token === "string" && token.length > 20 && !unique.has(token)) {
      unique.set(token, { token, ref: doc.ref });
    }
  });
  const devices = [...unique.values()];
  console.log(`Firestore: loaded ${devices.length} unique enabled devices.`);
  return devices;
}

async function sendToSubscribers(item, type, key, source, devices) {
  if (!devices.length) return { skipped: "no-subscribers" };
  const ledger = db.collection("cineflexPushLedger").doc(key.replace(/[^a-zA-Z0-9_-]/g, "_"));
  const existing = await ledger.get();
  if (existing.exists) return { skipped: "already-notified" };

  const id = item.id || item.tmdbId;
  const url = movieUrl(type, id);
  let success = 0;
  const dead = [];
  for (let i = 0; i < devices.length; i += 400) {
    const batch = devices.slice(i, i + 400);
    const result = await messaging.sendEachForMulticast({
      tokens: batch.map(x => x.token),
      notification: {
        title: `New on CineFlex: ${titleOf(item, type)}`,
        body: (item.overview || "A new title is now available to discover on CineFlex.").slice(0, 150)
      },
      data: {
        title: titleOf(item, type),
        mediaType: type,
        tmdbId: String(id),
        url,
        tag: key
      },
      webpush: { fcmOptions: { link: url }, notification: { tag: key, renotify: false } }
    });
    success += result.successCount;
    result.responses.forEach((response, index) => {
      if (!response.success && [
        "messaging/registration-token-not-registered",
        "messaging/invalid-registration-token"
      ].includes(response.error?.code)) dead.push(batch[index].ref);
    });
  }

  const writeBatch = db.batch();
  dead.forEach(ref => writeBatch.delete(ref));
  writeBatch.set(ledger, {
    key, source, title: titleOf(item, type), status: "sent",
    sentCount: success, createdAt: admin.firestore.Timestamp.now()
  });
  await writeBatch.commit();
  console.log(`Push ${key}: sent=${success}, expiredTokens=${dead.length}`);
  return { sent: success };
}

async function notifyAdminImports(devices) {
  console.log("Firestore: checking recent admin-imported titles.");
  const snap = await db.collection("importedContent").orderBy("importedAt", "desc").limit(10).get();
  for (const doc of snap.docs.reverse()) {
    const item = doc.data();
    if (!item.tmdbId || !["movie", "tv"].includes(item.mediaType)) continue;
    const key = mediaKey(item.mediaType, item.tmdbId);
    await sendToSubscribers({ ...item, id: item.tmdbId }, item.mediaType, key, "admin-import", devices);
  }
}

async function discoverTmdb(type, devices) {
  const url = new URL(`https://api.themoviedb.org/3/${type === "tv" ? "discover/tv" : "discover/movie"}`);
  url.searchParams.set("api_key", tmdbKey);
  url.searchParams.set("sort_by", type === "tv" ? "first_air_date.desc" : "primary_release_date.desc");
  url.searchParams.set("include_adult", "false");
  url.searchParams.set("page", "1");
  const response = await fetch(url);
  if (!response.ok) throw new Error(`TMDB ${type} request failed: HTTP ${response.status}`);
  const data = await response.json();
  const cutoff = Date.now() - 36 * 60 * 60 * 1000;
  for (const item of (data.results || []).slice(0, 5).reverse()) {
    const date = Date.parse(item.release_date || item.first_air_date || "");
    if (!Number.isFinite(date) || date < cutoff || date > Date.now() + 24 * 60 * 60 * 1000) continue;
    await sendToSubscribers(item, type, mediaKey(type, item.id), "tmdb-discovery", devices);
  }
}

(async () => {
  console.log("CineFlex Build 352 push scan starting.");
  const devices = await loadSubscribersOnce();
  if (!devices.length) {
    console.log("No opted-in devices found. Skipping Firestore title scans and push sends to conserve the Spark quota.");
    return;
  }
  await notifyAdminImports(devices);
  await discoverTmdb("movie", devices);
  await discoverTmdb("tv", devices);
  console.log("CineFlex push scan completed.");
})().catch(error => {
  console.error("CineFlex push scan failed:", error);
  process.exitCode = 1;
});
