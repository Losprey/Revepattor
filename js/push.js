// Mealnest — Push notifications
// ==========================================

// ======================== PUSH NOTIFICATIONS ========================
const VAPID_PUBLIC_KEY = 'BI6Fga-GXSKggkNJ58R1VEYEfGE6KfWgnuDtI9sHqQLQJzGLshJuIuODmI13AVzX5D2Kd7SBxrr7Cvf-xRAowg0';
const PUSH_PROXY_URL = 'https://receptar.waldis994.workers.dev';
let _pushSubscription = null;

async function registerPushSubscription() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    var reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.getSubscription();
    if (sub) {
      _pushSubscription = sub;
      savePushSubscription(sub);
      return sub;
    }
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    });
    _pushSubscription = sub;
    savePushSubscription(sub);
    return sub;
  } catch(e) {
    console.error('Push subscription failed:', e);
    return null;
  }
}

function savePushSubscription(sub) {
  if (!sub) return;
  try {
    var data = JSON.parse(JSON.stringify(sub));
    var deviceId = getDeviceId();
    var key = 'push_subs_' + deviceId;
    localStorage.setItem(key, JSON.stringify(data));
    // Save to Firebase if family connected
    if (typeof familyDbRef !== 'undefined' && familyDbRef) {
      familyDbRef.child('pushSubscriptions/' + deviceId).set(data);
    }
  } catch(e) { /* silent */ }
}

async function sendPushToFamily(title, body, tab) {
  try {
    if (typeof familyDbRef === 'undefined' || !familyDbRef) return;
    // Get all subscriptions from Firebase
    var snap = await familyDbRef.child('pushSubscriptions').once('value');
    var subs = snap.val();
    if (!subs) return;
    var list = Object.values(subs);
    if (!list.length) return;
    // Send to Cloudflare Worker
    await fetch(PUSH_PROXY_URL + '/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscriptions: list,
        payload: JSON.stringify({ title: title, body: body, tab: tab || 'dashboard' })
      })
    }).catch(function(e) { console.error('Push send failed:', e); });
  } catch(e) { console.error('Push send error:', e); }
}

function urlBase64ToUint8Array(base64String) {
  var padding = '='.repeat((4 - base64String.length % 4) % 4);
  var base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
  var raw = atob(base64);
  var output = new Uint8Array(raw.length);
  for (var i = 0; i < raw.length; ++i) output[i] = raw.charCodeAt(i);
  return output;
}

let lang = localStorage.getItem('lang') || 'en';
let ageFilter = '';
let voiceSearch = null, voiceSearchListening = false;



function syncPushDisplayLocale() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready.then(reg => {
    reg.active?.postMessage({type:'SAVE_DISPLAY_LOCALE', code:lang});
  }).catch(() => {});
}
