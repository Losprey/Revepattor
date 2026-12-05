const test = require('node:test');
const assert = require('node:assert/strict');
const recipes = require('../recipes-default.json');
const french = require('../locales/fr/recipes.json');

test('Every bundled recipe has a French title, ingredient list and cooking steps', () => {
  for (const recipe of recipes) {
    assert.ok(french[recipe.id], recipe.name);
  }
  for (const [id, entry] of Object.entries(french)) {
    const recipe = recipes.find(row => String(row.id) === id);
    assert.ok(recipe, id);
    assert.ok(entry.name.trim(), id);
    for (const field of ['ingredients', 'steps']) {
      assert.equal(entry[field].length, recipe[field].length, id + ' ' + field);
      assert.ok(entry[field].every(line => typeof line === 'string' && line.trim()), id);
    }
  }
});

test('French quantities, fractions, times and temperatures match each source line', () => {
  const numbers = text => text.match(/\d+(?:[.,/]\d+)?/g) || [];
  for (const recipe of recipes) {
    for (const field of ['ingredients', 'steps']) {
      recipe[field].forEach((source, index) => {
        assert.deepEqual(numbers(french[recipe.id][field][index]), numbers(source),
          recipe.id + ' ' + field + ' ' + index);
      });
    }
  }
});

const fs = require('node:fs');
const vm = require('node:vm');
const source = file => fs.readFileSync(require.resolve('../js/' + file), 'utf8');

test('French registers every keyed English interface label', () => {
  const languages = vm.runInNewContext(source('i18n.js') + '; LANG');
  assert.deepEqual(Object.keys(languages.fr).sort(), Object.keys(languages.en).sort());
  for (const [key, value] of Object.entries(languages.fr)) assert.ok(value.trim(), key);
  assert.equal(languages.fr.uiCloseCookingMode, 'Quitter le mode cuisine');
});

test('French catalog fields preserve personal edits and imported recipe content', () => {
  const data = source('data.js');
  const recipe = recipes.find(entry => entry.id === 77);
  const box = vm.createContext({recipe, translation: french[77], lang: 'fr'});
  vm.runInContext(data.slice(data.indexOf('const recipeCatalogs'), data.indexOf('async function loadDefaultRecipes')) +
    '; recipeCatalogs.set("fr", new Map([[77, { original: recipe, translation }]]))', box);
  assert.equal(box.localizedRecipeField(recipe, 'name'), french[77].name);
  assert.equal(box.localizedRecipeField({...recipe, name:'Moja nátierka'}, 'name'), 'Moja nátierka');
  assert.equal(box.localizedRecipeField({...recipe, nameEn:'My own spread'}, 'name'), 'My own spread');
  assert.equal(box.localizedRecipeField({...recipe, source:'https://example.org'}, 'name'), recipe.name);
  const ingredients = [...recipe.ingredients];
  ingredients[1] = 'my milk';
  assert.deepEqual(Array.from(box.localizedRecipeField({...recipe, ingredients}, 'ingredients')),
    [french[77].ingredients[0], 'my milk', french[77].ingredients[2]]);
});

test('Dynamic application labels keep the original Slovak and English and have French alternatives', () => {
  const data = source('data.js');
  const box = vm.createContext({lang:'fr'});
  vm.runInContext(source('i18n.js') + '\n' +
    data.slice(data.indexOf('function localizedPhrase(sk, en)'), data.indexOf('function applyLang()')), box);
  assert.equal(box.t('Otvoriť recept', 'Open recipe'), 'Ouvrir la recette');
  assert.equal(box.t('Zelenina', 'Vegetables'), 'Légumes');
  assert.equal(box.t('Vymazať nákupný zoznam?', 'Clear entire shopping list?'), 'Vider toute la liste de courses ?');
  assert.equal(box.t('Odškrtni suroviny, ktoré máš doma.', 'Uncheck ingredients you already have.'), 'Décochez les ingrédients que vous avez déjà.');
  box.lang = 'sk';
  assert.equal(box.t('Otvoriť recept', 'Open recipe'), 'Otvoriť recept');
  box.lang = 'en';
  assert.equal(box.t('Otvoriť recept', 'Open recipe'), 'Open recipe');
});
