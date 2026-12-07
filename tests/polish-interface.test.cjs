const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = name => fs.readFileSync(require.resolve('../js/'+name), 'utf8');
test('Polish registers all keyed labels and uses Polish count forms', () => {
  const box=vm.createContext({setTimeout(){},lang:'pl'});
  const languages=vm.runInContext(source('i18n.js')+'; LANG',box);
  assert.deepEqual(Object.keys(languages.pl).sort(),Object.keys(languages.en).sort());
  assert.equal(languages.pl.uiCloseCookingMode,'Zamknij tryb gotowania');
  for(const [count,form] of [[0,'przepisów'],[1,'przepis'],[2,'przepisy'],[5,'przepisów'],[12,'przepisów'],[22,'przepisy']])
    assert.equal(box.countLabel(count,'recipes','fallback'),form);
});
test('Polish translates all shopping categories including data-driven labels', () => {
  const box=vm.createContext({setTimeout(){},lang:'pl'});
  const data=source('data.js'), shop=source('shopping.js');
  vm.runInContext(source('i18n.js')+'\n'+
    data.slice(data.indexOf('function localizedPhrase'),data.indexOf('function closeRecipeLocaleDialog'))+
    shop.slice(shop.indexOf('const SHOP_CATEGORIES'),shop.indexOf('function loadShopItems')),box);
  for(const [id,label,en] of vm.runInContext('SHOP_CATEGORIES.map(c=>[c.id,shopCatLabel(c.id),c.nameEn])',box))
    assert.ok(label && label!==en,id);
  assert.equal(box.shopCatLabel('meat'),'Mięso i ryby');
});
