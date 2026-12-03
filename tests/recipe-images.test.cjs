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
