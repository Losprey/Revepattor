// Mealnest — Auth, Firebase, Sync, Theme
// ==========================================

// Web build version, independent of optional features.
const APP_VERSION = '1.0.84';

// ======================== AUTH + DATA NAMESPACE ========================
let authUser = null;      // Firebase user object
let authIsGuest = false;  // true = guest mode, false = logged in
let authLoading = true;   // waiting for Firebase Auth init
let storeNs = 'guest_';   // default: guest namespace
let legacyStartupFamilyScope = null;
// Restore correct namespace BEFORE data loads
try {
  const savedAuth = JSON.parse(localStorage.getItem('authUser') || 'null');
  const savedGuest = localStorage.getItem('authGuest') === '1';
  if (savedAuth?.uid) {
    storeNs = 'user_' + savedAuth.uid + '_';
    if (!savedGuest) legacyStartupFamilyScope = storeNs;
  } else if (savedGuest) {
    legacyStartupFamilyScope = 'guest_';
  }
} catch(e) { storeNs = 'guest_'; }

// Shared keys that are NOT user-scoped
const GLOBAL_KEYS = new Set(['lang','dark','accent','appSettings','notifFired','notifFiredToday','deviceId','tipDismissed','authUser','authGuest','authMigrateFromGuest','_appVersion','_migrated_v2','_imgcache_cleared_v4','onboardingCompleted']);

// Patch localStorage to auto-namespace data keys
(function patchLocalStorage() {
  const _get = Storage.prototype.getItem;
  const _set = Storage.prototype.setItem;
  const _remove = Storage.prototype.removeItem;
  Storage.prototype.getItem = function(key) {
    if (GLOBAL_KEYS.has(key)) return _get.call(this, key);
    return _get.call(this, storeNs + key);
  };
  Storage.prototype.setItem = function(key, val) {
    if (GLOBAL_KEYS.has(key)) return _set.call(this, key, val);
    return _set.call(this, storeNs + key, val);
  };
  Storage.prototype.removeItem = function(key) {
    if (GLOBAL_KEYS.has(key)) return _remove.call(this, key);
    return _remove.call(this, storeNs + key);
  };
  // Save raw refs for migration
  window._lsGet = _get;
  window._lsSet = _set;
  window._lsRemove = _remove;
})();

function setStoreNamespace(ns) {
  if (ns !== storeNs) document.querySelector?.("#cookbook[open]")?.close();
  if (ns !== storeNs) detachFamilyConnection();
  storeNs = ns;
}

// Firebase Auth functions
const GUEST_TRANSFER_KEYS = ['recipes', 'mealPlan', 'mealPlanKids', 'planType', 'shoppingItems', 'tasks', 'cookingHistory'];
const GUEST_REDIRECT_KEY = 'mealnest:guest-transfer-offer-until';
let guestTransferUid = null;

// Older versions stored unscoped consent before the account was known. Never use it.
try { localStorage.removeItem('authMigrateFromGuest'); } catch (_) {}

function rememberGuestRedirect() {
  try { window._lsSet.call(sessionStorage, GUEST_REDIRECT_KEY, String(Date.now() + 10 * 60 * 1000)); } catch (_) {}
}

function takeGuestRedirect() {
  try {
    const until = Number(window._lsGet.call(sessionStorage, GUEST_REDIRECT_KEY));
    window._lsRemove.call(sessionStorage, GUEST_REDIRECT_KEY);
    return until > Date.now();
  } catch (_) { return false; }
}

function reloadAccountLocalData() {
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch (_) { return fallback; }
  };
  const list = key => { const value = read(key, []); return Array.isArray(value) ? value : []; };
  const plan = key => {
    const value = read(key, {});
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  };
  recipes = list('recipes').filter(r => r && typeof r === 'object').map(correctCatalogWording);
  mealPlan = plan('mealPlan');
  mealPlanKids = plan('mealPlanKids');
  tasks = list('tasks');
  cookingHistory = list('cookingHistory');
  planType = localStorage.getItem('planType') === 'kids' ? 'kids' : 'adults';
  loadShopItems();
}

function initFirebaseAuth() {
  if (!firebaseReady || typeof firebase.auth !== 'function') return;
  firebase.auth().onAuthStateChanged(user => {
    const startupScope = legacyStartupFamilyScope;
    legacyStartupFamilyScope = null;
    if (user) {
      authUser = user;
      authIsGuest = false;
      authLoading = false;
      setStoreNamespace('user_' + user.uid + '_');
      reloadAccountLocalData();
      // Show the built-in catalog in an empty account without storing guest data.
      if (!recipes.length) showDefaultRecipesForAccount(user.uid);
      localStorage.setItem('authUser', JSON.stringify({ uid: user.uid, name: user.displayName, email: user.email, photo: user.photoURL }));
      localStorage.removeItem('authGuest');
      document.getElementById('login-overlay').style.display = 'none';
      restoreAccountFamily(startupScope);
      offerGuestTransfer();
      updateAuthUI();
      initNotifications();
      renderDashboard();
    } else {
      authLoading = false;
      if (localStorage.getItem('authGuest') === '1') {
        authUser = null;
        authIsGuest = true;
        setStoreNamespace('guest_');
        reloadAccountLocalData();
        if (!recipes.length) ensureStrictRecipeLocale(lang);
        document.getElementById('login-overlay').style.display = 'none';
        restoreAccountFamily(startupScope);
        updateAuthUI();
        renderDashboard();
      } else {
        authUser = null;
        authIsGuest = false;
        detachFamilyConnection();
        setStoreNamespace('guest_');
        migrateLegacyFamilyLink(null);
        document.getElementById('login-overlay').style.display = 'flex';
        updateAuthUI();
      }
    }
    // Hide splash after first auth state is resolved
    if (window._hideSplash) window._hideSplash();
    openPendingSharedRecipe();
  });
  const auth = firebase.auth();
  if (takeGuestRedirect() && typeof auth.getRedirectResult === 'function') {
    auth.getRedirectResult().then(result => requestGuestTransfer(result?.user)).catch(() => {});
  }
}

function showDefaultRecipesForAccount(uid) {
  bundledRecipes().then(rows => {
    if (authUser?.uid !== uid || recipes.length || !Array.isArray(rows) || !rows.length) return;
    recipes = structuredClone(rows);
    refreshActiveTab();
  }).catch(() => {});
}

const AUTH_FAILURE = {
  sk:['Prihlásenie teraz nie je dostupné.','Skontroluj internetové pripojenie a skús znova.','Účet je zablokovaný.','Prihlásenie sa nepodarilo. Skús znova.'],
  en:['Sign-in is unavailable right now.','Check your connection and try again.','The account is disabled.','Could not sign in. Try again.'],
  fr:['La connexion est momentanément indisponible.','Vérifiez votre connexion et réessayez.','Le compte est désactivé.','Échec de la connexion. Réessayez.'],
  cs:['Přihlášení teď není dostupné.','Zkontroluj připojení a zkus to znovu.','Účet je zablokovaný.','Přihlášení se nezdařilo. Zkus to znovu.'],
  de:['Die Anmeldung ist gerade nicht verfügbar.','Prüfe deine Verbindung und versuche es erneut.','Das Konto ist gesperrt.','Anmeldung fehlgeschlagen. Versuche es erneut.'],
  pl:['Logowanie jest teraz niedostępne.','Sprawdź połączenie i spróbuj ponownie.','Konto jest zablokowane.','Nie udało się zalogować. Spróbuj ponownie.'],
  es:['El inicio de sesión no está disponible.','Revisa la conexión y vuelve a intentarlo.','La cuenta está bloqueada.','No se pudo iniciar sesión. Vuelve a intentarlo.']
};
function showAuthFailure(index) { showToast((AUTH_FAILURE[lang] || AUTH_FAILURE.en)[index],'error',4000); }

