const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const read = name => fs.readFileSync(require.resolve('../js/' + name + '.js'),'utf8');
function section(file, start, end) {
  const src = read(file), a = src.indexOf(start), b = src.indexOf(end, a);
  assert.ok(a >= 0 && b > a);
  return src.slice(a,b);
}
function shop(extra={}) {
  const data = new Map();
  const ctx=vm.createContext({
    lang:'sk',document:{addEventListener(){}}, localStorage:{
      getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)
    }, getDeviceId:()=> 'guest', t:s=>s, showToast(){}, usesRecipeCatalog:()=>false,
    scaleIngredients:lines=>lines, ...extra
  });
  vm.runInContext(read('shopping'),ctx);
  return ctx;
}

test('only the dinner suggestion preselects dinner on the normal editable day/meal picker',()=>{
  const day='sunday', calls=[], meal={value:'raňajky'}, form={};
  const dialog={
    setAttribute(){},addEventListener(){},showModal(){},close(){},
    querySelector:s=>s==='form'?form:s==='select[name=meal]'?meal:{}
  };
  const ctx=vm.createContext({
    getDashboardDayPlan:()=>({dayPlan:{obed:1},todayName:day,weekKey:'week'}),
    getSlotRecipe:()=>({id:1}),viewRecipe:(...args)=>calls.push(args),
    planType:'kids',lang:'sk',DAYS:['monday','tuesday','wednesday','thursday','friday','saturday',day],
    MEALS:[{id:'raňajky'},{id:'večera'}],DAYS_SK:[],esc:String,mealLabel:String,t:s=>s,
    document:{createElement:()=>dialog,body:{appendChild(){}}},
    FormData:class {get(name){return name==='day'?'tuesday':'obed';}},
    getWeekKey:()=> 'week',plannerWeekStart:()=>0,getWeekPlan:()=>({}),
    selectRecipe:(...args)=>calls.push(args)
  });
  vm.runInContext(section('dashboard','function openDashboardMeal','function todayIcon')+
    section('recipes','function openRecipePlanPicker','function emptyStateHTML'),ctx);
  ctx.openDashboardMeal(1,'obed');
  assert.equal(calls.shift()[3],false);
  ctx.openRecipePlanPicker(1);
  assert.equal(meal.value,'raňajky');
  ctx.openDashboardMeal(1,'');
  const idea=calls.shift();
  assert.equal(idea[3],true);
  ctx.openRecipePlanPicker(1,idea[3]);
  assert.equal(meal.value,'večera');
  const today=(new Date().getDay()+6)%7;
  assert.ok(dialog.innerHTML.includes('value="'+ctx.DAYS[today]+'" selected'));
  form.onsubmit({preventDefault(){}});
  assert.deepEqual(calls.shift(),['tuesday','obed',1,'week','detail']);
});

test('plain water across seven languages is opt-in, specialty and mixed lines stay selected',()=>{
  const ctx=shop({basePortion:3,currentPortion:5,ingredientLine:s=>s});
  vm.runInContext(section('recipes','function renderShoppingIngredientChoices','function changePortions'),ctx);
  const plain=['trocha vody','200 ml vody','1l vody','300ml vlažnej vody','voda','trochu vody',
    '1 cup water','a little water','300ml warm water','1 L water','trocha vody','300 ml vlažné vody',
    'odrobina wody','300 ml letniej wody','200 ml wody','etwas Wasser','300 ml lauwarmes Wasser',
    'un poco de agua','1 l de agua','300 ml de agua tibia','un peu d’eau',"1 l d'eau",'300 ml d’eau tiède'];
  const special=['minerálka','minerálna voda','500 ml kokosovej vody','1l perlivej vody','200 ml vody s citrónom',
    '1 l perlivé vody','coconut water','sparkling water','Mineralwasser','Kokoswasser','1 l Sprudelwasser',
    '1 l wody gazowanej','woda kokosowa','1 l d’eau gazeuse','eau de coco','1 l de agua con gas','agua de coco','aguacate'];
  for(const line of [...plain,...special]) {
    assert.equal(ctx.isPlainWater(line),plain.includes(line),line);
    assert.equal(ctx.renderShoppingIngredientChoices([line]).includes(' checked'),special.includes(line),line);
  }
});

