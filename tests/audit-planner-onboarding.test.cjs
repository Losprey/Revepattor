const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

test('the full week is the default even on narrow screens; explicit Day remains available', () => {
  let pref;
  let renders = 0;
  const query = { matches: true, addEventListener() {} };
  const ctx = vm.createContext({ matchMedia: () => query, localStorage: {getItem: () => pref, setItem: (key, value) => {
    assert.equal(key, 'mealnestPlannerView'); pref = value;
  }} });
  vm.runInContext(source('js/planner.js'), ctx);
  assert.equal(ctx.plannerViewMode(), 'week');
  query.matches = false;
  assert.equal(ctx.plannerViewMode(), 'week');
  pref = 'day';
  assert.equal(ctx.plannerViewMode(), 'day');
  pref = 'week';
  query.matches = true;
  assert.equal(ctx.plannerViewMode(), 'week');
  pref = 'invalid';
  assert.equal(ctx.plannerViewMode(), 'week');
  ctx.renderPlanner = () => renders++;
  ctx.setPlannerView('day');
  assert.equal(ctx.plannerViewMode(), 'day');
  ctx.setPlannerView('week');
  assert.equal(ctx.plannerViewMode(), 'week');
  assert.equal(renders, 2);
});

test('8m filter is an exact catalog label, not a suitability inference', () => {
  const script = source('js/data.js');
  const ctx = vm.createContext({ ageFilter: 'baby-8m' });
  vm.runInContext(script.slice(script.indexOf('function matchesAgeFilter('), script.indexOf('// ======================== EXPORT/IMPORT')), ctx);
  assert.equal(ctx.matchesAgeFilter({tags: ['deti-8m']}), true);
  assert.equal(ctx.matchesAgeFilter({tagsEn: ['baby-8m']}), true);
  assert.equal(ctx.matchesAgeFilter({tags: ['deti-6m']}), false);
  assert.equal(ctx.matchesAgeFilter({tagsEn: ['baby-1y']}), false);
  assert.equal(JSON.parse(source('recipes-default.json')).filter(ctx.matchesAgeFilter).length, 7);
  assert.match(source('index.html'), /data-age="baby-8m"/);
});

test('labels for day navigation and 8m chip exist in all seven locales', () => {
  const ctx = vm.createContext({});
  vm.runInContext(source('js/i18n.js'), ctx);
  assert.equal(vm.runInContext(`
    Object.keys(plannerAndAgeCopy).length === 7 &&
    Object.keys(plannerAndAgeCopy).every(locale => plannerAndAgeKeys.every(key => !!LANG[locale][key]))
  `, ctx), true);
});
