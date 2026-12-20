// Mealnest — Shopping list
// ==========================================

// ======================== SHOPPING LIST ========================
// ======================== SHOPPING LIST ========================
const SHOP_CATEGORIES = [
  { id: 'meat',  icon: '🥩', nameSk: 'Mäso a ryby',      nameEn: 'Meat & Fish',      keywords: ['mäso','meat','kura','chicken','kuracie','hovädzie','beef','bravčové','pork','biftek','steak','mleté','minced','salmon','losos','tuniak','tuna','ryba','fish','ryby','slanina','bacon','klobása','sausage','šunka','ham','párky','frankfurter','špek','spek','krkovička','rebro','rib'] },
  { id: 'dairy',  icon: '🥛', nameSk: 'Mliečne výrobky',  nameEn: 'Dairy',           keywords: ['mlieko','milk','smotana','cream','syr','cheese','maslo','butter','tvaroh','cottage','cottage','jogurt','yogurt','mozzarella','parmezán','parmesan','ricotta','vajce','egg','vajcia','eggs','feta','bryndza','kefír','kefir','cmar','buttermilk'] },
  { id: 'veg',    icon: '🥦', nameSk: 'Zelenina',         nameEn: 'Vegetables',       keywords: ['mrkva','carrot','zemiak','potato','zemiaky','cibuľa','onion','cesnak','garlic','kapusta','cabbage','paradajka','rajčina','tomato','paradajky','paprika','pepper','cuketa','zucchini','špenát','spinach','brokolica','broccoli','šalát','lettuce','uhorka','cucumber','tekvica','pumpkin','batat','sweet potato','cvikla','beetroot','fazuľa','bean','hrášok','peas','kukurica','corn','šošovica','lentil','zeler','celeriac','petržlen','parsley','bylinky','herbs','bazalka','basil','kôpor','dill','pažítka','chives','reďkovka','radish','kel','kale','karfiol','cauliflower','špargľa','asparagus','avokádo','avocado','portulaka','huby','mushrooms','šampiňóny'] },
  { id: 'fruit',  icon: '🍎', nameSk: 'Ovocie',           nameEn: 'Fruit',           keywords: ['jablko','apple','banán','banana','jahody','strawberry','citrón','lemon','limetka','lime','pomaranč','orange','mandarínka','mandarin','hrozienka','raisins','hrozno','grapes','ovocie','fruit','čučoriedky','blueberry','maliny','raspberry','marhuľa','apricot','broskyňa','peach','slivka','plum','melón','melon','ananas','pineapple','kiwi','mango','datle','dates','figy','figs'] },
  { id: 'grain',  icon: '🍞', nameSk: 'Pečivo a obilniny',nameEn: 'Bread & Grains',   keywords: ['múka','flour','chlieb','bread','cesto','dough','strúhanka','breadcrumb','cestoviny','pasta','špagety','spaghetti','lasagne','ryža','rice','quinoa','granola','ovsené','oats','krupica','semolina','vločky','flakes','müsli','muesli','rožok','roll','bageta','baguette','tortilla','pita','kuskus','couscous','bulgur','ražný','žitný','kváskový','sourdough'] },
  { id: 'canned', icon: '🥫', nameSk: 'Konzervy a trvanlivé', nameEn: 'Canned & Pantry', keywords: ['konzerva','can','cícer','chickpea','šošovica','lentil','fazuľa','bean','pretlak','passata','vývar','broth','olej','oil','ocot','vinegar','horčica','mustard','kečup','ketchup','med','honey','pyré','puree','omáčka','sauce','majonéza','mayonnaise','dresing','dressing','sojová','soya','pesto','kapary','capers','olivy','olives'] },
  { id: 'spice',  icon: '🧂', nameSk: 'Koreniny a dochucovadlá', nameEn: 'Spices & Seasonings', keywords: ['soľ','salt','korenie','pepper','paprika','oregano','bazalka','basil','majorán','marjoram','tymian','thyme','rozmarín','rosemary','škorica','cinnamon','vanilka','vanilla','rasca','cumin','kari','curry','bobkový','bay','muškátový','nutmeg','cesnakový','garlic powder','grilovacie','seasoning','bujón','bouillon','kvasnice','yeast','prášok do pečiva','baking'] },
  { id: 'drink',  icon: '🥤', nameSk: 'Nápoje',           nameEn: 'Drinks',          keywords: ['voda','water','džús','juice','čaj','tea','káva','coffee','sirup','syrup','limonáda','lemonade','kofola','minerálka','mineral','sódovka','soda','pivo','beer','víno','wine','koktail','cocktail'] },
  { id: 'frozen', icon: '❄️', nameSk: 'Mrazené',          nameEn: 'Frozen',          keywords: ['mrazená','frozen','zmrzlina','ice cream','mrazené','mrazený','lístkové','puff pastry','mrazená zelenina','frozen veg'] },
  { id: 'sweet',  icon: '🍪', nameSk: 'Sladkosti',        nameEn: 'Sweets',          keywords: ['čokoláda','chocolate','sušienky','cookies','biscuit','keksy','candy','cukríky','lizátko','lollipop','lízanka','koláč','cake','zákusok','dessert','marmeláda','jam','džem','nátierka','spread','nutella','poleva','icing','cukor','sugar'] },
  { id: 'drug',   icon: '🧴', nameSk: 'Drogéria',         nameEn: 'Drugstore',       keywords: ['obrúsky','napkins','jar','washing','šampón','shampoo','sprcha','gél','mydlo','soap','papier','toilet','utierka','towel','sáčok','bag','alobal','foil','fólia','cling wrap','čistič','cleaner','sóda','baking soda','tableta','dishwasher','aviváž','fabric','dezodorant','deodorant','krém','cream','zubná','toothpaste'] },
  { id: 'other',  icon: '📦', nameSk: 'Ostatné',          nameEn: 'Other',           keywords: [] },
];

