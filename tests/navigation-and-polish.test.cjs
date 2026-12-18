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
  let accept;
  const box = vm.createContext({lang:'sk', document:{getElementById:()=>({addEventListener(){}}),querySelectorAll:()=>[field],querySelector:()=>true},
    window:{addEventListener(){},removeEventListener(){}},decisionLabel:key=>key,showConfirmModal:(q,i,l,cb)=>accept=cb});
  vm.runInContext(section('recipes','let recipeFormBaseline','function openFormModal')+
    'recipeFormBaseline=recipeFormState();',box);
  assert.ok(!box.recipeFormDirty());
  field.value = 'Polievka';
  assert.equal(box.canLeaveRecipeForm(), false);
  assert.ok(box.recipeFormDirty());
  let closed = false;
  assert.equal(box.canLeaveRecipeForm(()=>closed=true), false);
  accept();
  assert.ok(closed);
  assert.ok(!box.recipeFormDirty());
});

test('meal selections survive reload but do not leak across days, families or changed ingredients',()=>{
  const data = new Map();
  function boot() {
    const box = vm.createContext({localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
      storeNs:'guest_',familyCode:'a',recipeServingCount:()=>4});
    vm.runInContext(section('recipes','function readLocalState','let activeSelectionKey'),box);
    return box;
  }
  const a=boot(), recipe={id:1,ingredients:['oil','garlic']};
  const key=a.selectionKey(['adults','week','monday','obed'],recipe);
  a.saveChoice(key,{portions:5,checked:[0]});
  const b=boot();
  assert.equal(b.savedChoice(key).portions,5);
  assert.equal(b.savedChoice(key).checked.join(','),'0');
  for(const other of [key.replace('monday','friday'),key.replace('garlic','onion'),key.replace('"a"','"b"')])
    assert.equal(b.savedChoice(other),undefined);
});

test('decision dialogs fail closed, render text literally and execute a single explicit action',()=>{
  let count=0;
  const dialog={open:false, classList:{toggle(){}},showModal(){this.open=true;},close(){this.open=false;}};
  const fields={'confirm-modal':dialog};
  const box=vm.createContext({document:{getElementById:id=>fields[id]||=(id==='confirm-modal'?null:{})},
    todayIcon:name=>name,t:key=>key});
  vm.runInContext(section('core','var _confirmCallback','function closeTopModal'),box);
  const show=()=>box.showConfirmModal('Delete?\n<b>Soup</b>','🗑️','Delete',()=>count++,()=>count--);
  show();
  assert.equal(fields['confirm-details'].textContent,'<b>Soup</b>');
  dialog.oncancel({preventDefault(){}});
  assert.equal(count,0);
  show();
  box.executeConfirm();
  box.executeConfirm();
  assert.equal(count,1);
  show();
  box.closeConfirmModal('secondary');
  assert.equal(count,0);
  fields['confirm-modal']=null;
  show();
  assert.equal(count,0);
});
