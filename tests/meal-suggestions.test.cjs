const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const planner = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/planner.js'), 'utf8'), planner);
const pick = (catalog, slot, audience) => Array.from(planner.preferredMealRecipes(catalog, slot, audience));
const breakfast = { category: 'Raňajky' };
const dinner = { tagsEn: ['dinner'] };
const puree = { category: 'Detské', tags: ['baby'] };
const snack = { tags: ['olovrant'] };
const unmarked = { name: 'Family recipe' };

test('meal suggestions use slot, catalog category and audience', () => {
  const catalog = [breakfast, dinner, puree, snack];
  assert.deepEqual(pick(catalog, 'raňajky', 'adults'), [breakfast]);
  assert.deepEqual(pick(catalog, 'večera', 'adults'), [dinner]);
  assert.deepEqual(pick(catalog, 'olovrant', 'adults'), [snack]);
  assert.ok(pick([puree, breakfast], 'večera', 'kids').includes(puree));
});

test('untagged and small collections still offer choices', () => {
  assert.deepEqual(pick([unmarked, breakfast], 'večera', 'adults'), [unmarked]);
  assert.deepEqual(pick([puree], 'večera', 'adults'), [puree]);
  assert.deepEqual(pick([], 'večera', 'kids'), []);
});
