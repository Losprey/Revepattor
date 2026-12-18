const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('recipe transfers preserve displayed units, existing rows and repeat semantics', () => {
  const manual = { id: 'manual-1', source: 'manual', name: '1–2 cups flour',
    amount: '1', unit: 'kg', note: 'whole wheat', checked: false };
  const storage = new Map([['shoppingItems', JSON.stringify([manual])]]);
  const ingredients = ['1–2 cups flour', '½ tsp salt', 'pepper to taste'];
  const context = vm.createContext({
    document: { addEventListener() {} },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    getCurrentRecipe: () => ({ id: 17, ingredients }),
    getDeviceId: () => 'guest-device',
    scaleIngredients: lines => lines,
    currentPortion: 4, basePortion: 4, lang: 'en', usesRecipeCatalog: () => false,
    t: (_, en) => en, showToast() {}, norm: value => value
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/shopping.js'), 'utf8'), context);
  const items = () => JSON.parse(storage.get('shoppingItems'));
  context.addRecipeIngredientsToShop(new Set([0, 1]));
  context.addRecipeIngredientsToShop(new Set([0, 1]));
  context.autoMergeShopItems();
  context.saveShopItems();
  assert.deepEqual(items().slice(1).map(row => row.name), ingredients.slice(0, 2));
  for (const [field, value] of Object.entries(manual)) assert.equal(items()[0][field], value);

  const previous = items();
  previous[1].checked = true;
  storage.set('shoppingItems', JSON.stringify(previous));
  context.addRecipeIngredientsToShop(new Set([0, 1]));
  assert.equal(items().length, previous.length + 1);
  assert.equal(items()[1].checked, true);
  assert.equal(items().at(-1).name, ingredients[0]);
});

function auditShop() {
  const storage = new Map();
  const context = vm.createContext({
    document:{addEventListener(){}},
    localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},
    getCurrentRecipe:()=>({id:2,ingredients:['500g mrkvy','1 cibuľa']}),
    getDeviceId:()=> 'guest',
    scaleIngredients:(_,base,count)=>[count*500/base+'g mrkvy',count/base+' cibuľa'],
    currentPortion:4,basePortion:4,lang:'sk',usesRecipeCatalog:()=>false,
    t:sk=>sk, showToast(){},norm:v=>v
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/shopping.js'),'utf8'),context);
  context.decisionLabel=key=>key;
  context.friendlyQuantity=value=>value;
  context.showConfirmModal=(question,icon,label,approve)=>{ if(context.confirm(question)) approve(); };
  return {context, storage, items:()=>JSON.parse(storage.get('shoppingItems'))};
}

test('two planned meals get separate rows, rescaling only updates the selected meal', () => {
  const {context,storage,items}=auditShop();
  const add=day=>{
    context.day=day;
    vm.runInContext("shoppingMeal=['adults','2026-12-14',day,'obed']",context);
    context.addRecipeIngredientsToShop(new Set([0,1]));
  };
  add('tuesday'); add('sunday'); add('sunday');
  const before=items();
  assert.equal(before.length,4);
  before[3].customName=true;
  before[3].name='Moja cibuľa';
  storage.set('shoppingItems',JSON.stringify(before));
  context.currentPortion=6;
  add('sunday');
  assert.deepEqual(items().map(i=>i.name),['500g mrkvy','1 cibuľa','750g mrkvy','Moja cibuľa']);
  assert.deepEqual(items().map(i=>i.id),before.map(i=>i.id));
});

test('one metric quantity is shown, manual wording and ranges stay intact',()=>{
  const {context}=auditShop();
  const row={source:'recipe-detail',name:'500g mrkvy'};
  const edit=context.shopQuantityFields(row,true);
  assert.deepEqual([edit.name,edit.amount,edit.unit],['mrkvy','500','g']);
  assert.equal(context.shopQuantityFields({...row,amount:'750',unit:'g'}).name,'mrkvy');
  for(const name of ['½ lyžice cukru','1–2 kg zemiakov','soľ podľa chuti']){
    assert.equal(context.shopQuantityFields({...row,name},true).name,name);
  }
  assert.equal(context.shopQuantityFields({...row,source:'manual'},true).name,row.name);
});

test('category progress counts bought rows, even in a filtered view', () => {
  const {context}=auditShop();
  vm.runInContext("renderShopItem=()=>'';shopCatLabel=id=>id;shopCatIcon=()=>'';",context);
  const groups={veg:[{checked:false}],meat:[{checked:false}]};
  const allGroups={...groups,meat:[{checked:true},...groups.meat]};
  const html=context.renderShopCategoryCards(groups,{allGroups});
  assert.ok(html.indexOf('data-cat="meat"') < html.indexOf('data-cat="veg"'));
  assert.match(html,/width:50%/);
  assert.match(context.renderShopCategoryCards({meat:[{checked:true}]},{}),/width:100%/);
});

test('revising a planned meal removes only its confirmed, unedited unchecked rows', () => {
  const {context, storage, items} = auditShop();
  context.recipes = [context.getCurrentRecipe()];
  const add = (day, indices) => {
    context.day = day;
    vm.runInContext("shoppingMeal=['adults','2026-12-14',day,'obed']", context);
    context.addRecipeIngredientsToShop(new Set(indices));
  };
  add('tuesday',[0,1]);
  add('sunday',[0,1]);
  const before = items();
  let asked = '';
  context.confirm = text => { asked = text; return false; };
  context.currentPortion = 6;
  add('sunday',[0]);
  assert.match(asked, /cibuľa/);
  assert.deepEqual(items(), before);
  context.confirm = () => true;
  add('sunday',[0]);
  assert.deepEqual(items().map(i => i.name), ['500g mrkvy','1 cibuľa','750g mrkvy']);
  for (const protection of [{customName:true}, {note:'family'}, {unit:'kg'}, {amount:'2'}, {checked:true},
    {category:'custom'}, {quantityEdited:true}, {source:'manual'}, {ingredientKey:'invalid'}]) {
    const rows = structuredClone(before);
    Object.assign(rows[3], protection);
    storage.set('shoppingItems', JSON.stringify(rows));
    context.confirm = () => assert.fail('protected item was offered for removal');
    add('sunday',[0]);
    assert.deepEqual(items().at(-1),rows[3]);
  }
});

test('replacing dinner updates only confirmed rows for that occurrence', () => {
  const {context,storage,items}=auditShop();
  const old=context.getCurrentRecipe();
  context.recipes=[old];
  context.continuityText=key=>key;
  for (const day of ['monday','tuesday']) {
    context.day=day;
    vm.runInContext("shoppingMeal=['kids','2026-12-14',day,'večera']",context);
    context.addRecipeIngredientsToShop(new Set([0,1]));
  }
  const before=items();
  before[2].customName=true;
  storage.set('shoppingItems',JSON.stringify(before));
  context.getCurrentRecipe=()=>({id:3,ingredients:['1 jablko']});
  context.scaleIngredients=lines=>lines;
  context.confirm=message=>{assert.match(message,/replace/);return false;};
  context.addRecipeIngredientsToShop(new Set([0]));
  assert.deepEqual(items(),before);
  context.confirm=()=>true;
  context.addRecipeIngredientsToShop(new Set([0]));
  assert.deepEqual(items().slice(0,3),before.slice(0,3));
  assert.equal(items().length,4);
  assert.equal(items()[3].name,'1 jablko');
});

test('store checklist separates the cart without editing saved rows', () => {
  const {context, storage, items} = auditShop();
  Object.assign(context, {esc:v=>String(v).replaceAll('<','&lt;'),escAttr:v=>String(v).replaceAll('"','&quot;'),todayIcon:name=>name});
  const view = {querySelector:()=>({appendChild(){}})}, button = {setAttribute(){}};
  const rows = [
    {source:'manual',id:'1',name:'<Milk>',category:'dairy',amount:'2',unit:'l',checked:false},
    {source:'manual',id:'2',name:'Bread',category:'grain',checked:true}
  ];
  storage.set('shoppingItems', JSON.stringify(rows));
  context.loadShopItems();
  context.renderStore(view, button);
  assert.match(view.innerHTML, /&lt;Milk>.*2 l/s);
  assert.match(view.innerHTML, /1 \/ 2/);
  assert.doesNotMatch(view.innerHTML, /Bread|deleteShopItem|<Milk>/);
  vm.runInContext('storeBasketOpen=true',context);
  context.renderStore(view, button);
  assert.match(view.innerHTML, /Bread/);
  assert.doesNotMatch(view.innerHTML, /Milk/);
  assert.deepEqual(items(),rows);
  const titles = new Set();
  for (const code of ['sk','en','fr','de','es','cs','pl']) {
    const words = context.storeWords(code);
    assert.equal(words.length,8);
    assert.ok(words.every(Boolean));
    titles.add(words[0]);
  }
  assert.equal(titles.size,7);
});
