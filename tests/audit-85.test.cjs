const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function section(file, first, last) {
  const src = fs.readFileSync(path.join(__dirname, '../js', file + '.js'), 'utf8');
  const start = src.indexOf(first);
  const end = last ? src.indexOf(last, start) : src.length;
  assert.ok(start >= 0 && end > start, file + ' ' + first);
  return src.slice(start, end);
}
function recipeTab(storage, initial) {
  const ctx = vm.createContext({
    recipes: structuredClone(initial), localStorage: storage, familyCode:'', storeNs:'guest_',
    navigator: { locks: {request: (key, fn) => {assert.equal(key, 'mealnest-recipes:guest_');return fn();}} },
    correctCatalogWording: row=>row, getDeviceId: ()=>'device',
    continuityText:key=>key, showToast:key=>{ctx.message=key;}
  });
  vm.runInContext(section('nutrition','function saveToLS','function norm('),ctx);
  return ctx;
}
test('stale tabs retain disjoint edits, unchanged metadata, and offer a copy on conflict', async()=>{
  const initial = [{id:1,name:'First',updatedAt:10},{id:2,name:'Untouched',updatedAt:42}];
  let value = JSON.stringify(initial);
  const storage = {getItem:()=>value,setItem:(key,raw)=>{value=raw;}};
  const a=recipeTab(storage,initial), b=recipeTab(storage,initial);
  const before = initial[0];
  assert.ok(await a.commitRecipes([{before,after:{...before,name:'Edited'}}]));
  assert.ok(await b.commitRecipes([{after:{id:3,name:'New'}}]));
  assert.deepEqual(JSON.parse(value)[1],initial[1]);
  const saved = value;
  let conflicts = 0;
  assert.equal(await b.commitRecipes([{before,after:{...before,name:'Second'}}],()=>conflicts++),false);
  assert.equal(conflicts,1);
  assert.equal(value,saved);
  assert.ok(await b.commitRecipes([{after:{id:4,name:'Second'}}]));
  assert.deepEqual(JSON.parse(value).map(r=>r.name),['Edited','Untouched','New','Second']);
});
test('failed save never commits to memory and never reports success', async()=>{
  const tab=recipeTab({getItem:()=>null,setItem:()=>{throw Error('quota');}},[]);
  assert.equal(await tab.commitRecipes([{after:{id:1}}]),false);
  assert.deepEqual(tab.recipes,[]);
  assert.equal(tab.message,'writeError');
});
test('a queued save cannot write into another profile', async()=>{
  const tab=recipeTab({getItem:()=>null,setItem:()=>{throw Error('unexpected write');}},[]);
  tab.navigator.locks.request=(_,fn)=>{tab.storeNs='another_';return fn();};
  assert.equal(await tab.commitRecipes([{after:{id:1}}]),false);
  assert.equal(tab.message,undefined);
});
test('ingredient categories match across every SK/EN catalog pair',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(section('shopping','const SHOP_CATEGORIES','function shopCatLabel'),ctx);
  const catalog=require('../recipes-default.json');
  let lines=0;
  for (const recipe of catalog) {
    recipe.ingredients.forEach((source,index)=>{
      const category=ctx.guessFoodCategory(source);
      assert.notEqual(category,'other',source);
      assert.equal(category,ctx.guessFoodCategory(recipe.ingredientsEn[index]),source);
      lines++;
    });
  }
  assert.equal(lines,533);
  assert.equal(ctx.guessFoodCategory('4 strúčiky cesnaku'),'veg');
  assert.equal(ctx.guessFoodCategory('250 g špagiet'),'grain');
  assert.equal(ctx.guessFoodCategory('xyz'),'other');
});
test('recipe output scales in the selected system, preserves ambiguous amounts and escapes print HTML',()=>{
  const recipe = {id:1,name:'<Test>', ingredients:['1 cup milk','1 tsp sugar','1 000 g flour','1,000 g salt','250 ml water','2 eggs'],steps:['Add 250 ml water.','Bake at 350 °F for 20 min.']};
  let printed='', message;
  const ctx=vm.createContext({
    appSettings:{recipeUnits:'metric'}, lang:'en', currentPortion:4, basePortion:3,
    usesRecipeCatalog:()=>false, recipes:[recipe], viewingId:1, catLabel:()=>'', t:key=>key,
    esc:value=>String(value).replaceAll('<','&lt;'),escAttr:String,showToast:msg=>message=msg,
    window:{open:()=>({document:{write:html=>printed=html,close(){}},print(){}})}
  });
  vm.runInContext(section('nutrition','function readIngredientAmount','// Only known equivalents')+
    section('measurements','')+section('recipes','function scaleAmount','function renderShoppingIngredientChoices')+
    section('recipes','function continuityText','function readLocalState')+
    section('recipes','function stepAmountNote','function shareRecipe'),ctx);
  const text=ctx.currentRecipeText(recipe);
  for (const value of ['4 portion','315 ml milk','6.57 ml sugar','1333 g flour','1,000 g salt','333 ml water','2⅔ eggs','177 °C for 20 min','ingredient list']) assert.ok(text.includes(value),value);
  ctx.printRecipe();
  assert.ok(printed.includes('&lt;Test>') && !printed.includes('<Test>') && printed.includes('315 ml milk'));
  assert.equal(recipe.ingredients[0],'1 cup milk');
  ctx.window.open=()=>null;
  ctx.printRecipe();
  assert.equal(message,ctx.continuityText('popup'));
});
test('backups accept older files and restrict cookbook media to matching recipes or editions',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(section('cookbook','const bookEditions=', '\n')+
    section('data','const BACKUP_KEYS','function backupSnapshot')+
    section('data','function bookAssetIds','async function bookMediaTransaction')+
    section('data','function validateMealnestBackup','function backupRestorePreview'),ctx);
  const file={app:'Mealnest',recipes:[{id:7,name:'Soup'}]};
  assert.ok(ctx.validateMealnestBackup(file));
  const jpeg='data:image/jpeg;base64,/9j/AAAA';
  file.cookbook={settings:{edition:'all',volumes:{all:{message:'Hello'}}},photos:[{id:'7',jpeg},{id:'gift-all',jpeg}]};
  assert.ok(ctx.validateMealnestBackup(file));
  for (const photo of [{id:'8',jpeg},{id:'7',jpeg},{id:'gift-quick',jpeg:'https://example.com/image.jpg'}]){
    file.cookbook.photos.push(photo);
    assert.equal(ctx.validateMealnestBackup(file),false);
    file.cookbook.photos.pop();
  }
});
test('a second cooking duration only replaces the first after confirmation',()=>{
  let accept, started;
  const button = {style:{}};
  const ctx=vm.createContext({timerBtn:button,stepDuration:300,cookingTimerRunning:true,cookingTimerSeconds:1198,
    formatCookingDuration:String,continuityText:String,startTimer:value=>started=value,
    showConfirmModal:(text,icon,label,fn)=>{assert.match(text,/1198.*300/);accept=fn;}});
  vm.runInContext(section('cooking','if (stepDuration) {','\n}\n\nfunction cookingNext'),ctx);
  button.onclick();
  assert.equal(started,undefined);
  assert.equal(ctx.cookingTimerSeconds,1198);
  accept();
  assert.equal(started,300);
});
test('closing one editor leaves a newer draft from another tab intact',()=>{
  let revision='other-tab',removed=false;
  const ctx=vm.createContext({readLocalState:()=>({revision}),writeLocalState:()=>{removed=true;}});
  vm.runInContext(section('recipes','let activeDraftKey','function saveFormDraft')+
    "activeDraftKey='draft';activeDraftRevision='this-tab';",ctx);
  ctx.releaseFormDraft();
  assert.equal(removed,false);
  revision='this-tab';
  ctx.releaseFormDraft();
  assert.equal(removed,true);
});
