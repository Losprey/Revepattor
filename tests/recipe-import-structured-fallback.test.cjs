const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../js/recipes.js'), 'utf8');
const cooking = fs.readFileSync(path.join(__dirname, '../js/cooking.js'), 'utf8');
const part = (text, start, end) => text.slice(text.indexOf(start), text.indexOf(end, text.indexOf(start)));
const box = vm.createContext({URL, norm: s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,''),
  recipeCategoryLabels:{Polievky:'Soups'}, canonicalRecipeCategory:s=>s});
vm.runInContext(part(source, 'function cleanHtml', 'function parseRecipeSourceUrl') +
  part(source, 'function parseImportedServings', 'function fillImportedRecipe') +
  part(source, 'function importPhotoCandidates', 'async function selectImportPhoto') +
  part(cooking, 'function cookingStepDurationSeconds', '// ======================== COOKING MODE') +
  part(source, 'function importedRecipeTimeMinutes', 'let importRequestVersion'), box);

function fixture() {
  const paragraph = (innerHTML, nextElementSibling) => ({tagName:'P', innerHTML, nextElementSibling});
  const serveHeading = {tagName:'H2', textContent:'Servírovanie', nextElementSibling:paragraph('Podávame so šalátom.', {
    tagName:'FOOTER',nextElementSibling:paragraph('This footer must not become a cooking step.')
  })};
  const heading = {tagName:'H2', textContent:'POSTUP:', nextElementSibling:paragraph('Nakrájame zeleninu.', paragraph('Zmes dusíme.', serveHeading))};
  const article = {querySelectorAll(selector) {
    return selector === '.ing li' ? [{textContent:'1.5 hrnčeka zeleniny'},{textContent:'200 g fazule'},{textContent:'soľ'}] : [heading,serveHeading];
  }};
  return {querySelector:selector => selector === '.article-content' ? article : null,querySelectorAll:()=>[]};
}

test('malformed Lidl metadata recovers the visible ingredients and instructions without guessing', () => {
  const page = fixture();
  const url = new URL('https://kuchynalidla.sk/recepty/testovacia-polievka');
  const data = box.buildImportedRecipeData({
    name:'Polievka', recipeIngredient:'Surovinyzeleninafazuľa',
    recipeInstructions:'Potrebujemepanvicu<br>POSTUPNasekáme', prepTime:'PT60M',cookTime:'PT0M',
    image:'/photo.jpg',recipeYield:'4 porcie',recipeCategory:'Polievky'
  },page,url);
  assert.equal(data.ingredients,'1.5 hrnčeka zeleniny\n200 g fazule\nsoľ');
  assert.equal(data.steps,'Nakrájame zeleninu.\nZmes dusíme.\nPodávame so šalátom.');
  assert.equal(data.time,60);
  assert.equal(data.portions,4);
  assert.equal(data.source,url.href);
  assert.equal(data.photoCandidates[0],'https://kuchynalidla.sk/photo.jpg');
});

test('trusted structured lists win and foreign publisher markup is not treated as Lidl', () => {
  const recipe = {recipeIngredient:['herbs','broth'],
    recipeInstructions:[{'@type':'HowToSection',itemListElement:[{'@type':'HowToStep',text:'Pour.'},{'@type':'HowToStep',text:'Stir.'}]}],
    prepTime:'PT10M',cookTime:'PT20M',totalTime:'PT45M'};
  for (const host of ['kuchynalidla.sk','kuchynalidla.sk.example.com','other.test']) {
    const data = box.buildImportedRecipeData(recipe, fixture(), new URL('https://'+host+'/recepty/soup'));
    assert.equal(data.ingredients,'herbs\nbroth');
    assert.equal(data.steps,'Pour.\nStir.');
    assert.equal(data.time,45);
  }
  assert.equal(box.readLidlRecipeMarkup(fixture(), new URL('https://kuchynalidla.sk.example.com/recepty/soup')),null);
  assert.equal(box.readLidlRecipeMarkup(fixture(), new URL('https://kuchynalidla.sk/blog/soup')),null);
});

test('other recipe sources keep multiline lists and use prep plus cook only when total is absent', () => {
  assert.deepEqual(Array.from(box.extractImportedRecipeIngredients('<ul><li>1.5 cups water</li><li>2 eggs</li></ul>')),['1.5 cups water','2 eggs']);
  assert.deepEqual(Array.from(box.extractImportedRecipeIngredients('one\ntwo\nthree')),['one','two','three']);
  assert.equal(box.importedRecipeDuration({prepTime:'PT10M',cookTime:'PT20M'}),30);
  assert.equal(box.importedRecipeDuration({prepTime:'PT5M30S',cookTime:'PT20M30S'}),26);
  assert.equal(box.importedRecipeDuration({totalTime:'PT40M',prepTime:'PT10M',cookTime:'PT20M'}),40);
  assert.equal(box.importedRecipeDuration({cookTime:'PT15M'}),15);
  assert.equal(box.importedRecipeDuration({prepTime:'PT60M',cookTime:'PT0M'}),60);
  assert.equal(box.importedRecipeDuration({}),30);
});
