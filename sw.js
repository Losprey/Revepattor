// Store recipient language locally; family events can come from older app versions.
const localePrefsCache = 'mealnest-local-preferences';
const localePrefsUrl = new URL('.mealnest-locale', self.registration.scope).href;
const familyPushLocale = {
  cs: { board: '📌 Nová karta', tasks: '✅ Nový úkol' },
  pl: { board: '📌 Nowa karta', tasks: '✅ Nowe zadanie' },
  de: { board: '📌 Neuer Eintrag', tasks: '✅ Neue Aufgabe' },
  es: { board: '📌 Nueva tarjeta', tasks: '✅ Nueva tarea' }
};

async function localizedPushTitle(data) {
  const title = data.title || 'Mealnest';
  if (!['board', 'tasks'].includes(data.tab)) return title;
  try {
    const cache = await caches.open(localePrefsCache);
    const stored = await cache.match(localePrefsUrl);
    const code = stored && await stored.text();
    return familyPushLocale[code]?.[data.tab] || title;
  } catch {
    return title;
  }
}

// ======================== PUSH NOTIFICATIONS ========================
self.addEventListener('push', function(e) {
  if (!e.data) return;
  var data;
  try { data = JSON.parse(e.data.text()); } catch(ex) { data = { title: 'Mealnest', body: e.data.text() }; }
  var opts = {
    title: data.title || 'Mealnest',
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-48.png',
    vibrate: [200, 100, 200],
    data: { url: data.url || '/', tab: data.tab || 'dashboard' },
    tag: data.tag || 'mealnest-default',
    renotify: true,
    requireInteraction: true
  };
  e.waitUntil(localizedPushTitle(data).then(title => self.registration.showNotification(title, opts)));
});

self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  var target = e.notification.data && e.notification.data.url ? e.notification.data.url : '/';
  var tab = e.notification.data && e.notification.data.tab ? e.notification.data.tab : 'dashboard';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if (client.url.indexOf(self.location.origin) === 0 && 'focus' in client) {
          client.postMessage({ action: 'switchTab', tab: tab });
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(target + '#' + tab);
    })
  );
});

// Handle message from client to switch tab / activate update
self.addEventListener('message', function(e) {
  if (e.data?.type === 'SAVE_DISPLAY_LOCALE' && ['en', 'sk', 'fr', 'cs', 'pl', 'de', 'es'].includes(e.data.code)) {
    e.waitUntil(caches.open(localePrefsCache).then(cache =>
      cache.put(localePrefsUrl, new Response(e.data.code))));
    return;
  }

  if (e.data === 'skipWaiting' || (e.data && e.data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
    return;
  }

  if (e.data && e.data.action === 'switchTab' && e.data.tab) {
    clients.matchAll({ type: 'window' }).then(function(clients) {
      clients.forEach(function(client) {
        client.postMessage({ action: 'switchTab', tab: e.data.tab });
      });
    });
  }
});

var CACHE = 'mealnest-v109';
const appShell = new URL('index.html', self.registration.scope).href;
const PRECACHE = [
  appShell,
  'dist/app.min.js?v=45',
  'dist/styles.min.css?v=27',
  'recipes-default.json',
  'locales/fr/recipes.json',
  'locales/cs/recipes.json',
  'locales/pl/recipes.json',
  'locales/de/recipes.json',
  'locales/es/recipes.json',
  'privacy-policy.html',
  'privacy-policy-en.html',
  'privacy-policy-fr.html',
  'privacy-policy-cs.html',
  'privacy-policy-pl.html',
  'privacy-policy-de.html',
  'privacy-policy-es.html',
  'images/recipes/93.jpg',
  'images/recipes/95.jpg',
  'images/recipes/13.jpg',
  'manifest.json',
  'icon.svg',
  'icon-48.png',
  'icon-192.png',
  'icon-512.png',
  'family-dinner-hero.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('mealnest-v') && key !== CACHE)
      .map(key => caches.delete(key))
  )).then(() => clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      return await cache.match(request, {ignoreSearch:true}) || await cache.match(appShell) || Response.error();
    }));
    return;
  }

  // Cache a fixed recipe photo after it is first needed, not all photos at startup.
  const path = new URL(request.url).pathname;
  if (/\/images\/recipes\/\d+\.webp$/.test(path)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const existing = await cache.match(request);
      if (existing) return existing;
      const response = await fetch(request);
      if (response.ok && response.headers.get('Content-Type')?.startsWith('image/')) {
        try { await cache.put(request, response.clone()); } catch (_) {}
      }
      return response;
    }));
    return;
  }

  if (!PRECACHE.some(path => new URL(path, self.registration.scope).href === request.url)) return;
  event.respondWith(caches.open(CACHE).then(async cache =>
    await cache.match(request) || fetch(request)
  ));
});
