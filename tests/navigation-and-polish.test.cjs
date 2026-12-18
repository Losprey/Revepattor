const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = name => fs.readFileSync(require.resolve('../js/' + name + '.js'), 'utf8');
function section(file, first, last) {
  const src = source(file);
  const a = src.indexOf(first);
  const b = src.indexOf(last, a);
  assert.ok(a >= 0 && b > a, first);
  return src.slice(a, b);
}

test('browser back uses real tab routing and restores the recipe before leaving cooking', () => {
  const calls = [];
  let back, cooking = false;
  const ctx = vm.createContext({
    URLSearchParams, window:{addEventListener:(type, cb) => {if (type === 'popstate') back = cb;}},
    document:{getElementById: () => ({classList:{contains:()=>cooking}}), querySelector:()=>null},
    history:{pushState:(_state, _, hash)=>calls.push(hash)},location:{hash:'#tab-planner'},
    closeTopModal:()=>false, switchTab:(tab, mode)=>calls.push([tab, mode]),
    closeCookingMode:()=>calls.push('close'), viewingId:1, shoppingMeal:null
  });
  vm.runInContext(section('init','function resolveInitialTab','const initialTab =')+
    section('core',"window.addEventListener('popstate'",'// Global error handler'),ctx);
  back({state:{}});
  cooking = true;
  back({state:{}});
  assert.deepEqual(calls, [['planner','replace'],'#recipe-1','close']);
});

test('the cover highlights an actual upcoming meal and never labels a suggestion as scheduled', () => {
  const box = {getSlotRecipe:value=>typeof value === 'number'};
  vm.runInNewContext(section('dashboard','function featuredMealSlot','function dashboardHero'),box);
  const all = {raňajky:1, desiata:2, obed:3, olovrant:4, večera:5};
  assert.deepEqual([7,10,13,16,19].map(hour=>box.featuredMealSlot(all,hour)),Object.keys(all));
  assert.equal(box.featuredMealSlot({obed:1, večera:2},8),'obed');
  assert.equal(box.featuredMealSlot({obed:1},19),'obed');
  assert.equal(box.featuredMealSlot({},19),undefined);
});

test('cancelling discard leaves a dirty form protected until the user actually discards it', () => {
  const field = {value:''};
  let asked = 0;
  const box = vm.createContext({lang:'sk', document:{querySelectorAll:()=>[field],querySelector:()=>true},
    window:{removeEventListener(){}},confirm:()=>++asked===2});
  vm.runInContext(section('recipes','let recipeFormBaseline','function openFormModal')+
    'recipeFormBaseline=recipeFormState();',box);
  assert.ok(!box.recipeFormDirty());
  field.value = 'Polievka';
  assert.equal(box.canLeaveRecipeForm(), false);
  assert.ok(box.recipeFormDirty());
  assert.equal(box.canLeaveRecipeForm(), true);
  assert.ok(!box.recipeFormDirty());
});
