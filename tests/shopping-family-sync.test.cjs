const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const shop = fs.readFileSync(require.resolve('../js/shopping.js'), 'utf8');
const core = fs.readFileSync(require.resolve('../js/core.js'), 'utf8');
const snippets = shop.slice(shop.indexOf('function saveShopItems()'), shop.indexOf('const SHOP_UNIT_ALIASES')) +
  shop.slice(shop.indexOf('function shoppingRows('), shop.indexOf('function confirmShoppingIngredientChoices(')) +
  core.slice(core.indexOf('const familyShoppingRuns'), core.indexOf('function pushToFirebase('));
function client(values = new Map(), name = 'a') {
  const writes = new Map();
  const c = vm.createContext({localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},
    familyWrites:writes, familyCode:'TEST', familyDbRef:null, storeNs:'guest_',
    updateFamilyWriteStatus(){}, reloadFromLocalStorage(){}, getDeviceId:()=>name, shopItems:[]});
  vm.runInContext(snippets,c);
  return {c,values,writes};
}
const rows = [{id:'first',source:'manual',name:'milk',checked:false,createdAt:9,updatedAt:10,updatedBy:'a'},
  {id:'second',source:'manual',name:'flour',checked:false,createdAt:9,updatedAt:11,updatedBy:'a'}];
const makeRow = (id, name=id) => ({id, source:'manual', name, checked:false});
const toPlain = value => JSON.parse(JSON.stringify(value));
function fakeServer(initial) {
  let db = structuredClone(initial);
  let reject = false;
  const ref = {child(path) {
    assert.equal(path,'shoppingItems');
    return {
      once:async()=>({val:()=>db}),
      transaction:async(update,callback,local)=>{
        assert.equal(local,false);
        if (reject) throw new Error('test network error');
        const next=update(db);
        if(next===undefined)return {committed:false};
        db=toPlain(next);
        return {committed:true,snapshot:{val:()=>db}};
      }
    };
  }};
  return {ref, get:()=>db, reject:val=>{reject=val;}};
}
test('saving one shopping check emits a field patch and never stamps sibling rows',()=>{
  const {c,values}=client();
  values.set('shoppingItems',JSON.stringify(rows));c.shopItems=structuredClone(rows);c.shopItems[0].checked=true;
  const [change]=toPlain(c.saveShopItems());
  assert.equal(c.shopItems[1].updatedAt,11);
  assert.deepEqual(change.fields,{checked:true});
  assert.equal(change.id,'first');
});
test('offline addition resumed after reload preserves concurrent online additions and sparse legacy rows',async()=>{
  const a=client(), b=client();
  const server=fakeServer({'0':rows[0],'8':rows[1]});
  a.values.set('shoppingItems',JSON.stringify(rows));
  a.c.shopItems=[...structuredClone(rows),makeRow('apple')];
  assert.equal(await a.c.queueFamilyShoppingChanges(a.c.saveShopItems()),false);
  assert.equal(JSON.parse(a.values.get('pendingFamilyShopping:TEST')).length,1);
  b.c.familyDbRef=server.ref;b.values.set('shoppingItems',JSON.stringify(rows));
  b.c.shopItems=[...structuredClone(rows),makeRow('banana')];
  assert.equal(await b.c.queueFamilyShoppingChanges(b.c.saveShopItems()),true);
  const reopened=client(a.values);
  reopened.c.familyDbRef=server.ref;
  assert.equal(await reopened.c.flushFamilyShoppingChanges(),true);
  const result=server.get();
  assert.equal(result['0'].id,'first');
  assert.equal(result['8'].id,'second');
  assert.deepEqual(Object.values(result).map(row=>row.id),['first','second','banana','apple']);
  assert.deepEqual(JSON.parse(a.values.get('pendingFamilyShopping:TEST')),[]);
  assert.equal(reopened.writes.get('shoppingItems').state,'shared');
});
test('edits update touched fields; a pending patch never resurrects a deleted row; explicit undo can restore it',async()=>{
  const {c,values}=client();
  const server=fakeServer({'0':{...rows[0], note:'from second client'},'7':rows[1]});
  c.familyDbRef=server.ref;values.set('shoppingItems',JSON.stringify(rows));
  c.shopItems=structuredClone(rows);c.shopItems[0].checked=true;
  assert.equal(await c.queueFamilyShoppingChanges(c.saveShopItems()),true);
  assert.equal(server.get()['0'].note,'from second client');
  assert.equal(server.get()['0'].checked,true);
  await c.queueFamilyShoppingChanges([{id:'first',kind:'remove'}]);
  assert.equal(server.get()['0'],undefined);
  await c.queueFamilyShoppingChanges([{id:'first',kind:'patch',fields:{checked:false},device:'other'}]);
  assert.equal(server.get()['0'],undefined);
  assert.equal(server.get()['7'].id,'second');
  await c.queueFamilyShoppingChanges([{id:'first',kind:'create',row:rows[0]}]);
  assert.equal(server.get()['8'].id,'first');
});
test('fresh snapshots hide pending deletes and retain guest items and pending additions',()=>{
  const {c,values}=client();
  const old = [...rows,makeRow('guest')];
  values.set('remoteShoppingIds:TEST',JSON.stringify(rows.map(row=>row.id)));
  values.set('pendingFamilyShopping:TEST',JSON.stringify([
    {id:'second',kind:'remove'}, {id:'apple',kind:'create',row:makeRow('apple')}
  ]));
  const result = toPlain(c.mergeFamilyShoppingSnapshot('TEST',old,{4:rows[1],5:makeRow('banana')}));
  assert.deepEqual(result.map(row=>row.id),['guest','banana','apple']);
});
test('failed transactions retain changes for a retry without sharing them with a different family',async()=>{
  const {c,values,writes}=client();
  const server=fakeServer(rows);
  c.familyDbRef=server.ref;server.reject(true);
  assert.equal(await c.queueFamilyShoppingChanges([{id:'apple',kind:'create',row:makeRow('apple')}]),false);
  assert.equal(writes.get('shoppingItems').state,'error');
  c.familyCode='OTHER';server.reject(false);
  assert.equal(await c.flushFamilyShoppingChanges(),true);
  assert.equal(c.shoppingJournalKey('OTHER'),'pendingFamilyShopping:OTHER');
  assert.equal(JSON.parse(values.get('pendingFamilyShopping:TEST')).length,1);
  c.familyCode='TEST';
  assert.equal(await c.flushFamilyShoppingChanges(),true);
  assert.deepEqual(Object.values(server.get()).map(row=>row.id),['first','second','apple']);
});
