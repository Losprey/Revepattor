const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = name => fs.readFileSync(require.resolve('../js/'+name), 'utf8');
test('German registers all keyed labels and uses German count forms', () => {
  const box=vm.createContext({setTimeout(){},lang:'de'});
  const languages=vm.runInContext(source('i18n.js')+'; LANG',box);
  assert.deepEqual(Object.keys(languages.de).sort(),Object.keys(languages.en).sort());
  assert.equal(languages.de.uiCloseCookingMode,'Kochmodus schließen');
  assert.equal(box.countLabel(1,'recipes','fallback'),'Rezept');
  assert.equal(box.countLabel(2,'recipes','fallback'),'Rezepte');
});
test('German translates all shopping categories including data-driven labels', () => {
  const box=vm.createContext({setTimeout(){},lang:'de'});
  const data=source('data.js'), shop=source('shopping.js');
  vm.runInContext(source('i18n.js')+'\n'+
    data.slice(data.indexOf('function localizedPhrase'),data.indexOf('function closeRecipeLocaleDialog'))+
    shop.slice(shop.indexOf('const SHOP_CATEGORIES'),shop.indexOf('function loadShopItems')),box);
  for(const [id,label,en] of vm.runInContext('SHOP_CATEGORIES.map(c=>[c.id,shopCatLabel(c.id),c.nameEn])',box))
    assert.ok(label && label!==en,id);
  assert.equal(box.shopCatLabel('meat'),'Fleisch und Fisch');
});
