// Mealnest — Notifications + weather
// ==========================================

// ======================== NOTIFICATIONS ========================
const NOTIF_MESSAGES = {
  breakfastReminder: { sk: ['Raňajky 🌅', 'Čas na raňajky! Čo si dáš dobré?'], en: ['Breakfast time 🌅', 'Time for breakfast! What\'s cooking?'], cs: ["Snídaně 🌅", "Je čas na snídani. Na co máš chuť?"], pl: ["Śniadanie 🌅", "Czas na śniadanie. Na co masz ochotę?"], de: ["Frühstück 🌅", "Zeit fürs Frühstück. Worauf hast du Lust?"], es: ["Desayuno 🌅", "Es hora de desayunar. ¿Qué te apetece?"] },
  todayCookingReminder: { sk: ['Čo uvariť dnes? 🍳', 'Pozri si návrhy na dnešné jedlá.'], en: ['What to cook today? 🍳', 'Check your meal suggestions.'], cs: ["Co dnes uvařit? 🍳", "Podívej se na tipy na dnešní jídla."], pl: ["Co dziś ugotować? 🍳", "Sprawdź propozycje posiłków na dziś."], de: ["Was koche ich heute? 🍳", "Schau dir deine Essensvorschläge für heute an."], es: ["¿Qué cocinar hoy? 🍳", "Consulta las sugerencias de comidas para hoy."] },
  shoppingReminder: { sk: ['Nákup 🛒', 'Nezabudni, že máš nákupný zoznam.'], en: ['Shopping 🛒', 'Don\'t forget your shopping list.'], cs: ["Nákup 🛒", "Nezapomeň na nákupní seznam."], pl: ["Zakupy 🛒", "Nie zapomnij o liście zakupów."], de: ["Einkauf 🛒", "Vergiss deine Einkaufsliste nicht."], es: ["Compras 🛒", "No olvides la lista de compras."] },
  hydrationReminder: { sk: ['Pitný režim 💧', 'Nezabudni piť vodu!'], en: ['Stay hydrated 💧', 'Remember to drink water!'], cs: ["Pitný režim 💧", "Nezapomeň se napít vody."], pl: ["Nawodnienie 💧", "Pamiętaj o piciu wody!"], de: ["Wasser trinken 💧", "Denk daran, Wasser zu trinken."], es: ["Hidratación 💧", "Recuerda beber agua."] },
  childMealReminder: { sk: ['Jedlo pre dieťa 👶', 'Je čas pripraviť jedlo pre malého.'], en: ['Kid\'s meal 👶', 'Time to prep a meal for the little one.'], cs: ["Jídlo pro dítě 👶", "Je čas připravit jídlo pro dítě."], pl: ["Posiłek dla dziecka 👶", "Czas przygotować posiłek dla dziecka."], de: ["Mahlzeit fürs Kind 👶", "Zeit, das Essen fürs Kind vorzubereiten."], es: ["Comida para tu hijo 👶", "Ya puedes preparar la comida para tu hijo."] },
  eveningPlanningReminder: { sk: ['Zajtrajší plán 🌙', 'Naplánuj si jedlá na zajtra.'], en: ['Plan tomorrow 🌙', 'Take a minute to plan tomorrow\'s meals.'], cs: ["Zítřejší plán 🌙", "Naplánuj si jídla na zítra."], pl: ["Plan na jutro 🌙", "Zaplanuj posiłki na jutro."], de: ["Plan für morgen 🌙", "Plane deine Mahlzeiten für morgen."], es: ["Plan de mañana 🌙", "Planifica tus comidas para mañana."] },
};

let notifInterval = null;
let notifFiredToday = {};
try { notifFiredToday = JSON.parse(localStorage.getItem('notifFired') || '{}'); } catch(e) { notifFiredToday = {}; }

