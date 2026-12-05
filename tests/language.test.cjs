const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

test('HTML localization keys exist in both languages and cover the five bottom tabs', () => {
  const local = vm.runInNewContext(source('js/i18n.js') + '\nLANG;');
  const html = source('index.html');
  for (const [, key] of html.matchAll(/data-lang(?:-title|-aria-label|-placeholder)?="([^"]+)"/g)) {
    assert.equal(typeof local.en[key], 'string', 'English: ' + key);
    assert.equal(typeof local.sk[key], 'string', 'Slovak: ' + key);
  }
  const keys = [...html.matchAll(/class="nav-label" data-lang="([^"]+)"/g)].map(([, key]) => key);
  assert.deepEqual(keys.map(key => local.en[key]), ['Home', 'Plan', 'Tasks', 'Shopping', 'Recipes']);
  assert.deepEqual(keys.map(key => local.sk[key]), ['Domov', 'Plán', 'Úlohy', 'Nákup', 'Recepty']);
});

test('generative AI controls and requests are absent while core features remain', () => {
  const sources = ['index.html', 'js/push.js', 'js/ai.js', 'js/ui.js', 'js/core.js', 'js/dashboard.js', 'js/planner.js', 'js/onboarding.js'];
  for (const name of sources) {
    assert.doesNotMatch(source(name), /DeepSeek|AI_PROXY_URL|aiGenerateFullWeek|aiGenerateShoppingList|aiDailyTip|aiEstimateNutrition|aiIngredientSuggest|AI weekly planner|recipe-ai-tools|data-action="ai"/i, name);
  }
  assert.match(source('js/push.js'), /function registerPushSubscription/);
  assert.match(source('js/ai.js'), /function getRecipeImageSource/);
  assert.match(source('index.html'), /Import URL|showImportUrlModal/);
});

test('offline cache includes the exact JS asset requested by the app shell', () => {
  const bundle = source('index.html').match(/<script src="(dist\/app\.min\.js\?v=\d+)"/)?.[1];
  assert.ok(bundle);
  assert.ok(source('sw.js').includes("'" + bundle + "'"), bundle);
});

test('startup registers the service worker without relying on removed features', async () => {
  const calls = [];
  const registration = { addEventListener() {} };
  const ctx = vm.createContext({ navigator:{serviceWorker:{
    addEventListener(){}, register(url){calls.push(url);return Promise.resolve(registration);}
  }}});
  const version = source('js/core.js').match(/^const APP_VERSION = '[^']+';/m)?.[0];
  const boot = source('js/init.js').slice(source('js/init.js').indexOf("// Register service worker for PWA"));
  assert.ok(version);
  assert.doesNotThrow(() => vm.runInContext(version+'\n'+boot,ctx));
  await Promise.resolve();
  assert.deepEqual(calls, ['sw.js?v=' + vm.runInContext('APP_VERSION', ctx)]);
});

test('push configuration lives with push code, not in removed AI code', () => {
  const push = source('js/push.js');
  assert.match(push,/^const VAPID_PUBLIC_KEY = '[A-Za-z0-9_-]+';/m);
  assert.match(push,/^const PUSH_PROXY_URL = 'https:\/\/[^']+';/m);
  assert.match(push,/PUSH_PROXY_URL \+ '\/api\/notify'/);
});
