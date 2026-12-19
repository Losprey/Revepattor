const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/recipes.js'), 'utf8');
const context = vm.createContext({ URL, setTimeout, clearTimeout });
vm.runInContext(source.slice(source.indexOf('function importPhotoCandidates'), source.indexOf('async function showImportReview')), context);
const page = { querySelectorAll(selector) {
  if (selector.startsWith('meta[property="og:image"')) return [{ content: '/logo.png' }, { content: 'social.jpg' }];
  return [];
} };
const resolve = image => Array.from(context.importPhotoCandidates({ image }, page, 'https://food.test/recipes/soup'));
test('recipe photo formats resolve against the recipe page before social photos', () => {
  assert.deepEqual(resolve('dish.jpg'), ['https://food.test/recipes/dish.jpg', 'https://food.test/recipes/social.jpg']);
  assert.deepEqual(resolve([{ contentUrl: '//cdn.test/soup.jpg', url: '/alt.png' }, '/alt.png', {url: '../meal.webp'}]),
    ['https://cdn.test/soup.jpg', 'https://food.test/alt.png', 'https://food.test/meal.webp', 'https://food.test/recipes/social.jpg']);
  assert.deepEqual(resolve(['data:image/png,abc', 'javascript:void(0)', {}, null, '#logo']), ['https://food.test/recipes/social.jpg']);
});
test('failed image and tracking pixel yield to a loadable alternate or an empty result', async () => {
  const image = { set src(url) {
    this.naturalWidth = this.naturalHeight = url === 'pixel' ? 1 : 100;
    queueMicrotask(() => url === 'broken' ? this.onerror() : this.onload());
  }};
  const review = {isConnected:true};
  assert.equal(await context.selectImportPhoto(['broken','pixel','meal'], review, image), 'meal');
  assert.equal(await context.selectImportPhoto(['broken','pixel'], review, image), '');
});

test('accepted source photo is saved through the ordinary recipe form', async () => {
  const fields = new Map();
  const field = id => {
    if (!fields.has(id)) fields.set(id, {value:'',src:'',style:{display:'none'},dispatchEvent() {}});
    return fields.get(id);
  };
  let stored;
  const recipeForm = vm.createContext({
    document: {getElementById:field}, Event, openFormModal() {}, importedRecipeSource:null,
    setValueSafe:(id, value) => { field(id).value=String(value); }, setTextSafe() {}, t:sk=>sk,
    autoSeasonTag:()=>({tags:[]}), clearValidationErrors() {}, sanitizeNutrition:()=>({hasWarnings:false}),
    editingId:null, editingOriginal:null, recipes:[], closeModal() {}, render() {}, commitRecipes:changes=>{ stored=changes.map(c=>c.after); return true; }
  });
  vm.runInContext(source.slice(source.indexOf('function fillImportedRecipe'), source.indexOf('function importPhotoCandidates')), recipeForm);
  vm.runInContext(source.slice(source.indexOf('function saveRecipe()'), source.indexOf('// ======================== PREPOČET')), recipeForm);
  const image='https://food.test/dish.jpg', url='https://food.test/recipes/soup';
  recipeForm.fillImportedRecipe({name:'Soup',ingredients:'Water',steps:'Boil',image,source:url,portions:4});
  await recipeForm.saveRecipe();
  assert.equal(stored[0].image,image);
  assert.equal(stored[0].source,url);
  assert.equal(stored[0].imageData,'');
});