test('confirmation is additive, scoped to the saved occurrence and usable only once',()=>{
  const meal=['kids','week','sunday','večera'];
  const recipe={id:1,ingredients:['200 ml vody','2 vajcia','minerálka','1 cibuľa']};
  const existing={source:'manual',name:'Voda',id:'manual',checked:false,note:'kúpiť',createdAt:123};
  let approve, count=0;
  const ctx=shop({
    planType:'kids',selectionKey:()=> 'meal', recipeServingCount:()=>4,
    savedChoice:()=>({checked:[0,2,3],portions:6}), getSlotName:()=> 'Recept',
    getWeekPlan:()=>({sunday:{večera:recipe}}),getSlotRecipe:v=>v,renderDashboard(){count++;},
    showConfirmModal:(title,icon,label,callback)=>{
      assert.equal(title.split('\n')[0],'Večera naplánovaná');
      assert.equal(label,'Pridať chýbajúce suroviny');approve=callback;
    }
  });
  const rows=()=> JSON.parse(ctx.localStorage.getItem('shoppingItems'));
  ctx.localStorage.setItem('shoppingItems',JSON.stringify([existing]));
  ctx.offerDinnerShopping(recipe,meal,false);
  assert.deepEqual(rows(),[existing]);
  approve();approve();
  assert.equal(count,1);
  assert.deepEqual(rows().map(r=>r.name),['Voda','minerálka','1 cibuľa']);
  assert.deepEqual(rows()[0],existing);
  assert.deepEqual(JSON.parse(rows()[1].ingredientKey),[1,6,2,'minerálka',meal]);
  const before=rows();
  ctx.offerDinnerShopping(recipe,meal,false);approve();
  assert.deepEqual(rows(),before);
  ctx.offerDinnerShopping(recipe,meal,false);ctx.planType='adults';approve();
  assert.equal(count,2);
});

test('failed planner writes retain the original slot and never offer groceries',()=>{
  const prev={type:'custom',text:'Polievka'}, week={monday:{večera:prev}};
  let error=false;
  const ctx=shop({recipes:[{id:2}],getWeekPlan:()=>week,getSlotRecipe:()=>null,
    getSlotName:()=> 'Test',saveWeekPlan:()=>false,showToast:(_,type)=>{error=type==='error';}});
  vm.runInContext(section('planner','function selectRecipe','function removeSlot'),ctx);
  ctx.selectRecipe('monday','večera',2,'week','detail');
  assert.ok(error);
  assert.equal(week.monday.večera,prev);
});

test('roast chicken has the corrected first step for every locale and only upgrades the original method',()=>{
  const recipe=require('../recipes-default.json').find(r=>r.id===35);
  assert.equal(recipe.steps[0],'Kura osoľte.');
  assert.equal(recipe.stepsEn[0],'Salt the chicken.');
  for (const [code,step] of Object.entries({cs:'Kuře osolte.',pl:'Posól kurczaka.',fr:'Salez le poulet.',es:'Sala el pollo.',de:'Das Hähnchen salzen.'})) {
    assert.equal(require('../locales/'+code+'/recipes.json')[35].steps[0],step);
  }
  const legacy={...recipe,steps:['Kura umyte a osoľte.',...recipe.steps.slice(1)],
    stepsEn:['Clean and season chicken.',...recipe.stepsEn.slice(1)],notes:'Custom',favorite:true};
  const ctx=vm.createContext({});
  vm.runInContext(section('data','function correctCatalogWording','let bundledRecipeRequest'),ctx);
  const fixed=ctx.correctCatalogWording(legacy);
  assert.deepEqual(JSON.parse(JSON.stringify(fixed)),{...recipe,notes:'Custom',favorite:true});
  assert.equal(ctx.correctCatalogWording(fixed),fixed);
  for (const row of [{...legacy,id:136},{...legacy,source:'https://example.org/recipe'},
    {...legacy,name:'Moje kura'},{...legacy,steps:['Môj postup',...legacy.steps.slice(1)]}]) {
    assert.equal(ctx.correctCatalogWording(row),row);
  }
});
