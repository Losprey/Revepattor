// Mealnest — App initialization + routing
// ==========================================

// ======================== INIT ========================
(function showBootInfo() {
  var el = document.getElementById('boot-status');
  if (!el) return;
  el.style.display = 'none';
  try {
    var r = JSON.parse(localStorage.getItem('recipes')||'null');
    var rc = (r && Array.isArray(r) && r.length) ? r.length : 0;
    var fc = localStorage.getItem('familyCode') || '';
    el.textContent = '⚡ ' + rc + ' receptov | ' + (fc?'rodina: '+fc:'bez rodiny');
  } catch(e) {
    el.textContent = '';
  }
})();

document.getElementById('recipe-grid').addEventListener('click', function(e) {
  const card = e.target.closest('.recipe-card');
  if (card) {
    const id = parseInt(card.dataset.id);
    if (!isNaN(id)) viewRecipe(id);
  }
});
const sharedRecipeStorageKey = 'pendingSharedRecipe';
let pendingSharedRecipe = null;

function getSharedRecipeUrl(params) {
  for (const field of ['shared_url', 'shared_text', 'shared_title']) {
    const value = params.get(field) || '';
    const candidate = value.trim().match(/^https?:\/\/\S+$/i)?.[0] ||
      value.match(/https?:\/\/[^\s<>"']+/i)?.[0]?.replace(/[.,;!?]+$/, '');
    if (!candidate || candidate.length > 4096) continue;
    try {
      const url = new URL(candidate);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) continue;
      if (url.origin === location.origin || /^(?:localhost|127\.|\[::1\])/i.test(url.hostname)) continue;
      return url.href;
    } catch (error) {}
  }
  return '';
}

function captureSharedRecipe() {
  const locationUrl = new URL(location.href);
  const shareFields = ['shared_url', 'shared_text', 'shared_title'];
  if (!shareFields.some(field => locationUrl.searchParams.has(field))) {
    try { pendingSharedRecipe = JSON.parse(sessionStorage.getItem(sharedRecipeStorageKey) || 'null'); } catch (error) {}
    return;
  }

  pendingSharedRecipe = { url: getSharedRecipeUrl(locationUrl.searchParams) };
  try { sessionStorage.setItem(sharedRecipeStorageKey, JSON.stringify(pendingSharedRecipe)); } catch (error) {}
  for (const key of shareFields) locationUrl.searchParams.delete(key);
  history.replaceState(history.state, '', locationUrl);
}

function openPendingSharedRecipe() {
  if (!pendingSharedRecipe) return;
  if (authLoading && typeof firebase !== 'undefined') return;
  if (document.getElementById('login-overlay').style.display === 'flex' ||
      document.getElementById('onboarding-overlay')) return;

  const { url } = pendingSharedRecipe;
  pendingSharedRecipe = null;
  try { sessionStorage.removeItem(sharedRecipeStorageKey); } catch (error) {}
  if (!url) {
    showToast(t('V zdieľaní sa nenašiel odkaz na recept.', 'No recipe link was found in the share.'), 'warning');
    return;
  }

  switchTab('home');
  showImportUrlModal(false);
  document.getElementById('import-url-input').value = url;
  validateImportUrl();
  importFromUrl();
}

captureSharedRecipe();
try { applyLang(); } catch(e) {}
try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch(e) {}
function resolveInitialTab(hash, search, savedTab) {
  const validTabs = new Set(['dashboard', 'planner', 'home', 'shopping', 'tasks', 'board', 'family']);
  const hashTab = (hash || '').replace(/^#(?:tab-)?/, '');
  const shortcutTab = new URLSearchParams(search).get('tab');
  return [hashTab, shortcutTab, savedTab].find(tab => validTabs.has(tab)) || 'dashboard';
}

const initialTab = resolveInitialTab(location.hash, location.search, localStorage.getItem('lastTab'));
document.body.dataset.tab = initialTab;
if (history.length <= 1) {
  history.replaceState({ entryGuard: true, tab: initialTab }, '', '#tab-' + initialTab);
  history.pushState({ tab: initialTab }, '', '#tab-' + initialTab);
}
switchTab(initialTab, 'replace');
render();
showTipOfDay();
setTimeout(openPendingSharedRecipe, 350);

// The sign-in card can appear after the planner has already received focus.
document.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const login = document.getElementById('login-overlay');
  if (!login?.getClientRects().length || document.querySelector('dialog[open], #onboarding-overlay')) return;
  const buttons = [...login.querySelectorAll('button:enabled')].filter(el => el.getClientRects().length);
  if (!buttons.length) return;
  const index = buttons.indexOf(document.activeElement);
  event.preventDefault();
  const next = index < 0 ? (event.shiftKey ? buttons.length - 1 : 0)
    : (index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
  buttons[next].focus();
});

// Reserve only the height the in-flow notices actually use. The week stays scrollable on short screens.
if (typeof ResizeObserver === 'function') {
  const weekGrid = document.getElementById('planner-week-grid');
  if (weekGrid) {
    const fitWeek = () => {
      if (!weekGrid.getClientRects().length) return;
      const start = weekGrid.getBoundingClientRect().top + window.scrollY;
      weekGrid.style.setProperty('--plan-grid-start', Math.ceil(start + 2) + 'px');
    };
    const observer = new ResizeObserver(fitWeek);
    document.querySelectorAll('#sw-update-slot, #planner-guidance, .weekly-brand, .weekly-controls, #network-status, .app-family-write-status')
      .forEach(el => observer.observe(el));
    window.addEventListener('resize', fitWeek);
  }
}

// Register service worker for PWA — user-controlled update handoff
let _refreshingForUpdate = false;

function showServiceWorkerUpdateBanner(worker) {
  if (!worker) return;
  const slot = document.getElementById('sw-update-slot');
  if (!slot) return;
  const banner = document.createElement('div');
  banner.id = 'sw-update-banner';
  banner.className = 'sw-update-banner';
  const notice = document.createElement('strong');
  notice.className = 'sw-update-copy';
  notice.setAttribute('role','status');
  notice.textContent = t('Nová verzia je pripravená','New version is ready');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'sw-update-btn';
  btn.textContent = t('Aktualizovať','Update');
  banner.append(notice, btn);
  slot.replaceChildren(banner);
  btn.addEventListener('click', () => {
    btn.disabled = true;
    btn.textContent = t('Aktualizujem…','Updating…');
    worker.postMessage({ type: 'SKIP_WAITING' });
    worker.postMessage('skipWaiting');
  });
}

if ('serviceWorker' in navigator) {
  // First install claims this page too. Reload only when replacing an existing worker.
  let hadServiceWorkerController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    syncPushDisplayLocale();
    if (!hadServiceWorkerController) {
      hadServiceWorkerController = true;
      return;
    }
    if (_refreshingForUpdate) return;
    _refreshingForUpdate = true;
    window.location.reload();
  });

  navigator.serviceWorker.register('sw.js?v=' + APP_VERSION).then(reg => {
    if (reg.waiting && navigator.serviceWorker.controller) showServiceWorkerUpdateBanner(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const newSW = reg.installing;
      if (newSW) newSW.addEventListener('statechange', () => {
        if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
          showServiceWorkerUpdateBanner(newSW);
        }
      });
    });
  }).catch(() => {});
}