function signInWithGoogle() {
  if (!firebaseReady || !firebase.auth) { showAuthFailure(0); return; }
  const provider = new firebase.auth.GoogleAuthProvider();
  const fromGuest = authIsGuest;
  return firebase.auth().signInWithPopup(provider).then(result => {
    if (fromGuest) requestGuestTransfer(result?.user);
  }).catch(err => {
    if (err.code === 'auth/popup-blocked' || err.code === 'auth/cancelled-popup-request') {
      if (fromGuest) rememberGuestRedirect();
      return firebase.auth().signInWithRedirect(provider).catch(() => {
        if (fromGuest) takeGuestRedirect();
        showToast(guestTransferMessage('signInFailed'), 'error');
      });
    } else if (err.code === 'auth/network-request-failed') {
      showAuthFailure(1);
    } else if (err.code === 'auth/user-disabled') {
      showAuthFailure(2);
    } else {
      showAuthFailure(3);
      console.error('Google Sign-In error:', err);
    }
  });

}

function signOutUser() {
  const account = authUser;
  showConfirmModal(localizedPhrase('Odhlásiť sa z Mealnestu?', 'Sign out from Mealnest?'), '👋', localizedPhrase('Odhlásiť', 'Sign out'), function() {
    if (!account || authUser?.uid !== account.uid || !firebase.auth) return;
    const auth = firebase.auth();
    detachFamilyConnection();
    auth.signOut().then(() => {
      if (auth.currentUser || (authUser && authUser.uid !== account.uid)) return;
      authUser = null;
      authIsGuest = false;
      guestTransferUid = null;
      setStoreNamespace('guest_');
      localStorage.removeItem('authUser');
      localStorage.removeItem('authGuest');
      document.getElementById('login-overlay').style.display = 'flex';
      updateAuthUI();
    }).catch(() => { if (authUser?.uid === account.uid) restoreAccountFamily(); });
  });
}

function continueAsGuest() {
  legacyStartupFamilyScope = null;
  authLoading = false;
  authIsGuest = true;
  authUser = null;
  setStoreNamespace('guest_');
  reloadAccountLocalData();
  if (!recipes.length) ensureStrictRecipeLocale(lang);
  localStorage.setItem('authGuest', '1');
  localStorage.removeItem('authUser');
  document.getElementById('login-overlay').style.display = 'none';
  restoreAccountFamily();
  updateAuthUI();
  // Ak Firebase nie je ready, onAuthStateChanged sa nespustí —
  // zavoláme renderDashboard() a initFirebaseAuth() manuálne
  if (!firebaseReady || typeof firebase.auth !== 'function') {
    try { renderDashboard(); } catch(e) {}
    try { renderTaskWidget(); } catch(e) {}
  }
  openPendingSharedRecipe();
}

const GUEST_TRANSFER_COPY = {
  sk: ['Skopírovať recepty, plány, nákup, úlohy a históriu hosťa z tohto zariadenia do účtu {account}? Kópia hosťa ostane.', 'Skopírovať', 'Účet už má vlastné dáta. Nič som neprepísal. Dáta hosťa môžeš samostatne exportovať po návrate do režimu hosťa.', 'Dáta hosťa sa nepodarilo skopírovať.', 'Prihlásenie sa nepodarilo.'],
  en: ['Copy guest recipes, plans, shopping, tasks and cooking history from this device to {account}? The guest copy will stay on this device.', 'Copy', 'This account already has its own data. Nothing was overwritten. You can export the guest data separately after returning to guest mode.', 'Guest data could not be copied.', 'Sign-in failed.'],
  fr: ['Copier les recettes, menus, courses, tâches et l’historique du mode invité de cet appareil vers le compte {account} ? La copie invitée restera sur cet appareil.', 'Copier', 'Ce compte contient déjà des données. Rien n’a été remplacé. Revenez en mode invité pour exporter ses données séparément.', 'Impossible de copier les données du mode invité.', 'La connexion a échoué.'],
  cs: ['Zkopírovat recepty, plány, nákup, úkoly a historii hosta z tohoto zařízení do účtu {account}? Kopie hosta v zařízení zůstane.', 'Zkopírovat', 'Účet už má vlastní data. Nic se nepřepsalo. Data hosta můžete po návratu do režimu hosta samostatně exportovat.', 'Data hosta se nepodařilo zkopírovat.', 'Přihlášení se nezdařilo.'],
  pl: ['Skopiować przepisy, plany, zakupy, zadania i historię gościa z tego urządzenia na konto {account}? Kopia gościa pozostanie na urządzeniu.', 'Skopiuj', 'To konto ma już własne dane. Niczego nie nadpisano. Dane gościa możesz wyeksportować osobno po powrocie do trybu gościa.', 'Nie udało się skopiować danych gościa.', 'Nie udało się zalogować.'],
  de: ['Rezepte, Pläne, Einkäufe, Aufgaben und Kochverlauf des Gasts von diesem Gerät in das Konto {account} kopieren? Die Gastkopie bleibt auf dem Gerät.', 'Kopieren', 'Dieses Konto enthält bereits Daten. Nichts wurde überschrieben. Im Gastmodus kannst du die Gastdaten getrennt exportieren.', 'Die Gastdaten konnten nicht kopiert werden.', 'Die Anmeldung ist fehlgeschlagen.'],
  es: ['¿Copiar las recetas, planes, compras, tareas y el historial de cocina del modo invitado de este dispositivo a {account}? La copia se conservará en este dispositivo.', 'Copiar', 'Esta cuenta ya tiene sus propios datos. No se ha sobrescrito nada. Puedes volver al modo invitado y exportar esos datos por separado.', 'No se pudieron copiar los datos del modo invitado.', 'No se pudo iniciar sesión.']
};

function guestTransferMessage(key) {
  const pos = { prompt: 0, copy: 1, occupied: 2, failed: 3, signInFailed: 4 }[key];
  return (GUEST_TRANSFER_COPY[lang] || GUEST_TRANSFER_COPY.en)[pos];
}

function requestGuestTransfer(user) {
  if (!user?.uid) return;
  guestTransferUid = user.uid;
  offerGuestTransfer();
}

function offerGuestTransfer() {
  if (!authUser?.uid || authUser.uid !== guestTransferUid) return;
  const { uid, email, displayName } = authUser;
  guestTransferUid = null;
  // Never start a transfer without a confirmation surface.
  if (!document.getElementById('confirm-modal')) return;
  const read = key => window._lsGet.call(localStorage, key);
  const targetNs = 'user_' + uid + '_';
  const guest = GUEST_TRANSFER_KEYS.map(key => [key, read('guest_' + key)]).filter(([, value]) => value !== null);
  if (!guest.some(([key]) => key !== 'planType')) return;
  if (GUEST_TRANSFER_KEYS.some(key => read(targetNs + key) !== null)) {
    showToast(guestTransferMessage('occupied'), 'info', 8000);
    return;
  }
  showConfirmModal(guestTransferMessage('prompt').replace('{account}', () => email || displayName || uid), '📦',
    guestTransferMessage('copy'), () => {
      if (storeNs !== targetNs || authUser?.uid !== uid || firebase.auth().currentUser?.uid !== uid) return;
      if (GUEST_TRANSFER_KEYS.some(key => read(targetNs + key) !== null)) {
        showToast(guestTransferMessage('occupied'), 'info', 8000);
        return;
      }
      const copied = [];
      try {
        for (const [key, value] of guest) {
          window._lsSet.call(localStorage, targetNs + key, value);
          copied.push(key);
        }
      } catch (_) {
        // Only roll back keys this callback created; the original guest copy is untouched.
        for (const key of copied) localStorage.removeItem(key);
        showToast(guestTransferMessage('failed'), 'error');
        return;
      }
      location.reload();
    });
}

