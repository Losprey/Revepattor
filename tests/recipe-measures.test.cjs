const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
function section(file, first, last) {
  const src = read(file);
  return src.slice(src.indexOf(first), src.indexOf(last, src.indexOf(first)));
}
function setup(lang='sk', system='original') {
  const box = vm.createContext({lang, appSettings:{recipeUnits:system}, esc:s=>s});
  vm.runInContext(section('js/nutrition.js','function readIngredientAmount','// Only known equivalents') +
    read('js/measurements.js') +
    section('js/recipes.js','function scaleAmount','function renderShoppingIngredientChoices'),box);
  return box;
}

test('US dry weight, volume, spoons, lengths and temperatures stay in their own dimensions',()=>{
  const metric = setup('en','metric').displayRecipeMeasures;
  assert.equal(metric('1 lb beef, 8 oz cheese, 8 fl. oz milk'), '454 g beef, 227 g cheese, 237 ml milk');
  assert.equal(metric('2 tablespoons oil, ½ tsp salt'), '29.6 ml oil, 2.46 ml salt');
  assert.equal(metric('1 cup flour, 1 cup water'), '237 ml flour, 237 ml water');
  assert.equal(metric('Bake at 350°F for 15–20 min in a 10 inch pan.'),'Bake at 177 °C for 15–20 min in a 25.4 cm pan.');
  assert.equal(metric('1 1/2 cups, 1½ cups, 1 ½ cups'), '355 ml, 355 ml, 355 ml');
  assert.equal(metric('½–1 cup'), '118–237 ml');
  assert.equal(metric('.5 cup'), '118 ml');
  assert.equal(metric('32–212 °F'), '0–100 °C');
});

test('US mode localizes decimal marks and converts a whole range together',()=>{
  const us = setup('sk','us').displayRecipeMeasures;
  assert.equal(us('200g špagiet, 1,5 kg mäsa'), '7,05 oz špagiet, 3,31 lb mäsa');
  assert.equal(us('250 ml mlieka'), '1,06 cups mlieka');
  assert.equal(us('1 až 2 dl vody'), '0,42–0,85 cup vody');
  assert.equal(us('Peč pri 180–200 °C 15 min.'),'Peč pri 356–392 °F 15 min.');
  assert.equal(us('−40℃'), '-40 °F');
  assert.equal(us('½ tsp salt, 1 cup milk'), '½ tsp salt, 1 cup milk');
  assert.equal(us('5 lyžíc oleja, 1 ČL soli'), '5 tbsp oleja, 1 tsp soli');
});

test('original, unlabelled, ambiguous, unsupported and explicitly paired measures are preserved',()=>{
  const display = setup().displayRecipeMeasures;
  const raw='1 cup, 2 kg, 150 °C';
  assert.equal(display(raw),raw);
  assert.equal(display(raw,'unknown'),raw);
  for (const sample of ['1/0 cup', '4 eggs', '1 lime', '3 gélové kapsuly', '1 kgf', '2 hrnčeky múky',
      '½ štipky', '250 mg', '2 hours 15 min', '1 cup (240 ml)', '1,000 g','1 000 g','1.000 oz','1 pinch']) {
    for(const mode of ['metric','us']) assert.equal(display(sample,mode),sample);
  }
});

test('changing portions precedes conversion, never rewriting recipe or stored shop rows',()=>{
  const c=setup('sk','metric');
  const ingredients=Object.freeze(['1 1/2 cups mlieka','8 oz múky','2 vajcia']);
  const scaled=c.scaleIngredients(ingredients,2,3);
  assert.equal(scaled[0],'2,25 cups mlieka');
  assert.equal(c.ingredientLine(scaled[0]),'<b>532 ml</b> mlieka');
  assert.equal(c.ingredientLine(scaled[1]),'<b>340 g</b> múky');
  assert.equal(c.ingredientLine(scaled[2]),'3 vajcia');
  assert.equal(c.scaleAmount('1 000 g',2),'1 000 g');
  assert.equal(c.scaleAmount('1 cup (240 ml) milk',2),'2 cup (480 ml) milk');
  assert.equal(c.scaleAmount('.5 cup',2),'1 cup');
  assert.equal(c.scaleAmount('1,000 g',2),'1,000 g');
  const row=Object.freeze({name:scaled[0],source:'recipe-detail'});
  vm.runInContext(section('js/shopping.js','function shoppingItemName','// Shared by Tasks'),c);
  assert.equal(c.friendlyQuantity(c.shopQuantityFields(row).name),'532 ml mlieka');
  c.appSettings.recipeUnits='original';
  assert.equal(c.friendlyQuantity(c.shopQuantityFields(row).name),'2¼ cups mlieka');
  assert.equal(row.name,'2,25 cups mlieka');
  assert.equal(ingredients[0],'1 1/2 cups mlieka');
});

test('seven locales have distinct labels, one selected option and consistent measures',()=>{
  for(const [lang, word] of Object.entries({sk:'lyžice',en:'tbsp',fr:'cuillères à soupe',de:'EL',cs:'lžíce',pl:'łyżki',es:'cucharadas'})){
    const c=setup(lang,'us');
    assert.equal(c.displayRecipeMeasures('2 '+word),'2 tbsp');
    const html=c.measurePicker();
    assert.equal(html.match(/aria-pressed="true"/g).length,1);
    assert.match(html,/data-measure="us" aria-pressed="true"/);
    assert.equal(new Set(c.measureCopy().slice(2,5)).size,3);
    assert.doesNotMatch(html,/undefined/);
  }
  assert.match(read('js/onboarding.js'),/measurePicker\(\)/);
  assert.match(read('js/ui.js'),/measurePicker\(\)/);
});
