const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../js/planner.js'), 'utf8');
function fixture(original, saveResults = []) {
  const calls = [], notices = [], plan = {monday:{obed:original}};
  const ctx=vm.createContext({
    DAYS:['monday','tuesday','wednesday','thursday','friday','saturday','sunday'], MEALS:[{}], Date, Intl,
    planType:'adults', storeNs:'guest_', familyCode:null, lang:'en',
    recipes:[{id:7},{id:8}], getWeekPlan:()=>plan,
    getSlotRecipe:entry=>entry, getSlotName:()=> 'Pasta', mealLabel:()=> 'Lunch', t:(_,en)=>en,
    saveWeekPlan:()=>{calls.push('save');return saveResults.length?saveResults.shift():true;},
    renderPlanner:()=>calls.push('render'), plannerIsVisible:()=>true, triggerConfetti(){},
    loadShopItems(){}, shopItems:[], recipeLocaleReady:()=>true,
    dinnerCopy:()=> 'Could not save', document:{body:{dataset:{tab:'planner'}}},
    showPlannerSaveFeedback:(message,undo)=>notices.push({message,undo}), showToast(){},
  });
  const a=source.indexOf('function selectRecipe('), b=source.indexOf('function showPlannerSaveFeedback(');
  vm.runInContext(source.slice(source.indexOf('const plannerTesterLabels'), source.indexOf('function mealLabel(')),ctx);
  vm.runInContext(source.slice(a,b),ctx);
  return {ctx,plan,notices,calls};
}
test('planner confirms the exact destination and Undo clears a newly added meal',()=>{
  const {ctx,plan,notices,calls}=fixture();
  ctx.selectRecipe('monday','obed',7,'2026-12-21');
  assert.equal(plan.monday.obed.id,7);
  assert.match(notices[0]?.message || '',/Monday.*Lunch/i);
  notices[0].undo();
  assert.ok(!('obed' in plan.monday));
  assert.equal(calls.filter(x=>x==='save').length,2);
});
test('planner Undo restores the replaced meal but never replaces a newer slot update',()=>{
  const old={type:'recipe',id:8}, {ctx,plan,notices}=fixture(old);
  ctx.selectRecipe('monday','obed',7,'2026-12-21');
  notices[0].undo();
  assert.equal(plan.monday.obed,old);
  ctx.selectRecipe('monday','obed',7,'2026-12-21');
  plan.monday.obed={type:'custom',text:'Newer edit'};
  notices[1].undo();
  assert.equal(plan.monday.obed.text,'Newer edit');
});
test('planner Undo refuses changed account scope and keeps the selected meal when its own save fails',()=>{
  const {ctx,plan,notices}=fixture(undefined,[true,false]);
  ctx.selectRecipe('monday','obed',7,'2026-12-21');
  ctx.storeNs='user_other_';
  notices[0].undo();
  assert.equal(plan.monday.obed.id,7);
  ctx.storeNs='guest_';
  notices[0].undo();
  assert.equal(plan.monday.obed.id,7);
});