function shopSearchKey(value) {
  return String(value || '').toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Match whole ingredient words, including common inflections and plurals.
const SHOP_CATEGORY_ALIASES = {
  meat: ['slaniny','mäsa','klobásy','lososa','tresky','kuracích pŕs','cod','turkey'],
  dairy: ['sour cream','kyslá smotana','parmezanu','parmezanom','mlieka','smotany','masla','syra','vajec','žĺtky','bryndze','eidamu',
    'mozzarelly','tvarohu','šľahačka','syru','fety','ricotty','hermelíny','jogurtu','cheddar','cheeses','halloumi','bešamelu','béchamel'],
  veg: ['petržlenová vňať','bazalky','paradajok','papriky','brokolice','uhorky','spenatu','spenatom','mrkvy','cibule','zemiakov','cesnaku','paprička','šalátu','kapusty','húb','petržleny',
    'hrášku','paprík','tekvice','cukety','petržlenu','baklažán','kukurice','bataty','cvikly','šalátov','karfiolu',
    'carrots','potatoes','sauerkraut','onions','tomatoes','bell peppers','zucchinis','eggplant','beetroots','salad greens'],
  fruit: ['sušeného ovocia','hrozienok','jablka','jablk','bananu','bananov','jahod','citrona','cucoriedok','malin','citrónu','citrónová šťava','citrónovej šťavy','hrušky','sliviek','strawberries','apples','pears','plums'],
  grain: ['ryze','ryzou','muky','chleba','cestovin','vlociek','špagiet','krutóny','rezance','strúhanky',
    'quinoi','žemle','krupice','croutons','noodles','breadcrumbs','lasagna sheets','buns'],
  canned: ['tomato sauce','tomato puree','can tuna','medu','olivový olej','olive oil','vyvaru','vyvarom','oleja','octu','pretlaku','omacky','passaty','horčice','fazule','chia semienka',
    'šošovice','cíceru','tahini','majonézy','orechov','orechy','beans','chia seeds',
    'lentils','chickpeas','mayo','nuts','walnuts'],
  spice: ['vanilkového extraktu','droždia','paprika powder','tbsp paprika','soli','solou','korenia','mletej červenej papriky','mleta paprika','black pepper','papriky mletej','mäty',
    'rozmarínu','rasce','koriandra','škorice','klinčeky','mint leaves','coriander','cloves'],
  sweet: ['čokolády','cukru','vanilla sugar','kakaa','cocoa'],
  drink: ['vody','sirupu'],
  frozen: ['mrazeneho','mrazenej','mrazenych','ľadu','ice cubes'],
};
const SHOP_CATEGORY_TERMS = SHOP_CATEGORIES.flatMap(category =>
  [...category.keywords, ...(SHOP_CATEGORY_ALIASES[category.id] || [])].map(keyword =>
    ({ id: category.id, term: shopSearchKey(keyword) })));

function guessFoodCategory(name) {
  const key = ' ' + shopSearchKey(name) + ' ';
  let best = 'other', bestLen = 0;
  for (const { id, term } of SHOP_CATEGORY_TERMS) {
    if (!key.includes(' ' + term + ' ')) continue;
    if (id === 'frozen') return id;
    // In "salt, pepper" the pepper is a seasoning, not a vegetable.
    const score = id === 'spice' && ((term === 'pepper' && key.includes(' salt pepper ')) ||
      (term === 'korenie' && key.includes(' sol korenie '))) ? 8 : term.length;
    if (score > bestLen) {
      best = id;
      bestLen = score;
    }
  }
  return best;
}

function shopCatLabel(catId) {
  const c = SHOP_CATEGORIES.find(x => x.id === catId);
  if (!c) return t('Ostatné', 'Other');
  return t(c.nameSk, c.nameEn);
}

function shopCatIcon(catId) {
  const c = SHOP_CATEGORIES.find(x => x.id === catId);
  return c ? c.icon : '📦';
}

let shopItems = [];
function loadShopItems() {
  try { shopItems = JSON.parse(localStorage.getItem('shoppingItems') || '[]'); } catch(e) { shopItems = []; }
  if (!Array.isArray(shopItems)) shopItems = [];
  // Ignore legacy auto-generated entries.
  shopItems = shopItems.filter(function(it) { return it && (it.source === 'manual' || it.source === 'recipe-detail'); });
}
function saveShopItems() {
  if (!Array.isArray(shopItems)) shopItems = [];
  let previous = [];
  try { previous = JSON.parse(localStorage.getItem('shoppingItems') || '[]'); } catch (_) {}
  const before = new Map(shoppingRows(previous).map(item => [String(item.id), item]));
  const now = Date.now(), device = getDeviceId();
  const changes = [];
  for (const item of shopItems) {
    const id = String(item.id), old = before.get(id);
    before.delete(id);
    if (!item.createdAt) item.createdAt = old?.createdAt || now;
    const updatedAt = Math.max(now, (Number(old?.updatedAt) || 0) + 1);
    if (!old) {
      item.updatedAt = updatedAt;
      item.updatedBy = device;
      changes.push({id, kind:'create', row:{...item}, updatedAt, device});
      continue;
    }
    const keys = new Set([...Object.keys(item), ...Object.keys(old)]);
    for (const key of ['id', 'createdAt', 'updatedAt', 'updatedBy']) keys.delete(key);
    const fields = Object.fromEntries([...keys].filter(key => item[key] !== old[key])
      .map(key => [key, item[key] ?? null]));
    if (Object.keys(fields).length) {
      item.updatedAt = updatedAt;
      item.updatedBy = device;
      changes.push({id, kind:'patch', fields, updatedAt, device});
    }
  }
  for (const [id] of before) changes.push({id, kind:'remove'});
  localStorage.setItem('shoppingItems', JSON.stringify(shopItems));
  return changes;
}

const SHOP_UNIT_ALIASES = {
  gram: 'g', grams: 'g', gramy: 'g', gramov: 'g',
  kilogram: 'kg', kilograms: 'kg', kilogramy: 'kg', kilogramov: 'kg', kilo: 'kg',
  liter: 'l', liters: 'l', litre: 'l', litres: 'l', litrov: 'l', literov: 'l',
  milliliter: 'ml', milliliters: 'ml', millilitre: 'ml', millilitres: 'ml', mililiter: 'ml', mililitrov: 'ml',
  kus: 'ks', kusy: 'ks', kusov: 'ks', piece: 'ks', pieces: 'ks', pc: 'ks', pcs: 'ks',
};
const SHOP_UNIT_MEASURES = {
  g: ['mass', 1], kg: ['mass', 1000], dag: ['mass', 10],
  ml: ['volume', 1], cl: ['volume', 10], dl: ['volume', 100], l: ['volume', 1000],
};

function parseShopAmount(value) {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!raw) return null;
  const amount = Number(raw);
  return Number.isFinite(amount) && amount >= 0 ? amount : NaN;
}

function autoMergeShopItems() {
  const merged = new Map();
  const output = [];
  for (const item of shopItems) {
    if (item.source === 'recipe-detail' || item.checked) {
      output.push(item);
      continue;
    }
    const category = item.category || 'other';
    const rawUnit = shopSearchKey(item.unit);
    const unit = Object.hasOwn(SHOP_UNIT_ALIASES, rawUnit) ? SHOP_UNIT_ALIASES[rawUnit] : rawUnit;
    const measure = Object.hasOwn(SHOP_UNIT_MEASURES, unit) ? SHOP_UNIT_MEASURES[unit] : null;
    const amount = parseShopAmount(item.amount);
    // Keep incompatible units or legacy invalid entries visible as distinct rows.
    if (Number.isNaN(amount) || !shopSearchKey(item.name)) {
      output.push(item);
      continue;
    }
    const key = JSON.stringify([shopSearchKey(item.name), category, measure?.[0] || 'unit:' + unit, amount === null]);
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, { item, amount, factor: measure?.[1] || 1 });
      output.push(item);
      continue;
    }
    if (amount !== null) {
      const total = existing.amount + amount * ((measure?.[1] || 1) / existing.factor);
      if (!Number.isFinite(total)) { output.push(item); continue; }
      existing.amount = Number(total.toPrecision(14));
      existing.item.amount = String(existing.amount);
    }
    existing.item.note = [...new Set([existing.item.note, item.note].filter(Boolean))].join('; ');
  }
  shopItems = output;
}

function shoppingRows(data) {
  return (data && typeof data === 'object' ? Object.values(data) : [])
    .filter(row => row && typeof row === 'object' && row.id != null);
}

function mergeShoppingItems(local, remote) {
  const rows = new Map(shoppingRows(local).map(item => [String(item.id), item]));
  for (const item of shoppingRows(remote)) {
    const id = String(item.id), old = rows.get(id);
    if (!old || (Number(item.updatedAt)||0) >= (Number(old.updatedAt)||0)) rows.set(id, item);
  }
  return [...rows.values()];
}

function applyFamilyShoppingChanges(data, changes) {
  // Keep the existing legacy array/sparse-object shape compatible with older clients.
  const next = Object.fromEntries(Object.entries(data || {}));
  let lastIndex = Object.keys(next).reduce((max, key) =>
    /^(0|[1-9]\d{0,8})$/.test(key) ? Math.max(max, Number(key)) : max, -1);
  const keys = new Map(Object.entries(next).filter(([, row]) => row?.id != null)
    .map(([key, row]) => [String(row.id), key]));
  for (const change of changes) {
    const key = keys.get(change.id);
    if (change.kind === 'remove') {
      if (key !== undefined) { delete next[key]; keys.delete(change.id); }
    } else if (change.kind === 'patch' && key !== undefined) {
      const row = {...next[key]};
      for (const [field, value] of Object.entries(change.fields || {})) {
        if (value === null) delete row[field];
        else row[field] = value;
      }
      row.updatedAt = Math.max(Number(change.updatedAt) || 0, (Number(row.updatedAt) || 0) + 1);
      row.updatedBy = change.device;
      next[key] = row;
    } else if (change.kind === 'create' && key === undefined) {
      const newKey = String(++lastIndex);
      next[newKey] = {...change.row};
      keys.set(change.id, newKey);
    }
  }
  return Object.keys(next).length ? next : null;
}

function generateShopId() {
  return 'si_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
}