function updateAuthUI() {
  const el = document.getElementById('header-auth-area');
  if (!el) return;
  if (!authUser && !authIsGuest) { el.innerHTML = ''; return; }
  const label = authUser ? t('Účet', 'Account') : t('Hosť', 'Guest');
  const avatar = authUser?.photoURL
    ? `<img class="user-avatar" src="${escAttr(authUser.photoURL)}" alt="">`
    : '<span aria-hidden="true">👤</span>';
  el.innerHTML = `<button type="button" class="guest-badge" title="${label}" aria-label="${label}" onclick="openMorePageFromAnywhere('account')">${avatar}</button>`;
}

// Wait for Firebase SDK to load (max 5s), then init with small delay to let app.js finish parsing
(function waitForFirebaseSDK(retries) {
  if (typeof firebase !== 'undefined' && firebase.initializeApp) {
    setTimeout(function() {
      initFirebase();
      initFirebaseAuth();
    }, 50);
  } else if (retries > 0) {
    setTimeout(waitForFirebaseSDK, 200, retries - 1);
  } else {
    console.warn('Firebase SDK not loaded after 5s');
  }
}(25)); // max ~5s wait

// ======================== FIREBASE FAMILY SYNC ========================
// 1. Go to https://console.firebase.google.com → Create project
// 2. Build → Realtime Database → Create Database → Start in test mode
// 3. Project settings → Add web app → Copy firebaseConfig below
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBGAgGCz6Ff_WElerrHHqZnT65N7CVTQJQ",
  authDomain: "receptar2.firebaseapp.com",
  databaseURL: "https://receptar2-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "receptar2",
  storageBucket: "receptar2.firebasestorage.app",
  messagingSenderId: "852171374029",
  appId: "1:852171374029:web:749029919ce35d9eab9884"
};

let firebaseReady = false;
let familyCode = '';
let familyDbRef = null;
let familyPullFailed = false;
let familyMembers = {};
const familyWrites = new Map();
let firebaseListeners = []; // track active listeners for cleanup
let _syncing = {}; // Track which keys are being pushed to Firebase
let familySessionEpoch = 0;
let familyPresenceRef = null;

function isFamilyCode(code) { return /^[A-Z2-9]{6,8}$/.test(code || ''); }

function detachFamilyConnection() {
  familySessionEpoch++;
  const presence = familyPresenceRef;
  familyPresenceRef = null;
  if (presence) {
    // When offline, preserve the disconnect handler as a safety net.
    try {
      presence.update({online:false,lastSeen:firebase.database.ServerValue.TIMESTAMP})
        .then(() => { if (!familyPresenceRef || familyPresenceRef.toString() !== presence.toString()) return presence.onDisconnect().cancel(); })
        .catch(() => {});
    } catch (_) {}
  }
  familyCode = '';
  familyDbRef = null;
  familyPullFailed = false;
  familyMembers = {};
  familyWrites.clear();
  const previous = firebaseListeners;
  firebaseListeners = [];
  previous.forEach(ref => { try { ref.off(); } catch (_) {} });
  _isSyncing = false;
  updateFamilyWriteStatus();
}

function migrateLegacyFamilyLink(startupScope) {
  // The old key was global. Move it only once and only when the restored
  // startup identity agrees with the previous app session, not on account changes.
  const fence = '_familyLinkLegacyChecked';
  try {
    const legacyCode = window._lsGet.call(localStorage, 'familyCode');
    if (!isFamilyCode(legacyCode) || window._lsGet.call(localStorage, fence)) return;
    window._lsSet.call(localStorage, fence, '1');
    if (startupScope !== storeNs || (!authUser && !authIsGuest)) return;
    const scoped = localStorage.getItem('familyCode');
    if (scoped && scoped !== legacyCode) return;
    if (!scoped) localStorage.setItem('familyCode', legacyCode);
    window._lsRemove.call(localStorage, 'familyCode');
  } catch (_) { /* Keep the legacy entry if local storage cannot be updated. */ }
}

function restoreAccountFamily(startupScope = null) {
  if (authLoading || (!authUser && !authIsGuest)) return;
  migrateLegacyFamilyLink(startupScope);
  const code = localStorage.getItem('familyCode') || '';
  if (!isFamilyCode(code)) return;
  if (familyCode === code && familyDbRef) return;
  familyCode = code;
  if (firebaseReady) connectToFamily(code);
  else updateFamilyWriteStatus();
}

function initFirebase() {
  if (firebaseReady || typeof firebase === 'undefined') return;
  if (!FIREBASE_CONFIG.apiKey || FIREBASE_CONFIG.apiKey === 'YOUR_API_KEY') {
    console.warn('Firebase not configured.');
    return;
  }
  try {
    if (firebase.apps && firebase.apps.length) {
      firebaseReady = true;
    } else {
      firebase.initializeApp(FIREBASE_CONFIG);
      firebaseReady = true;
    }
  } catch(e) {
    console.warn('Firebase initialization failed:', e.message);
  }
}

function generateFamilyCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function createFamily() {
  initFirebase();
  if (!firebaseReady) { showToast(t('Firebase nie je nastavený.','Firebase not configured.'),'error'); return; }
  var code = '';
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (var i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  familyCode = code;
  localStorage.setItem('familyCode', code);
  connectToFamily(code);
  const createdFamily = familyDbRef;
  // Only push if user confirms (creator is first, so safe to push)
  showConfirmModal(t('Vytvorená nová rodina. Synchronizovať aktuálne dáta?','New family created. Sync your current data?'), '👨‍👩‍👧‍👦', localizedPhrase('Syncovať', 'Sync'), function() {
    if (familyDbRef === createdFamily) void pushAllLocalData();
  });
  showToast(t('Rodinný kód: ','Family code: ') + code, 'success', 5000);
  setTimeout(function() { navigator.clipboard.writeText(code).catch(function(){}); }, 100);
  openMorePageFromAnywhere('family');
  updateSyncIndicator();
}

async function joinFamily(code) {
  initFirebase();
  if (!firebaseReady) { showToast(t('Firebase nie je nastavený.','Firebase not configured.'),'error'); return; }
  code = code.toUpperCase().trim();
  if (!isFamilyCode(code)) {
    showToast(t('Neplatný rodinný kód.','Invalid family code.'), 'error');
    return;
  }

  const previousCode = familyCode;
  const expectedScope = storeNs;
  const expectedEpoch = familySessionEpoch;
  const current = () => familyCode === previousCode && storeNs === expectedScope && familySessionEpoch === expectedEpoch;
  let snapshot;
  try {
    snapshot = await firebase.database().ref('families/' + code).once('value');
  } catch (error) {
    if (current()) showToast(t('Rodinu sa nepodarilo načítať.','Could not load the family.'), 'error');
    return;
  }
  if (!current()) return;
  if (!snapshot.exists()) {
    showToast(t('Rodina sa nenašla.','Family not found.'), 'error');
    return;
  }
  const connect = () => {
    if (!current()) return;
    localStorage.setItem('familyCode', code);
    familyCode = code;
    connectToFamily(code);
    openMorePageFromAnywhere('family');
    updateSyncIndicator();
  };
  if (code === previousCode) connect();
  else showConfirmModal(t('Použiť zdieľané dáta tejto rodiny?','Use this family’s shared data?'), '👨‍👩‍👧‍👦',
    t('Pripojiť sa','Join'), connect);
}

function showFamilyMembers() {
  if (!familyDbRef) { showToast(t('Nie si v rodine.','Not in a family.'),'warning'); return; }
  const expectedFamily = familyDbRef;
  expectedFamily.child('members').once('value', function(snap) {
    if (familyDbRef !== expectedFamily) return;
    var members = snap.val();
    if (!members) { showToast(t('Žiadni členovia.','No members.'),'info'); return; }
    var list = Object.keys(members).map(function(id) {
      var m = members[id];
      var name = m.name || id.slice(0,8);
      var online = m.online ? '🟢' : '⚪';
      var seen = m.lastSeen ? new Date(m.lastSeen).toLocaleString(lang === 'es' ? 'es-ES' : lang === 'de' ? 'de-DE' : lang === 'pl' ? 'pl-PL' : lang === 'cs' ? 'cs-CZ' : undefined) : '?';
      return online + ' ' + name + '\n  ' + (m.online ? t('Online','Online') : t('Naposledy: ','Last seen: ') + seen);
    }).join('\n\n');
    showToast(t('Členovia rodiny','Family members'),'info');console.log(t('Členovia:','Members:'),list);
  });
}

function leaveFamily() {
  const expectedScope = storeNs;
  const expectedEpoch = familySessionEpoch;
  showConfirmModal(t('Naozaj opustiť rodinu? Lokálne dáta ostanú.','Really leave family? Local data stays.'), '💪', localizedPhrase('Opustiť', 'Leave'), function() {
    if (storeNs !== expectedScope || familySessionEpoch !== expectedEpoch) return;
    localStorage.removeItem('familyCode');
    detachFamilyConnection();
    openMorePageFromAnywhere('family');
  });
}

// RTDB represents an empty collection as null, just like a path never set.
const FAMILY_COLLECTION_EMPTY = { mealPlan: () => ({}), mealPlanKids: () => ({}) };

function familyCollectionBaseline(path, value) {
  function stable(entry, trimEmpty = false) {
    if (Array.isArray(entry)) return entry.map(item => stable(item));
    if (!entry || typeof entry !== 'object') return entry;
    const pairs = Object.keys(entry).sort().map(key => [key, stable(entry[key], trimEmpty)]);
    return Object.fromEntries(trimEmpty ? pairs.filter(([, item]) =>
      item !== null && !(item && typeof item === 'object' && !Array.isArray(item) && !Object.keys(item).length)
    ) : pairs);
  }
  // Planner allocates blank days/weeks locally. They are not pending edits.
  return JSON.stringify(stable(value, true));
}

function resolveFamilyCollection(path, family, remoteData, storage = localStorage) {
  if (!Object.hasOwn(FAMILY_COLLECTION_EMPTY, path)) return remoteData;
  const marker = 'remoteCollectionBaseline:' + path;
  const valid = value => !!value && typeof value === 'object' && !Array.isArray(value);
  if (remoteData !== null) return valid(remoteData) ? remoteData : undefined;
  try {
    const known = JSON.parse(storage.getItem(marker) || 'null');
    const local = JSON.parse(storage.getItem(path) || 'null');
    // Without a baseline for this family, null must not erase a local draft.
    // An edited local copy is also preserved until the user can sync it.
    if (known?.family === family && valid(local) && known.snapshot === familyCollectionBaseline(path, local)) {
      return FAMILY_COLLECTION_EMPTY[path]();
    }
  } catch (_) {}
  return undefined;
}

function rememberFamilyCollection(path, family, value, storage = localStorage) {
  if (!Object.hasOwn(FAMILY_COLLECTION_EMPTY, path)) return;
  try {
    storage.setItem('remoteCollectionBaseline:' + path, JSON.stringify({
      family, snapshot: familyCollectionBaseline(path, value),
    }));
  } catch (_) {
    // At quota, skip recording the baseline rather than risk erasing local data.
  }
}

const familyPlanRuns = new Map();

function readFamilyPlan(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) { return null; }
}

function planSlotChanges(before, after, seedOnly = false) {
  const slots = plan => {
    const result = new Map();
    for (const [week, days] of Object.entries(migrateFlatMealPlan(plan))) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) continue;
      for (const day of DAYS) {
        for (const {id:slot} of MEALS) {
          const value = days?.[day]?.[slot];
          if (value != null && value !== '') result.set([week,day,slot].join('/'), value);
        }
      }
    }
    return result;
  };
  const old = slots(before), next = slots(after);
  return [...new Set([...old.keys(), ...next.keys()])].filter(key =>
    seedOnly ? next.has(key) : JSON.stringify(old.get(key)) !== JSON.stringify(next.get(key))
  ).map(key => {
    const [week,day,slot] = key.split('/');
    return {week,day,slot,value:next.get(key) ?? null,seedOnly};
  });
}

function applyFamilyPlanChanges(data, changes) {
  const plan = JSON.parse(JSON.stringify(migrateFlatMealPlan(data)));
  for (const {week,day,slot,value,seedOnly} of changes) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || !DAYS.includes(day) || !MEALS.some(entry => entry.id === slot)) continue;
    if (value == null) {
      if (plan[week]?.[day]) delete plan[week][day][slot];
    } else {
      if (seedOnly && plan[week]?.[day]?.[slot] != null) continue;
      (plan[week] ||= {})[day] ||= {};
      plan[week][day][slot] = value;
    }
  }
  return plan;
}

function familyPlanJournalKey(code, path) { return 'familyPlanJournal:' + code + ':' + path; }
function familyPlanJournal(code, path) {
  const data = readFamilyPlan(familyPlanJournalKey(code, path));
  return Array.isArray(data) ? data : [];
}
function queueFamilyPlanChanges(path, changes) {
  const code = familyCode;
  if (!code) return Promise.resolve(true);
  if (changes.length) {
    const journal = [...familyPlanJournal(code,path), ...changes.map(change => ({...change, token:generateShopId()}))];
    localStorage.setItem(familyPlanJournalKey(code,path), JSON.stringify(journal));
    familyWrites.set(path,{state:'pending'});
    updateFamilyWriteStatus();
  }
  return flushFamilyPlanChanges(path);
}

function flushFamilyPlanChanges(path) {
  const family = familyDbRef, code = familyCode, namespace = storeNs;
  if (!code || !familyPlanJournal(code,path).length) return Promise.resolve(true);
  if (!family || !_isOnline) return Promise.resolve(false);
  const scope = namespace + ':' + code + ':' + path;
  if (familyPlanRuns.has(scope)) return familyPlanRuns.get(scope);
  const active = () => familyDbRef === family && storeNs === namespace;
  const status = state => {
    if (!active()) return;
    familyWrites.set(path,{state});
    updateFamilyWriteStatus();
  };
  const run = Promise.resolve().then(async () => {
    status('pending');
    const remote = family.child(path);
    await remote.once('value');
    while (active()) {
      const queued = familyPlanJournal(code,path);
      if (!queued.length) { status('shared'); return true; }
      const result = await remote.transaction(data => active() ? applyFamilyPlanChanges(data,queued) : undefined, undefined, false);
      if (!active()) return false;
      if (!result.committed) { status('error'); return false; }
      const acknowledged = new Set(queued.map(change => change.token));
      const remaining = familyPlanJournal(code,path).filter(change => !acknowledged.has(change.token));
      localStorage.setItem(familyPlanJournalKey(code,path),JSON.stringify(remaining));
      // Re-read the current snapshot; it can include a concurrent edit that arrived after this transaction.
      const current = await remote.once('value');
      if (!active()) return false;
      const merged = applyFamilyPlanChanges(current.val(),familyPlanJournal(code,path));
      rememberFamilyCollection(path,code,current.val() || {});
      localStorage.setItem(path,JSON.stringify(merged));
      reloadFromLocalStorage(path,merged);
      refreshActiveTab();
    }
    return false;
  }).catch(() => { status('error'); return false; }).finally(() => familyPlanRuns.delete(scope));
  familyPlanRuns.set(scope,run);
  return run;
}

