// Mealnest — Weekly meal planner
// ==========================================

// ======================== MEAL PLANNER ========================
const DAYS_SK = ['pondelok','utorok','streda','štvrtok','piatok','sobota','nedeľa'];
const DAYS_EN = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const MEALS = [
  { id: 'raňajky', icon: '🌅' },
  { id: 'desiata', icon: '🍎' },
  { id: 'obed',    icon: '🌤' },
  { id: 'olovrant',icon: '🍪' },
  { id: 'večera',  icon: '🌙' },
];

function mealLabel(id) {
  const map = { 'raňajky':{sk:'raňajky',en:'Breakfast',fr:'Petit déjeuner',cs:'snídaně',pl:'śniadanie',de:'Frühstück',es:'desayuno'}, 'desiata':{sk:'desiata',en:'Snack',fr:'Collation',cs:'dopolední svačina',pl:'drugie śniadanie',de:'Vormittagssnack',es:'media mañana'}, 'obed':{sk:'obed',en:'Lunch',fr:'Déjeuner',cs:'oběd',pl:'obiad',de:'Mittagessen',es:'almuerzo'}, 'olovrant':{sk:'olovrant',en:'Afternoon',fr:'Goûter',cs:'odpolední svačina',pl:'podwieczorek',de:'Nachmittagssnack',es:'merienda'}, 'večera':{sk:'večera',en:'Dinner',fr:'Dîner',cs:'večeře',pl:'kolacja',de:'Abendessen',es:'cena'} };
  return map[id] ? map[id][lang] || map[id].sk : id;
}

function mealShortLabel(id) {
  const map = { 'raňajky':{sk:'Raň',en:'Brk',fr:'Matin',cs:'Sníd.',pl:'Śniad.',de:'Frühst.',es:'Desay.'}, 'desiata':{sk:'Des',en:'Snk',fr:'Coll.',cs:'Sv.',pl:'II śn.',de:'Snack',es:'M. mañ.'}, 'obed':{sk:'Obed',en:'Lunch',fr:'Déjeuner',cs:'oběd',pl:'obiad',de:'Mittagessen',es:'almuerzo'}, 'olovrant':{sk:'Olov',en:'Aft',fr:'Goûter',cs:'odpolední svačina',pl:'podwieczorek',de:'Nachmittagssnack',es:'merienda'}, 'večera':{sk:'Več',en:'Din',fr:'Dîner',cs:'večeře',pl:'kolacja',de:'Abendessen',es:'cena'} };
  return map[id] ? map[id][lang] || map[id].sk : id;
}

function catLabel(cat) {
  const key = canonicalRecipeCategory(cat);
  if (key === 'Detské') return lang === 'sk' ? key : t('uiKids');
  return Object.hasOwn(recipeCategoryLabels, key) ? t(key, recipeCategoryLabels[key]) : key;
}

function diffLabel(d) {
  const map = {1:{sk:'Ľahké',en:'Easy',fr:'Facile',cs:'Snadné',pl:'Łatwy',de:'Einfach',es:'Fácil'},2:{sk:'Stredné',en:'Medium',fr:'Moyen',cs:'Střední',pl:'Średni',de:'Mittel',es:'Media'},3:{sk:'Ťažké',en:'Hard',fr:'Difficile',cs:'Náročné',pl:'Trudny',de:'Schwierig',es:'Difícil'}};
  return map[d] ? map[d][lang]||map[d].sk : '';
}

const narrowPlannerQuery = typeof matchMedia === 'function' ? matchMedia('(max-width: 679px)') : null;

let chosenPlannerView;

function plannerViewMode() {
  if (chosenPlannerView) return chosenPlannerView;
  let preference;
  try { preference = localStorage.getItem('mealnestPlannerView'); } catch (_) {}
  return preference === 'day' || preference === 'week' ? preference : narrowPlannerQuery?.matches ? 'day' : 'week';
}

function setPlannerView(view) {
  if (view !== 'day' && view !== 'week') return;
  chosenPlannerView = view;
  try { localStorage.setItem('mealnestPlannerView', view); } catch (_) {}
  renderPlanner();
}

narrowPlannerQuery?.addEventListener?.('change', () => {
  if (document.body.dataset.tab === 'planner') renderPlanner();
});

