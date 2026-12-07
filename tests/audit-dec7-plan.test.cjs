const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = fs.readFileSync(require.resolve('../js/core.js'),'utf8');
const scopes = new Map(), writes = new Map();
const state = code => {
  const box = vm.createContext({
    DAYS:['monday','tuesday','wednesday'],MEALS:[{id:'obed'},{id:'večera'}],
    migrateFlatMealPlan:value=>value||{}, _isOnline:false,
    familyCode:code, familyDbRef:null, storeNs:'guest_', familyWrites:writes,
    updateFamilyWriteStatus(){}, reloadFromLocalStorage(){}, refreshActiveTab(){},
    generateShopId:()=>Math.random().toString(36),
    localStorage:{ getItem(k){return scopes.get(k)||null},setItem(k,v){scopes.set(k,v)} },
  });
  vm.runInContext(core.slice(core.indexOf('const FAMILY_COLLECTION_EMPTY'), core.indexOf('function connectToFamily')),box);
  return box;
};
const week='2026-12-07';
const make = days => ({[week]:days});
const json = x => JSON.parse(JSON.stringify(x));
test('planner journal persists across a fresh VM and merges neighboring slots against the server', async()=>{
  const a=state('FAMILY1');
  const op=a.planSlotChanges(make({monday:{obed:'same'}}),make({monday:{obed:'same'},tuesday:{obed:'A offline'}}));
  assert.equal(await a.queueFamilyPlanChanges('mealPlan',op),false);
  assert.equal(writes.get('mealPlan').state,'pending');
  const afterRestart=state('FAMILY1');
  const changes=afterRestart.familyPlanJournal('FAMILY1','mealPlan');
  assert.equal(changes.length,1);
  assert.equal(afterRestart.familyPlanJournal('FAMILY1','mealPlanKids').length,0);
  assert.equal(afterRestart.familyPlanJournal('FAMILY2','mealPlan').length,0);
  assert.deepEqual(json(afterRestart.applyFamilyPlanChanges(make({monday:{obed:'same'},tuesday:{'večera':'B online'},wednesday:{obed:'B online'}}),changes)),
    make({monday:{obed:'same'},tuesday:{obed:'A offline','večera':'B online'},wednesday:{obed:'B online'}}));
});
test('planner diffs are explicit on remove and seeding cannot overwrite existing slots',()=>{
  const a=state('FAMILY2'), current=make({tuesday:{obed:'Shared', 'večera':'Also shared'}});
  const deleteOp=a.planSlotChanges(current,make({tuesday:{'večera':'Also shared'}}));
  assert.equal(deleteOp[0].value,null);
  assert.deepEqual(json(a.applyFamilyPlanChanges(current,deleteOp)),make({tuesday:{'večera':'Also shared'}}));
  const seed=a.planSlotChanges({},make({tuesday:{obed:'Old local'},wednesday:{obed:'New local'}}),true);
  assert.deepEqual(json(a.applyFamilyPlanChanges(current,seed)),make({tuesday:{obed:'Shared','večera':'Also shared'},wednesday:{obed:'New local'}}));
});
test('disabled legacy demo and whole-browser reset have no callable UI or handler',()=>{
  const ui=fs.readFileSync(require.resolve('../js/ui.js'),'utf8'), data=fs.readFileSync(require.resolve('../js/data.js'),'utf8');
  assert.doesNotMatch(ui,/__confirmDemo|__confirmDeleteAll/);
  assert.doesNotMatch(data,/function resetRecipes|localStorage\.clear\(\)/);
  assert.doesNotMatch(core,/bindPath\('childAge'|data\.childAge\s*=|val\.childAge/);
});
