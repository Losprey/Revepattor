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
