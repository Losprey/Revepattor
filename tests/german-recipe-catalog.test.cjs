const test = require('node:test');
const assert = require('node:assert/strict');
const recipes = require('../recipes-default.json');
const czech = require('../locales/cs/recipes.json');
const german = require('../locales/de/recipes.json');

test('German has a complete entry in the shipped locale format for every recipe ID', () => {
  assert.deepEqual(Object.keys(german).sort(), recipes.map(r => String(r.id)).sort());
  for (const recipe of recipes) {
    const entry = german[recipe.id];
    assert.deepEqual(Object.keys(entry).sort(), Object.keys(czech[recipe.id]).sort());
    assert.ok(entry.name.trim(), recipe.name);
    assert.equal(Boolean(entry.notes.trim()), Boolean(recipe.notes.trim()), recipe.name);
    for (const field of ['ingredients', 'steps', 'tags']) {
      assert.equal(entry[field].length, recipe[field].length, recipe.name + ' ' + field);
      assert.ok(entry[field].every(line => typeof line === 'string' && line.trim()), recipe.name);
    }
  }
});

test('Each German line preserves quantities, ranges, fractions and age thresholds', () => {
  const numbers = line => line.match(/\d+(?:[.,/]\d+)?/g) || [];
  for (const recipe of recipes) {
    for (const field of ['ingredients', 'steps', 'tags', 'notes', 'name']) {
      const lines = [].concat(recipe[field]);
      const translated = [].concat(german[recipe.id][field]);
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

test('German preserves distinct seasonings, spoon measures and apple dishes', () => {
  assert.ok(german[43].ingredients.includes('1 TL Kreuzkümmel'));
  assert.ok(german[44].ingredients.includes('Salz, Kümmel'));
  assert.ok(german[77].ingredients.includes('2 EL Milch'));
  assert.equal(german[60].name, 'Apfelkompott');
  assert.equal(german[66].name, 'Apfelmus');
});
