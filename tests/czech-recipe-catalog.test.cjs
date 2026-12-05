const test = require('node:test');
const assert = require('node:assert/strict');
const source = require('../recipes-default.json');
const french = require('../locales/fr/recipes.json');
const czech = require('../locales/cs/recipes.json');

test('Czech catalog matches the original recipe IDs and the shipped locale format', () => {
  assert.deepEqual(Object.keys(czech).sort(), source.map(recipe => String(recipe.id)).sort());
  for (const recipe of source) {
    const entry = czech[recipe.id];
    assert.deepEqual(Object.keys(entry).sort(), Object.keys(french[recipe.id]).sort());
    assert.ok(entry.name.trim(), recipe.name);
    assert.equal(Boolean(entry.notes.trim()), Boolean(recipe.notes.trim()), recipe.name);
    for (const field of ['ingredients', 'steps', 'tags']) {
      assert.equal(entry[field].length, recipe[field].length, recipe.name + ' ' + field);
      assert.ok(entry[field].every(line => typeof line === 'string' && line.trim()), recipe.name);
    }
  }
});

test('Each Czech ingredient, step and age tag retains its source numbers', () => {
  const numbers = line => line.match(/\d+(?:[.,/]\d+)?/g) || [];
  for (const recipe of source) {
    for (const field of ['ingredients', 'steps', 'tags']) {
      recipe[field].forEach((line, i) => {
        assert.deepEqual(numbers(czech[recipe.id][field][i]), numbers(line),
          recipe.id + ' ' + field + ' ' + i);
      });
    }
  }
});

test('Czech entries distinguish similar ingredients, dishes and measures', () => {
  assert.ok(czech[43].ingredients.includes('1 lžička římského kmínu'));
  assert.ok(czech[44].ingredients.includes('sůl, kmín'));
  assert.ok(czech[77].ingredients.includes('2 lžíce mléka'));
  assert.equal(czech[60].name, 'Jablečný kompot');
  assert.equal(czech[66].name, 'Jablečná přesnídávka');
});
