const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const shop = fs.readFileSync(require.resolve('../js/shopping.js'), 'utf8');
const core = fs.readFileSync(require.resolve('../js/core.js'), 'utf8');
const snippets = shop.slice(shop.indexOf('function saveShopItems()'), shop.indexOf('const SHOP_UNIT_ALIASES')) +
  shop.slice(shop.indexOf('function shoppingRows('), shop.indexOf('function generateShopId(')) +
  core.slice(core.indexOf('function pushFamilyShoppingCheck('), core.indexOf('function pushToFirebase('));
const settled = () => new Promise(resolve => setImmediate(resolve));
function client() {
  const values = new Map(), writes = new Map();
  const c = vm.createContext({localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},
    familyWrites:writes, updateFamilyWriteStatus(){}, getDeviceId:()=> 'synthetic', shopItems:[]});
  vm.runInContext(snippets,c);
  return {c,values,writes};
}
const rows = [{id:'first',source:'manual',checked:false,createdAt:9,updatedAt:10,updatedBy:'a'},
  {id:'second',source:'manual',checked:false,createdAt:9,updatedAt:11,updatedBy:'a'}];
test('marking first item does not stamp second; remaining client accepts a newer mark on second',()=>{
  const {c,values}=client();
  values.set('shoppingItems',JSON.stringify(rows));c.shopItems=structuredClone(rows);c.shopItems[0].checked=true;
  c.saveShopItems();assert.equal(c.shopItems[1].updatedAt,11);
  const remote=c.updateRemoteShoppingCheck(rows,'second',true,20,'other');
  const merged=c.mergeShoppingItems(c.shopItems,remote);
  assert.equal(merged.find(x=>x.id==='first').checked,true);
  assert.equal(merged.find(x=>x.id==='second').checked,true);
});
test('transaction preserves sibling rows, array/sparse snapshots, explicit undo, and deletion',async()=>{
  const a=client(), b=client();
  let db={'0':structuredClone(rows[0]),'4':structuredClone(rows[1])};
  const ref={child(path){assert.equal(path,'shoppingItems');return {
    once:async()=>({val:()=>db}),
    transaction:async(update,callback,local)=>{
      assert.equal(local,false);
      const next=update(db); if(!next)return {committed:false}; db=next; return {committed:true};
    }
  };}};
  a.c.familyDbRef=b.c.familyDbRef=ref;
  a.c.pushFamilyShoppingCheck('first',true,30);b.c.pushFamilyShoppingCheck('second',true,31);
  await settled();
  assert.equal(db['0'].checked,true);assert.equal(db['4'].checked,true);
  assert.equal(a.writes.get('shoppingItems:first').state,'shared');
  b.c.pushFamilyShoppingCheck('second',false,32);await settled();
  assert.equal(db['0'].checked,true);assert.equal(db['4'].checked,false);
  delete db['0'];a.c.pushFamilyShoppingCheck('first',true,33);await settled();
  assert.equal(db['0'],undefined);assert.equal(a.writes.get('shoppingItems:first').state,'error');
});
test('rejects stale request after switched family or newer tap on the same row',async()=>{
  const {c,writes}=client();
  let resolveFirst;const wait = new Promise(resolve=>{resolveFirst=resolve;});
  let db=structuredClone(rows), onceCount=0,calls=0;
  let ref={child(){return {once:()=>++onceCount===1?wait:Promise.resolve(),transaction:async f=>{calls++; db=f(db); return {committed:true};}}}};
  c.familyDbRef=ref;
  c.pushFamilyShoppingCheck('first',true,20);c.pushFamilyShoppingCheck('first',false,21);
  await settled();resolveFirst();await settled();
  assert.equal(calls,1);assert.equal(db[0].checked,false);
  assert.equal(writes.get('shoppingItems:first').state,'shared');
});
