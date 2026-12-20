// Yesenia Rewards · service worker
// Solo guarda la "cáscara" de la app (nunca datos de Supabase). Prioriza la red, así
// cada cambio que subes a GitHub llega a las clientas en cuanto abren la app.
// Si algún día cambias este archivo, sube el número de versión.
const V = 'yr-v1';
const SHELL = ['/', '/shared.js', '/app.js', '/manifest.webmanifest', '/icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  // Solo archivos propios de la app de clientas. El panel de administración y Supabase no se tocan.
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (!SHELL.includes(u.pathname) && !u.pathname.startsWith('/icons/')) return;
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)); }
        return res;
      })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('/')))
  );
});