function selectPlannerDay(idx) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= DAYS.length) return;
  _selectedPlannerDay = idx;
  renderPlanner();
}
function nextPlannerDay() { selectPlannerDay(_selectedPlannerDay + 1); }
function prevPlannerDay() { selectPlannerDay(_selectedPlannerDay - 1); }

function renderPlanner() {
  const weekKey = currentWeekKey();
  const weekPlan = getWeekPlan(weekKey);
  const start = plannerWeekStart(plannerWeekOffset);
  const end = new Date(start);
  end.setDate(start.getDate() + DAYS.length - 1);
  const locale = lang === 'es' ? 'es-ES' : lang === 'de' ? 'de-DE' : lang === 'pl' ? 'pl-PL' : lang === 'cs' ? 'cs-CZ' : lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-GB' : 'sk-SK';
  const dateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', ...(start.getFullYear() !== end.getFullYear() ? { year: 'numeric' } : {}) });
  const startLabel = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
    ? String(start.getDate()) + (['sk', 'cs', 'de'].includes(lang) ? '.' : '')
    : dateFormat.format(start);
  const range = startLabel + ' – ' + dateFormat.format(end);

  document.getElementById('weekly-title').textContent = t('uiMealPlanner');
  document.getElementById('weekly-range').textContent = range;
  document.getElementById('week-previous').setAttribute('aria-label', t('uiPreviousWeek'));
  document.getElementById('week-next').setAttribute('aria-label', t('uiNextWeek'));
  document.querySelector('.weekly-search').setAttribute('aria-label', t('uiSearchRecipes'));
  const reset = document.getElementById('weekly-reset');
  reset.title = t('uiThisWeek');
  reset.setAttribute('aria-label', range + ' · ' + reset.title);
  document.getElementById('pt-adults-label').textContent = t('uiAdults');
  document.getElementById('pt-kids-label').textContent = t('uiKids');
  document.querySelectorAll('.weekly-types .plan-type-btn').forEach(button => {
    const selected = button.dataset.pt === planType;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });

  const dayMode = plannerViewMode() === 'day';
  document.getElementById('planner-view-day').setAttribute('aria-pressed', String(dayMode));
  document.getElementById('planner-view-week').setAttribute('aria-pressed', String(!dayMode));
  const dayPanel = document.getElementById('planner-day-panel');
  const weeklyGrid = document.getElementById('planner-week-grid');
  dayPanel.hidden = !dayMode;
  weeklyGrid.hidden = dayMode;
  if (dayMode) {
    const dayFormat = new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'short', day: 'numeric' });
    const dates = DAYS.map((_, i) => {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      return date;
    });
    const selected = _selectedPlannerDay;
    const dayName = DAYS[selected];
    const day = weekPlan[dayName] || {};
    const select = document.getElementById('planner-day-picker');
    select.innerHTML = dates.map((date, index) => `<option value="${index}">${esc(dayFormat.format(date))}</option>`).join('');
    select.value = String(selected);
    document.getElementById('planner-day-previous').setAttribute('aria-disabled', String(selected === 0));
    document.getElementById('planner-day-next').setAttribute('aria-disabled', String(selected === DAYS.length - 1));
    document.getElementById('planner-day-content').innerHTML = renderPlannerDayView(
      { date: dates[selected], key: dayName, day }, weekKey, dayFormat
    );
  }

  const today = localDateKey(new Date());
  const dayNames = lang === 'es' ? DAYS_ES : lang === 'de' ? DAYS_DE : lang === 'pl' ? DAYS_PL : lang === 'cs' ? DAYS_CS : lang === 'fr' ? DAYS_FR : lang === 'en' ? DAYS_EN : DAYS_SK;
  let totalMeals = 0, totalKcal = 0, totalTime = 0;
  const rows = DAYS.map((day, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const isToday = localDateKey(date) === today;
    const dayShort = dayNames[index].slice(0, lang === 'en' ? 3 : 2);
    const slots = MEALS.map(meal => {
      const entry = weekPlan[day]?.[meal.id];
      const recipe = getSlotRecipe(entry);
      const name = getSlotName(entry);
      if (entry) totalMeals++;
      if (recipe) {
        totalKcal += Number(recipe.nutrition?.kcal) || 0;
        totalTime += Number(recipe.time) || 0;
      }
      if (dayMode) return '';
      const pick = `pickRecipe('${day}','${meal.id}','${weekKey}')`;
      const label = mealLabel(meal.id);
      const action = entry ? `openMealSlotActions('${day}','${meal.id}','${weekKey}')` : pick;
      return `<td><button type="button" class="weekly-slot ${entry ? 'filled' : 'empty'}" onclick="${action}"
          title="${escAttr(name || label)}" aria-label="${escAttr(label + ': ' + (name || t('uiAddMeal')))}">
          <span>${entry?.type === 'custom' ? '<span class="weekly-custom-mark" aria-hidden="true">✎</span> ' : ''}${entry ? esc(name || t('Uložené jedlo','Saved meal')) : '+'}</span>
        </button></td>`;
    }).join('');
    if (dayMode) return '';
    return `<tr${isToday ? ' class="weekly-today"' : ''}>
      <th scope="row"><button type="button" class="weekly-day" onclick="showDayDetail('${day}')"
        title="${escAttr(dayNames[index])}" ${isToday ? 'aria-current="date"' : ''}>${esc(dayShort)}
        ${isToday ? `<small>${t('plannerToday')}</small>` : ''}</button></th>
      ${slots}</tr>`;
  }).join('');

  const headers = MEALS.map(meal => `<th scope="col" title="${escAttr(mealLabel(meal.id))}">
    <span class="weekly-short" aria-hidden="true">${esc(mealShortLabel(meal.id))}</span>
    <span class="weekly-full">${esc(mealLabel(meal.id))}</span></th>`).join('');
  weeklyGrid.innerHTML = dayMode ? '' : `<table aria-label="${escAttr(range)}">
    <colgroup><col class="weekly-day-column"><col span="${MEALS.length}"></colgroup>
    <thead><tr><th scope="col" aria-label="${t('plannerDayView')}"></th>${headers}</tr></thead>
    <tbody>${rows}</tbody></table>`;

  const maxMeals = DAYS.length * MEALS.length;
  const mealPct = Math.round(totalMeals / maxMeals * 100);
  document.getElementById('planner-summary').innerHTML = `<div class="planner-week-total">
    <div class="planner-week-total-ring" style="--pct:${mealPct}"><strong>${totalMeals}/${maxMeals}</strong><span>${t('naplánované','planned')}</span></div>
    <div><strong>🔥 ${totalKcal} kcal</strong><span>${t('týždeň spolu','week total')}</span></div>
    <div><strong>🕒 ${Math.floor(totalTime / 60)}h ${totalTime % 60}m</strong><span>${t('aktívny čas','active time')}</span></div>
    <div><strong>📖 ${recipes.length}</strong><span>${t('receptov','recipes')}</span></div></div>`;
}

