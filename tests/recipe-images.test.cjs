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
  assert.equal(context.getRecipeImageSource({ id: 91, name: 'Brokolicové pyré' }), '');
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
  assert.match(context.getRecipeImageSource(compote), /Apfelkompott\.jpg/);
  assert.equal(context.getRecipeImageSource({...compote,name:'Slivkový kompót'}), '');
  assert.equal(compote.image, 'https://placehold.co/400x300');
});