function flushFamilyPlans() {
  for (const path of Object.keys(FAMILY_COLLECTION_EMPTY)) {
    if (familyCode && familyPlanJournal(familyCode,path).length) familyWrites.set(path,{state:'pending'});
    void flushFamilyPlanChanges(path);
  }
  updateFamilyWriteStatus();
}

function connectToFamily(code) {
  if (!firebaseReady || !code) return;
  if (familyDbRef && familyCode === code && familyDbRef.key === code) return;
  const db = firebase.database();
  detachFamilyConnection();
  familyCode = code;
  familyDbRef = db.ref('families/' + code);
  familyPullFailed = false;
  familyMembers = {};
  familyWrites.clear();
  updateFamilyWriteStatus();
  // Listen for remote changes on each data set
  const boundFamily = familyDbRef;
  const boundNamespace = storeNs;
  const active = () => familyDbRef === boundFamily && storeNs === boundNamespace;
  const bindPath = (path, localKey, mergeFn) => {
    const ref = boundFamily.child(path);
    ref.on('value', snap => {
      if (!active()) return;
      if (Object.hasOwn(FAMILY_COLLECTION_EMPTY,path)) {
        const value = snap.val();
        const pending = familyPlanJournal(code,path);
        const remote = resolveFamilyCollection(path,code,value);
        const known = readFamilyPlan('remoteCollectionBaseline:' + path);
        if (remote === undefined && !pending.length) return;
        const merged = applyFamilyPlanChanges(remote ?? (known?.family === code ? {} : readFamilyPlan(path)),pending);
        localStorage.setItem(path,JSON.stringify(merged));
        rememberFamilyCollection(path,code,value || {});
        reloadFromLocalStorage(path,merged);
        refreshActiveTab();
        return;
      }
      const remoteData = snap.val();
      if (remoteData === undefined) return;
      if (remoteData === null && path !== 'shoppingItems' && path !== 'tasks') return;
      if (mergeFn) {
        var localRaw = localStorage.getItem(localKey);
        var localData = localRaw ? JSON.parse(localRaw) : null;
        var merged = mergeFn(localData, remoteData);
        const mergedRaw = JSON.stringify(merged);
        // The journal still sees every snapshot, but task echoes must not rerender
        // a completed mutation or recursively process the same recurrence.
        if (path === 'tasks' && (localRaw || '[]') === mergedRaw) return;
        localStorage.setItem(localKey, mergedRaw);
        reloadFromLocalStorage(localKey, merged);
      } else {
        localStorage.setItem(localKey, JSON.stringify(remoteData));
        rememberFamilyCollection(path, code, remoteData);
        reloadFromLocalStorage(localKey, remoteData);
      }
      showSyncToast(localKey);
      // Force re-render
      try { renderTasks(); } catch(e) {}
      try { renderPlanner(); } catch(e) {}
      try { renderShoppingList(); } catch(e) {}
      refreshActiveTab();
    });
    firebaseListeners.push(ref);
  };

  const shoppingScope = storeNs + ':' + code;
  bindPath('shoppingItems', 'shoppingItems', (local, remote) => {
    latestFamilyShoppingSnapshot = {scope:shoppingScope, data:remote};
    return mergeFamilyShoppingSnapshot(code, local, remote);
  });
  bindPath('tasks', 'tasks', (local, remote) => acceptFamilyTaskSnapshot(code, local, remote));
  const connection = db.ref('.info/connected');
  connection.on('value', snapshot => {
    if (snapshot.val() === true && active()) {
      void flushFamilyShoppingChanges();
      void flushFamilyTaskChanges();
      flushFamilyPlans();
    }
  });
  firebaseListeners.push(connection);
  void flushFamilyShoppingChanges();
  void flushFamilyTaskChanges();
  bindPath('mealPlan', 'mealPlan');
  bindPath('mealPlanKids', 'mealPlanKids');
  bindPath('planType', 'planType');
  flushFamilyPlans();

  // Listen for recipe changes (merge by id, keep local-only recipes)
  bindPath('recipes', 'recipes', mergeRecipes);

  const membersRef = familyDbRef.child('members');
  membersRef.on('value', snapshot => {
    if (!active()) return;
    familyMembers = snapshot.val() || {};
    const memberList = document.getElementById('family-member-list');
    if (memberList) memberList.innerHTML = renderFamilyMemberList();
  });
  firebaseListeners.push(membersRef);

  if (typeof window.bindFamilyBoard === 'function') window.bindFamilyBoard(familyDbRef);

  const presenceRef = membersRef.child(getDeviceId());
  familyPresenceRef = presenceRef;
  presenceRef.set({ name: localStorage.getItem('deviceName') || (localizedPhrase('Zariadenie', 'Device')), lastSeen: firebase.database.ServerValue.TIMESTAMP, online: true });
  presenceRef.onDisconnect().update({ online: false, lastSeen: firebase.database.ServerValue.TIMESTAMP });
}

let familyUpload = null;

async function pushAllLocalData() {
  const ref = familyDbRef;
  if (!ref) {
    showToast(t('Rodina nie je pripojená.', 'Family is not connected.'), 'warning');
    return;
  }
  if (familyUpload === ref) return;
  familyUpload = ref;
  showToast(t('Čakám na potvrdenie synchronizácie…', 'Waiting for sync confirmation…'), 'info');
  try {
    const data = { recipes, planType };
    const knownShoppingIds = knownFamilyShoppingIds(familyCode);
    const seeds = shoppingRows(shopItems).filter(row => !knownShoppingIds.has(String(row.id)))
      .map(row => ({id:String(row.id), kind:'create', row}));
    const [shoppingShared, tasksShared, adultsShared, kidsShared] = await Promise.all([
      queueFamilyShoppingChanges(seeds), seedFamilyTasks(),
      queueFamilyPlanChanges('mealPlan',planSlotChanges({},mealPlan,true)),
      queueFamilyPlanChanges('mealPlanKids',planSlotChanges({},mealPlanKids,true)),
      ref.update(data),
    ]);
    if (!shoppingShared || !tasksShared || !adultsShared || !kidsShared) throw new Error('Family sync pending');
    if (familyDbRef === ref) showToast(t('Dáta boli synchronizované.', 'Data synced.'), 'success');
  } catch (error) {
    if (familyDbRef === ref) showToast(t('Synchronizácia zlyhala.', 'Sync failed.'), 'error');
  } finally {
    if (familyUpload === ref) familyUpload = null;
  }
}


function firebaseHardTest() {
  try {
    initFirebase();
    if (!firebaseReady) { showToast('FAIL: firebaseReady=false','error'); return; }
    var app = firebase.app();
    var db = firebase.database();
    var info = { appName: app.name, databaseURL: app.options.databaseURL, projectId: app.options.projectId, familyCode: familyCode||null, deviceId: getDeviceId(), timestamp: Date.now() };
    var testRef = db.ref('hardTest/' + Date.now());
    testRef.set(info, function(error) {
      if (error) { showToast(lang === 'es' ? 'No se pudieron guardar los datos.' : lang === 'de' ? 'Daten konnten nicht gespeichert werden.' : lang === 'pl' ? 'Nie udało się zapisać danych.' : lang === 'cs' ? 'Data se nepodařilo uložit.' : 'WRITE ERROR: ' + error.message,'error',6000); }
      else { showToast('WRITE OK - check Firebase console','success',4000); }
    });
  } catch(e) { showToast(lang === 'es' ? 'No se pudo sincronizar.' : lang === 'de' ? 'Synchronisierung fehlgeschlagen.' : lang === 'pl' ? 'Synchronizacja się nie powiodła.' : lang === 'cs' ? 'Synchronizace se nezdařila.' : 'EXCEPTION: ' + e.message,'error'); }
}