function renderPlannerDayView(info, weekKey, dayFormat) {
  const title = dayFormat.format(info.date);
  const isToday = localDateKey(info.date) === localDateKey(new Date());
  const rows = MEALS.map(meal => {
    const entry = info.day[meal.id];
    const name = getSlotName(entry);
    const label = mealLabel(meal.id);
    const add = t('uiAddMeal');
    const edit = t('plannerEditMeal');
    const action = entry ? `openMealSlotActions('${info.key}','${meal.id}','${weekKey}')` : `pickRecipe('${info.key}','${meal.id}','${weekKey}')`;
    return `<article class="planner-day-card ${entry ? 'filled' : 'empty'}">
      <span aria-hidden="true">${meal.icon}</span>
      <div>
        <strong>${esc(label)}</strong>
        <small>${esc(entry ? name || t('Uložené jedlo', 'Saved meal') : t('plannerNotPlanned'))}</small>
      </div>
      <button type="button" class="planner-day-slot" data-slot="${meal.id}" aria-label="${escAttr((entry ? edit : add) + ': ' + label)}"
        onclick="${action}">${entry ? '⋯' : '+'}</button>
    </article>`;
  }).join('');
  return `<section class="planner-day-view">
    <div class="planner-day-view-head">
      <h2 aria-live="polite">${esc(title)}${isToday ? ` · ${esc(t('plannerToday'))}` : ''}</h2>
    </div>
    <div class="planner-day-cards">${rows}</div>
  </section>`;
}

