const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function load(file, name, context) {
  const source = read(file);
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1);
  const firstLine = source.slice(start, source.indexOf('\n', start));
  const body = firstLine.endsWith('}') ? firstLine : source.slice(start, source.indexOf('\n}', start) + 2);
  return vm.runInNewContext('(' + body + ')', context);
}

test('online and offline use the same release assets and local typefaces', () => {
  const shell = read('index.html');
  const worker = read('sw.js');
  const assets = [...shell.matchAll(/(?:href|src)="(dist\/[^"]+)"/g)].map(m => m[1]);
  assert.equal(assets.length, 2);
  for (const asset of assets) assert.ok(worker.includes("'" + asset + "'"), asset);
  const bundle = read('dist/styles.min.css');
  const fonts = [...read('css/fonts.css').matchAll(/url\(\.\.\/(assets\/fonts\/[^)]+)\)/g)].map(m => m[1]);
  assert.equal(new Set(fonts).size, 6);
  for (const font of fonts) {
    assert.ok(bundle.includes('../' + font), font);
    assert.ok(worker.includes("'" + font + "'"), font);
    assert.equal(fs.readFileSync(path.join(root, font)).toString('ascii', 0, 4), 'wOF2');
  }
  for (const file of ['css/fonts.css', 'css/privacy.css', 'js/privacy-theme.js']) {
    assert.ok(worker.includes("'" + file + "'"), file);
  }
  for (const family of ['dm-sans', 'source-serif-4']) {
    assert.match(read('assets/fonts/' + family + '-LICENSE.txt'), /SIL OPEN FONT LICENSE/i);
  }
});

test('theme changes adapt the active swatch without overwriting the selected color', () => {
  const styles = new Map(), storage = new Map();
  let theme = 'dark';
  const apply = load('js/recipes.js', 'applyAccentColor', {
    localStorage: {getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v)},
    document: {documentElement: {style: {setProperty: (k,v) => styles.set(k,v), removeProperty: k => styles.delete(k)}}},
    getResolvedTheme: () => theme
  });
  const color = '#3B82F6';
  apply(color);
  const dark = styles.get('--primary');
  theme = 'light';
  apply(storage.get('accent'));
  assert.notEqual(dark, styles.get('--primary'));
  assert.equal(storage.get('accent'), color);
  assert.equal(styles.get('--primary-rgb'), styles.get('--primary').slice(1).match(/../g).map(n => parseInt(n, 16)).join(', '));
  apply('#d9ff63');
  assert.equal(styles.size, 0);
});

test('opening a repeated dish uses the tapped day, group and meal and keeps unlinked entries editable', () => {
  const week = '2026-12-14';
  const plan = {monday: {obed: 8}, friday: {večera: 8, obed: 'own meal'}};
  const calls = [];
  const selected = new Set();
  const open = load('js/planner.js', 'openPlannedRecipe', {
    planType: 'kids',
    getWeekPlan: key => { assert.equal(key, week); return plan; },
    getSlotRecipe: slot => slot === 8 ? {id:8} : null,
    recipeLocaleReady: () => true,
    document: {querySelectorAll: () => []},
    viewRecipe: (id, edit, context) => calls.push([id, edit, ...context]),
    openMealSlotActions: (...args) => calls.push(args)
  });
  open({classList: selected, dataset: {week, day:'friday', meal:'večera'}});
  assert.ok(selected.has('selected'));
  open({dataset: {week, day:'friday', meal:'obed'}});
  assert.deepEqual(calls, [[8, false, 'kids', week, 'friday', 'večera'], ['friday', 'obed', week]]);
});

test('ingredient markup keeps quantities together and escapes user-entered names', () => {
  const esc = load('js/nutrition.js', 'esc', {});
  const friendlyQuantity = load('js/recipes.js','friendlyQuantity',{});
  const format = load('js/recipes.js', 'ingredientLine', {esc, friendlyQuantity});
  assert.equal(format('1,25 čili paprička'), '1¼ čili paprička');
  assert.equal(format('0.75 onion'), '¾ onion');
  assert.equal(format('1.5 to 2 onions'), '1.5 to 2 onions');
  assert.equal(format('200g špagiet'), '<b>200 g</b> špagiet');
  assert.equal(format('1,5 l vody'), '<b>1,5 l</b> vody');
  assert.equal(format('2–3 ks <img>'), '<b>2–3 ks</b> &lt;img&gt;');
  assert.equal(format('pepper & salt'), 'pepper &amp; salt');
});
