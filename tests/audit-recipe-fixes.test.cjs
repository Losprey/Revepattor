const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const clip = (file, first, last) => {
  const source = read(file);
  const a = source.indexOf(first);
  const b = source.indexOf(last, a);
  assert.ok(a >= 0 && b > a, first);
  return source.slice(a, b);
};

test('cooking durations handle explicit hours, compound times and seven languages', () => {
  const box = vm.createContext({});
  vm.runInContext(clip('js/cooking.js', 'function cookingStepDurationSeconds', '// ======================== COOKING MODE'), box);
  const parse = box.cookingStepDurationSeconds;
  assert.equal(parse('Let it rest for 1 hour.'), 3600);
  assert.equal(parse('Nech odstáť 1 h 20 min.'), 4800);
  assert.equal(parse('Laisser reposer 1 heure et 10 minutes.'), 4200);
  assert.equal(parse('Vařte 2 hodiny a 5 minut.'), 7500);
  assert.equal(parse('Piec 1 godzinę i 20 minut.'), 4800);
  assert.equal(parse('2 Stunden im Kühlschrank ruhen lassen.'), 7200);
  assert.equal(parse('Dejar reposar 1,5 horas.'), 5400);
  assert.equal(parse('Mix for 30 seconds.'), 30);
  assert.equal(parse('Cook 10 minutes, then 3 min under the grill.'), 600);
  for (const step of ['Add 1 egg', 'Wait 2–3 minutes', 'Bake 2 to 3 hours', 'Use 200 millilitres', 'Rest for 1/2 min', 'Wait -5 minutes', 'Wait 1000 min']) {
    assert.equal(parse(step),0,step);
  }
  for(const lang of ['sk','en','fr','cs','pl','de','es']){
    box.lang = lang;
    assert.equal(box.cookingVoiceAvailable(class TestRecognition {}), ['sk','en'].includes(lang));
    assert.equal(box.cookingVoiceAvailable(undefined), false);
  }
});

test('restart replaces the interval and a throttled tick follows the wall clock', () => {
  let now = 1000, nextId = 0, toasts = 0;
  const callbacks = new Map(), timer = {textContent:'',style:{color:''},classList:{add(){},remove(){}}};
  const box = vm.createContext({
    Date:{now:()=>now}, setInterval:cb=>{ callbacks.set(nextId, cb); return nextId++; }, clearInterval:id=>callbacks.delete(id),
    cookingTimer:null, cookingTimerRunning:false, cookingTimerSeconds:0,
    document:{getElementById:()=>timer}, t:(sk,en)=>en, showToast:()=>toasts++
  });
  vm.runInContext(clip('js/cooking.js','function formatCookingDuration','function cookingVoiceAvailable') +
    clip('js/cooking.js','function startTimer','// ======================== VOICE'), box);
  box.startTimer(3600);
  assert.match(timer.textContent,/60:00/);
  box.startTimer(70);
  assert.equal(callbacks.size,1);
  assert.match(timer.textContent,/01:10/);
  now += 10_000;
  [...callbacks.values()][0]();
  assert.match(timer.textContent,/01:00/);
  now += 60_000;
  [...callbacks.values()][0]();
  assert.match(timer.textContent,/00:00/);
  assert.equal(callbacks.size,0);
  assert.equal(toasts,1);
});

