const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(require.resolve('../' + path), 'utf8');

test('English common ingredients match one known equivalent and signed quantities are never counted', () => {
  const src = read('js/nutrition.js');
  const ctx = vm.createContext({});
  vm.runInContext(src, ctx);
  const known = ctx.estimateNutrition(['100 g rice', '100 g chicken breast', '1 large egg', '100 g chocolate'], 2);
  assert.equal(known.matchedCount, 4);
  assert.equal(known.perPortion.kcal, 576.8);
  for (const raw of ['-100 g múka', 'múka −100 g', 'múka (-100 g)']) {
    assert.equal(ctx.estimateNutrition([raw], 1).matchedCount, 0, raw);
  }
  for (const raw of ['100 g rice flour', '100 g eggplant', '100 ml oat milk', '100 g peanut butter']) {
    assert.equal(ctx.estimateNutrition([raw], 1).matchedCount, 0, raw);
  }
});

test('French ingredient estimate displays portion details in French', () => {
  const nodes = {
    'r-ingredients': {value: '100 g riz bread\n100 g múka'},
    'r-portions': {value: '2'},
    'r-kcal': {},
    'r-protein': {},
    'r-fat': {},
    'r-carbs': {},
    'nutrition-status': {},
    'nutrition-portion-info': {},
  };
  const ctx = vm.createContext({
    lang: 'fr', document: {getElementById: id => nodes[id]},
    showToast: (...args) => { throw new Error(args.join(' ')); }, t: (key, en) => en || key,
  });
  vm.runInContext(read('js/nutrition.js'), ctx);
  ctx.autoFillNutrition();
  assert.equal(nodes['r-kcal'].value, 182);
  assert.match(nodes['nutrition-portion-info'].textContent, /Par portion · portions : 2 · recette entière : 364 kcal/);
});

test('copy emits only one named day per planned day in each of the seven locales', () => {
  const ctx = vm.createContext({
    DAYS: ['pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota', 'nedeľa'],
    recipes: [], usesRecipeCatalog: () => false,
  });
  vm.runInContext(read('js/planner.js'), ctx);
  for (const locale of ['sk', 'en', 'fr', 'cs', 'pl', 'de', 'es']) {
    ctx.lang = locale;
    const monday = new Date(2026, 11, 7, 12, 0);
    const expect = new Intl.DateTimeFormat(locale, {weekday: 'long'}).format(monday);
    const week = {'pondelok': {'raňajky': {type: 'custom', text: 'QA'}}};
    assert.equal(ctx.formatPlannerWeekCopy(week, monday), expect + ': QA');
    assert.notEqual(ctx.plannerRetestText('clearQuestion'), undefined);
  }
});

test('a dinner suggestion is only added to the dinner slot', () => {
  const calls = [];
  const ctx = vm.createContext({
    getDashboardDayPlan: () => ({dayPlan: ctx.plan, weekKey: '2026-12-07', todayName: 'streda'}),
    selectRecipe: (...args) => calls.push(args),
    renderDashboard() {},
    showToast: (...args) => calls.push(args),
    plannerRetestText: key => key,
    plan: {'obed': 1},
  });
  const src = read('js/dashboard.js');
  vm.runInContext(src.slice(src.indexOf('function addDashboardRecommendationToPlan'), src.indexOf('function renderMobileQuickActions')), ctx);
  ctx.addDashboardRecommendationToPlan(17);
  assert.deepEqual(calls.shift(), ['streda', 'večera', 17, '2026-12-07', 'dashboard']);
  ctx.plan['večera'] = 2;
  ctx.addDashboardRecommendationToPlan(17);
  assert.deepEqual(calls.shift(), ['dinnerFilled', 'info']);
});