function showSyncToast(key) {
  var labels = { mealPlan: (localizedPhrase('Jed\u00e1lni\u010dek', 'Meal plan')), mealPlanKids: (localizedPhrase('Detsk\u00fd pl\u00e1n', 'Kids plan')), shoppingItems: (localizedPhrase('N\u00e1kupn\u00fd zoznam', 'Shopping list')), tasks: (Object.hasOwn(strictRecipeLocaleCopy, lang)?t('navTasks'):lang==='en'?'Tasks':'\u00dalohy'), planType: (localizedPhrase('Typ pl\u00e1nu', 'Plan type')), recipes: (Object.hasOwn(strictRecipeLocaleCopy, lang)?t('navRecipes'):lang==='en'?'Recipes':'Recepty') };
  var name = labels[key] || key;
  var d = document.createElement('div');
  d.style.cssText = 'position:fixed;bottom:80px;left:10px;background:var(--primary);color:#fff;padding:6px 14px;border-radius:10px;font-size:.7rem;font-weight:600;z-index:9999;animation:fadeInUp .3s ease;';
  d.textContent = '\u2b07\ufe0f ' + name + ' ' + (localizedPhrase('synchronizovan\u00e9', 'synced'));
  document.body.appendChild(d);
  setTimeout(function() { d.style.opacity = '0'; d.style.transition = 'opacity .5s'; setTimeout(function() { d.remove(); }, 500); }, 2000);
}

function reloadFromLocalStorage(key, data) {
  try {
    if (key === 'mealPlan') { mealPlan = migrateFlatMealPlan(data); renderPlanner(); }
    else if (key === 'mealPlanKids') { mealPlanKids = migrateFlatMealPlan(data); }
    else if (key === 'shoppingItems') { loadShopItems(); renderShoppingList(); }
    else if (key === 'tasks') { tasks = Array.isArray(data) ? data.slice() : []; renderTasks(); }
    else if (key === 'planType') { planType = data; renderPlanner(); }
    else if (key === 'recipes') { var rd = JSON.parse(JSON.stringify(data)); if (Array.isArray(rd) && rd.length) recipes = rd; else if (!Array.isArray(rd) || !rd.length) { /* don't overwrite */ } }
  } catch(e) {}
}

function saveNotifFired() {
  localStorage.setItem('notifFired', JSON.stringify(notifFiredToday));
}

function requestNotifPermission() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }
}



function pushNotifSetup() {
  if (!('Notification' in window)) { showToast(t('Notifikácie nie sú podporované','Notifications not supported'),'error'); return; }
  if (Notification.permission === 'granted') {
    registerPushSubscription().then(function(sub) {
      if (sub) showToast(t('✅ Notifikácie už sú povolené','✅ Notifications already enabled'),'success');
    });
    return;
  }
  Notification.requestPermission().then(function(perm) {
    if (perm === 'granted') {
      registerPushSubscription().then(function(sub) {
        if (sub) showToast(t('✅ Notifikácie povolené','✅ Notifications enabled'),'success');
      });
    } else {
      showToast(t('❌ Notifikácie zamietnuté','❌ Notifications denied'),'error');
    }
  }).catch(function(e) {
    showToast(lang === 'es' ? 'No se pudieron activar las notificaciones.' : lang === 'de' ? 'Benachrichtigungen konnten nicht aktiviert werden.' : lang === 'pl' ? 'Nie udało się włączyć powiadomień.' : lang === 'cs' ? 'Oznámení se nepodařilo povolit.' : t('❌ Chyba: ','❌ Error: ')+e.message,'error');
  });
}

function initNotifications() {
  if (!('Notification' in window)) return;
  if (notifInterval) { clearInterval(notifInterval); notifInterval = null; }
  const anyEnabled = Object.values(appSettings.notifications).some(v => v);
  if (!anyEnabled) return;
  requestNotifPermission();
  notifInterval = setInterval(checkAndFireNotifications, 60000); // check every 60s
  checkAndFireNotifications(); // immediate first check
}