// Only a whole ingredient line can denote plain water. Ignore quantities and
// temperature, but keep qualifiers such as mineral, sparkling or coconut.
function isPlainWater(line) {
  const text = String(line || '').trim().toLowerCase().normalize('NFC').replace(/’/g,"'").replace(/\s+/g,' ');
  const ingredient = text
    .replace(/^(?:trocha|trochu|a little|a bit of|some|etwas|ein wenig|odrobina|trochę|un peu|un poco) /u,'')
    .replace(/^[\d.,¼½¾⅓⅔⅛⅜⅝⅞⁄/– -]+(?:ml|cl|dl|l|liters?|litres?|cups?|tbsp|tsp|lyžice|lžíce|szklanki|tazas?|tasses?|tassen?)?\s*/u,'')
    .replace(/^(?:de |d')/u,'');
  return /^(?:(?:vlažnej |vlažné |teplej |teplé |studenej |studené |horúcej |horké )?vod[ayu]|(?:warm |hot |cold |lukewarm )?water|(?:lauwarmes |warmes |kaltes |heißes )?wasser|(?:letniej |ciepłej |zimnej |gorącej )?wod[ayę]|eau(?: tiède| chaude| froide)?|agua(?: tibia| caliente| fría)?)$/u.test(ingredient);
}

function dinnerCopy(key) {
  const copy = {
    sk:['Večera naplánovaná','Pridať chýbajúce suroviny','Teraz nie','Jedlo naplánované','Jedlo sa nepodarilo uložiť.'],
    en:['Dinner planned','Add missing ingredients','Not now','Meal planned','Could not save this meal.'],
    cs:['Večeře naplánována','Přidat chybějící suroviny','Teď ne','Jídlo naplánováno','Jídlo se nepodařilo uložit.'],
    de:['Abendessen geplant','Fehlende Zutaten hinzufügen','Jetzt nicht','Mahlzeit geplant','Die Mahlzeit konnte nicht gespeichert werden.'],
    fr:['Dîner planifié','Ajouter les ingrédients manquants','Pas maintenant','Repas planifié','Impossible d’enregistrer ce repas.'],
    pl:['Zaplanowano kolację','Dodaj brakujące składniki','Nie teraz','Zaplanowano posiłek','Nie udało się zapisać posiłku.'],
    es:['Cena planificada','Añadir los ingredientes que faltan','Ahora no','Comida planificada','No se pudo guardar la comida.']
  };
  return (copy[lang] || copy.en)[['dinner','add','later','meal','failed'].indexOf(key)];
}

function offerDinnerShopping(recipe, meal, fromDetail) {
  const [type,week,day,slot] = meal;
  const title = dinnerCopy(slot === 'večera' ? 'dinner' : 'meal');
  const key = selectionKey(meal,recipe);
  const base = recipeServingCount(recipe);
  const lines = usesRecipeCatalog(lang) ? localizedRecipeField(recipe,'ingredients') :
    (lang === 'en' && recipe.ingredientsEn) || recipe.ingredients || [];
  let choice = savedChoice(key);
  if (fromDetail) {
    // The next tap on the usual cart must target this same planned occurrence.
    shoppingMeal = meal;
    activeSelectionKey = key;
    history.replaceState({...history.state,meal},'');
    choice = {portions:currentPortion, checked:checkedIngredientIndices()};
    saveChoice(key,choice);
    renderDashboard();
  }
  const portions = choice?.portions ?? base;
  const selected = new Set((choice?.checked ?? lines.map((_,i)=>i))
    .filter(i=>lines[i]?.trim() && !isPlainWater(lines[i])));
  if (!selected.size) return showToast(title,'success');
  let used = false;
  showConfirmModal(title+'\n'+getSlotName(recipe),'cart',dinnerCopy('add'),()=>{
    if (used || planType !== type || selectionKey(meal,recipe) !== key ||
        getSlotRecipe(getWeekPlan(week)[day]?.[slot])?.id !== recipe.id) return;
    used = true;
    addRecipeIngredientsToShop(selected, null, {recipe, meal, base, portions});
    renderDashboard();
  }, null, dinnerCopy('later'));
}

function checkedIngredientIndices() {
  return Array.from(document.querySelectorAll('#ingredient-list input:checked'), input => Number(input.value));
}

// Older list entries have no planned occurrence.
let shoppingMeal = null;
function confirmShoppingIngredientChoices() {
  const selected = new Set(checkedIngredientIndices());
  addRecipeIngredientsToShop(selected);
}

function shopTransferFeedback(message, id = 'dish-shop-status') {
  const status = document.getElementById?.(id);
  if (!status) return showToast(message, 'info');
  status.textContent = message;
  if (id === 'dish-shop-status') status.scrollIntoView?.({block:'nearest'});
  clearTimeout(status.feedbackTimer);
  status.feedbackTimer = setTimeout(() => { status.textContent = ''; }, 4000);
}

// A shopping row belongs to one planned meal, never to the recipe as a whole.
function replaceableRow(item, recipe, meal) {
  return plannedIngredientIndex(item,recipe,meal) >= 0 && !item.customName && !item.quantityEdited &&
    !item.amount && !item.unit && !item.note && item.category === guessFoodCategory(item.name);
}
function plannedIngredientIndex(item, recipe, mealContext = shoppingMeal) {
  if (!mealContext || item.source !== 'recipe-detail' || item.checked || item.recipeId !== recipe.id) return -1;
  try {
    const key = JSON.parse(item.ingredientKey);
    if (!Array.isArray(key) || key.length !== 5) return -1;
    const [id, servings, index, original, meal] = key;
    if (id !== recipe.id || !Number.isInteger(servings) || servings <= 0 ||
        !Number.isInteger(index) || index < 0 || !original || recipe.ingredients?.[index] !== original ||
        JSON.stringify(meal) !== JSON.stringify(mealContext)) return -1;
    return index;
  } catch { return -1; }
}

function confirmIngredientRemoval(rows, replacing, approve) {
  const question = {
    sk:'Odstrániť odškrtnuté suroviny tohto jedla z nákupu?',
    en:'Remove the unchecked ingredients for this meal from the shopping list?',
    cs:'Odebrat nezaškrtnuté suroviny tohoto jídla z nákupu?',
    fr:'Retirer de la liste de courses les ingrédients décochés de ce repas ?',
    de:'Abgewählte Zutaten dieser Mahlzeit von der Einkaufsliste entfernen?',
    es:'¿Quitar de la lista de compras los ingredientes desmarcados de esta comida?',
    pl:'Usunąć odznaczone składniki tego posiłku z listy zakupów?'
  };
  const message = (replacing ? continuityText('replace') : question[lang] || question.en) + '\n\n' + rows.map(row => '• ' + friendlyQuantity(shoppingItemName(row),row.scaled)).join('\n');
  showConfirmModal(message, replacing ? 'cart' : '🗑️', replacing ? decisionLabel('update') : t('Odstrániť','Remove'), approve);
}

function addRecipeIngredientsToShop(selected, approved, offer = null) {
  const recipe = offer?.recipe ?? getCurrentRecipe();
  const meal = offer?.meal ?? shoppingMeal;
  const base = offer?.base ?? basePortion;
  const portions = offer?.portions ?? currentPortion;
  const feedback = offer ? message=>showToast(message,'info') : shopTransferFeedback;
  if (!recipe) return;
  const ingredients = lang === 'en' && recipe.ingredientsEn ? recipe.ingredientsEn : recipe.ingredients;
  loadShopItems();
  let replacing = false;
  const remove = new Set(shopItems.filter(item => {
    // A dinner follow-up only adds missing rows. Removals still require the regular cart.
    if (offer || !meal) return false;
    if (item.recipeId !== recipe.id) {
      if (!selected.size || item.source !== 'recipe-detail') return false;
      const old = recipes.find(r => r.id === item.recipeId);
      if (!old || !replaceableRow(item,old,shoppingMeal)) return false;
      replacing = true;
      return true;
    }
    return replaceableRow(item,recipe,shoppingMeal) && !selected.has(plannedIngredientIndex(item,recipe));
  }));
  if (remove.size) {
    const signature = JSON.stringify([...remove]);
    if (approved !== signature) {
      const current = shoppingMeal;
      return confirmIngredientRemoval([...remove],replacing,()=>{
        if (shoppingMeal === current && getCurrentRecipe()?.id === recipe.id) addRecipeIngredientsToShop(selected,signature);
      });
    }
    shopItems = shopItems.filter(row => !remove.has(row));
  } else if (!selected.size) {
    return feedback(t('Vyber aspoň jednu surovinu.', 'Select at least one ingredient.'));
  }
  let added = 0, updated = 0;
  scaleIngredients(ingredients, base, portions, usesRecipeCatalog(lang) ? 'sk' : lang).forEach((line, index) => {
    if (!selected.has(index)) return;
    // Keep the displayed quantity and unit together, including fractions, ranges and free text.
    if (!line.trim()) return;
    const original = recipe.ingredients?.[index] || line;
    const parts = [recipe.id, portions, index, original];
    if (meal) parts.push(meal);
    const key = JSON.stringify(parts);
    const prior = shopItems.find(item => {
      if (item.checked || item.source !== 'recipe-detail' || item.recipeId !== recipe.id) return false;
      if (item.ingredientKey === key) return true;
      return plannedIngredientIndex(item, recipe, meal) === index;
    });
    if (prior) {
      if (offer || prior.ingredientKey === key || prior.customName || prior.amount || prior.unit || prior.quantityEdited) return;
      prior.name = line;
      prior.scaled = base !== portions && line !== ingredients[index];
      prior.ingredientKey = key;
      updated++;
      return;
    }
    shopItems.push({ id: generateShopId(), source: 'recipe-detail', recipeId: recipe.id,
      ingredientKey: key, scaled:base !== portions && line !== ingredients[index], name: line, amount: '', unit: '', category: guessFoodCategory(line),
      note: '', checked: false });
    added++;
  });
  if (!added && !updated && !remove.size) return feedback(t('Suroviny už sú v nákupe.', 'Ingredients are already on the list.'));
  if (saveShopItems() === false) {
    loadShopItems();
    return showToast(t('Nákup sa nepodarilo uložiť.', 'Could not save the shopping list.'), 'error');
  }
  const changedLabel = {sk:'Upravené',en:'Updated',fr:'Mis à jour',de:'Aktualisiert',es:'Actualizados',pl:'Zaktualizowano',cs:'Upraveno'};
  const removed = {sk:'Odstránené', cs:'Odebráno', en:'Removed', fr:'Retirés', de:'Entfernt', pl:'Usunięto', es:'Eliminados'};
  feedback([added && t('Pridané do nákupu', 'Added to shopping list') + ': ' + added,
    updated && (changedLabel[lang] || changedLabel.en) + ': ' + updated,
    remove.size && (removed[lang] || removed.en) + ': ' + remove.size].filter(Boolean).join(' · '));
}

// Device-only, scoped by core's account namespace and by the active family.
// Only successful local check actions enter this log. Sync, imports and renders never do.
const SHOP_DAY = 86400000;
function habitKey() {
  return 'shoppingHabits.v1:' + (typeof familyCode === 'string' ? familyCode : '');
}

function shoppingDay(ms) {
  const d = new Date(ms);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / SHOP_DAY;
}

function readHabits(now = Date.now()) {
  try {
    const raw = JSON.parse(localStorage.getItem(habitKey()) || '[]');
    if (!Array.isArray(raw)) return null; // Disabled or unreadable.
    return raw.slice(-800).filter(e => e && typeof e.name === 'string' && e.name.length <= 120 &&
      typeof e.id === 'string' && Number.isFinite(e.time) && e.time <= now && now-e.time <= 180*SHOP_DAY &&
      SHOP_CATEGORIES.some(c=>c.id === e.category));
  } catch { return null; }
}

function purchaseLabel(item) {
  return String(shopQuantityFields(item,true).name || '').trim().replace(/\s+/g,' ');
}

function recordPurchase(item, previousId, restore) {
  try {
    const events = readHabits();
    if (!events) return;
    const time = Date.now();
    let removed;
    if (item.checked) {
      const name = purchaseLabel(item);
      if (!name || name.length > 120 || !shopSearchKey(name)) return;
      const category = SHOP_CATEGORIES.some(c=>c.id === item.category) ? item.category : 'other';
      events.push(restore ? {...restore,id:item.checkChangeId} : {
        id:item.checkChangeId, time, name, category, store:!!appSettings.shopping.storeMode
      });
    } else {
      // Reusing an old list on a later day must not erase the previous trip.
      const index = events.findIndex(e=>e.id === previousId && time-e.time < 12*3600000);
      if (index < 0) return;
      removed = events.splice(index,1)[0];
    }
    localStorage.setItem(habitKey(),JSON.stringify(events.slice(-800)));
    return removed;
  } catch { /* Optional history must never interrupt shopping or undo. */ }
}

function duePurchases(events, rows, now = Date.now()) {
  const pending = new Set(rows.filter(r=>!r.checked).flatMap(r=>[shopSearchKey(r.name),shopSearchKey(purchaseLabel(r))]));
  const products = new Map(), today = shoppingDay(now);
  for (const e of events || []) {
    const key = shopSearchKey(e.name);
    if (!key || pending.has(key)) continue;
    if (!products.has(key)) products.set(key,new Map());
    products.get(key).set(shoppingDay(e.time),e);
  }
  const due = [];
  for (const days of products.values()) {
    if (days.size < 3) continue;
    const dates = [...days.keys()].sort((a,b)=>a-b).slice(-5);
    const gaps = dates.slice(1).map((day,i)=>day-dates[i]).sort((a,b)=>a-b);
    const interval = (gaps[Math.floor((gaps.length-1)/2)] + gaps[Math.floor(gaps.length/2)])/2;
    const age = today-dates.at(-1);
    if (age < Math.round(interval) || age > interval*2+1 || interval>60) continue;
    if (gaps.some(gap=>Math.abs(gap-interval)>interval*.3)) continue;
    due.push({...days.get(dates.at(-1)),age,interval});
  }
  return due.sort((a,b)=>b.age/b.interval-a.age/a.interval);
}

// Compare departments seen on the same trip. Ignore today so checking a row
// cannot reshuffle the remaining list. Keep unlearned departments in their slots.
function storeRoute(events, now = Date.now()) {
  const days = new Map(), today = shoppingDay(now);
  for (const e of events || []) {
    if (!e.store || shoppingDay(e.time) >= today) continue;
    const day = shoppingDay(e.time);
    if (!days.has(day)) days.set(day,new Map());
    const first = days.get(day);
    if (!first.has(e.category)) first.set(e.category,e.time);
  }
  const order = SHOP_CATEGORIES.map(c=>c.id), scores = new Map();
  for (let i=0;i<order.length;i++) {
    for (const b of order.slice(i+1)) {
      const a = order[i], votes = [];
      for (const first of days.values()) {
        const delta = first.get(b)-first.get(a);
        if (delta && Math.abs(delta)<=2*3600000) votes.push(Math.sign(delta));
      }
      const recent = votes.slice(-8);
      const balance = recent.reduce((sum,v)=>sum+v,0);
      if (recent.length<3 || Math.abs(balance)<recent.length*.5) continue;
      scores.set(a,(scores.get(a)||0)+Math.sign(balance));
      scores.set(b,(scores.get(b)||0)-Math.sign(balance));
    }
  }
  const known = order.filter(id=>scores.has(id)).sort((a,b)=>scores.get(b)-scores.get(a));
  return {order:order.map(id=>scores.has(id)?known.shift():id),scores};
}

function habitWords(code = lang) {
  return ({
    sk:['Čo môže dochádzať','Pridať všetko','Podľa tvojej trasy','Nákupné návyky','Po troch podobných nákupoch navrhneme pravidelné položky a zoradíme oddelenia podľa tvojich nákupov v režime V obchode. História zostáva v tomto zariadení.','Vypnúť a vymazať históriu','Zapnúť učenie','Vymazať miestnu históriu nákupov a vypnúť učenie? Zoznam zostane zachovaný.'],
    en:['Running low?','Add all','Your usual route','Shopping habits','After three similar trips we suggest recurring items and sort departments based on your in-store checks. History stays on this device.','Turn off and clear history','Enable learning','Clear local purchase history and turn off learning? Your list will stay intact.'],
    cs:['Co může docházet','Přidat vše','Podle tvé trasy','Nákupní návyky','Po třech podobných nákupech navrhneme pravidelné položky a seřadíme oddělení podle nákupů v režimu V obchodě. Historie zůstává v tomto zařízení.','Vypnout a vymazat historii','Zapnout učení','Vymazat místní historii nákupů a vypnout učení? Seznam zůstane zachován.'],
    fr:['Bientôt à court ?','Tout ajouter','Ton parcours habituel','Habitudes d’achat','Après trois achats similaires, nous suggérons les produits habituels et classons les rayons selon tes achats en magasin. L’historique reste sur cet appareil.','Désactiver et effacer l’historique','Activer l’apprentissage','Effacer l’historique local et désactiver l’apprentissage ? Ta liste sera conservée.'],
    de:['Wird etwas knapp?','Alle hinzufügen','Dein üblicher Weg','Einkaufsgewohnheiten','Nach drei ähnlichen Einkäufen schlagen wir regelmäßig gekaufte Artikel vor und ordnen die Abteilungen nach deinem Weg im Laden. Der Verlauf bleibt auf diesem Gerät.','Ausschalten und Verlauf löschen','Lernen aktivieren','Lokalen Einkaufsverlauf löschen und Lernen ausschalten? Deine Liste bleibt erhalten.'],
    pl:['Co może się kończyć?','Dodaj wszystko','Twoja zwykła trasa','Nawyki zakupowe','Po trzech podobnych zakupach podpowiemy regularnie kupowane produkty i ułożymy działy według kolejności zakupów w sklepie. Historia pozostaje na tym urządzeniu.','Wyłącz i usuń historię','Włącz uczenie','Usunąć lokalną historię zakupów i wyłączyć uczenie? Lista pozostanie bez zmian.'],
    es:['¿Se está acabando algo?','Añadir todo','Tu ruta habitual','Hábitos de compra','Tras tres compras similares, te sugerimos productos habituales y ordenamos las secciones según tu recorrido en la tienda. El historial se guarda solo en este dispositivo.','Desactivar y borrar historial','Activar aprendizaje','¿Borrar el historial local y desactivar el aprendizaje? Tu lista se conservará.']
  })[code] || habitWords('en');
}

function habitControls(enabled) {
  const [,,,title,info,off,on] = habitWords();
  return `<details class="habit-info"><summary>${title}</summary><p>${info}</p>
    <button type="button" class="btn btn-secondary" onclick="setHabitLearning(${!enabled})">${enabled?off:on}</button></details>`;
}

function setHabitLearning(enabled) {
  const scope = storeNs, key = habitKey();
  function apply() {
    if (scope!==storeNs || key!==habitKey()) return;
    try { localStorage.setItem(key, enabled?'[]':'false'); }
    catch { showToast(t('Položku sa nepodarilo uložiť. Skús to znova.', 'Could not save the item. Try again.'),'error'); return; }
    renderShoppingList();
  }
  if (enabled) apply();
  else showConfirmModal(habitWords()[7],'🗑️',t('Odstrániť', 'Remove'),apply);
}

function habitSuggestions(events) {
  const due = duePurchases(events,shopItems);
  if (!due.length) return '';
  const [title,all] = habitWords();
  const relative = new Intl.RelativeTimeFormat(lang);
  const add = t('Pridať položku','Add item');
  const offer = e=>`<button type="button" data-purchase="${escAttr(e.id)}" onclick="addDuePurchases(this)">
      <span class="shop-cat-icon" aria-hidden="true">${shopCatIcon(e.category)}</span>
      <span>${esc(e.name)}<small>${relative.format(-e.age,'day')}</small></span>
      <b aria-label="${escAttr(add)}" role="img">＋</b></button>`;
  return `<section class="shop-due"><h3>${title}</h3>
    ${due.slice(0,3).map(offer).join('')}
    ${due.length>3?`<details><summary>${t('Viac','More')} (+${due.length-3})</summary>${due.slice(3).map(offer).join('')}</details>`:''}
    ${due.length>1?`<button type="button" class="btn btn-primary" onclick="addDuePurchases(this)">${all} (${due.length})</button>`:''}</section>`;
}

function addDuePurchases(button) {
  // Recheck the visible suggestions against current storage before writing.
  const ids = new Set(button.hasAttribute('data-purchase') ? [button.dataset.purchase] :
    Array.from(button.closest('.shop-due').querySelectorAll('[data-purchase]'),el=>el.dataset.purchase));
  loadShopItems();
  const selected = duePurchases(readHabits(),shopItems).filter(e=>ids.has(e.id));
  for (const {name,category} of selected) {
    shopItems.push({id:generateShopId(),name,category,amount:'',unit:'',note:'',recipeId:'',source:'manual',checked:false});
  }
  if (selected.length && saveShopItems() === false) {
    loadShopItems();
    showToast(t('Položku sa nepodarilo uložiť. Skús to znova.', 'Could not save the item. Try again.'),'error');
  }
  renderShoppingList();
}

let storeBasketOpen = false;
function toggleStoreMode() {
  storeBasketOpen = false;
  appSettings.shopping.storeMode = !appSettings.shopping.storeMode;
  saveSettings();
  renderShoppingList();
  window.scrollTo(0,0);
  document.getElementById('shop-store-mode').focus({preventScroll:true});
}

let shoppingCatalog;
function shoppingItemName(item) {
  if (item.source !== 'recipe-detail' || !item.ingredientKey || item.customName) return item.name;
  let key;
  try { key = JSON.parse(item.ingredientKey); } catch { return item.name; }
  if (!Array.isArray(key)) return item.name;
  const [id, servings, index, original] = key;
  const catalog = (typeof recipeCatalogs !== 'undefined' && recipeCatalogs.get(lang)?.get(id)?.original) || shoppingCatalog?.get(id);
  const recipe = recipes.find(row => row.id === id);
  if (!catalog || !recipe || recipe.source || id !== item.recipeId || !Number.isInteger(index) ||
      !Number.isInteger(servings) || servings < 1) return item.name;
  const sk = catalog.ingredients?.[index], en = catalog.ingredientsEn?.[index];
  if (!sk || !en || original !== sk || recipe.ingredients?.[index] !== sk || recipe.ingredientsEn?.[index] !== en) return item.name;
  const factor = servings / recipeServingCount(recipe);
  const skLine = scaleAmount(sk, factor, 'sk'), enLine = scaleAmount(en, factor, 'en');
  if (item.name !== skLine && item.name !== enLine) return item.name;
  if (usesRecipeCatalog(lang)) return scaleAmount(localizedRecipeField(recipe, 'ingredients')[index], factor, lang);
  return lang === 'en' ? enLine : skLine;
}

// Keep original recipe text for language switches. Keep ranges and fractions in the original free text.
function shopQuantityFields(item, editing = false) {
  const name = shoppingItemName(item);
  const fields = {name, amount:item.amount || '', unit:item.unit || ''};
  if (item.source !== 'recipe-detail' || item.customName || (!editing && !fields.amount && !item.quantityEdited)) return fields;
  const match = /^(\d+(?:[.,]\d+)?)(?:\s*(kg|mg|g|ml|cl|dl|l|ks|tsp|tbsp|ČL|PL))?\s+(?!až\s|to\s|bis\s|à\s|a\s|do\s)(\p{L}.*)$/iu.exec(name);
  if (!match) return fields;
  fields.name = match[3];
  if (!fields.amount && !item.quantityEdited) fields.amount = match[1].replace(',', '.');
  if (!fields.unit && !item.quantityEdited) fields.unit = match[2] || '';
  return fields;
}

// Shared by Tasks and Shopping. The displayed fraction always refers to the current list.
function checklistProgress(label, done, total, secondary = '') {
  if (!total) return '';
  const percent = Math.round(done / total * 100);
  return `<div class="list-progress">
    <div><span>${label} · ${done} / ${total}</span><span>${secondary || percent + ' %'}</span></div>
    <progress aria-label="${escAttr(label)}" value="${done}" max="${total}"></progress>
  </div>`;
}

// A second view of the existing list. No separate basket data or writes.
function storeWords(language) {
  return ({
    sk:['V obchode','Zostáva','V košíku','Všetko je v košíku','Košík je prázdny','Ťuknutím na položku ju pridáš do košíka.','Ťuknutím vrátiš položku do zoznamu.','Ukončiť'],
    en:['In store','To buy','In cart','Everything is in the cart','Your cart is empty','Tap an item to add it to the cart.','Tap an item to put it back on the list.','Exit'],
    cs:['V obchodě','Zbývá','V košíku','Vše je v košíku','Košík je prázdný','Klepnutím na položku ji přidáš do košíku.','Klepnutím vrátíš položku na seznam.','Ukončit'],
    de:['Im Laden','Offen','Im Korb','Alles ist im Korb','Der Korb ist leer','Tippe auf einen Artikel, um ihn in den Korb zu legen.','Tippe auf einen Artikel, um ihn zurück auf die Liste zu setzen.','Beenden'],
    fr:['En magasin','À acheter','Panier','Tout est dans le panier','Le panier est vide','Touchez un article pour l’ajouter au panier.','Touchez un article pour le remettre sur la liste.','Quitter'],
    pl:['W sklepie','Do kupienia','W koszyku','Wszystko jest w koszyku','Koszyk jest pusty','Dotknij produktu, aby dodać go do koszyka.','Dotknij produktu, aby przywrócić go na listę.','Zakończ'],
    es:['En la tienda','Por comprar','En el carrito','Todo está en el carrito','El carrito está vacío','Toca un producto para añadirlo al carrito.','Toca un producto para devolverlo a la lista.','Salir']
  })[language] || storeWords('en');
}

function switchStoreList(basket) {
  storeBasketOpen = basket;
  renderShoppingList();
  window.scrollTo(0,0);
  document.querySelector('.store-switch [aria-pressed=true]')?.focus({preventScroll:true});
}

function storeRow(item) {
  const {name,amount,unit} = shopQuantityFields(item);
  const title = item.source === 'recipe-detail' && !item.customName && !item.quantityEdited ? friendlyQuantity(name,item.scaled) : name;
  return `<button type="button" class="store-row" data-id="${escAttr(item.id)}"
      aria-pressed="${!!item.checked}" onclick="toggleShopItem(this.dataset.id)">
    <span class="store-box" aria-hidden="true">${item.checked ? todayIcon('tick') : ''}</span>
    <span class="store-name">${esc(title)}${item.note ? `<small>${esc(item.note)}</small>` : ''}</span>
    ${amount ? `<strong>${esc([amount,unit].filter(Boolean).join(' '))}</strong>` : ''}
  </button>`;
}

function renderStore(container,modeButton) {
  const [title,left,basket,done,empty,addHint,returnHint,exit] = storeWords(lang);
  const total = shopItems.length;
  const count = shopItems.filter(row=>row.checked).length;
  const percent = total ? Math.round(count*100/total) : 0;
  const groups = buildShopGroups(shopItems.filter(row=>!!row.checked === storeBasketOpen));
  const {order,scores} = storeRoute(readHabits());
  const categories = Object.keys(groups).sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  const learned = categories.filter(id=>scores.has(id)).length >= 2;
  const finished = total && count===total && !storeBasketOpen;
  modeButton.textContent = exit;
  modeButton.setAttribute('aria-label',t('Ukončiť režim obchodu','Exit store mode'));
  container.innerHTML = `<div class="store-top">
    <div class="store-heading"><div class="store-meter" style="--filled:${percent}%" aria-hidden="true">${todayIcon(finished?'tick':'cart')}</div>
      <div><h2>${title}</h2><small role="status">${basket} · ${count} / ${total}</small></div>
    </div>
    <div class="store-switch">
      <button type="button" aria-pressed="${!storeBasketOpen}" onclick="switchStoreList(false)">${left} <b>${total-count}</b></button>
      <button type="button" aria-pressed="${storeBasketOpen}" onclick="switchStoreList(true)">${basket} <b>${count}</b></button>
    </div>
  </div>
  <div id="shop-item-status" role="status"></div>
  ${categories.length ? `<p class="store-hint">${learned ? `<strong>${habitWords()[2]}</strong> · ` : ''}${storeBasketOpen ? returnHint : addHint}</p>
    <div class="store-groups">${categories.map(id=>`<section class="store-group">
      <h3><span aria-hidden="true">${shopCatIcon(id)}</span>${esc(shopCatLabel(id))}<small>${groups[id].length}</small></h3>
      ${groups[id].map(storeRow).join('')}
    </section>`).join('')}</div>` :
    `<div class="store-empty">${todayIcon(finished?'tick':'cart')}<h3>${finished ? done : total ? empty : t('Nákupný zoznam je prázdny','Shopping list is empty')}</h3>
    ${total ? `<button class="btn btn-primary" onclick="switchStoreList(${!storeBasketOpen})">${finished ? basket : left} ${todayIcon('arrow')}</button>` : ''}</div>`}
  <button class="store-add" type="button" onclick="openAddItemSheet()"><span aria-hidden="true">＋</span> ${t('Pridať položku','Add item')}</button>`;
  container.querySelector('.store-heading').appendChild(modeButton);
}

function renderShoppingList() {
  const container = document.getElementById('shopping-list-view');
  const modeButton = document.getElementById('shop-store-mode');
  container.classList.toggle('store-view', !!appSettings.shopping.storeMode);
  modeButton.removeAttribute('aria-label');
  modeButton.textContent = t('Režim obchodu','Store mode');
  modeButton.setAttribute('aria-pressed', String(appSettings.shopping.storeMode));
  const boughtWasOpen = container.querySelector('.shop-bought-section[open]') !== null;
  loadShopItems();
  if (!shoppingCatalog && shopItems.some(item => item.source === 'recipe-detail')) {
    bundledRecipes().then(rows => {
      if (shoppingCatalog) return;
      shoppingCatalog = new Map(rows.map(row => [row.id, row]));
      if (document.body.dataset.tab === 'shopping') renderShoppingList();
    }).catch(() => {}); // Offline without the catalog: keep the saved wording.
  }
  if (appSettings.shopping.storeMode) return renderStore(container,modeButton);
  storeBasketOpen = false;
  const history = readHabits();
  const suggestions = habitSuggestions(history);
  const controls = habitControls(history !== null);
  if (!shopItems.length) {
    container.before(modeButton);
    container.innerHTML = (suggestions ? suggestions + `<div class="habit-actions">
      <button class="btn btn-secondary" onclick="openAddItemSheet()">＋ ${t('Pridať položku','Add item')}</button>
      <button class="btn btn-secondary" onclick="switchTab('home')">${t('Vybrať recept','Choose a recipe')}</button>
    </div>` : emptyStateHTML({
      icon: '🛒',
      title: t('Nákupný zoznam je prázdny', 'Shopping list is empty'),
      desc: t('Pridaj položku ručne alebo vyber recept a pridaj jeho suroviny.', 'Add an item manually or choose a recipe to add its ingredients.'),
      actions: [
        { label: '➕ ' + (localizedPhrase('Pridať položku', 'Add item')), cls: 'btn-primary', onClick: 'openAddItemSheet()' },
        { label: '📖 ' + t('Vybrať recept', 'Choose a recipe'), cls: 'btn-secondary', onClick: 'switchTab(&quot;home&quot;)' }
      ]
    })) + controls;
    return;
  }

  const openItems = shopItems.filter(i => !i.checked);
  const boughtItems = shopItems.filter(i => i.checked);
  const allGroups = buildShopGroups(shopItems);
  const openGroups = buildShopGroups(openItems);
  const boughtGroups = buildShopGroups(boughtItems);

  const remaining = openItems.length;
  let html = checklistProgress(t('Kúpené', 'Bought'), boughtItems.length, shopItems.length,
    t('Zostáva', 'Remaining') + ' · ' + remaining);
  html += `<div class="list-toolbar">
    <button type="button" class="shop-hero-add" onclick="openAddItemSheet()"><span aria-hidden="true">+</span> ${t('Pridať položku','Add item')}</button>
    <details class="shop-more">
      <summary aria-label="${escAttr(t('Viac','More'))}" title="${escAttr(t('Viac','More'))}"><span aria-hidden="true">•••</span></summary>
    <div class="shop-more-actions" onclick="this.parentElement.open = false">

      <button type="button" class="sa-btn" onclick="copyShopList()">${t('Kopírovať zoznam','Copy list')}</button>
      <button type="button" class="sa-btn" onclick="mergeDuplicateShopItems()">${t('Zlúčiť duplicity','Merge duplicates')}</button>
      <button type="button" class="sa-btn" onclick="clearCheckedShopItems()">${t('Odstrániť kúpené','Clear bought items')}</button>
      <button type="button" class="sa-btn danger" onclick="clearAllShopItems()">${t('Vymazať celý zoznam','Clear entire list')}</button>
    </div>
  </details></div>
  <div id="shop-item-status" role="status" aria-live="polite"></div>`;

  html += suggestions;
  html += renderShopCategoryCards(openGroups, { bought: false, allGroups });
  if (boughtItems.length) {
    html += `<details class="shop-bought-section"${boughtWasOpen ? ' open' : ''}>
      <summary class="shop-bought-head">
        <span>✅ ${t('Kúpené', 'Bought')}</span>
        <small>${boughtItems.length}</small>
        <span class="shop-bought-chevron" aria-hidden="true">⌄</span>
      </summary>
      ${renderShopCategoryCards(boughtGroups, { bought: true })}
    </details>`;
  }

  const folded = new Set(Array.from(container.querySelectorAll('.shop-cat-card.collapsed:not(.bought)'), card => card.dataset.cat));
  container.innerHTML = html + controls;
  container.querySelector('.list-toolbar').prepend(modeButton);
  for (const card of container.querySelectorAll('.shop-cat-card:not(.bought)')) {
    if (folded.has(card.dataset.cat)) toggleShopCategory(card.querySelector('.shop-cat-header'));
  }
  container.classList.add('shop-animate-stagger');
  initShopSwipe();
}

function buildShopGroups(items) {
  const groups = {};
  items.forEach(it => {
    const g = it.category || 'other';
    if (!groups[g]) groups[g] = [];
    groups[g].push(it);
  });
  Object.keys(groups).forEach(g => {
    groups[g].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  });
  return groups;
}

function renderShopCategoryCards(groups, opts) {
  opts = opts || {};
  const catIds = SHOP_CATEGORIES.map(c => c.id);
  let html = '';
  catIds.forEach(catId => {
    const items = groups[catId];
    if (!items || !items.length) return;
    const categoryItems = opts.allGroups?.[catId] || items;
    const total = categoryItems.length;
    const checked = categoryItems.filter(i => i.checked).length;
    const pct = Math.round(checked / total * 100);
    html += `<div class="shop-cat-card${opts.bought ? ' bought' : ''}" data-cat="${catId}">
      <button type="button" class="shop-cat-header" aria-expanded="true" onclick="toggleShopCategory(this)">
        <span class="shop-cat-icon" aria-hidden="true">${shopCatIcon(catId)}</span>
        <span class="shop-cat-name">${shopCatLabel(catId)}</span>
        <span class="shop-cat-count">${opts.bought ? total : (total - checked) + ' ' + (({sk:'zostáva',en:'left',fr:'restant(s)',cs:'zbývá',de:'offen',pl:'do kupienia',es:'por comprar'})[lang] || 'left')}</span>
        <span class="shop-cat-progress-wrap"><span class="shop-cat-progress-bar" style="width:${opts.bought ? 100 : pct}%"></span></span>
        <span class="shop-cat-arrow" aria-hidden="true"></span>
      </button>
      <div class="shop-cat-body">${items.map(renderShopItem).join('')}</div>
    </div>`;
  });
  return html;
}

function renderShopItem(it) {
  const {name, amount: quantity, unit} = shopQuantityFields(it);
  const ch = it.checked ? 'checked' : '';
  const amount = quantity ? (unit ? `${quantity} ${unit}` : quantity) : '';
  return `<div class="shop-item ${ch}" data-id="${it.id}">
    <button type="button" class="si-check ${ch}" aria-pressed="${!!it.checked}"
      aria-label="${escAttr(t('Kúpené', 'Bought') + ': ' + name)}" onclick="toggleShopItem('${it.id}')">
      <span class="list-check-mark" aria-hidden="true">${it.checked ? '✓' : ''}</span>
    </button>
    <div class="si-info" onclick="openAddItemSheet('${it.id}')">
      <div class="si-name">${esc(it.source === 'recipe-detail' && !it.customName && !it.quantityEdited ? friendlyQuantity(name,it.scaled) : name)}</div>
      <div class="si-meta">
        ${amount ? `<span class="si-amount">${esc(amount)}</span>` : ''}
        ${it.note ? `<span>${esc(it.note)}</span>` : ''}
      </div>
    </div>
    <div class="si-actions">
      <button class="si-btn" onclick="event.stopPropagation();openAddItemSheet('${it.id}')" title="${localizedPhrase('Upraviť', 'Edit')}" aria-label="${t('Upraviť položku', 'Edit item')}">✏️</button>
      <button class="si-btn danger" onclick="event.stopPropagation();deleteShopItem('${it.id}')" title="${localizedPhrase('Vymazať', 'Delete')}" aria-label="${t('Vymazať položku', 'Delete item')}">🗑</button>
    </div>
    <div class="si-swipe-delete" onclick="event.stopPropagation();deleteShopItem('${it.id}')">🗑 ${localizedPhrase('Vymazať', 'Delete')}</div>
  </div>`;
}

// =================== SWIPE TO DELETE ===================
var _swipeData = null;
// Close any open swipe when tapping elsewhere
document.addEventListener('touchstart', function(e) {
  if (_swipeData || !e.target.closest) return; // tracking active swipe
  if (!e.target.closest('.shop-item')) {
    document.querySelectorAll('.si-swipe-delete.revealed').forEach(function(d) {
      var item = d.closest('.shop-item');
      if (item) {
        var check = item.querySelector('.si-check');
        var info = item.querySelector('.si-info');
        var actions = item.querySelector('.si-actions');
        [check, info, actions].forEach(function(el) {
          if (el) { el.style.transition = 'transform .25s cubic-bezier(.22,1,.36,1)'; el.style.transform = ''; }
        });
      }
      d.classList.remove('revealed');
    });
  }
}, { passive: true });

function initShopSwipe() {
  document.querySelectorAll('.shop-item').forEach(function(item) {
    item.addEventListener('touchstart', onSwipeStart, { passive: true });
    item.addEventListener('touchmove', onSwipeMove, { passive: true });
    item.addEventListener('touchcancel', onSwipeEnd, { passive: true });
    item.addEventListener('touchend', onSwipeEnd, { passive: true });
    // Reset any existing revealed state
    var del = item.querySelector('.si-swipe-delete');
    if (del) del.classList.remove('revealed');
  });
}

function onSwipeStart(e) {
  var item = e.currentTarget;
  // Close any other open swipe
  document.querySelectorAll('.si-swipe-delete.revealed').forEach(function(d) {
    d.closest('.shop-item').querySelector('.si-swipe-delete').classList.remove('revealed');
  });
  _swipeData = { item: item, startX: e.touches[0].clientX, startY: e.touches[0].clientY, moved: false };
}

function onSwipeMove(e) {
  if (!_swipeData) return;
  var dx = e.touches[0].clientX - _swipeData.startX;
  var dy = Math.abs(e.touches[0].clientY - _swipeData.startY);
  if (!_swipeData.moved) {
    if (dy >= 12 && dy >= Math.abs(dx)) { _swipeData = null; return; }
    if (dx > 12) { _swipeData = null; return; }
    if (dx > -16 || -dx < dy * 1.5) return;
  }
  _swipeData.moved = true;
  var translateX = Math.max(-80, Math.min(0, dx));
  _swipeData.item.querySelector('.si-check').style.transform = 'translateX(' + translateX + 'px)';
  _swipeData.item.querySelector('.si-info').style.transform = 'translateX(' + translateX + 'px)';
  _swipeData.item.querySelector('.si-actions').style.transform = 'translateX(' + translateX + 'px)';
  var del = _swipeData.item.querySelector('.si-swipe-delete');
  if (del) del.style.transition = 'none';
}

function onSwipeEnd(e) {
  if (!_swipeData) return;
  var del = _swipeData.item.querySelector('.si-swipe-delete');
  var dx = e.changedTouches[0]?.clientX - _swipeData.startX;
  var snapBack = function() {
    var check = _swipeData.item.querySelector('.si-check');
    var info = _swipeData.item.querySelector('.si-info');
    var actions = _swipeData.item.querySelector('.si-actions');
    [check, info, actions].forEach(function(el) {
      if (el) { el.style.transition = 'transform .25s cubic-bezier(.22,1,.36,1)'; el.style.transform = ''; }
    });
    if (del) { del.style.transition = ''; del.classList.remove('revealed'); }
  };
  
  if (e.type === 'touchend' && dx < -50 && _swipeData.moved) {
    // Reveal delete button
    if (del) {
      del.classList.add('revealed');
      var check = _swipeData.item.querySelector('.si-check');
      var info = _swipeData.item.querySelector('.si-info');
      var actions = _swipeData.item.querySelector('.si-actions');
      [check, info, actions].forEach(function(el) {
        if (el) { el.style.transition = 'transform .25s cubic-bezier(.22,1,.36,1)'; el.style.transform = 'translateX(-80px)'; }
      });
    }
  } else {
    snapBack();
  }
  _swipeData = null;
}

function toggleShopItem(id) {
  const it = shopItems.find(i => i.id === id);
  if (!it) return;
  const oldChecked = it.checked, oldCheckChangeId = it.checkChangeId;
  it.checked = !it.checked;
  it.checkChangeId = generateShopId();
  haptic(10);
  if (saveShopItems() === false) {
    it.checked = oldChecked;
    it.checkChangeId = oldCheckChangeId;
    return;
  }
  const removedPurchase = recordPurchase(it,oldCheckChangeId);
  if (appSettings.shopping.storeMode) {
    const rows = [...document.querySelectorAll('.store-row')];
    const index = rows.indexOf(document.activeElement);
    renderShoppingList();
    if (index >= 0) {
      const remaining = document.querySelectorAll('.store-row');
      (remaining[Math.min(index,remaining.length-1)] || document.querySelector('.store-switch [aria-pressed=true]'))?.focus({preventScroll:true});
    }
    document.querySelector('#toast-container .store-undo')?.remove();
  } else {
    var checkEl = document.querySelector('.shop-item[data-id="' + id + '"] .si-check');
    if (checkEl) microCheckmark(checkEl);
    var itemEl = document.querySelector('.shop-item[data-id="' + id + '"]');
    if (itemEl) springBounce(itemEl);
    setTimeout(function() { renderShoppingList(); }, 300);
  }
  if (appSettings.shopping.storeMode) {
    const checked = it.checked;
    const activeFamily = familyCode, owner = storeNs;
    const checkChangeId = it.checkChangeId;
    showUndoToast(checked ? t('Položka označená ako kúpená', 'Item marked bought') : t('Položka vrátená do nákupu', 'Item marked unbought'), () => {
      if (familyCode !== activeFamily || owner !== storeNs) return;
      loadShopItems();
      const current = shopItems.find(item => item.id === id);
      if (!current || current.checked !== checked || current.checkChangeId !== checkChangeId) return;
      current.checked = !checked;
      current.checkChangeId = generateShopId();
      if (saveShopItems() === false) {
        current.checked = checked;
        current.checkChangeId = checkChangeId;
        return;
      }
      if (checked || removedPurchase) recordPurchase(current,checkChangeId,removedPurchase);
      renderShoppingList();
    });
    document.querySelector('#toast-container .toast-undo:last-child')?.classList.add('store-undo');
  }
}

function clearCheckedShopItems() {
  const checked = shopItems.filter(i => i.checked);
  if (!checked.length) {
    showToast(t('Žiadne zaškrtnuté položky.', 'No checked items.'),'info');
    return;
  }
  showConfirmModal(lang === 'es' ? `¿Quitar los productos marcados (${checked.length})?` : lang === 'de' ? `Abgehakte Artikel (${checked.length}) entfernen?` : lang === 'pl' ? `Usunąć zaznaczone pozycje (${checked.length})?` : lang === 'cs' ? `Odebrat zaškrtnuté položky (${checked.length})?` : lang === 'en' ? `Remove ${checked.length} checked items?` : `Odstrániť ${checked.length} zaškrtnutých položiek?`, '🗑️', t('Odstrániť', 'Remove'), function() {
    shopItems = shopItems.filter(i => !i.checked);
    saveShopItems();
    renderShoppingList();
    showToast('✅ ' + (t('Vyčistené', 'Cleaned')), 'success', 1200);
  });
}

function clearAllShopItems() {
  showConfirmModal(t('Vymazať celý nákupný zoznam?', 'Clear entire shopping list?'), '🗑️', localizedPhrase('Všetko vymazať', 'Clear all'), function() {
    shopItems = [];
    saveShopItems();
    renderShoppingList();
    showToast('🗑️ ' + (t('Zoznam vyčistený', 'List cleared')), 'info', 1200);
  });
}

function mergeDuplicateShopItems() {
  loadShopItems();
  const before = shopItems.length;
  autoMergeShopItems();
  const changed = before - shopItems.length;
  saveShopItems();
  renderShoppingList();
  if (changed) showToast(lang==='es'?'Combinados: ' : lang==='de'?'Zusammengeführt: ' : lang==='pl'?'Scalono: ' : lang==='cs'?'Sloučeno: '+changed:lang==='en'?'Merged '+changed+' items.':'Zlúčených '+changed+' položiek.','success');
  else showToast(t('Žiadne duplicity.', 'No duplicates.'),'info');
}

async function copyShopList() {
  const unchecked = shopItems.filter(i => !i.checked);
  if (!unchecked.length) return;
  const text = unchecked.map(i => {
    const {name, amount: quantity, unit} = shopQuantityFields(i);
    const amount = quantity ? (unit ? `${quantity} ${unit}` : quantity) : '';
    const title = i.source === 'recipe-detail' && !i.customName && !i.quantityEdited && !amount ? friendlyQuantity(name,i.scaled) : name;
    return `${title}${amount ? ' ' + amount : ''}${i.note ? ' — ' + i.note : ''}`;
  }).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    showToast(t('Skopírované!', 'Copied!'),'success');
  } catch (_) {
    const label = {sk:'Skopíruj zoznam ručne:',en:'Copy this list manually:',cs:'Zkopíruj seznam ručně:',
      fr:'Copiez la liste manuellement :',de:'Kopiere die Liste manuell:',pl:'Skopiuj listę ręcznie:',es:'Copia la lista manualmente:'};
    prompt(label[lang] || label.en,text);
  }
}

let shopCategoryIsManual = false;
let shopEditDraft = null;
function openAddItemSheet(editId) {
  shopCategoryIsManual = Boolean(editId);
  shopEditDraft = null;
  const sheet = document.getElementById('shop-sheet');
  const title = document.getElementById('shop-sheet-title');
  const nameEl = document.getElementById('shop-item-name');
  const amountEl = document.getElementById('shop-item-amount');
  const unitEl = document.getElementById('shop-item-unit');
  const noteEl = document.getElementById('shop-item-note');
  const editIdEl = document.getElementById('shop-edit-id');
  const saveBtn = document.getElementById('shop-save-btn');
  document.getElementById('shop-entry-status').textContent = '';

  if (editId) {
    const it = shopItems.find(i => i.id === editId);
    if (!it) return;
    title.textContent = t('Upraviť položku', 'Edit item');
    const values = shopQuantityFields(it, true);
    nameEl.value = values.name;
    amountEl.value = values.amount;
    unitEl.value = values.unit;
    noteEl.value = it.note || '';
    editIdEl.value = editId;
    shopEditDraft = {
      id:editId, scope:storeNs + ':' + familyCode,
      fields:{name:nameEl.value.trim(), amount:amountEl.value.trim(), unit:unitEl.value.trim(),
        note:noteEl.value.trim(), category:it.category || 'other'}
    };
    renderCategoryChips(it.category || 'other');
  } else {
    title.textContent = localizedPhrase('Pridať položku', 'Add item');
    nameEl.value = '';
    amountEl.value = '';
    unitEl.value = '';
    noteEl.value = '';
    editIdEl.value = '';
    renderCategoryChips('other');
  }
  saveBtn.textContent = t('Uložiť', 'Save');
  const nextButton = document.getElementById('shop-save-next');
  nextButton.hidden = Boolean(editId);
  nextButton.textContent = t('Uložiť a pridať ďalšiu', 'Save and add another');
  sheet.classList.add('active');
  document.getElementById('shop-item-name').focus();
}

function renderCategoryChips(selected) {
  const chips = document.getElementById('shop-cat-chips');
  chips.innerHTML = SHOP_CATEGORIES.map(c =>
    `<button class="cat-chip${c.id === selected ? ' active' : ''}" aria-pressed="${c.id === selected}" data-cat="${c.id}" onclick="selectCatChip(this)">${c.icon} ${shopCatLabel(c.id)}</button>`
  ).join('');
}

function selectCatChip(el) {
  shopCategoryIsManual = true;
  setShopCategoryChip(el.dataset.cat);
}

function closeShopSheet() {
  document.getElementById('shop-sheet').classList.remove('active');
}

function saveShopItem(addAnother = false) {
  const nameEl = document.getElementById('shop-item-name');
  const amountEl = document.getElementById('shop-item-amount');
  const unitEl = document.getElementById('shop-item-unit');
  const noteEl = document.getElementById('shop-item-note');
  const editIdEl = document.getElementById('shop-edit-id');
  const activeChip = document.querySelector('#shop-cat-chips .cat-chip.active');
  const category = activeChip ? activeChip.dataset.cat : 'other';
  const name = nameEl.value.trim();
  if (!name) {
    nameEl.focus();
    nameEl.style.borderColor = 'var(--danger)';
    setTimeout(() => nameEl.style.borderColor = '', 1500);
    return;
  }
  const status = document.getElementById('shop-entry-status');
  const amount = amountEl.value.trim();
  if (amountEl.validity.badInput || Number.isNaN(parseShopAmount(amount))) {
    const errors = {
      sk: 'Zadaj množstvo ako nezáporné číslo.',
      en: 'Enter a quantity of zero or more.',
      fr: 'Saisissez une quantité positive ou nulle.',
      cs: 'Zadej nezáporné množství.',
      pl: 'Podaj ilość większą lub równą zero.',
      de: 'Gib eine Menge von null oder mehr ein.',
      es: 'Introduce una cantidad igual o superior a cero.'
    };
    status.textContent = errors[lang] || errors.en;
    amountEl.focus();
    return;
  }
  const editId = editIdEl.value;
  if (editId) {
    const it = shopItems.find(i => i.id === editId);
    if (!it || shopEditDraft?.id !== editId || shopEditDraft.scope !== storeNs + ':' + familyCode) {
      const unavailable = {
        sk: 'Položka už nie je v tomto nákupe. Zmeny sa neuložili.',
        en: 'This item is no longer in this list. Changes were not saved.',
        fr: 'Cet article ne figure plus dans cette liste. Les modifications n’ont pas été enregistrées.',
        cs: 'Položka už v tomto seznamu není. Změny se neuložily.',
        pl: 'Tej pozycji nie ma już na tej liście. Zmiany nie zostały zapisane.',
        de: 'Dieser Artikel steht nicht mehr auf dieser Liste. Die Änderungen wurden nicht gespeichert.',
        es: 'Este artículo ya no está en la lista. No se guardaron los cambios.'
      };
      status.textContent = unavailable[lang] || unavailable.en;
      return;
    }
    const fields = {name, amount, unit:unitEl.value.trim(), category, note:noteEl.value.trim()};
    const draft = shopEditDraft.fields;
    if (it.source === 'recipe-detail' && (amount !== draft.amount || fields.unit !== draft.unit ||
        (name !== draft.name && draft.amount && !it.amount))) {
      it.amount = amount;
      it.unit = fields.unit;
      it.quantityEdited = true;
    }
    for (const [field, value] of Object.entries(fields)) {
      if (value === shopEditDraft.fields[field]) continue;
      it[field] = value;
      if (field === 'name' && it.source === 'recipe-detail') it.customName = true;
    }
  } else {
    shopItems.push({
      id: generateShopId(),
      name: name,
      amount,
      unit: unitEl.value.trim(),
      category: category,
      checked: false,
      source: 'manual',
      note: noteEl.value.trim(),
      recipeId: ''
    });
  }
  // Do not turn edits of one existing row into implicit writes/deletions on other rows.
  if (!editId) try { autoMergeShopItems(); } catch(e) {}
  if (saveShopItems() === false) {
    loadShopItems();
    status.textContent = t('Položku sa nepodarilo uložiť. Skús to znova.', 'Could not save the item. Try again.');
    return;
  }
  if (!editId && appSettings.shopping.storeMode) storeBasketOpen = false;
  renderShoppingList();
  if (addAnother && !editId) {
    openAddItemSheet();
    status.textContent = t('Položka uložená v zariadení.', 'Item saved on this device.');
  } else {
    closeShopSheet();
    shopTransferFeedback(t('Položka uložená v zariadení.', 'Item saved on this device.'), 'shop-item-status');
  }
}

function deleteShopItem(id) {
  showConfirmModal(t('Vymazať túto položku?', 'Delete this item?'), '🗑️', localizedPhrase('Vymazať', 'Delete'), function() {
    const deletedFamily = familyCode;
    const deletedItem = shopItems.find(i => i.id === id);
    const deletedIndex = shopItems.findIndex(i => i.id === id);
    shopItems = shopItems.filter(i => i.id !== id);
    saveShopItems();
    renderShoppingList();
    showUndoToast('🗑️ ' + (t('Položka vymazaná', 'Item deleted')), function() {
      if (!deletedItem || familyCode !== deletedFamily || shopItems.some(item => item.id === id)) return;
      shopItems.splice(Math.max(0, deletedIndex), 0, deletedItem);
      saveShopItems();
      renderShoppingList();
      showToast(t('Položka obnovená', 'Item restored'), 'success', 1200);
    });
  });
}

function toggleShopCategory(headerEl) {
  const card = headerEl.closest('.shop-cat-card');
  headerEl.setAttribute('aria-expanded', String(!card.classList.toggle('collapsed')));
}

function guessShopCategory() {
  if (shopCategoryIsManual || !appSettings.shopping.autoCategories) return;
  const name = document.getElementById('shop-item-name').value.trim();
  if (!name) return;
  setShopCategoryChip(guessFoodCategory(name));
}

function setShopCategoryChip(cat) {
  document.querySelectorAll('#shop-cat-chips .cat-chip').forEach(b => {
    const selected = b.dataset.cat === cat;
    b.classList.toggle('active', selected);
    b.setAttribute('aria-pressed', String(selected));
  });
}