function debugFirebase() {
  var info = 'Firebase debug:\n';
  info += 'ready: ' + !!firebaseReady + '\n';
  info += 'familyCode: ' + (familyCode || 'none') + '\n';
  info += 'familyDbRef: ' + !!familyDbRef + '\n';
  info += 'databaseURL: ' + FIREBASE_CONFIG.databaseURL + '\n';
  info += 'apps.length: ' + (firebase.apps ? firebase.apps.length : 'N/A') + '\n';
  info += 'deviceId: ' + getDeviceId() + '\n';
  try {
    var mp = localStorage.getItem('mealPlan');
    info += 'mealPlan localStorage: ' + (mp ? mp.length + ' chars' : 'empty') + '\n';
    var sm = localStorage.getItem('shoppingItems');
    info += 'shoppingItems localStorage: ' + (sm ? sm.length + ' chars' : 'empty');
  } catch(e) { info += 'localStorage error: ' + e.message; }
  showToast('Debug info uložený v konzole','info',3000);
  console.log('DEBUG:',info);
}

function debugFirebaseWrite() {
  if (!familyDbRef) { showToast('Najprv sa pripoj k rodine','error'); return; }
  var testData = { test: true, time: Date.now(), device: getDeviceId() };
  familyDbRef.child('_debug').set(testData, function(err) {
    if (err) { showToast('Zápis zlyhal: ' + err.message,'error'); }
    else { showToast('Zápis OK ✅','success',3000); }
  });
}

function debugFirebasePull() {
  if (!familyDbRef) { showToast('familyDbRef is null','error'); return; }
  const requestedFamily = familyDbRef;
  requestedFamily.once('value', function(snap) {
    if (familyDbRef !== requestedFamily) return;
    var val = snap.val();
    if (!val) { showToast('No data at families/'+familyCode,'info'); return; }
    var keys = Object.keys(val);
    // Directly set JS variables
    // Shopping and tasks have their own journal-aware live merges.
    if (val.recipes) { recipes = Array.isArray(val.recipes) ? val.recipes.map(correctCatalogWording) : []; saveToLS(); }
    if (val.planType) { planType = val.planType; localStorage.setItem('planType', planType); }
    // Also save to localStorage
    keys.forEach(function(k) {
      if (['recipes'].includes(k) && val[k] !== null && val[k] !== undefined) {
        try { localStorage.setItem(k, JSON.stringify(val[k])); } catch(e) {}
      }
    });
    // Force render everything
    try { renderPlanner(); } catch(e) {}
    try { renderTasks(); } catch(e) {}
    try { renderShoppingList(); } catch(e) {}
    try { renderDashboard(); } catch(e) {}
    showToast('Načítané: ' + keys.length + ' kľúčov','success',3000);
  }, function(err) { if (familyDbRef === requestedFamily) showToast('READ FAILED: ' + err.message,'error'); });
}

function testFirebaseSync() {
  try {
    var r = !!firebaseReady, f = !!familyCode, d = !!familyDbRef;
    showToast('Firebase: ready='+r+' code='+f,'info',3000);
    if (!d) return;
    var testData = { test: Date.now(), from: getDeviceId() };
    familyDbRef.child('_test').set(testData, function(err) {
      if (err) { showToast('Zápis zlyhal: '+err.message,'error'); return; }
      familyDbRef.child('_test').once('value', function(snap) {
        showToast('✅ Úspešný test!','success',3000);
      });
    });
  } catch(e) { showToast(lang === 'es' ? 'No se pudieron cargar los datos.' : lang === 'de' ? 'Daten konnten nicht geladen werden.' : lang === 'pl' ? 'Nie udało się wczytać danych.' : lang === 'cs' ? 'Data se nepodařilo načíst.' : 'Chyba: '+e.message,'error'); }
}

function familyWriteStatus() {
  if (familyCode && (!_isOnline || familyPullFailed || !firebaseReady || !familyDbRef)) {
    return t('Rodinné zdieľanie je nedostupné · lokálne dáta ostávajú v zariadení', 'Family sharing unavailable · local data remains on this device');
  }
  const states = [...familyWrites.values()].map(entry => entry.state);
  if (states.includes('pending')) return t('Čaká na synchronizáciu', 'Waiting to sync');
  if (states.includes('error')) return t('Zdieľanie zlyhalo · dáta sú v zariadení', 'Sharing failed · saved on this device');
  if (states.includes('shared')) return t('Zdieľané s rodinou', 'Shared with family');
  return familyCode ? t('Rodinné zdieľanie', 'Family sharing') : t('Uložené v zariadení', 'Saved on this device');
}

function updateFamilyWriteStatus() {
  document.querySelectorAll('[data-family-write-status]').forEach(element => {
    element.hidden = !familyCode;
    element.textContent = familyWriteStatus();
  });
  updateSyncIndicator();
}

const familyShoppingRuns = new Map();
let latestFamilyShoppingSnapshot = null;

function shoppingJournalKey(code) { return 'pendingFamilyShopping:' + code; }
function familyShoppingJournal(code) {
  try {
    const data = JSON.parse(localStorage.getItem(shoppingJournalKey(code)) || '[]');
    return Array.isArray(data) ? data : [];
  } catch (_) { return []; }
}
function knownFamilyShoppingIds(code) {
  try {
    const data = JSON.parse(localStorage.getItem('remoteShoppingIds:' + code) || '[]');
    return new Set(Array.isArray(data) ? data.map(String) : []);
  } catch (_) { return new Set(); }
}
function mergeFamilyShoppingSnapshot(code, local, remote) {
  const priorIds = knownFamilyShoppingIds(code);
  const remoteRows = shoppingRows(remote);
  const remoteIds = new Set(remoteRows.map(row => String(row.id)));
  const localOnly = shoppingRows(local).filter(row =>
    !priorIds.has(String(row.id)) && !remoteIds.has(String(row.id)));
  localStorage.setItem('remoteShoppingIds:' + code, JSON.stringify([...remoteIds]));
  return shoppingRows(applyFamilyShoppingChanges([...localOnly, ...remoteRows], familyShoppingJournal(code)));
}
function queueFamilyShoppingChanges(changes) {
  if (!familyCode) return Promise.resolve(true);
  if (changes.length) {
    const journal = familyShoppingJournal(familyCode);
    // Persist across a page reload or failed connection, not just an SDK queue in memory.
    const queued = changes.map(change => ({...change, token:generateShopId()}));
    localStorage.setItem(shoppingJournalKey(familyCode), JSON.stringify([...journal, ...queued]));
    familyWrites.set('shoppingItems', {state:'pending'});
    updateFamilyWriteStatus();
  }
  return flushFamilyShoppingChanges();
}
function flushFamilyShoppingChanges() {
  const code = familyCode, family = familyDbRef, namespace = storeNs;
  if (!code) return Promise.resolve(true);
  if (!family) return Promise.resolve(!familyShoppingJournal(code).length);
  const scope = namespace + ':' + code;
  const running = familyShoppingRuns.get(scope);
  if (running) {
    familyWrites.set('shoppingItems', {state:'pending'});
    updateFamilyWriteStatus();
    return running;
  }
  if (!familyShoppingJournal(code).length) return Promise.resolve(true);
  const isActive = () => familyCode === code && storeNs === namespace;
  const setState = state => {
    if (isActive()) {
      familyWrites.set('shoppingItems', {state});
      updateFamilyWriteStatus();
    }
  };
  const task = Promise.resolve().then(async () => {
    setState('pending');
    const list = family.child('shoppingItems');
    // Warm the cache for legacy sparse arrays; Firebase retries against newer server snapshots.
    await list.once('value');
    while (isActive()) {
      const changes = familyShoppingJournal(code);
      if (!changes.length) { setState('shared'); return true; }
      const beforeTransaction = latestFamilyShoppingSnapshot;
      const result = await list.transaction(data =>
        isActive() ? applyFamilyShoppingChanges(data, changes) : undefined, undefined, false);
      if (!isActive()) return false;
      if (!result.committed) { setState('error'); return false; }
      const tokenSet = new Set(changes.map(change => change.token));
      const remaining = familyShoppingJournal(code).filter(change => !tokenSet.has(change.token));
      localStorage.setItem(shoppingJournalKey(code), JSON.stringify(remaining));
      // Drop locally pending overlays now acknowledged by the server, including updates to removed rows.
      const current = JSON.parse(localStorage.getItem('shoppingItems') || '[]');
      // A newer change may already have arrived via the live listener.
      const remote = latestFamilyShoppingSnapshot?.scope === scope && latestFamilyShoppingSnapshot !== beforeTransaction
        ? latestFamilyShoppingSnapshot.data : result.snapshot.val();
      const merged = mergeFamilyShoppingSnapshot(code, current, remote);
      localStorage.setItem('shoppingItems', JSON.stringify(merged));
      reloadFromLocalStorage('shoppingItems', merged);
    }
    return false;
  }).catch(() => { setState('error'); return false; }).finally(() => familyShoppingRuns.delete(scope));
  familyShoppingRuns.set(scope, task);
  return task;
}