function checkAndFireNotifications() {
  if (Notification.permission !== 'granted') return;
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

  const mapping = [
    { key: 'breakfastReminder', timeKey: 'breakfast' },
    { key: 'todayCookingReminder', timeKey: 'whatCook' },
    { key: 'shoppingReminder', timeKey: 'shopping' },
    { key: 'hydrationReminder', timeKey: 'water' },
    { key: 'childMealReminder', timeKey: 'kids' },
    { key: 'eveningPlanningReminder', timeKey: 'evening' },
  ];

  // Reset fired state if new day
  Object.keys(notifFiredToday).forEach(k => {
    if (notifFiredToday[k] !== today) delete notifFiredToday[k];
  });

  for (const m of mapping) {
    if (!appSettings.notifications[m.key]) continue;
    if (notifFiredToday[m.key] === today) continue;
    const target = appSettings.notifTimes[m.timeKey];
    if (target !== hhmm) continue;
    // Fire!
    const msg = NOTIF_MESSAGES[m.key];
    const l = Object.hasOwn(msg, appSettings.lang) ? appSettings.lang : 'sk';
    try {
      new Notification(msg[l][0], { body: msg[l][1], icon: '/icon-192.png', badge: '/icon-192.png' });
    } catch(e) { /* ignore */ }
    notifFiredToday[m.key] = today;
    saveNotifFired();
  }
}

// ======================== WEATHER ========================
let weatherCache = null;
let weatherCacheTs = 0;

