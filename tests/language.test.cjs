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

test('English and Slovak AI plans both map morning and afternoon snacks correctly', () => {
  const js = source('js/push.js');
  const parse = vm.runInNewContext(js.slice(js.indexOf('function parseAIPlanText('), js.indexOf('function parseAndFillAIPlan(')) + '\nparseAIPlanText;');
  const en = parse('Monday:\nBreakfast: Toast with afternoon snack ideas\nMorning snack: Apple\nLunch: Soup\nAfternoon snack: Yogurt\nDinner: Rice');
  assert.equal(en.pondelok.raňajky.text, 'Toast with afternoon snack ideas');
  assert.equal(en.pondelok.desiata.text, 'Apple');
  assert.equal(en.pondelok.olovrant.text, 'Yogurt');
  assert.equal(en.pondelok.večera.text, 'Rice');
  const sk = parse('Štvrtok:\nRaňajky: Chlieb\nDesiata: Banán\nObed: Polievka\nOlovrant: Jogurt\nVečera: Ryža');
  assert.equal(sk.štvrtok.desiata.text, 'Banán');
  assert.equal(sk.štvrtok.olovrant.text, 'Jogurt');
  assert.equal(sk.štvrtok.večera.text, 'Ryža');
});

test('offline cache includes the exact JS asset requested by the app shell', () => {
  const bundle = source('index.html').match(/<script src="(dist\/app\.min\.js\?v=\d+)"/)?.[1];
  assert.ok(bundle);
  assert.ok(source('sw.js').includes("'" + bundle + "'"), bundle);
});