function pushToFirebase(path, localKey) {
  if (['shoppingItems', 'tasks','mealPlan','mealPlanKids','childAge'].includes(path) || ['shoppingItems', 'tasks','mealPlan','mealPlanKids','childAge'].includes(localKey)) return;
  if (!familyDbRef) { console.log('Firebase push SKIP: no familyDbRef'); return; }
  try {
    var data = null;
    if (localKey === 'recipes') data = recipes;
    else if (localKey === 'planType') data = planType;
    else { data = JSON.parse(localStorage.getItem(localKey) || 'null'); }
    if (data !== null) {
      const ref = familyDbRef;
      const write = { state: 'pending' };
      familyWrites.set(path, write);
      updateFamilyWriteStatus();
      const finish = error => {
        if (familyDbRef !== ref || familyWrites.get(path) !== write) return;
        write.state = error ? 'error' : 'shared';
        updateFamilyWriteStatus();
      };
      try { ref.child(path).set(data, finish); } catch (error) { finish(error); }
    }
  } catch(e) { console.error('Firebase push EXCEPTION:', localKey, e.message); }
}

function getDeviceId() {
  let id = localStorage.getItem('deviceId');
  if (!id) { id = 'dev_' + Math.random().toString(36).slice(2,10); localStorage.setItem('deviceId', id); }
  return id;
}

// Network and sync state
var _isOnline = navigator.onLine !== false;
var _isSyncing = false;
var _justConnected = false;

function updateSyncIndicator() {
  var el = document.getElementById('sync-indicator');
  if (!el) return;
  el.classList.remove('syncing', 'offline', 'connected', 'error', 'sync-just-connected');
  
  if (_isSyncing) {
    el.textContent = '🔄';
    el.title = t('Synchronizujem…', 'Synchronizing…');
    el.setAttribute('aria-label', el.title);
    el.classList.add('syncing');
    return;
  }
  
  if (!_isOnline) {
    el.textContent = '📵';
    el.title = t('Offline. Zmeny sa uložia lokálne.', 'Offline. Changes are saved on this device.');
    el.setAttribute('aria-label', el.title);
    el.classList.add('offline');
    return;
  }
  
  if (!familyCode) {
    el.textContent = '⚪';
    el.title = t('uiFamilyNotConnected');
    el.setAttribute('aria-label', el.title);
    return;
  }
  
  if (firebaseReady && familyDbRef && !familyPullFailed) {
    el.textContent = '🟢';
    el.title = familyWriteStatus();
    el.setAttribute('aria-label', familyWriteStatus());
    el.classList.add('connected');
    if (_justConnected) {
      el.classList.add('sync-just-connected');
      setTimeout(function() { _justConnected = false; updateSyncIndicator(); }, 1000);
    }
  } else {
    el.textContent = '🔴';
    el.title = familyWriteStatus();
    el.setAttribute('aria-label', el.title);
    el.classList.add('error');
  }
}

function setSyncing(syncing) {
  _isSyncing = syncing;
  updateSyncIndicator();
}

// Online/offline listeners
window.addEventListener('online', function() {
  _isOnline = true;
  updateSyncIndicator();
  ensureStrictRecipeLocale(lang);
  var bar = document.getElementById('network-status');
  if (bar) {
    bar.className = 'online show';
    bar.textContent = t('🔗 Späť online — synchronizujem...', '🔗 Back online — syncing...');
    setTimeout(function() { bar.classList.remove('show'); }, 2000);
  }
  // Reconnect to Firebase
  if (familyCode && firebaseReady) {
    const code = familyCode, scope = storeNs, epoch = familySessionEpoch;
    _isSyncing = true;
    updateSyncIndicator();
    setTimeout(function() {
      if (familyCode !== code || storeNs !== scope || familySessionEpoch !== epoch) return;
      connectToFamily(code);
      void flushFamilyShoppingChanges();
      void flushFamilyTaskChanges();
      flushFamilyPlans();
      autoPullFromFirebase();
      const currentEpoch = familySessionEpoch;
      setTimeout(function() {
        if (familySessionEpoch !== currentEpoch) return;
        _isSyncing = false;
        updateSyncIndicator();
      }, 1500);
    }, 500);
  }
});

window.addEventListener('offline', function() {
  _isOnline = false;
  updateSyncIndicator();
  var bar = document.getElementById('network-status');
  if (bar) {
    bar.className = 'offline show';
    bar.textContent = t('📵 Offline — zmeny sa uložia lokálne', '📵 Offline — changes are saved on this device');
  }
});

function setDynamicGradient() {
  var h = new Date().getHours();
  document.body.classList.remove('gradient-morning', 'gradient-afternoon', 'gradient-evening', 'gradient-night');
  if (h >= 5 && h < 11) document.body.classList.add('gradient-morning');
  else if (h >= 11 && h < 17) document.body.classList.add('gradient-afternoon');
  else if (h >= 17 && h < 21) document.body.classList.add('gradient-evening');
  else document.body.classList.add('gradient-night');
}

function refreshActiveTab() {
  const tab = document.body.dataset.tab;
  setDynamicGradient();
  // Set season in real time
  updateSeason();
  if (tab === 'home') render();
  if (tab === 'shopping') renderShoppingList();
  if (tab === 'planner') renderPlanner();
  if (tab === 'tasks') renderTasks();
  if (tab === 'dashboard') { renderDashboard(); }
  // Always update task widget on dashboard
  try { renderTaskWidget(); } catch(e) {}
}

// =================== AUTO DARK MODE ===================
// Dark mode is always on — system preference not needed

// =================== SEASON UPDATE IN REAL TIME ===================
function updateSeason() {
  var seasons = ['zima','zima','jar','jar','jar','leto','leto','leto','leto','jesen','jesen','zima'];
  document.body.dataset.season = seasons[new Date().getMonth()];
}