async function fetchWeatherCoords(city) {
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=${appSettings.lang}`);
    const data = await r.json();
    if (data.results && data.results.length) {
      const loc = data.results[0];
      appSettings.weather.lat = loc.latitude;
      appSettings.weather.lon = loc.longitude;
      appSettings.weather.location = loc.name + (loc.country ? ', ' + loc.country : '');
      saveSettings();
      return { lat: loc.latitude, lon: loc.longitude, name: appSettings.weather.location };
    }
  } catch(e) { /* ignore */ }
  return null;
}

async function fetchWeatherData() {
  const loc = appSettings.weather.location;
  if (!loc) return null;

  // Cache for 30 minutes
  if (weatherCache && (Date.now() - weatherCacheTs) < 30 * 60 * 1000) return weatherCache;

  try {
    let lat = appSettings.weather.lat;
    let lon = appSettings.weather.lon;
    if (!lat || !lon) {
      const coords = await fetchWeatherCoords(loc);
      if (!coords) return null;
      lat = coords.lat;
      lon = coords.lon;
    }
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
    const data = await r.json();
    if (data.current_weather) {
      weatherCache = data.current_weather;
      weatherCacheTs = Date.now();
      return weatherCache;
    }
  } catch(e) { /* ignore */ }
  return null;
}

const WEATHER_CODES = {
  0:  { icon: '☀️', labelSk: 'Jasno', labelEn: 'Clear' },
  1:  { icon: '🌤️', labelSk: 'Polooblačno', labelEn: 'Partly cloudy' },
  2:  { icon: '⛅', labelSk: 'Oblačno', labelEn: 'Cloudy' },
  3:  { icon: '☁️', labelSk: 'Zamračené', labelEn: 'Overcast' },
  45: { icon: '🌫️', labelSk: 'Hmla', labelEn: 'Fog' },
  51: { icon: '🌦️', labelSk: 'Mrholenie', labelEn: 'Drizzle' },
  61: { icon: '🌧️', labelSk: 'Dážď', labelEn: 'Rain' },
  71: { icon: '🌨️', labelSk: 'Sneženie', labelEn: 'Snow' },
  80: { icon: '🌧️', labelSk: 'Prehánky', labelEn: 'Showers' },
  95: { icon: '⛈️', labelSk: 'Búrka', labelEn: 'Thunderstorm' },
};

function getWeatherIcon(code) {
  const w = WEATHER_CODES[code] || { icon: '🌡️', labelSk: '?', labelEn: '?' };
  return { icon: w.icon, label: lang === 'es' ? (code === 0 ? 'Despejado' : t(w.labelSk, w.labelEn)) : lang === 'de' ? (code === 0 ? 'Klar' : t(w.labelSk, w.labelEn)) : lang === 'pl' ? (code === 0 ? 'Bezchmurnie' : t(w.labelSk, w.labelEn)) : lang === 'cs' ? (code === 0 ? 'Jasno' : code === 1 ? 'Polojasno' : t(w.labelSk, w.labelEn)) : lang === 'en' ? w.labelEn : w.labelSk };
}

async function updateWeatherWidget() {
  const widgetEl = document.getElementById('weather-widget');
  if (!widgetEl) return;
  const w = await fetchWeatherData();
  const locLabel = appSettings.weather.location || (lang === 'es' ? 'Ubicación desconocida' : lang === 'de' ? 'Unbekannter Standort' : lang === 'pl' ? 'Nieznana lokalizacja' : lang === 'cs' ? 'Neznámá poloha' : appSettings.lang === 'en' ? 'Unknown' : 'Neznáme');
  if (w) {
    const wi = getWeatherIcon(w.weathercode);
    widgetEl.innerHTML = `<div class="weather-orb">${wi.icon}</div>
      <div class="weather-copy">
        <span class="weather-label">${lang==='es'?'Tiempo' : lang==='de'?'Wetter' : lang==='pl'?'Pogoda' : lang==='cs'?'Počasí':appSettings.lang==='en'?'Weather':'Počasie'}</span>
        <strong>${esc(locLabel)}</strong>
        <span class="weather-temp-main">${w.temperature}°C</span>
        <span class="weather-temp">${wi.label}</span>
      </div>
      <span class="weather-cta" onclick="event.stopPropagation();openMorePageFromAnywhere('home-settings')">${lang==='es'?'Editar' : lang==='de'?'Bearbeiten' : lang==='pl'?'Edytuj' : lang==='cs'?'Upravit':appSettings.lang==='en'?'Edit':'Upraviť'} ›</span>`;
    widgetEl.classList.remove('weather-fallback');
  } else {
    widgetEl.innerHTML = `<div class="weather-orb">🌡️</div>
      <div class="weather-copy">
        <span class="weather-label">${lang==='es'?'Tiempo' : lang==='de'?'Wetter' : lang==='pl'?'Pogoda' : lang==='cs'?'Počasí':appSettings.lang==='en'?'Weather':'Počasie'}</span>
        <strong>${esc(locLabel)}</strong>
        <span class="weather-temp-main">—°C</span>
        <span class="weather-temp">${lang==='es'?'Elige una ciudad para ver el pronóstico' : lang==='de'?'Wähle eine Stadt für die Wettervorhersage' : lang==='pl'?'Ustaw miasto, aby zobaczyć prognozę' : lang==='cs'?'Nastav město pro předpověď':appSettings.lang==='en'?'Set city for forecast':'Nastav mesto pre predpoveď'}</span>
      </div>
      <span class="weather-cta" onclick="event.stopPropagation();openMorePageFromAnywhere('home-settings')">${lang==='es'?'Configurar' : lang==='de'?'Einstellen' : lang==='pl'?'Ustaw' : lang==='cs'?'Nastavit':appSettings.lang==='en'?'Set':'Nastaviť'} ›</span>`;
    widgetEl.classList.add('weather-fallback');
  }
}

// Init notifications on load
try { initNotifications(); } catch(e) {}

// Firebase sync hooks — always active, they check familyCode internally
(function hookFirebaseSync() {
  const _origSSI = saveShopItems;
  const _origSWP = saveWeekPlan;
  const _origST = saveTasks;
  const _origSLS = saveToLS;
  saveShopItems = function(sync = true) { try { _origSSI(); } catch(e) { return false; } if (sync && familyCode) try { pushToFirebase('shoppingItems','shoppingItems'); } catch(e) {} return true; };
  saveWeekPlan = function() { try { _origSWP(); } catch(e) {}; if (familyCode) try { pushToFirebase('mealPlan','mealPlan'); pushToFirebase('mealPlanKids','mealPlanKids'); } catch(e) {} };
  saveTasks = function() { try { _origST(); } catch(e) { return false; } if (familyCode) try { pushToFirebase('tasks','tasks'); } catch(e) {} return true; };
  saveToLS = function() { try { _origSLS(); } catch(e) {}; if (familyCode) try { pushToFirebase('recipes','recipes'); } catch(e) {} };
})();

setTimeout(() => {
  if (familyCode && firebaseReady) updateSyncIndicator();
}, 2000);

// Init weather fetch when dashboard renders with weather enabled
const _origRenderDashboard = renderDashboard;
renderDashboard = function() {
  try { _origRenderDashboard(); } catch(e) {}
  if (appSettings.homeWidgets && appSettings.homeWidgets.weather) {
    try { setTimeout(() => updateWeatherWidget(), 500); } catch(e) {}
  }
};



