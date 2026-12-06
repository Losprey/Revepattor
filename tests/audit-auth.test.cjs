const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('js/core.js', 'utf8').split('// Wait for Firebase SDK')[0];
const account = { uid: 'alpha', email: 'alpha@example.invalid' };
const other = { uid: 'other', email: 'other@example.invalid' };
const savedGuest = {
  authGuest: '1',
  guest_recipes: '[{"id":321,"name":"Guest-only"}]',
  guest_mealPlanKids: '{"2026-12-07":{"monday":{"lunch":"Guest-only"}}}',
  guest_tasks: '[{"id":"task","title":"Guest task"}]',
  guest_cookingHistory: '[{"recipeId":321}]',
  guest_unrelated: 'must not copy',
};
const tick = () => new Promise(resolve => setImmediate(resolve));

function harness(seed = {}, session = {}) {
  class Storage {
    constructor(items) { this.data = new Map(Object.entries(items)); }
    getItem(k) { return this.data.get(k) ?? null; }
    setItem(k, v) { this.data.set(k, String(v)); }
    removeItem(k) { this.data.delete(k); }
  }
  const browser = new Storage({ ...savedGuest, ...seed });
  const redirects = new Storage(session);
  const values = redirects.data;
  const prompts = [], toasts = [];
  let activeAuth, popupAccept, popupReject, redirected, reloads = 0;
  let redirectResult = null;
  let modalExists = true;
  const auth = {
    currentUser: null, onAuthStateChanged: cb => { activeAuth = cb; },
    signInWithPopup: () => new Promise((ok, err) => { popupAccept = ok; popupReject = err; }),
    signInWithRedirect: () => { redirected = true; return Promise.resolve(); },
    getRedirectResult: () => Promise.resolve({user: redirectResult}),
  };
  const makeAuth = () => auth;
  makeAuth.GoogleAuthProvider = function() {};
  const c = vm.createContext({
    Storage, localStorage: browser, sessionStorage: redirects, window: {},
    firebaseReady: true, firebase: { auth: makeAuth }, activeAuth,
    recipes: [], mealPlan: {}, mealPlanKids: {}, tasks: [], planType: '', cookingHistory: [],
    lang: 'en', document: { getElementById: id => id === 'confirm-modal' && !modalExists ? null : {style:{}} },
    correctCatalogWording: x => x, loadShopItems() {}, loadDefaultRecipes() {},
    bundledRecipes: async () => [{ id: 1, name: 'Built in' }],
    renderDashboard() {}, refreshActiveTab() {}, renderTaskWidget() {}, initNotifications() {}, openPendingSharedRecipe() {},
    structuredClone, location: {reload: () => reloads++},
    showConfirmModal: (...args) => prompts.push(args), showToast: (...args) => toasts.push(args),
    t: (_, english) => english, localizedPhrase: (_, english) => english, console: {error() {}},
  });
  vm.runInContext(source, c);
  return {
    browser, values, prompts, toasts, c,
    init: () => vm.runInContext('initFirebaseAuth()', c),
    authState: user => { auth.currentUser = user; activeAuth(user); },
    popup: () => vm.runInContext('signInWithGoogle()', c),
    acceptPopup: user => popupAccept({ user }),
    rejectPopup: code => popupReject({ code }),
    result: user => { redirectResult = user; },
    absentModal: () => { modalExists = false; },
    reloads: () => reloads,
    redirected: () => redirected,
    confirm: () => prompts.at(-1)?.[3](),
    assertTargetEmpty: uid => assert.equal([...browser.data.keys()].some(k => k.startsWith('user_' + uid + '_')), false),
  };
}

test('no account-selection flow or obsolete flag can silently copy data', async () => {
  const x = harness({authMigrateFromGuest: '1'});
  x.init(); x.authState(account); await tick();
  x.assertTargetEmpty(account.uid);
  assert.equal(x.prompts.length, 0);
  assert.equal(x.browser.data.has('authMigrateFromGuest'), false);
  assert.equal(x.c.recipes[0].name, 'Built in');
});