function clearDay(dayKey, weekKey) {
  const plan = getWeekPlan(weekKey || currentWeekKey());
  if (!plan[dayKey]) return;
  showConfirmModal(t('Vymazať tento deň?', 'Clear this day?'), '🗑️', localizedPhrase('Vymazať', 'Clear'), function() {
    plan[dayKey] = {};
    saveWeekPlan();
    try { localStorage.setItem('mealPlan', JSON.stringify(mealPlan)); } catch(e) {}
    try { localStorage.setItem('mealPlanKids', JSON.stringify(mealPlanKids)); } catch(e) {}
    renderPlanner();
    renderDashboard();
  });
}

function goToWeek(offset) {
  plannerWeekOffset = offset;
  haptic(12);
  renderPlanner();
}

function showDayDetail(dayKey) {
  var weekPlan = getWeekPlan(currentWeekKey());
  var d = weekPlan[dayKey] || {};
  var dayNames = lang==='es'?DAYS_ES:lang==='de'?DAYS_DE:lang==='pl'?DAYS_PL:lang==='cs'?DAYS_CS:lang==='fr'?DAYS_FR:lang==='en'?DAYS_EN:DAYS_SK;
  var idx = DAYS.indexOf(dayKey);
  var date = plannerWeekStart(plannerWeekOffset); date.setDate(date.getDate()+idx);
  var name = dayNames[idx]+' '+date.getDate()+'.'+(date.getMonth()+1)+'.';
  var filled = Object.values(d).filter(Boolean).length;
  var html = '<div class="modal-overlay active" id="day-detail-modal" style="z-index:2000;" onclick="if(event.target===this)closeDayDetail()">'
    + '<div class="modal" style="max-width:480px;">'
    + '<button class="modal-close" onclick="closeDayDetail()" aria-label="' + escAttr(t('Zavrieť', 'Close')) + '">\u2715</button>'
    + '<h2>\ud83d\udcc5 '+name+' ('+filled+'/'+MEALS.length+')</h2>';
  MEALS.forEach(function(m) {
    var e = d[m.id];
    var r = getSlotRecipe(e);
    var nm = getSlotName(e);
    var isC = e && e.type==='custom';
    var f = r||isC;
    var wk = currentWeekKey();
    html += '<div style="display:flex;align-items:center;gap:.6rem;padding:.5rem;border-bottom:1px solid var(--border);cursor:pointer;min-height:44px;"'
      + (r?' onclick="closeDayDetail();viewRecipe('+r.id+')"':(f?'':' onclick="closeDayDetail();pickRecipe(\''+dayKey+'\',\''+m.id+'\',\''+wk+'\')"'))+'>'
      + '<span style="font-size:1.2rem;">'+m.icon+'</span>'
      + '<span style="font-size:.6rem;text-transform:uppercase;color:var(--text3);width:65px;font-weight:600;">'+mealLabel(m.id)+'</span>'
      + '<span style="flex:1;font-weight:600;font-size:.78rem;color:var(--text);">'+(f?esc(nm):'<span style="opacity:.3">'+(t('Vybra\u0165 recept', 'Pick recipe'))+'</span>')+'</span>'
      + (r&&r.nutrition?'<span style="font-size:.55rem;color:var(--text3);">\ud83d\udd25'+(r.nutrition.kcal||'?')+'</span>':'')
      + (f?'<button class="pv-del-btn" onclick="event.stopPropagation();removeSlot(\''+dayKey+'\',\''+m.id+'\',\''+wk+'\');closeDayDetail()" aria-label="' + escAttr(t('Odstrániť jedlo', 'Remove meal')) + '">\u2715</button>':'')
      + '</div>';
  });
  html += '</div></div>';
  var old = document.getElementById('day-detail-modal');
  if (old) old.remove();
  var div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div.firstChild);
}

function closeDayDetail() {
  var m = document.getElementById('day-detail-modal');
  if (m) m.remove();
  renderPlanner();
}

