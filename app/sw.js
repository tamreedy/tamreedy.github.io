// تمريضي web app service worker.
// Caches the app shell so the app opens fast and works with a weak connection.
// API calls (tamreedy-server.onrender.com) are NEVER cached: they always go to
// the network so data is always live.
const CACHE = 'tamreedy-shell-v9';
const SHELL = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    const url = new URL(e.request.url);
    if (e.request.method !== 'GET' || url.origin !== self.location.origin) return; // API & non-GET: network only
    // version.json and the app shell must never come from the cache (the update check depends on them)
    if (url.pathname.endsWith('/version.json')) return;
    if (e.request.mode === 'navigate') {
        // App shell: network first, fall back to cache when offline.
        e.respondWith(fetch(e.request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy));
            return res;
        }).catch(() => caches.match('./index.html')));
        return;
    }
    // Static assets: cache first.
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
    })));
});

// Push: a notification from the server (booking, message, comment, verification, owner nudge).
// Works with the app closed: the browser wakes this worker, we show the tray notification.
self.addEventListener('push', (e) => {
    let d = {};
    try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
    const title = (d && d.title) || 'تمريضي';
    const body = (d && d.body) || '';
    const link = (d && d.data && d.data.link) || './index.html';
    const opts = {
        body: body,
        icon: './icon-192.png',
        badge: './icon-192.png',
        dir: 'rtl',
        lang: 'ar',
        tag: (d && d.data && d.data.kind) || 'tamreedy',
        renotify: true,
        data: { url: link },
    };
    e.waitUntil(self.registration.showNotification(title, opts));
});

// Tapping the notification opens the app (or brings the open tab forward) instead of a blank page.
self.addEventListener('notificationclick', (e) => {
    e.notification.close();
    const raw = (e.notification.data && e.notification.data.url) || './index.html';
    let target;
    try { target = new URL(raw, self.location.origin).href; } catch (err) { target = new URL('./index.html', self.location.origin).href; }
    e.waitUntil((async () => {
        const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const c of all) {
            if (c.url.indexOf(self.location.origin) === 0) {
                try { await c.focus(); } catch (err) {}
                if (c.url !== target && 'navigate' in c) { try { await c.navigate(target); } catch (err) {} }
                return;
            }
        }
        await self.clients.openWindow(target);
    })());
});