test('closing the transfer offer leaves selected account and original guest data separate', async () => {
  const x = harness(); x.init(); x.authState(null);
  const popup = x.popup();
  x.authState(account); x.acceptPopup(account); await popup;
  assert.equal(x.prompts.length, 1);
  assert.match(x.prompts[0][0], /alpha@example.invalid/);
  x.assertTargetEmpty(account.uid);
  x.authState(other);
  x.confirm(); // even a delayed click after switching identity must do nothing
  x.assertTargetEmpty(account.uid);
  x.assertTargetEmpty(other.uid);
  assert.equal(x.browser.data.get('guest_recipes'), savedGuest.guest_recipes);
  assert.equal(x.reloads(), 0);
});

test('affirmative consent copies only known keys into the confirmed UID, retaining originals', async () => {
  const x = harness(); x.init(); x.authState(null);
  const popup = x.popup();
  x.acceptPopup(account); await popup; // popup can resolve before onAuthStateChanged
  assert.equal(x.prompts.length, 0);
  x.authState(account);
  x.assertTargetEmpty(account.uid);
  x.confirm();
  for (const key of ['recipes','mealPlanKids','tasks','cookingHistory']) {
    assert.equal(x.browser.data.get('user_alpha_' + key), savedGuest['guest_' + key]);
    assert.equal(x.browser.data.get('guest_' + key), savedGuest['guest_' + key]);
  }
  assert.equal(x.browser.data.has('user_alpha_unrelated'), false);
  assert.equal(x.reloads(), 1);
});

test('an existing/written-while-confirming account key blocks copying the entire related group', async () => {
  const x = harness({user_alpha_tasks: '[{"id":"keep"}]'});
  x.init(); x.authState(null); const popup = x.popup();
  x.authState(account); x.acceptPopup(account); await popup;
  assert.equal(x.prompts.length, 0);
  assert.match(x.toasts[0][0], /Nothing was overwritten/);
  assert.equal(x.browser.data.get('user_alpha_tasks'), '[{"id":"keep"}]');
  assert.equal(x.browser.data.has('user_alpha_recipes'), false);

  const y = harness(); y.init(); y.authState(null); const pending = y.popup();
  y.authState(account); y.acceptPopup(account); await pending;
  y.browser.data.set('user_alpha_tasks', '[{"id":"new"}]');
  y.confirm();
  assert.equal(y.browser.data.get('user_alpha_tasks'), '[{"id":"new"}]');
  assert.equal(y.browser.data.has('user_alpha_recipes'), false);
});

test('failed popup, absent confirmation markup and mere redirect intent never copy', async () => {
  const x = harness(); x.init(); x.authState(null); const popup = x.popup();
  x.rejectPopup('auth/popup-closed-by-user'); await popup;
  assert.equal(x.prompts.length, 0); x.assertTargetEmpty(account.uid);

  const y = harness(); y.init(); y.authState(null); y.absentModal(); const second = y.popup();
  y.authState(account); y.acceptPopup(account); await second;
  assert.equal(y.prompts.length, 0); y.assertTargetEmpty(account.uid);

  const z = harness(); z.init(); z.authState(null); const third = z.popup();
  z.rejectPopup('auth/popup-blocked'); await third;
  assert.equal(z.redirected(), true);
  assert.ok(Number(z.values.get('mealnest:guest-transfer-offer-until')) > Date.now());
  assert.equal(z.prompts.length, 0); z.assertTargetEmpty(account.uid);
});

test('redirect needs the selected result and a fresh same-tab intent, then still needs consent', async () => {
  const session = { 'mealnest:guest-transfer-offer-until': String(Date.now() + 60000) };
  const x = harness({}, session);
  x.result(account); x.init(); x.authState(account); await tick();
  x.assertTargetEmpty(account.uid);
  assert.equal(x.prompts.length, 1);
  x.confirm();
  assert.equal(x.browser.data.get('user_alpha_tasks'), savedGuest.guest_tasks);

  const y = harness({}, session);
  y.result(null); y.init(); y.authState(account); await tick();
  assert.equal(y.prompts.length, 0);
  y.assertTargetEmpty(account.uid);
});
