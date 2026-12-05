const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('recipe transfers preserve displayed units, existing rows and repeat semantics', () => {
  const manual = { id: 'manual-1', source: 'manual', name: '1–2 cups flour',
    amount: '1', unit: 'kg', note: 'whole wheat', checked: false };
  const storage = new Map([['shoppingItems', JSON.stringify([manual])]]);
  const ingredients = ['1–2 cups flour', '½ tsp salt', 'pepper to taste'];
  const context = vm.createContext({
    document: { addEventListener() {} },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    getCurrentRecipe: () => ({ id: 17, ingredients }),
    getDeviceId: () => 'guest-device',
    scaleIngredients: lines => lines,
    currentPortion: 4, basePortion: 4, lang: 'en', usesRecipeCatalog: () => false,
    t: (_, en) => en, showToast() {}, norm: value => value
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/shopping.js'), 'utf8'), context);
  const items = () => JSON.parse(storage.get('shoppingItems'));
  context.addRecipeIngredientsToShop(new Set([0, 1]));
  context.addRecipeIngredientsToShop(new Set([0, 1]));
  context.autoMergeShopItems();
  context.saveShopItems();
  assert.deepEqual(items().slice(1).map(row => row.name), ingredients.slice(0, 2));
  for (const [field, value] of Object.entries(manual)) assert.equal(items()[0][field], value);

  const previous = items();
  previous[1].checked = true;
  storage.set('shoppingItems', JSON.stringify(previous));
  context.addRecipeIngredientsToShop(new Set([0, 1]));
  assert.equal(items().length, previous.length + 1);
  assert.equal(items()[1].checked, true);
  assert.equal(items().at(-1).name, ingredients[0]);
});
