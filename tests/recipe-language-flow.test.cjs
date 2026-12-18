const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const section = (file, from, until) => {
  const source = read(file);
  return source.slice(source.indexOf(from), source.indexOf(until, source.indexOf(from)));
};
const pork = JSON.parse(read('recipes-default.json')).find(recipe => recipe.id === 53);

test('recipe-linked shopping rows switch SK/EN without rewriting names, units or notes', () => {
  const box = vm.createContext({ recipes: [structuredClone(pork)], pork, usesRecipeCatalog: () => false });
  vm.runInContext(section('js/recipes.js', 'function scaleAmount', 'function renderShoppingIngredientChoices') +
    section('js/shopping.js', 'let shoppingCatalog', 'function renderShoppingList') +
    'shoppingCatalog = new Map([[53,pork]])', box);
  const row = Object.freeze({source:'recipe-detail', recipeId:53, ingredientKey:JSON.stringify([53,4,1,pork.ingredients[1]]),
    name:pork.ingredients[1], amount:'2', unit:'g', note:'keep'});
  for (const language of ['en','sk']) {
    box.lang = language;
    assert.equal(box.shoppingItemName(row), language === 'en' ? pork.ingredientsEn[1] : pork.ingredients[1]);
    assert.equal(box.shoppingItemName({...row, source:'manual'}), row.name);
    assert.equal(box.shoppingItemName({...row, name:'my garlic'}), 'my garlic');
    assert.equal(box.shoppingItemName({...row, customName:true}), row.name);
    assert.equal(box.shoppingItemName({...row, ingredientKey:'old unknown format'}), row.name);
  }
  box.lang = 'en';
  box.recipes[0].ingredientsEn[1] = 'custom garlic';
  assert.equal(box.shoppingItemName(row), row.name);
});

test('catalog correction retains existing edits and the catalog image', () => {
  const box = vm.createContext({});
  vm.runInContext(section('js/data.js','function correctCatalogWording','let bundledRecipeRequest') + read('js/ai.js'),box);
  const old = {...pork,name:'Bravčové riadky',ingredients:['4 bravčové riadky','my ingredient'],notes:'mine'};
  const fixed = box.correctCatalogWording(old);
  assert.equal(fixed.name,'Bravčové steaky');
  assert.equal(fixed.nameEn,'Pork steaks');
  assert.deepEqual(Array.from(fixed.ingredients),['4 bravčové steaky','my ingredient']);
  assert.equal(fixed.notes,'mine');
  assert.equal(box.getRecipeImageSource(fixed),'images/recipes/53.webp');
  for(const custom of [{...old,name:'Môj recept'},{...old,source:'https://example.com'}]) {
    assert.equal(box.correctCatalogWording(custom), custom);
  }
});

test('refresh indicators use the same SK/EN key and Today opens the existing guide', () => {
  const languages = vm.runInNewContext(read('js/i18n.js')+'; LANG');
  assert.equal(languages.sk.pullRefresh,'Potiahnutím obnovíš');
  assert.equal(languages.en.pullRefresh,'Pull to refresh');
  for(const file of ['js/ui.js','index.html']) assert.match(read(file), /class="ptr-text" data-lang="pullRefresh"/);
  assert.match(read('js/dashboard.js'), /showOnboarding\(true\).*Sprievodca aplikáciou.*App guide/);
});

test('exiting cooking reopens the existing detail without rebuilding its checked rows or portions', () => {
  const active = new Set(['detail-modal']);
  let focused = false;
  const box = vm.createContext({cookingTimerRunning:false, readLocalState:()=>null, cookingProgressKey:id=>id,
    viewingId:53, recipes:[pork], currentPortion:5, cookingRecipeId:null,
    location:{hash:'#recipe-53'}, renderCookingStep(){}, stopTimer(){}, stopVoice(){},
    openModal:id=>active.add(id),
    document:{
      getElementById:id=>({classList:{add:()=>active.add(id),remove:()=>active.delete(id)},replaceChildren(){}}),
      querySelector:()=>({focus:()=>{focused=true;}})
    }
  });
  vm.runInContext(section('js/cooking.js','function openCookingMode','function renderCookingStep')+
    section('js/cooking.js','function closeCookingMode','// ======================== TIMER'),box);
  for(const language of ['sk','en']) {
    box.lang=language;
    box.openCookingMode();
    assert.ok(active.has('cooking-mode') && !active.has('detail-modal'));
    box.closeCookingMode();
    assert.ok(active.has('detail-modal') && !active.has('cooking-mode'));
    assert.equal(box.currentPortion,5);
    assert.equal(box.viewingId,53);
    assert.ok(focused);
  }
});

test('a newer legacy family snapshot cannot restore the broken built-in title or remove its photo', () => {
  const box = vm.createContext({ remote: null, local: null });
  vm.runInContext(section('js/data.js','function correctCatalogWording','let bundledRecipeRequest') +
    section('js/nutrition.js','function mergeRecipes','function saveToLS') + read('js/ai.js'),box);
  for (const id of [53, '53']) {
    box.local = [{ ...pork, updatedAt:1, favorite:true, rating:5 }];
    box.remote = [{ ...pork, id, updatedAt:2, name:'Bravčové riadky', notes:'Moja poznámka',
      ingredients:['4 bravčové riadky','vlastná prísada'] }];
    const [fixed] = box.mergeRecipes(box.local, box.remote);
    assert.equal(fixed.id,53);
    assert.equal(fixed.name,'Bravčové steaky');
    assert.equal(fixed.notes,'Moja poznámka');
    assert.equal(fixed.favorite,true);
    assert.equal(fixed.rating,5);
    assert.deepEqual(Array.from(fixed.ingredients),['4 bravčové steaky','vlastná prísada']);
    assert.equal(box.getRecipeImageSource(fixed),'images/recipes/53.webp');
  }
  const intentional = {...pork,name:'Moje steaky',ingredients:['Moje suroviny'],updatedAt:2,image:'https://example.test/personal.jpg'};
  const imported = {...pork,id:7777,name:'Bravčové riadky',source:'https://example.test/recipe'};
  const result = box.mergeRecipes([pork],[intentional,imported]);
  assert.equal(result[0].name,intentional.name);
  assert.equal(box.getRecipeImageSource(result[0]),intentional.image);
  assert.equal(result[1].name,imported.name);
});

test('legacy catalog cache is normalized before becoming the shared catalog baseline', async () => {
  const older = [{...pork,name:'Bravčové riadky',ingredients:['4 bravčové riadky']}];
  const box = vm.createContext({ fetch:async () => ({ok:true,json:async()=>older}) });
  vm.runInContext(section('js/data.js','function correctCatalogWording','const recipeCatalogs'),box);
  const [clean] = await box.bundledRecipes();
  assert.equal(clean.name,'Bravčové steaky');
  assert.equal(clean.ingredients[0],'4 bravčové steaky');
  assert.equal(older[0].name,'Bravčové riadky');
});