function setPlanType(type) {
  if (type === planType || !['adults', 'kids'].includes(type)) return;
  planType = type;
  localStorage.setItem('planType', type);
  if (document.body.dataset.tab === 'dashboard') {
    renderDashboard();
    document.querySelector('.today-plan-types .plan-type-btn.active')?.focus({ preventScroll: true });
    return;
  }
  applyPageTransition(document.getElementById('planner-container'), 300);
  renderPlanner();
  const activeBtn = document.querySelector('#plan-type-switch .plan-type-btn.active');
  if (activeBtn) springBounce(activeBtn);
}
function getDayIcon(dayIndex, filledCount) {
  // Thematic icons per day: pondelok🌙 utorok🔥 streda💧 stvrtok🌿 piatok🎉 sobota☀️ nedela🧘
  var icons = ['🌙', '🔥', '💧', '🌿', '🎉', '☀️', '🧘'];
  var icon = icons[dayIndex] || '📅';
  if (filledCount === 0) return icon;
  if (filledCount === 5) return icon; // all filled, stays thematic
  return icon;
}
function getSlotRecipe(entry) {
  if (!entry) return null;
  if (entry.type === 'custom') return null;
  if (typeof entry === 'number') return recipes.find(r => r.id === entry);
  return recipes.find(r => r.id === entry.id);
}
function getSlotName(entry) {
  if (!entry) return '';
  if (entry.type === 'custom') return entry.text;
  const r = typeof entry === 'number' ? recipes.find(rr => rr.id === entry) : recipes.find(rr => rr.id === entry.id);
  if (!r) return '';
  return usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
}
function selectCustomMeal(day, slot, text, weekKey) {
  const wk = weekKey || currentWeekKey();
  const plan = getWeekPlan(wk);
  if (!plan[day]) plan[day] = {};
  plan[day][slot] = { type: 'custom', text };
  saveWeekPlan();
  localStorage.setItem('mealPlan', JSON.stringify(mealPlan));
  localStorage.setItem('mealPlanKids', JSON.stringify(mealPlanKids));
  renderPlanner();
  showToast(t('Jedlo uložené v zariadení.', 'Meal saved on this device.'), 'success');
}
function openMealSlotActions(day, slot, weekKey) {
  const entry = getWeekPlan(weekKey)[day]?.[slot];
  if (!entry) {
    pickRecipe(day, slot, weekKey);
    return;
  }
  const recipe = getSlotRecipe(entry);
  const dialog = document.createElement('dialog');
  dialog.id = 'meal-slot-actions';
  dialog.className = 'entry-sheet meal-slot-dialog';
  dialog.setAttribute('aria-labelledby', 'meal-slot-title');
  dialog.innerHTML = `<div class="sheet-header">
    <h2 id="meal-slot-title">${esc(getSlotName(entry) || mealLabel(slot))}</h2>
    <button type="button" class="sheet-close" aria-label="${t('Zavrieť','Close')}" data-meal-action="close">✕</button>
  </div>
  <div class="meal-slot-buttons">
    ${recipe ? `<button type="button" class="btn btn-secondary" data-meal-action="view">${t('Otvoriť recept','Open recipe')}</button>` : ''}
    <button type="button" class="btn btn-primary" data-meal-action="replace">${t('Vymeniť jedlo','Replace meal')}</button>
    <button type="button" class="btn btn-secondary meal-remove" data-meal-action="remove">${t('Odstrániť','Remove')}</button>
  </div>`;
  const actions = {
    view: () => { if (recipe) viewRecipe(recipe.id); },
    replace: () => pickRecipe(day, slot, weekKey),
    remove: () => removeSlot(day, slot, weekKey)
  };
  dialog.addEventListener('click', event => {
    const action = event.target.closest('[data-meal-action]')?.dataset.mealAction;
    if (!action && event.target !== dialog) return;
    dialog.close();
    actions[action]?.();
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.appendChild(dialog);
  dialog.showModal();
}

// Catalog tags describe the planner audience and meal, independently of UI language.
function preferredMealRecipes(catalog, slot, audience) {
  const breakfast = ['raňajky', 'breakfast'];
  const snack = ['desiata', 'olovrant', 'snack', 'pečivo', 'dezerty', 'predjedlá', 'nátierka', 'sladké'];
  const main = ['hlavné jedlá', 'main', 'mains', 'polievky', 'polievka', 'šaláty', 'mäso', 'ryba', 'cestoviny'];
  const matches = slot === 'raňajky' ? breakfast :
    ['desiata', 'olovrant'].includes(slot) ? snack : main;
  const aliases = { obed: 'lunch', večera: 'dinner', desiata: 'snack', olovrant: 'snack', raňajky: 'breakfast' };
  let best = -Infinity;
  let result = [];
  for (const recipe of catalog) {
    if (!recipe) continue;
    const labels = [recipe.category, ...(recipe.tags || []), ...(recipe.tagsEn || [])].filter(Boolean).map(value => value.toLowerCase());
    const kids = labels.some(value => /^(?:detské|deti(?:-|$)|baby(?:-|$)|kids$)/.test(value));
    const explicit = labels.includes(slot) || labels.includes(aliases[slot]);
    const match = matches.some(value => labels.includes(value));
    const otherMeal = [...breakfast, ...snack, ...main, ...Object.keys(aliases), ...Object.values(aliases), 'nápoje', 'nápoj', 'prílohy'].some(value => labels.includes(value));
    const mealScore = explicit ? 4 : match ? 3 : otherMeal ? 0 : 2;
    const score = mealScore + (kids ? (audience === 'kids' ? 2 : -6) : 0);
    if (score > best) { best = score; result = []; }
    if (score === best) result.push(recipe);
  }
  return result;
}

function createPickerModal() {
  const div = document.createElement('div');
  div.id = 'planner-picker';
  div.lang = lang;
  div.className = '';
  div.onclick = function(e) { if (e.target === div) closePickerModal(); };
  div.innerHTML = `<div class="picker-sheet entry-sheet" role="dialog" aria-modal="true" aria-labelledby="picker-title">
    <div class="picker-header sheet-header">
      <h2 class="picker-title" id="picker-title">${localizedPhrase('Vybrať recept', 'Pick a recipe')}</h2>
      <button class="picker-close sheet-close" onclick="closePickerModal()" aria-label="${escAttr(t('Zavrieť', 'Close'))}">✕</button>
    </div>
    <div class="picker-search-wrap">
      <input id="picker-search" type="text" placeholder="🔍 ${t('Hľadať recept...', 'Search recipes...')}" aria-label="${localizedPhrase('Hľadať recepty', 'Search recipes')}" oninput="filterPickerRecipes()">
    </div>
    <div class="picker-chips" id="picker-chips">
      <button type="button" class="picker-chip" data-cat="suggested" onclick="setPickerFilter(this,'suggested')">${t('Odporúčané','Suggested')}</button>
      <span class="picker-chip" data-cat="" onclick="setPickerFilter(this,'')">${t('Všetky', 'All')}</span>
      <span class="picker-chip" data-cat="Raňajky" onclick="setPickerFilter(this,'Raňajky')">🌅 ${t('Raňajky', 'Breakfast')}</span>
      <span class="picker-chip" data-cat="Polievky" onclick="setPickerFilter(this,'Polievky')">🥣 ${t('Polievky', 'Soups')}</span>
      <span class="picker-chip" data-cat="Hlavné jedlá" onclick="setPickerFilter(this,'Hlavné jedlá')">🍽️ ${t('Hlavné', 'Mains')}</span>
      <span class="picker-chip" data-cat="Šaláty" onclick="setPickerFilter(this,'Šaláty')">🥗 ${t('Šaláty', 'Salads')}</span>
      <span class="picker-chip" data-cat="Dezerty" onclick="setPickerFilter(this,'Dezerty')">🍰 ${t('Dezerty', 'Desserts')}</span>
      <span class="picker-chip" data-cat="__favs__" onclick="setPickerFilter(this,'__favs__')">❤️ ${localizedPhrase('Obľúbené', 'Favorites')}</span>
    </div>
    <div class="picker-list" id="picker-recipes"></div>
    <div class="picker-custom-row entry-footer" id="picker-custom-row">
      <input id="picker-custom" type="text" placeholder="✍️ ${t('Alebo napíš vlastné jedlo...', 'Or type custom meal...')}" aria-label="${t('Vlastné jedlo', 'Custom meal')}">
      <button type="button" class="btn btn-primary" id="picker-custom-btn" onclick="submitCustomMeal()">${t('Pridať', 'Add')}</button>
    </div>
  </div>`;
  document.body.appendChild(div);
  return div;
}

let _pickerDay, _pickerSlot, _pickerWk, _pickerCat = '';
function openPickerModal(day, slot, wk) {
  _pickerDay = day; _pickerSlot = slot; _pickerWk = wk || currentWeekKey(); _pickerCat = 'suggested';
  const previous = document.getElementById('planner-picker');
  if (previous && previous.lang !== lang) previous.remove();
  const el = document.getElementById('planner-picker') || createPickerModal();
  el.classList.add('active');
  document.getElementById('picker-chips')?.querySelectorAll('.picker-chip').forEach(c => c.classList.toggle('active', c.dataset.cat === _pickerCat));
  document.getElementById('picker-search').value = '';
  const customInput = document.getElementById('picker-custom');
  const weekPlan = getWeekPlan(_pickerWk);
  const cur = weekPlan[day] && weekPlan[day][slot];
  customInput.value = (cur && cur.type === 'custom') ? cur.text : '';
  customInput.onkeydown = function(e) {
    if (e.key === 'Enter' && this.value.trim()) {
      submitCustomMeal();
    }
  };
  renderPickerRecipes();
  el.querySelector('.picker-close').focus();
}

function closePickerModal() {
  document.getElementById('planner-picker')?.classList.remove('active');
}

function submitCustomMeal() {
  const val = document.getElementById('picker-custom').value.trim();
  if (val) { selectCustomMeal(_pickerDay, _pickerSlot, val, _pickerWk); closePickerModal(); }
}

function setPickerFilter(el, cat) {
  _pickerCat = cat;
  document.querySelectorAll('#picker-chips .picker-chip').forEach(c => c.classList.toggle('active', c.dataset.cat === cat));
  renderPickerRecipes();
}

function filterPickerRecipes() {
  renderPickerRecipes();
}

function renderPickerRecipes() {
  const list = document.getElementById('picker-recipes');
  if (!list) return;
  const search = norm(document.getElementById('picker-search')?.value || '');
  let filtered = recipes;
  if (_pickerCat === 'suggested') filtered = preferredMealRecipes(filtered, _pickerSlot, planType);
  else if (_pickerCat === '__favs__') filtered = filtered.filter(r => r.favorite);
  else if (_pickerCat) filtered = filtered.filter(r => matchingRecipeCategory(r.category, _pickerCat));
  if (search) filtered = filtered.filter(r => {
    const name = norm(r.name + ' ' + (r.nameEn||'') + (usesRecipeCatalog(lang) ? ' ' + localizedRecipeField(r, 'name') : ''));
    const tags = norm([...(r.tags||[]), ...(r.tagsEn||[])].join(' '));
    return name.includes(search) || tags.includes(search);
  });

  if (!filtered.length) {
    list.innerHTML = `<div class="picker-empty"><div class="picker-empty-icon">📭</div><div>${t('Žiadne recepty', 'No recipes found')}</div><button class="btn btn-primary" onclick="openFormModal();closePickerModal()" style="margin-top:.5rem;">${localizedPhrase('Pridať nový recept', 'Add new recipe')}</button></div>`;
    return;
  }

  list.innerHTML = filtered.map(r => {
    const name = usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
    const img = getRecipeImageSource(r);
    const kcal = r.nutrition && r.nutrition.kcal ? '🔥' + r.nutrition.kcal : '';
    const time = '⏱' + r.time + ' min';
    const tags = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'tags') : lang === 'en' && r.tagsEn ? r.tagsEn : r.tags || []).slice(0, 2);
    return `<div class="picker-card" onclick="selectRecipe('${_pickerDay}','${_pickerSlot}',${r.id},'${_pickerWk}');closePickerModal()">
      <div class="picker-card-img">${img ? `<img src="${escAttr(img)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:8px" loading="lazy" onerror="this.parentElement.textContent='🍽️'">` : '🍽️'}</div>
      <div class="picker-card-info">
        <div class="picker-card-name">${esc(name)}</div>
        ${renderRecipeAIBadge(r, img)}
        <div class="picker-card-meta"><span>📂 ${esc(catLabel(r.category))}</span><span>${time}</span>${kcal?`<span>${kcal}</span>`:''}</div>
        ${tags.length ? `<div class="picker-card-tags">${tags.map(t => `<span class="picker-card-tag">${esc(t)}</span>`).join('')}</div>` : ''}
      </div>
      <button class="picker-card-btn" onclick="event.stopPropagation();selectRecipe('${_pickerDay}','${_pickerSlot}',${r.id},'${_pickerWk}');closePickerModal()">${t('Vybrať', 'Select')}</button>
    </div>`;
  }).join('');
}
function plannerIsVisible() {
  return window.location.hash === '#planner' || window.location.hash === '#tab-planner' || (document.getElementById('planner-container') && document.getElementById('planner-container').style.display !== 'none');
}
function pickRecipe(day, slot, wk) {
  openPickerModal(day, slot, wk || currentWeekKey());
}

