// Store recipient language locally; family events can come from older app versions.
const localePrefsCache = 'mealnest-local-preferences';
const localePrefsUrl = new URL('.mealnest-locale', self.registration.scope).href;
const familyPushLocale = {
  en: { board: '📌 New card', tasks: '✅ New task' },
  sk: { board: '📌 Nová karta', tasks: '✅ Nová úloha' },
  fr: { board: '📌 Nouvelle carte', tasks: '✅ Nouvelle tâche' },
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

const notificationTabs = new Set(['dashboard', 'planner', 'home', 'shopping', 'tasks', 'board', 'family']);
function getNotificationTab(tab) {
  return notificationTabs.has(tab) ? tab : 'dashboard';
}
function getNotificationTarget(tab) {
  const target = new URL(self.registration.scope);
  target.hash = 'tab-' + getNotificationTab(tab);
  return target.href;
}
function isMealnestWindow(client) {
  try {
    const url = new URL(client.url);
    const scope = new URL(self.registration.scope);
    return url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
  } catch (_) { return false; }
}

// ======================== PUSH NOTIFICATIONS ========================
self.addEventListener('push', function(e) {
  if (!e.data) return;
  var data;
  try { data = JSON.parse(e.data.text()); } catch(ex) { data = { title: 'Mealnest', body: e.data.text() }; }
  if (!data || typeof data !== 'object') data = {};
  const tab = getNotificationTab(data.tab);
  var opts = {
    body: data.body || '',
    icon: new URL('icon-192.png', self.registration.scope).href,
    badge: new URL('icon-48.png', self.registration.scope).href,
    vibrate: [200, 100, 200],
    data: { url: getNotificationTarget(tab), tab },
    tag: data.tag || 'mealnest-default',
    renotify: true,
    requireInteraction: true
  };
  e.waitUntil(localizedPushTitle(data).then(title => self.registration.showNotification(title, opts)));
});

self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  const tab = getNotificationTab(e.notification.data?.tab);
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if (isMealnestWindow(client) && 'focus' in client) {
          client.postMessage({ action: 'switchTab', tab: tab });
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(getNotificationTarget(tab));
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

  if (e.data?.action === 'switchTab' && notificationTabs.has(e.data.tab)) {
    e.waitUntil(clients.matchAll({type:'window'}).then(windows => {
      windows.filter(isMealnestWindow).forEach(client =>
        client.postMessage({action:'switchTab', tab:e.data.tab}));
    }));
  }
});

var CACHE = 'mealnest-v131';
const appShell = new URL('index.html', self.registration.scope).href;
const PRECACHE = [
  'assets/mealnest-icons.woff2',
  'assets/fonts/dm-sans-latin-ext-wght-normal.woff2',
  'assets/fonts/dm-sans-latin-wght-normal.woff2',
  'assets/fonts/source-serif-4-latin-ext-standard-normal.woff2',
  'assets/fonts/source-serif-4-latin-standard-normal.woff2',
  'assets/fonts/source-serif-4-latin-ext-standard-italic.woff2',
  'assets/fonts/source-serif-4-latin-standard-italic.woff2',
  'css/fonts.css',
  'css/privacy.css',
  'js/privacy-theme.js',
  appShell,
  'dist/app.min.js?v=67',
  'dist/styles.min.css?v=45',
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
  if (/\/images\/recipes\/\d+\.(?:webp|jpg)$/.test(path)) {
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
