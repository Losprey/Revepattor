const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const clip = (file, first, last) => {
  const source = read(file);
  const start = source.indexOf(first);
  const end = source.indexOf(last, start);
  assert.ok(start >= 0 && end > start, first);
  return source.slice(start, end);
};

test('dotted, compact, and fractional cooking durations retain the full time', () => {
  const box = vm.createContext({});
  vm.runInContext(clip('js/cooking.js', 'function cookingStepDurationSeconds', '// ======================== COOKING MODE'), box);
  const cases = [
    ['Rest 1 hr. 20 min.', 4800],
    ['Rest 1h20min.', 4800],
    ['Rest ½ hour.', 1800],
    ['Rest 1½ hours.', 5400],
    ['Laisser 1 h 20 min 30 s.', 4830],
    ['Nech odstáť 1 hod. a 30 min.', 5400],
    ['Wait 1 h 20.', 3600],
    ['Cook for 1 hour. 20 minutes later check again.', 3600],
    ['Cook 10 minutes, then 3 min under the grill.', 600],
    ['30 seconds.', 30]
  ];
  for (const [step, seconds] of cases) assert.equal(box.cookingStepDurationSeconds(step), seconds, step);
});

test('a range or alternative does not silently start an incorrect timer', () => {
  const box = vm.createContext({});
  vm.runInContext(clip('js/cooking.js', 'function cookingStepDurationSeconds', '// ======================== COOKING MODE'), box);
  for (const step of [
    'Bake 45 minutes to 1 hour.', 'Koch 45 Min. bis zu 1 Stunde.',
    '45 minutes à 1 heure.', 'hornear entre 45 minutos y 1 hora',
    'Rest 1 h or 20 min.', 'Wait 1h20.', 'Wait 2–3 minutes.', 'Wait 5 to 10 min.'
  ]) assert.equal(box.cookingStepDurationSeconds(step), 0, step);
});

test('cooking history uses local dates, leaving legacy rows and their counts intact', () => {
  let stored;
  const cookingHistory = [{recipeId:53, date:'2026-12-06', notes:'legacy', count:3}];
  const box = vm.createContext({cookingHistory,
    Date: class extends Date { constructor() { super(2026, 11, 7, 0, 15); } toISOString() { return '2026-12-06T23:15:00Z'; } },
    localStorage:{setItem:(key, value)=>{ assert.equal(key, 'cookingHistory'); stored=JSON.parse(value); }}
  });
  vm.runInContext(clip('js/data.js','function localDateKey','function getWeekLabel') +
    clip('js/recipes.js','function logCooking','function openHistory'), box);
  box.logCooking(53);
  box.logCooking(53);
  assert.deepEqual(stored, [
    {recipeId:53, date:'2026-12-06', notes:'legacy', count:3},
    {recipeId:53, date:'2026-12-07', notes:'', count:2}
  ]);
});

test('search finds a third or fourth tag from the actual recipe catalog', () => {
  const recipes = JSON.parse(read('recipes-default.json'));
  const elements = {'recipe-grid':{}, search:{value:'spring'}, 'filter-category':{value:''}, 'filter-fav':{checked:false}};
  const box = vm.createContext({recipeLocaleReady:()=>true,recipes, document:{getElementById:id=>elements[id], body:{dataset:{tab:'home'}}},
    lang:'en', appSettings:{}, usesRecipeCatalog:()=>false, matchingRecipeCategory:()=>true, matchesAgeFilter:()=>true,
    norm:s=>(s||'').toLowerCase(), t:s=>s, updateMainHeader(){}, updateFavFilter(){}, renderRecipeCard:r=>`[${r.id}]`,
    emptyStateHTML:()=>'none'
  });
  vm.runInContext(clip('js/recipes.js','function render()','function renderRecipeCard'),box);
  box.render();
  assert.match(elements['recipe-grid'].innerHTML,/\[1\]/);
  elements.search.value='summer';
  box.render();
  assert.match(elements['recipe-grid'].innerHTML,/\[1\]/);
  assert.match(read('js/recipes.js'), /tgs\.slice\(0, 3\)/, 'display can still limit visible tags');
});