function autoPullFromFirebase() {
  // Never apply a read that finishes after the account/family connection changes.
  if (!familyCode) return;
  const requestedFamily = familyDbRef;
  if (!requestedFamily) {
    familyPullFailed = true;
    updateFamilyWriteStatus();
    return;
  }
  requestedFamily.once('value', function(snap) {
    if (familyDbRef !== requestedFamily) return;
    familyPullFailed = false;
    updateFamilyWriteStatus();
    const val = snap.val();
    if (!val) return;
    // Merge recipes (preserve local recipes not in remote)
    if (val.recipes && Array.isArray(val.recipes)) {
      recipes = mergeRecipes(recipes, val.recipes);
    }
    // Task and plan listeners own their collections, including empty snapshots.
    if (val.planType && !planType) { planType = val.planType; }
    try { render(); } catch(e) {}
    try { renderPlanner(); } catch(e) {}
    try { renderShoppingList(); } catch(e) {}
    try { renderTasks(); } catch(e) {}
    try { renderDashboard(); } catch(e) {}
    try { renderTaskWidget(); } catch(e) {}
  }, function(error) {
    if (familyDbRef !== requestedFamily) return;
    familyPullFailed = true;
    updateFamilyWriteStatus();
    console.warn('Family sync read failed:', error?.code || 'unknown');
  });
}

// ======================== BACK BUTTON + HISTORY ========================
let _backPressTimer = 0;

function isAnyModalOpen() {
  return document.querySelector('.modal-overlay.active, #confirm-modal[open], #meal-slot-actions[open], #planner-picker.active, #login-overlay[style*="flex"], .sheet-overlay.active') !== null;
}

// =================== CUSTOM CONFIRM MODAL ===================
var _confirmCallback = null;
function decisionLabel(key) {
  const labels = {
    discard:['Zahodiť','Discard','Zahodit','Abandonner','Verwerfen','Odrzuć','Descartar'],
    restore:['Obnoviť','Restore','Obnovit','Restaurer','Wiederherstellen','Przywróć','Restaurar'],
    resume:['Pokračovať','Continue','Pokračovat','Continuer','Fortfahren','Kontynuuj','Continuar'],
    restart:['Od začiatku','Start over','Od začátku','Recommencer','Von vorn','Od początku','Desde el inicio'],
    update:['Aktualizovať','Update','Aktualizovat','Mettre à jour','Aktualisieren','Aktualizuj','Actualizar']
  };
  return labels[key][['sk','en','cs','fr','de','pl','es'].indexOf(lang)] || labels[key][1];
}
let cancelDecision = null;
function showConfirmModal(msg, icon, okLabel, callback, onCancel, cancelLabel) {
  const modal = document.getElementById('confirm-modal');
  if (!modal || modal.open) return;
  const danger = /🗑|🚪|discard/.test(icon);
  const [title,...lines] = (msg || t('uiAreYouSureYouWantToContinue')).split('\n');
  modal.classList.toggle('destructive', danger);
  document.getElementById('confirm-text').textContent = title;
  document.getElementById('confirm-details').textContent = lines.join('\n').trim();
  document.getElementById('confirm-icon').innerHTML = todayIcon(danger ? 'trash' :
    icon === '⚠️' ? 'warning' : icon === 'cart' ? 'cart' : icon === 'chef' ? 'chef' : 'info');
  document.getElementById('confirm-ok-btn').textContent = okLabel || 'OK';
  document.getElementById('confirm-cancel-btn').textContent = cancelLabel || t('uiCancel');
  _confirmCallback = callback;
  cancelDecision = onCancel;
  modal.oncancel = event => { event.preventDefault(); closeConfirmModal(); };
  modal.showModal();
  modal.scrollTop = 0;
}
function closeConfirmModal(accepted = false) {
  const modal = document.getElementById('confirm-modal');
  if (!modal?.open) return;
  const action = accepted === true ? _confirmCallback : accepted === 'secondary' ? cancelDecision : null;
  _confirmCallback = cancelDecision = null;
  modal.close();
  if (action) action();
}
function executeConfirm() { closeConfirmModal(true); }

function closeTopModal() {
  if (document.querySelector('#confirm-modal[open]')) { closeConfirmModal(); return true; }
  const mealActions = document.querySelector('dialog.entry-sheet[open]');
  if (mealActions) {
    mealActions.close();
    return true;
  }
  // Close any open modal/sheet/overlay
  const selectors = [
    '#detail-modal.active',                  // Recipe detail
    '#cooking-overlay.active',               // Cooking mode
    '#import-url-modal.active',              // Import URL
    '#form-modal.active',                    // Recipe form
    '#day-detail-modal.active',              // Planner day detail
    '#planner-picker.active',                // Recipe picker
    '#shop-sheet.active',                    // Shop sheet
    '#task-sheet.active',                    // Task sheet
    '#board-form-modal',                     // Board form
    '#login-overlay'                         // Login (check inline style)
  ];
  for (const sel of selectors) {
    const el = document.getElementById(sel.replace(/\.active/, '')) || document.querySelector(sel);
    if (el) {
      const active = el.classList.contains('active') || (el.id === 'login-overlay' && el.style.display === 'flex');
      if (active) {
        if (el.id === 'day-detail-modal') closeDayDetail();
        else if (typeof closeModal === 'function' && el.id.endsWith('-modal')) closeModal(el.id);
        else if (el.id === 'planner-picker') closePickerModal();
        else if (el.id === 'shop-sheet') closeShopSheet();
        else if (el.id === 'task-sheet') closeTaskSheet();
        else if (el.id === 'login-overlay') { el.style.display = 'none'; }
        else if (el.id === 'board-form-modal') el.remove();
        else el.classList.remove('active');
        return true; // Closed something
      }
    }
  }
  return false; // Nothing was open
}

window.addEventListener('popstate', function(e) {
  if (document.querySelector('#confirm-modal[open]')) {
    if (document.querySelector('#detail-modal.active, #cooking-mode.active')) {
      history.pushState({modal:'detail', id:viewingId, meal:shoppingMeal, fromTab:true}, '', '#recipe-' + viewingId);
    } else {
      const tab = document.body.dataset.tab;
      history.pushState({tab}, '', '#tab-' + tab);
    }
    closeConfirmModal();
    return;
  }
  // Back first dismisses the active layer. Restore its parent history entry
  // before asking about drafts or timers so cancelling leaves the URL intact.
  if (document.getElementById('cooking-mode')?.classList.contains('active')) {
    history.pushState({modal:'detail', id:viewingId, meal:shoppingMeal, fromTab:true}, '', '#recipe-' + viewingId);
    closeCookingMode();
    return;
  }
  if (document.querySelector('#form-modal.active, #import-url-modal.active')) {
    const currentTab = document.body.dataset.tab;
    history.pushState({tab:currentTab}, '', '#tab-' + currentTab);
    closeTopModal();
    return;
  }
  if (e.state?.entryGuard) {
    const tab = e.state.tab;
    if (closeTopModal() || Date.now() - _backPressTimer >= 2000) {
      _backPressTimer = Date.now();
      history.pushState({ tab }, '', '#tab-' + tab);
      switchTab(tab, 'replace');
      showToast(t('Stlač ešte raz', 'Press again'), 'info');
    } else {
      history.back();
    }
    return;
  }
  const tab = location.hash.slice(5);
  if (location.hash.startsWith('#tab-') && resolveInitialTab(location.hash, '', null) === tab) {
    closeTopModal();
    switchTab(tab, 'replace');
    return;
  }
  if (e.state?.modal === 'detail') {
    viewRecipe(e.state.id, true, e.state.meal || null);
    return;
  }
  if (closeTopModal()) return;
  switchTab('dashboard', 'replace');
});

// Global error handler
window.addEventListener('error', function(evt) {
  var el = document.getElementById('boot-status');
  if (el) { el.style.display = 'block'; el.style.background = 'rgba(200,0,0,.92)'; el.textContent = '❌ CHYBA: ' + (evt.message || evt.error || ''); }
});

