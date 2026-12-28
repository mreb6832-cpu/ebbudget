/* EBBUDGET service worker
 * Caches the application shell for offline opening.
 * It deliberately does NOT cache Supabase/API requests or financial records.
 */
const CACHE_NAME = "ebbudget-shell-v1";
const APP_BASE = new URL("./", self.registration.scope);

const APP_FILES = [
  "./",
  "./index.html",
  "./dashboard.html",
  "./login.html",
  "./register.html",
  "./profile.html",
  "./pages/budget.html",
  "./pages/income.html",
  "./pages/expenses.html",
  "./pages/products.html",
  "./pages/suppliers.html",
  "./pages/sales.html",
  "./pages/profit.html",
  "./pages/reports.html",
  "./css/style.css",
  "./css/dashboard.css",
  "./css/responsive.css",
  "./css/auth.css",
  "./js/app.js",
  "./js/auth.js",
  "./js/dashboard.js",
  "./js/budget.js",
  "./js/income.js",
  "./js/expenses.js",
  "./js/products.js",
  "./js/suppliers.js",
  "./js/sales.js",
  "./js/profit.js",
  "./js/reports.js",
  "./pwa/manifest.json",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
].map(path => new URL(path, APP_BASE).toString());

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(
        names
          .filter(name => name.startsWith("ebbudget-shell-") && name !== CACHE_NAME)
          .map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache authentication, database, storage, or other API endpoints.
  if (/\/auth\/v1\/|\/rest\/v1\/|\/storage\/v1\//.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cachedPage = await caches.match(request, { ignoreSearch: true });
          if (cachedPage) return cachedPage;
          return caches.match(new URL("./index.html", APP_BASE).toString());
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
