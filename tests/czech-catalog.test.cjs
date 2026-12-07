const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const recipe = require('../recipes-default.json').find(row => row.id === 77);
const translation = require('../locales/cs/recipes.json')[77];

test('Czech defines all keyed labels and proper cooking and navigation text', () => {
  const languages = vm.runInNewContext(fs.readFileSync(require.resolve('../js/i18n.js'), 'utf8') + '; LANG');
  assert.deepEqual(Object.keys(languages.cs).sort(), Object.keys(languages.en).sort());
  assert.equal(languages.cs.uiCloseCookingMode, 'Zavřít režim vaření');
  assert.equal(languages.cs.uiTasks, 'Úkoly');
});

test('Czech catalog displays translated fields without replacing personal edits', () => {
  const data = fs.readFileSync(require.resolve('../js/data.js'), 'utf8');
  const box = vm.createContext({ recipe, translation, lang: 'cs' });
  vm.runInContext(data.slice(data.indexOf('const recipeCatalogs'), data.indexOf('async function loadDefaultRecipes')) +
    '; recipeCatalogs.set("cs", new Map([[77, { original: recipe, translation }]]))', box);
  assert.equal(box.localizedRecipeField(recipe, 'name'), 'Tvarohová pomazánka');
  assert.equal(box.localizedRecipeField(recipe, 'name', 'fr'), recipe.name);
  assert.equal(box.localizedRecipeField({ ...recipe, name: 'Moja pomazánka' }, 'name'), 'Moja pomazánka');
  assert.equal(box.localizedRecipeField({ ...recipe, source: 'https://example.org' }, 'name'), recipe.name);
});

test('Strict recipe locale rejects missing and structurally incomplete catalog entries', () => {
  const data = fs.readFileSync(require.resolve('../js/data.js'), 'utf8');
  const box = vm.createContext({ recipe, translation });
  vm.runInContext(data.slice(data.indexOf('const recipeCatalogs'), data.indexOf('async function loadDefaultRecipes')), box);
  assert.equal(box.hasCompleteRecipeCatalog([recipe], {}), false);
  assert.equal(box.hasCompleteRecipeCatalog([recipe], {77: {...translation, steps: []}}), false);
  assert.equal(box.hasCompleteRecipeCatalog([recipe], {77: translation}), true);
});

test('Failed catalog stays non-modal, leaves navigation usable and offers in-language retry', async () => {
  const data = fs.readFileSync(require.resolve('../js/data.js'), 'utf8');
  const panel = {hidden:true};
  const status = {}, retry = {focus(){}};
  const catalogs = new Map(), pending = [];
  let renders = 0;
  const box = vm.createContext({
    lang:'cs', storeNs:'guest_', loadDefaultRecipes:async()=>{}, strictRecipeLocaleCopy:{ cs:{loading:'Načítám', failed:'Nepodařilo se načíst', retry:'Zkusit znovu'} },
    recipeCatalogs:catalogs,
    loadRecipeCatalog:() => new Promise((resolve,reject) => pending.push({resolve,reject})),
    refreshActiveTab:() => renders++,
    showTipOfDay(){},
    document:{body:{dataset:{}},getElementById(id){return {
      'locale-catalog-dialog':panel, 'locale-catalog-status':status, 'locale-catalog-retry':retry
    }[id]}}
  });
  vm.runInContext(data.slice(data.indexOf('function setRecipeCatalogNotice'), data.indexOf('function applyLang()')), box);
  box.ensureStrictRecipeLocale('cs');
  assert.equal(panel.hidden,false);
  assert.equal(status.textContent,'Načítám');
  assert.equal(retry.hidden,true);
  pending.shift().reject(new Error('offline'));
  await new Promise(setImmediate);
  assert.equal(panel.hidden,false);
  assert.equal(status.textContent,'Nepodařilo se načíst');
  assert.equal(retry.textContent,'Zkusit znovu');
  assert.equal(retry.hidden,false);
  assert.equal(renders,1);
  retry.onclick();
  catalogs.set('cs', new Map());
  pending.shift().resolve();
  await new Promise(setImmediate);
  assert.equal(renders,2);
  assert.equal(panel.hidden,true);
});

test('Saving a Czech recipe edit does not write unchanged translations over originals', () => {
  const values = {'r-name':translation.name, 'r-ingredients':translation.ingredients.join('\n'),
    'r-steps':'Nový vlastní krok', 'r-tags':translation.tags.join(', ')};
  const source = fs.readFileSync(require.resolve('../js/recipes.js'), 'utf8');
  const box = vm.createContext({document:{getElementById:id=>({value:values[id]})}});
  vm.runInContext(source.slice(source.indexOf('const formRecipeFields ='),source.indexOf('function openFormModal')),box);
  const fields = box.preserveUnchangedRecipeFields(recipe,{name:translation.name,ingredients:translation.ingredients,
    tags:translation.tags, steps:['Nový vlastní krok']},{id:recipe.id,inputs:{name:values['r-name'], ingredients:values['r-ingredients'], tags:values['r-tags'], steps:translation.steps.join('\n')}});
  assert.equal(fields.name, recipe.name);
  assert.strictEqual(fields.ingredients,recipe.ingredients);
  assert.strictEqual(fields.tags,recipe.tags);
  assert.deepEqual(fields.steps,['Nový vlastní krok']);
});

test('Czech translates every data-driven shopping category', () => {
  const box = vm.createContext({setTimeout(){},lang:'cs'});
  const data = fs.readFileSync(require.resolve('../js/data.js'), 'utf8');
  const shopping = fs.readFileSync(require.resolve('../js/shopping.js'), 'utf8');
  const i18n = fs.readFileSync(require.resolve('../js/i18n.js'), 'utf8');
  vm.runInContext(i18n + '\n' +
    data.slice(data.indexOf('function localizedPhrase'),data.indexOf('function setRecipeCatalogNotice')) +
    shopping.slice(shopping.indexOf('const SHOP_CATEGORIES'),shopping.indexOf('function loadShopItems')),box);
  for (const [id,label,en] of vm.runInContext('SHOP_CATEGORIES.map(c=>[c.id,shopCatLabel(c.id),c.nameEn])',box)) {
    assert.ok(label && label !== en,id);
  }
  assert.equal(box.shopCatLabel('meat'),'Maso a ryby');
});