function selectRecipe(day, slot, id, wk) {
  const weekKey = wk || currentWeekKey();
  const weekPlan = getWeekPlan(weekKey);
  if (!weekPlan[day]) weekPlan[day] = {};
  weekPlan[day][slot] = { type: 'recipe', id };
  saveWeekPlan();
  // Double-save all plan data to ensure persistence
  localStorage.setItem('mealPlan', JSON.stringify(mealPlan));
  localStorage.setItem('mealPlanKids', JSON.stringify(mealPlanKids));
  renderPlanner();
  // Confetti if day is fully filled
  var filled = Object.values(weekPlan[day]).filter(Boolean).length;
  if (filled === MEALS.length) triggerConfetti();
  if (day === DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1] && !plannerIsVisible()) renderDashboard();
  // Toast feedback
  showToast('✅ ' + (t('Pridané do plánovača', 'Added to planner')), 'success', 1500);
}

function removeSlot(day, slot, wk) {
  const weekKey = wk || currentWeekKey();
  const weekPlan = getWeekPlan(weekKey);
  if (!weekPlan[day] || !weekPlan[day][slot]) return;
  const entry = weekPlan[day][slot];
  const name = getSlotName(entry) || (t('toto jedlo', 'this meal'));
  showConfirmModal((t('Odstrániť ', 'Remove ')) + name + '?', '🗑️', t('Odstrániť', 'Remove'), function() {
    delete weekPlan[day][slot];
    saveWeekPlan();
    try { localStorage.setItem('mealPlan', JSON.stringify(mealPlan)); } catch(e) {}
    try { localStorage.setItem('mealPlanKids', JSON.stringify(mealPlanKids)); } catch(e) {}
    loadTasks();
    renderPlanner();
    showToast('🗑️ ' + (t('Odstránené', 'Removed')), 'info', 1200);
  });
}