test('nested HowToSection and ItemList instructions retain real steps in order', () => {
  const box = vm.createContext({URL});
  vm.runInContext(clip('js/recipes.js','function cleanHtml','function parseImportedRecipePage'),box);
  const steps = box.extractImportedRecipeSteps([
    '<p>Preheat the oven.</p>',
    {'@type':'https://schema.org/HowToSection', name:'Preparation', itemListElement:[
      {'@type':'HowToStep', text:'Mix &amp; rest.'},
      {'@type':'HowToSection', name:'Baking', itemListElement:[
        {'@type':'ListItem',item:{'@type':'HowToStep', name:'Bake for 20 minutes.'}}
      ]}
    ]},
    {'@type':'HowToSection',name:'Not a step'}, null
  ]);
  assert.deepEqual(Array.from(steps), ['Preheat the oven.','Mix & rest.','Bake for 20 minutes.']);
  assert.deepEqual(Array.from(box.extractImportedRecipeSteps('<ol><li>A</li><li>B</li></ol>')), ['A','B']);
  assert.equal(box.parseRecipeSourceUrl('https://food.test/path').href,'https://food.test/path');
  for(const url of ['javascript:alert(1)','data:text/plain,soup','https://user:pass@food.test/','not a URL']) {
    assert.equal(box.parseRecipeSourceUrl(url),null,url);
  }
});

test('existing localized category values and standard import categories normalize losslessly', () => {
  const box = vm.createContext({});
  vm.runInContext(read('js/i18n.js') + clip('js/recipes.js','const recipeCategoryLabels','// ======================== RECIPES TAB') +
    clip('js/recipes.js','function importedCategory','let importRequestVersion'),box);
  for (const label of ['Kids','Enfants','Děti','Dzieci','Kinder','Niños','Detské']) {
    assert.equal(box.canonicalRecipeCategory(label),'Detské');
    assert.equal(box.matchingRecipeCategory(label,'Detské'),true);
  }
  assert.equal(box.canonicalRecipeCategory('Hauptgerichte'),'Hlavné jedlá');
  assert.equal(box.canonicalRecipeCategory('Dania główne'),'Hlavné jedlá');
  assert.equal(box.canonicalRecipeCategory('my archived category'),'my archived category');
  assert.equal(box.importedCategory(['irrelevant','Main Course']),'Hlavné jedlá');
  assert.equal(box.importedCategory(''), '');
});

test('targeted photo repair preserves existing photos and a concurrently added photo', async () => {
  const old = {id:123, source:'https://food.test/soup', image:''};
  const button = {isConnected:true, disabled:false, setAttribute(){},removeAttribute(){}};
  let saved = 0, loads = 0, onLoad = () => {};
  const box = vm.createContext({
    URL, failedDetailPhotos:new Map(), recipes:[old], document:{createElement:()=>({})}, getRecipeImageSource:r=>r.imageData || r.image,
    fetchRecipeSource:async()=>{loads++; onLoad(); return '<html/>'; },
    parseImportedRecipePage:()=>({recipe:{},page:{}}), importPhotoCandidates:()=>['https://food.test/soup.jpg'],
    selectImportPhoto:async urls=>urls[0], commitRecipes:([{before,after}])=>{Object.assign(before,after);saved++;return true;}, viewRecipe(){},render(){},showToast(){},recipeImportCopy:key=>key
  });
  vm.runInContext(clip('js/recipes.js','function parseRecipeSourceUrl','function parseImportedRecipePage') +
    clip('js/recipes.js','async function fillMissingRecipePhoto','function showImportUrlModal'),box);
  await box.fillMissingRecipePhoto(123,button);
  assert.equal(old.image,'https://food.test/soup.jpg');
  assert.equal(saved,1);
  await box.fillMissingRecipePhoto(123,button);
  assert.equal(loads,1);
  old.image = '';
  onLoad = () => old.imageData = 'data:image/png;base64,user-photo';
  await box.fillMissingRecipePhoto(123,button);
  assert.equal(old.image,'');
  assert.equal(old.imageData,'data:image/png;base64,user-photo');
  assert.equal(saved,1);
  old.imageData = '';
  old.image = 'https://food.test/old-broken.jpg';
  box.failedDetailPhotos.set(old.id,old.image);
  onLoad = () => {};
  await box.fillMissingRecipePhoto(123,button);
  assert.equal(old.image,'https://food.test/soup.jpg');
  assert.equal(saved,2);
});
