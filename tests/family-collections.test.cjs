const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = fs.readFileSync(require('node:path').join(__dirname, '../js/core.js'), 'utf8');
const taskSource = fs.readFileSync(require('node:path').join(__dirname, '../js/tasks.js'), 'utf8');
const receiver = core.slice(core.indexOf('function detachFamilyConnection'), core.indexOf('function migrateLegacyFamilyLink')) +
  core.slice(core.indexOf('const FAMILY_COLLECTION_EMPTY'), core.indexOf('let familyUpload')) +
  taskSource.slice(taskSource.indexOf('const familyTaskRuns'), taskSource.indexOf('function enqueueFamilyTaskOperations'));

const task = { id: 'synthetic-task', title: 'Family task' };
const dinner = { '2026-12-07': {monday: {dinner: 'Family meal'}} };
const childLunch = { '2026-12-07': {tuesday: {lunch: 'Family lunch'}} };

function harness(data = new Map()) {
  const values = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const handlers = new Map();
  const shown = new Map();
  const snapshot = value => ({val: () => value});
  let online = true, renders = 0;
  function makeRef(path) {
    return {
      key: path.split('/').at(-1),
      child: fragment => makeRef(path + '/' + fragment),
      on: (_, cb) => handlers.set(path, cb),
      off() {handlers.delete(path);},
      set() {},
      onDisconnect: () => ({update() {}}),
    };
  }
  const database = Object.assign(() => ({ ref: makeRef }), {ServerValue: {TIMESTAMP: 0}});
  const scope = vm.createContext({
    familyPresenceRef:null,_isOnline:true,migrateFlatMealPlan:value=>value||{},
    firebaseReady: true, firebase: { database }, familyDbRef: null, familyPullFailed: false,
    familyCode: '', storeNs: 'guest_', latestFamilyShoppingSnapshot: null,
    familySessionEpoch: 0, _isSyncing: false,
    familyMembers: {}, familyWrites: new Map(), firebaseListeners: [], localStorage: values,
    updateFamilyWriteStatus() {}, showSyncToast() {}, renderTasks() {}, renderPlanner() {}, renderShoppingList() {},
    refreshActiveTab() {renders++;}, document: {getElementById() {return null;}}, window: {},
    localizedPhrase(_, translated) {return translated;}, getDeviceId() {return 'fake-device';},
    reloadFromLocalStorage(key, value) {shown.set(key, JSON.stringify(value));},
    mergeFamilyShoppingSnapshot: (_, local, remote) => remote ?? local ?? [],
    flushFamilyShoppingChanges() {},
    flushFamilyTaskChanges() {},
    mergeRecipes: (local, remote) => remote,
  });
  vm.runInContext(receiver, scope);
  return {
    connect(code) {scope.familyCode = code; scope.connectToFamily(code);},
    callback: (code, key) => handlers.get('families/' + code + '/' + key),
    emit(code, key, value) {
      if (online) handlers.get('families/' + code + '/' + key)(snapshot(value));
    },
    setOnline: state => {online = state;},
    local: (k, value) => values.setItem(k, JSON.stringify(value)),
    saved: k => values.getItem(k),
    shown: k => shown.get(k),
    data,
    renders: () => renders,
  };
}

test('first null from a family does not affect never-shared local data', () => {
  const x = harness(); x.connect('fake-A');
  x.local('tasks', [task]); x.local('mealPlan', dinner); x.local('mealPlanKids', childLunch);
  for (const path of ['tasks','mealPlan','mealPlanKids']) x.emit('fake-A', path, null);
  assert.equal(x.saved('tasks'), JSON.stringify([task]));
  assert.equal(x.saved('mealPlan'), JSON.stringify(dinner));
  assert.equal(x.saved('mealPlanKids'), JSON.stringify(childLunch));
  assert.equal(x.renders(), 0);
});

test('same-family listener clears the final shared task and adult and child meals after absence', () => {
  const x = harness(); x.connect('fake-A');
  for (const [path, value, empty] of [['tasks',[task],'[]'],['mealPlan',dinner,'{}'],['mealPlanKids',childLunch,'{}']]) {
    x.emit('fake-A', path, value);
    assert.equal(x.shown(path), JSON.stringify(value));
    x.emit('fake-A', path, null);
    assert.equal(x.saved(path), empty);
    assert.equal(x.shown(path), empty);
  }
  assert.equal(x.renders(), 6);
});

test('a remote deletion while this client is closed clears its unchanged cached data on reload', () => {
  const first = harness(); first.connect('fake-A');
  first.emit('fake-A', 'tasks', [task]);
  first.emit('fake-A', 'mealPlan', dinner);
  // No null callback reached this closed page; the new connection will start with null.
  const second = harness(first.data); second.connect('fake-A');
  second.emit('fake-A','tasks',null);
  second.emit('fake-A','mealPlan',null);
  assert.equal(second.saved('tasks'), '[]');
  assert.equal(second.saved('mealPlan'), '{}');
});

test('a disconnected client clears unchanged rows when the remote absence is observed on reconnect', () => {
  const x = harness(); x.connect('fake-A');
  x.emit('fake-A','tasks',[task]);
  x.setOnline(false);
  x.emit('fake-A','tasks',null);
  assert.equal(x.saved('tasks'), JSON.stringify([task]));
  x.setOnline(true); x.emit('fake-A','tasks',null);
  assert.equal(x.saved('tasks'), '[]');
});

test('a distinct local-only task survives while the deleted shared task and blank plan filler do not', () => {
  const x = harness(); x.connect('fake-A');
  x.emit('fake-A','tasks',[task]);
  x.emit('fake-A','mealPlan',dinner);
  const unsent = {id:'local-only',title:'Unsent local task'};
  const localTasks = [task,unsent];
  x.local('tasks', localTasks);
  x.local('mealPlan', {...dinner,'2026-12-14':{monday:{},tuesday:{}}});
  x.emit('fake-A','tasks',null);
  x.emit('fake-A','mealPlan',null);
  assert.equal(x.saved('tasks'), JSON.stringify([unsent]));
  assert.equal(x.saved('mealPlan'), '{}');
});

test('switching families cannot clear data based on the previous family or a stale listener', () => {
  const x = harness(); x.connect('fake-A');
  x.emit('fake-A','tasks',[task]);
  const stale = x.callback('fake-A','tasks');
  x.connect('fake-B');
  stale({val:()=>null});
  x.emit('fake-B','tasks',null);
  assert.equal(x.saved('tasks'), JSON.stringify([task]));
  assert.equal(x.renders(), 1);
});

test('a same-value journal echo neither reloads nor rerenders tasks', () => {
  const x = harness(); x.connect('fake-A');
  x.emit('fake-A','tasks',[task]);
  x.emit('fake-A','tasks',[task]);
  assert.equal(x.renders(), 1);
});
