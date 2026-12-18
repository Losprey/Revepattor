const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const taskSource = fs.readFileSync(require.resolve('../js/tasks.js'), 'utf8');
const shoppingSource = fs.readFileSync(require.resolve('../js/shopping.js'), 'utf8');
const dataSource = fs.readFileSync(require.resolve('../js/data.js'), 'utf8');
const calendar = dataSource.slice(dataSource.indexOf('function getWeekKey('), dataSource.indexOf('function getWeekLabel('));
const settled = () => new Promise(resolve => setImmediate(resolve));
const plain = entry => JSON.parse(JSON.stringify(entry));

function setup(source, values = new Map(), familyCode = 'SYNTHETIC') {
  const elements = new Map(), pushes = [], messages = [], writes = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {value:'', textContent:'', validity:{badInput:false},
      style:{display:'none'}, classList:{add(){},remove(){}}, focus(){}});
    return elements.get(id);
  };
  const ctx = vm.createContext({
    localStorage:{getItem:key=>values.get(key) ?? null,setItem:(key,value)=>values.set(key,value)},
    document:{getElementById:element,querySelector:()=>({dataset:{cat:'other'}}),
      querySelectorAll:()=>[],addEventListener(){}},
    familyWrites:writes, familyCode, familyDbRef:null, storeNs:'guest_', authUser:null,
    lang:'en', t:(_,en)=>en, localizedPhrase:(_,en)=>en,
    haptic(){}, showToast:(...args)=>messages.push(args), getDeviceId:()=> 'synthetic-device',
    sendPushToFamily:(...args)=>pushes.push(args), updateFamilyWriteStatus(){}, setTimeout(){}, clearTimeout(){},
    reloadFromLocalStorage:(key, array)=>{ if (key === 'tasks') vm.runInContext('loadTasks()', ctx); }
  });
  vm.runInContext(source,ctx);
  const run = script => vm.runInContext(script,ctx);
  return {ctx, run, values, messages, writes, pushes, element};
}
const task = (id, rest={}) => ({id, title:id, date:'2026-12-06', time:'', category:'other', priority:'medium',
  repeat:'none', note:'', completed:false, completedDate:'', source:'manual', ...rest});
const shopItem = (name, rest={}) => ({id:'i', name, amount:'1', unit:'l', category:'other', source:'manual', note:'', ...rest});
const runTasks = client => plain(client.run('tasks'));

function taskClient(values) {
  const client = setup(calendar + taskSource + '\nrenderTasks=()=>{};renderTaskWidget=()=>{};', values);
  client.add = row => {
    const before = runTasks(client);
    client.ctx.row = row;
    client.run('tasks.push(row);saveTasks();');
    client.ctx.before = before;
    return client.run('queueFamilyTaskChanges(before)');
  };
  return client;
}
function fakeServer(initial) {
  let db = structuredClone(initial);
  let reject = false;
  const ref = {child(path) {
    assert.equal(path,'tasks');
    return {
      once:async()=>({val:()=>db}),
      transaction:async(update,callback,local)=>{
        assert.equal(local,false);
        if (reject) throw new Error('test network error');
        const next=update(db);
        if(next===undefined)return {committed:false};
        db=plain(next);
        return {committed:true,snapshot:{val:()=>db}};
      }
    };
  }};
  return {ref, get:()=>db, reject:val=>{reject=val;}};
}

test('reopened client uploads offline task without removing online additions or sparse legacy rows',async()=>{
  const existing = task('weekly'), server=fakeServer({8:existing});
  const a=taskClient(), b=taskClient();
  a.values.set('tasks',JSON.stringify([existing])); a.run('loadTasks()');
  assert.equal(await a.add(task('offline')),false);
  b.ctx.familyDbRef=server.ref; b.values.set('tasks',JSON.stringify([existing])); b.run('loadTasks()');
  assert.equal(await b.add(task('online')),true);
  const reopened=taskClient(a.values); reopened.ctx.familyDbRef=server.ref; reopened.run('loadTasks()');
  assert.equal(await reopened.run('flushFamilyTaskChanges()'),true);
  assert.deepEqual(Object.values(server.get()).map(t=>t.id),['weekly','online','offline']);
  assert.equal(server.get()['8'].id,'weekly');
  assert.deepEqual(JSON.parse(a.values.get('pendingFamilyTasks:SYNTHETIC')),[]);
  assert.equal(reopened.writes.get('tasks').state,'shared');
});

