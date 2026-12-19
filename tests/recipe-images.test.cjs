const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/ai.js'), 'utf8'), context);
const cheese = { id: 13, name: 'Vyprážaný syr', image: 'https://placehold.co/400x300' };

test('a catalog photo belongs to its dish, including after editing or importing', () => {
  assert.equal(context.getRecipeImageSource(cheese), 'images/recipes/13.jpg');
  assert.equal(context.getRecipeImageSource({ ...cheese, name: 'Toast' }), '');
  assert.equal(context.getRecipeImageSource({ id: 91, name: 'Hrachové pyré' }), '');
});

test('explicit recipe photos take precedence and carry no catalog credit', () => {
  const recipe = { ...cheese, image: 'https://example.com/my-dish.jpg' };
  assert.equal(context.getRecipeImageSource(recipe), recipe.image);
  assert.equal(context.renderRecipeImageCredit(recipe, recipe.image), '');
  recipe.imageData = 'data:image/png;base64,AA==';
  assert.equal(context.getRecipeImageSource(recipe), recipe.imageData);
});

test('existing user-created recipes get an exact Slovak or English catalog match without changing stored data', () => {
  const manual = { id: 1770000000000000, name: '  VYPRÁŽANÝ   SYR  ' };
  assert.equal(context.getRecipeImageSource(manual), 'images/recipes/13.jpg');
  assert.equal(context.getRecipeImageSource({ ...manual, name: 'Fried cheese' }), 'images/recipes/13.jpg');
  assert.equal(context.getRecipeImageSource({ ...manual, name: 'Babkin vyprážaný syr' }), '');
  assert.equal(context.getRecipeImageSource({ ...manual, source: 'https://example.com/recipe' }), '');
  assert.equal(context.getRecipeImageSource({ ...manual, imageData: 'data:image/png;base64,AA==' }), 'data:image/png;base64,AA==');
  assert.equal(context.getRecipeImageSource({ ...manual, image: 'https://example.com/own.webp' }), 'https://example.com/own.webp');
  assert.equal(Object.keys(manual).length, 2);
});

test('previously saved apple compote uses the real Commons photo without changing saved recipes', () => {
  const compote = { id:60, name:'Jablkový kompót', image:'https://placehold.co/400x300' };
  assert.equal(context.getRecipeImageSource(compote), 'images/recipes/60.webp');
  assert.equal(context.getRecipeImageSource({...compote,name:'Slivkový kompót'}), '');
  assert.equal(compote.image, 'https://placehold.co/400x300');
});

test('fixed photo entries belong to existing built-ins and their assets and credits ship together', () => {
  const root = path.join(__dirname, '..');
  const photos = vm.runInContext('DEFAULT_RECIPE_PHOTOS', context);
  const recipes = JSON.parse(fs.readFileSync(path.join(root, 'recipes-default.json')));
  const credits = fs.readFileSync(path.join(root, 'images/recipes/CREDITS.md'), 'utf8');
  for (const [id, photo] of Object.entries(photos)) {
    assert.equal(recipes.find(r => String(r.id) === id).name, photo.name);
    assert.ok(photo.url.startsWith('images/recipes/'),photo.url);
    assert.equal(context.getRecipeImageSource({id:Number(id),name:photo.name}),photo.generated ? '' : photo.url);
    assert.ok(fs.existsSync(path.join(root, photo.url)), photo.url);
    assert.ok(credits.includes(path.basename(photo.url)), photo.url);
    if (photo.generated) assert.equal(photo.source, undefined);
    else assert.ok(photo.source && photo.license);
  }
  assert.equal(Object.keys(photos).length, recipes.length);
  assert.equal(Object.values(photos).filter(p => p.generated).length, 13);
});

test('recipes and cooking do not run online title-based photo search', () => {
  const root = path.join(__dirname, '..');
  for (const file of ['build.sh', 'js/recipes.js', 'js/cooking.js', 'dist/app.min.js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, file), 'utf8'),
      /(?:recipe-online-photos\.js|requestOnlineRecipePhoto|lookupOnlineRecipePhoto|api\.openverse\.org|wbsearchentities)/);
  }
});

test('photo credit is available in recipe detail and under the cooking image, never over the grid image', () => {
  const root = path.join(__dirname, '..');
  const read = p => fs.readFileSync(path.join(root,p),'utf8');
  assert.match(read('index.html'), /id="cooking-img"[^>]*><\/div>\s+<div id="cooking-image-credit"/);
  const recipes = read('js/recipes.js');
  assert.doesNotMatch(recipes.slice(recipes.indexOf('function renderRecipeCard'), recipes.indexOf('let searchTimer;')), /renderRecipeImageCredit|photo-credit/);
  assert.match(recipes, /id="recipe-image-credit"[^>]*>\${renderRecipeImageCredit/);
  assert.match(read('js/cooking.js'), /creditEl\.innerHTML = credit \|\| ''/);
});

test('legacy synthetic assets are excluded and personal photos keep priority', () => {
  context.t = (sk, en) => en;
  const r = {id:67,name:'Mrkvové pyré'};
  const img = context.getRecipeImageSource(r);
  assert.equal(img,'');
  assert.equal(context.getRecipeImageSource({...r,imageData:'data:image/jpeg;base64,abc'}),'data:image/jpeg;base64,abc');
  assert.equal(context.renderRecipeAIBadge(r,img),'');
  assert.equal(context.renderRecipeImageCredit(r,img),'');
  assert.equal(context.renderRecipeAIBadge(r,'data:image/png;base64,ABCD'),'');
  assert.equal(context.renderRecipeAIBadge(cheese,'images/recipes/13.jpg'),'');
  assert.equal(context.getRecipeImageSource({...r,id:123456}),'');
});