function clearPlan() {
  showConfirmModal(t('Vymazať aktuálny týždeň?', 'Clear the current week?'), '🗑️', localizedPhrase('Vymazať', 'Clear'), function() {
    const weekKey = currentWeekKey();
    const weekPlan = getWeekPlan(weekKey);
    DAYS.forEach(d => { weekPlan[d] = {}; });
    saveWeekPlan();
    renderPlanner();
    showToast('🗑️ ' + (t('Týždeň vymazaný', 'Week cleared')), 'info', 1200);
  });
}

function copyWeekPlan() {
  const weekKey = currentWeekKey();
  const weekPlan = getWeekPlan(weekKey);
  const lines = [];
  DAYS.forEach((d, i) => {
    const day = weekPlan[d] || {};
    const dayName = lang === 'es' ? DAYS_ES : lang === 'de' ? DAYS_DE : lang === 'pl' ? DAYS_PL : lang === 'cs' ? DAYS_CS : lang === 'fr' ? DAYS_FR[i] : lang === 'en' ? DAYS_EN[i] : DAYS_SK[i];
    const meals = MEALS.map(m => {
      const entry = day[m.id];
      return entry ? getSlotName(entry) : '';
    }).filter(Boolean);
    if (meals.length) lines.push(dayName + ': ' + meals.join(', '));
  });
  if (!lines.length) { showToast(t('Žiadne naplánované jedlá', 'No meals planned'),'info'); return; }
  navigator.clipboard.writeText(lines.join('\n')).then(() => {
    const btn = event?.target?.closest?.('.pa-btn');
    if (btn) { btn.textContent = '✓ Skopírované'; setTimeout(() => renderPlanner(), 1500); }
  }).catch(() => {});
}

// Keep these helpers unchanged
function toggleWeekGrid() {}
function resetWeek() { plannerWeekOffset = 0; selectPlannerDay((new Date().getDay() + 6) % 7); }

