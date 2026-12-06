const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

function app() {
  const c = vm.createContext({document: {addEventListener: () => {}}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/shopping.js'),'utf8'), c);
  return script => JSON.parse(vm.runInContext('JSON.stringify(' + script + ')', c));
}
const item = (name, amount, unit, category='grain', rest={}) =>
  ({id: name+amount+unit, name, amount, unit, source:'manual', category, ...rest});

test('shopping recognizes normalized and inflected Slovak ingredients without matching inside words', () => {
  const run = app();
  assert.deepEqual(run("['špenát','čerstvého špenátu','soľ','štipka soli','strúhaného parmezánu','vývaru','ryže','spinach','syrup','mrazená zelenina'].map(guessFoodCategory)"),
    ['veg','veg','spice','spice','dairy','canned','grain','veg','drink','frozen']);
});
test('shopping combines compatible measurements and leaves conflicting categories, units and bought rows alone', () => {
  const run = app();
  const items = [item('Ryža','100','g','grain',{note:'first'}), item('ryža','200','grams'),
    item('ryža','1','kg','grain',{note:'bulk'}), item('Ryža','2','ks'),
    item('Ryža','300','g','other'), item('Ryža','600','g','grain',{checked:true}),
    item('Ryža','100','g','grain',{source:'recipe-detail'})];
  const output = run('(shopItems=' + JSON.stringify(items) + ', autoMergeShopItems(), shopItems)');
  assert.deepEqual(output.map(({amount,unit,category,checked,source})=>[amount,unit,category,!!checked,source]),[
    ['1300','g','grain',false,'manual'],['2','ks','grain',false,'manual'],['300','g','other',false,'manual'],
    ['600','g','grain',true,'manual'],['100','g','grain',false,'recipe-detail']
  ]);
  assert.equal(output[0].note, 'first; bulk');
});
test('shopping quantity rejects negative and non-finite values and permits empty quantities', () => {
  const run = app();
  assert.equal(run("Number.isNaN(parseShopAmount('-2'))"), true);
  assert.equal(run("Number.isNaN(parseShopAmount('Infinity'))"), true);
  assert.deepEqual(run("['0','','1,25'].map(parseShopAmount)"), [0,null,1.25]);
});
