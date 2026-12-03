const CACHE_NAME = "cineflex-352.0-new-movie-push-notifications-pro";
const PAGE_CACHE = "cineflex-315.4-tv-install";
const MEDIA_CACHE = "cineflex-311.0-retention-pro";

// Keep install light. Optional hubs and large modules are cached only after use.
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/tv-install.html",
  "/home.css",
  "/home.js",
  "/auth.css",
  "/auth.js",
  "/firebase.js",
  "/profiles.css",
  "/js/modules/offline-hub3182.js",
  "/css/modules/offline-hub3182.css",
  "/js/modules/discovery-studio319.js",
  "/css/modules/discovery-studio319.css",
  "/js/modules/ai-taste-engine320.js",
  "/js/modules/smart-search321.js",
  "/js/modules/smart-search338.js",
  "/js/modules/home-dashboard339.js",
  "/js/modules/smart-profile340.js",
  "/css/modules/smart-profile340.css",
  "/css/modules/home-dashboard339.css",
  "/css/modules/smart-search338.css",
  "/js/modules/mobile-experience322.js",
  "/js/modules/mobile-watch323.js",
  "/js/modules/mobile-cinema324.js",
  "/js/modules/adaptive-device325.js",
  "/js/modules/data-saver326.js",
  "/js/modules/movie-concierge327.js",
  "/js/modules/my-list-cloud329.js",
  "/js/modules/profile-sync330.js",
  "/js/modules/recommendation-sync343.js",
  "/js/modules/recommendation-health350.js",
  "/js/modules/recommendation-diagnostics351.js",
  "/js/modules/recommendation-analytics344.js",
  "/js/modules/recommendation-insights345.js",
  "/js/modules/catalog-browser.js",
  "/css/modules/catalog-browser.css",
  "/js/modules/movie-compare336.js",
  "/css/modules/movie-compare336.css",
  "/js/modules/smart-similar335.js",
  "/css/modules/smart-similar335.css",
  "/js/modules/cast-crew-explorer334.js",
  "/css/modules/cast-crew-explorer334.css",
  "/js/modules/continue-manager333.js",
  "/css/modules/continue-manager333.css",
  "/css/modules/movie-concierge327.css",
  "/css/modules/data-saver326.css",
  "/css/modules/adaptive-device325.css",
  "/css/modules/mobile-cinema324.css",
  "/css/modules/mobile-watch323.css",
  "/css/modules/mobile-experience322.css",
  "/css/modules/smart-search321.css",
  "/css/modules/ai-taste-engine320.css",
  "/css/modules/recommendation-analytics344.css",
  "/css/modules/recommendation-health350.css",
  "/css/modules/recommendation-diagnostics351.css",
  "/css/modules/recommendation-insights345.css",
  "/profiles.js",
  "/js/modules/account-experience2503.js",
  "/js/modules/cineflex-premium308.js",
  "/css/modules/cineflex-premium308.css",
  "/js/modules/comeback309.js",
  "/css/modules/comeback309.css",
  "/js/core/build-info300.js",
  "/js/core/plugin-engine3007.js",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/health.html",
  "/library.html",
  "/vivamax.html",
  "/vivamax.css",
  "/vivamax.js",
  "/viu-dramas.html",
  "/details.html",
  "/details.css",
  "/details.js",
  "/watch.html",
  "/watch.css",
  "/watch.js",
  "/css/modules/retention-pro311.css",
  "/js/modules/retention-pro311.js",
  "/css/modules/tv-universal313.css",
  "/css/modules/cineflex-smart-tv-pro3156.css",
  "/css/modules/cineflex-smart-tv-watch3156.css",
  "/js/modules/tv-universal313.js",
  "/js/modules/ultimate-pro-sync316.js",
  "/css/modules/ultimate-pro-sync316.css",
  "/css/modules/ultimate-pro-pin3161.css",
  "/css/modules/ultimate-pro-history3162.css",
  "/css/modules/quick-jump3164.css",
  "/js/modules/quick-jump3164.js",
  "/css/modules/my-list-pro317.css",
  "/css/modules/mobile-pro318.css",
  "/js/modules/mobile-pro318.js",
  "/css/modules/mobile-player-pro3181.css",
  "/js/modules/mobile-player-pro3181.js",
  "/js/modules/my-list-pro317.js",
  "/js/modules/ultimate-pro-history3162.js",
  "/profiles.js"
];

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(CORE_ASSETS.map(url => cache.add(new Request(url, { cache: "reload" }))))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  const allowed = new Set([CACHE_NAME, PAGE_CACHE, MEDIA_CACHE]);
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => !allowed.has(key)).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    return (await cache.match(request)) || (await caches.match(request)) || Response.error();
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(MEDIA_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request).then(response => {
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  }).catch(() => null);
  return cached || (await network) || Response.error();
}


/* Build 352.0 — background Web Push notifications */
self.addEventListener("push", event => {
  event.waitUntil((async () => {
    let payload = {};
    try { payload = event.data ? event.data.json() : {}; }
    catch (_) { payload = { notification: { body: event.data?.text() || "May bagong content sa CineFlex." } }; }
    const data = payload.data || {};
    const notification = payload.notification || {};
    const title = notification.title || data.title || "CineFlex — New Movies";
    const options = {
      body: notification.body || data.body || "May bagong movie o series na sa CineFlex. Tingnan na!",
      icon: notification.icon || "/icon-192.png",
      badge: notification.badge || "/icon-192.png",
      tag: data.tag || data.movieKey || "cineflex-new-content",
      renotify: false,
      data: { url: data.url || notification.click_action || "/index.html" }
    };
    await self.registration.showNotification(title, options);
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/index.html", self.location.origin);
  if (target.origin !== self.location.origin) target.href = self.location.origin + "/index.html";
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Never intercept Firebase, TMDB API calls, players, ads, or other dynamic third-party requests.
  if (!sameOrigin) {
    if (url.hostname === "image.tmdb.org") event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (request.mode === "navigate" || /\.(?:html|js|css)$/i.test(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (/\.(?:png|jpe?g|webp|svg|gif|ico|mp3|woff2?)$/i.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request))
  );
});
