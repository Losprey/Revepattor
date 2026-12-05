const test = require('node:test');
const assert = require('node:assert/strict');
const recipes = require('../recipes-default.json');
const czech = require('../locales/cs/recipes.json');
const polish = require('../locales/pl/recipes.json');

test('Polish has a complete entry in the shipped locale format for every recipe ID', () => {
  assert.deepEqual(Object.keys(polish).sort(), recipes.map(r => String(r.id)).sort());
  for (const recipe of recipes) {
    const entry = polish[recipe.id];
    assert.deepEqual(Object.keys(entry).sort(), Object.keys(czech[recipe.id]).sort());
    assert.ok(entry.name.trim(), recipe.name);
    assert.equal(Boolean(entry.notes.trim()), Boolean(recipe.notes.trim()), recipe.name);
    for (const field of ['ingredients', 'steps', 'tags']) {
      assert.equal(entry[field].length, recipe[field].length, recipe.name + ' ' + field);
      assert.ok(entry[field].every(line => typeof line === 'string' && line.trim()), recipe.name);
    }
  }
});

test('Each Polish line preserves quantities, ranges, fractions and age thresholds', () => {
  const numbers = line => line.match(/\d+(?:[.,/]\d+)?/g) || [];
  for (const recipe of recipes) {
    for (const field of ['ingredients', 'steps', 'tags', 'notes', 'name']) {
      const lines = [].concat(recipe[field]);
      const translated = [].concat(polish[recipe.id][field]);
      lines.forEach((line, index) => {
        assert.deepEqual(numbers(translated[index]), numbers(line), recipe.id + ' ' + field + ' ' + index);
        for (const match of line.matchAll(/(\d+)\s*(ml|g|l|°C)(?!\p{L})/gu)) {
          assert.ok(new RegExp(match[1] + '\\s*' + match[2] + '(?!\\p{L})', 'u').test(translated[index]),
            recipe.id + ' ' + field + ' ' + match[0]);
        }
      });
    }
  }
});

test('Polish preserves distinct seasonings, spoon measures and apple dishes', () => {
  assert.ok(polish[43].ingredients.includes('1 łyżeczka kminu rzymskiego'));
  assert.ok(polish[44].ingredients.includes('sól, kminek'));
  assert.ok(polish[77].ingredients.includes('2 łyżki mleka'));
  assert.equal(polish[60].name, 'Kompot z jabłek');
  assert.equal(polish[66].name, 'Mus jabłkowy');
});
