const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const src = fs.readFileSync(require.resolve('../js/data.js'), 'utf8');
const code = src.slice(src.indexOf('const BACKUP_COPY'), src.indexOf('// Daily backup into IndexedDB'));
function context() {
  const values = new Map([['tasks', JSON.stringify([{id:'original',title:'Original'}])],['childAge','18']]);
  const notices = [], snapshots = new Map();
  const c = vm.createContext({
    DAYS: ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'],
    lang:'en',familyCode:'',storeNs:'testGuest_', recipes:[],mealPlan:{},mealPlanKids:{},planType:'adults',shopItems:[],
    tasks: JSON.parse(values.get('tasks')),cookingHistory:[], appSettings:{lang:'en',shopping:{storeMode:false},weather:{lat:null}},
    dbSet:async(k,v)=>{snapshots.set(k,structuredClone(v));return true;}, showToast:(...v)=>notices.push(v),
    localStorage:{ getItem:k=>values.get(k)??null, setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k) },
    render(){}, renderShoppingList(){}, renderTasks(){}, openMorePage(){}, loadSettings(){}, applySettings(){},
    migrateFlatMealPlan:v=>v,correctCatalogWording:v=>v
  });
  vm.runInContext(code,c);
  return {c,values,notices,snapshots};
}
test('backup captures legacy age and accepts the actual recipe, plan and cooking history shape',()=>{
  const {c}=context();
  c.plain = {app:'Mealnest',recipes:[{id:7,name:'Soup',ingredients:['1 carrot'],steps:['Mix.']}],mealPlanKids:{'2026-12-07':{monday:{obed:{type:'recipe',id:7},desiata:{type:'custom',text:'Pear'}}}}, cookingHistory:[{recipeId:7,date:'2026-12-07',notes:'',count:1}]};
  assert.equal(vm.runInContext('backupSnapshot().childAge',c),'18');
  assert.equal(c.validateMealnestBackup(c.plain),true);
  assert.match(c.backupRestorePreview(c.plain),/Recipes \(1\), Kids plan, Cooking history \(1\)/);
  assert.equal(c.validateMealnestBackup({app:'Mealnest',tasks:[null]}),false);
  assert.equal(c.validateMealnestBackup({app:'Mealnest',appSettings:{shopping:{storeMode:{}}}}),false);
  assert.equal(c.validateMealnestBackup({app:'Mealnest',mealPlan:{'2026-12-07':{monday:{obed:{type:'recipe'}}}}}),false);
  assert.equal(c.validateMealnestBackup({app:'Mealnest'}),false);
});
test('confirmed restore writes only validated local domains with a prior recovery copy',async()=>{
  const {c,values,snapshots}=context();
  const backup={app:'Mealnest',tasks:[{id:'new',title:'New'}],childAge:null};
  await c.applyConfirmedBackup(backup,'testGuest_');
  assert.deepEqual(snapshots.get('testGuest__preRestoreBackup').tasks,[{id:'original',title:'Original'}]);
  assert.equal(JSON.parse(values.get('tasks'))[0].id,'new');
  assert.equal(values.has('childAge'),false);
  assert.equal(c.hasPreRestoreBackup(),true);
});
test('restore cannot write with a family connected or without a successful recovery copy',async()=>{
  const {c,values,snapshots,notices}=context();
  const backup={app:'Mealnest',tasks:[{id:'new',title:'New'}]};
  c.familyCode='test';
  await c.applyConfirmedBackup(backup,'testGuest_');
  assert.equal(snapshots.size,0);
  assert.match(notices[0][0],/Disconnect family sharing/);
  c.familyCode=''; c.dbSet=async()=>false;
  await c.applyConfirmedBackup(backup,'testGuest_');
  assert.equal(JSON.parse(values.get('tasks'))[0].id,'original');
  assert.match(notices[1][0],/Your data was not changed/);
});
test('a failed local write rolls back values and leaves a downloadable recovery snapshot',async()=>{
  const {c,values,snapshots,notices}=context();
  const write=c.localStorage.setItem;
  c.localStorage.setItem=(key,value)=>{
    if (key==='childAge'&&value==='25') throw new Error('test write failure');
    return write(key,value);
  };
  await c.applyConfirmedBackup({app:'Mealnest',tasks:[{id:'new',title:'New'}],childAge:'25'},'testGuest_');
  assert.equal(JSON.parse(values.get('tasks'))[0].id,'original');
  assert.equal(values.get('childAge'),'18');
  assert.equal(snapshots.get('testGuest__preRestoreBackup').childAge,'18');
  assert.match(notices[0][0],/Find the recovery copy/);
});