test('scoped retry, patch and delete do not recreate remote removals; explicit undo restores',async()=>{
  const server=fakeServer({0:task('unrelated'),7:task('edited',{note:'online note'})});
  const a=taskClient(); a.ctx.familyDbRef=server.ref;
  server.reject(true);
  a.ctx.ops=[{id:'edited',kind:'patch',fields:{completed:true}}];
  assert.equal(await a.run('enqueueFamilyTaskOperations(ops)'),false);
  server.reject(false); a.ctx.familyCode='OTHER';
  assert.equal(await a.run('flushFamilyTaskChanges()'),true);
  assert.equal(server.get()['7'].completed,false);
  a.ctx.familyCode='SYNTHETIC';
  assert.equal(await a.run('flushFamilyTaskChanges()'),true);
  assert.equal(server.get()['7'].completed,true);
  assert.equal(server.get()['7'].note,'online note');
  a.ctx.ops=[{id:'edited',kind:'remove'},{id:'edited',kind:'patch',fields:{note:'stale edit'}}];
  await a.run('enqueueFamilyTaskOperations(ops)');
  assert.deepEqual(Object.values(server.get()).map(t=>t.id),['unrelated']);
  a.ctx.ops=[{id:'edited',kind:'create',row:task('edited')}];
  await a.run('enqueueFamilyTaskOperations(ops)');
  assert.deepEqual(Object.values(server.get()).map(t=>t.id),['unrelated','edited']);
});

test('upgrade baseline recognizes a final remote deletion while preserving a local unsynced draft',()=>{
  const a=taskClient();
  a.values.set('remoteCollectionBaseline:tasks',JSON.stringify({family:'SYNTHETIC',snapshot:JSON.stringify([task('remote')])}));
  a.ctx.before=[task('remote'),task('local')]; a.ctx.serverValue=null;
  assert.deepEqual(plain(a.run("acceptFamilyTaskSnapshot('SYNTHETIC', before, serverValue)")).map(t=>t.id),['local']);
});

test('shopping edit changes only fields touched after open and reports a remote deletion',()=>{
  const a=setup(shoppingSource+'\nrenderShoppingList=()=>{};');
  function remote(rows){a.values.set('shoppingItems',JSON.stringify(rows));a.run('loadShopItems()');}
  remote([shopItem('Milk')]);a.run("openAddItemSheet('i')");remote([shopItem('Oat milk',{note:'online'})]);
  a.element('shop-item-amount').value='2';a.run('saveShopItem()');
  assert.equal(a.run('shopItems[0].name'),'Oat milk');
  assert.equal(a.run('shopItems[0].note'),'online');
  assert.equal(a.run('shopItems[0].amount'),'2');
  remote([shopItem('Milk')]);a.run("openAddItemSheet('i')");remote([]);
  a.element('shop-item-amount').value='2';a.run('saveShopItem()');
  assert.equal(a.run('shopItems.length'),0);
  assert.match(a.element('shop-entry-status').textContent,/Changes were not saved/);
  assert.equal(a.element('shop-item-status').textContent, 'Item saved on this device.');
  assert.equal(a.messages.length,0, 'success is announced inline, without a second toast');
});

test('new task announces title once after the family write; edits and local drafts do not notify',async()=>{
  const a=taskClient();
  a.run('flushFamilyTaskChanges=async()=>true;');
  a.element('task-title').value='Buy apples';a.run('saveTask()');
  await settled();
  assert.deepEqual(plain(a.pushes),[['✅ New task','Guest: Buy apples','tasks']]);
  const id=a.run('tasks[0].id');a.ctx.editId=id;
  a.run('openTaskSheet(editId)');
  a.element('task-note').value='added note';a.run('saveTask()');
  await settled();
  assert.equal(a.pushes.length,1);
  a.ctx.familyCode='';a.element('task-edit-id').value='';
  a.element('task-title').value='Local draft';a.run('saveTask()');
  await settled();
  assert.equal(a.pushes.length,1);
});


test('quick add shares a new task only after the family write', async () => {
  const a=taskClient();
  let resolve;
  a.ctx.shared=new Promise(r=>{ resolve=r; });
  a.run('flushFamilyTaskChanges=()=>shared;');
  a.element('tw-quick-input').value='Make lunch';
  a.run('quickAddTask()');
  assert.equal(a.run('tasks.length'),1);
  assert.equal(a.pushes.length,0);
  resolve(true);
  await settled();
  assert.deepEqual(plain(a.pushes),[['✅ New task','Guest: Make lunch','tasks']]);
});
