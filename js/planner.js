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

const plannerTesterLabels = {
  sk: ['Ťukni na + a vyber jedlo. Chýbajúce suroviny môžeš pridať do nákupu.','Pridané','Zmeniť jedlo','Odstrániť z plánu','Späť','Jedlo sa už zmenilo.','Zmena vrátená.'],
  en: ['Tap + to pick a meal. You can add missing ingredients to your shopping list.','Added','Change meal','Remove from plan','Undo','This meal has already changed.','Change undone.'],
  cs: ['Klepni na + a vyber jídlo. Chybějící suroviny můžeš přidat do nákupu.','Přidáno','Změnit jídlo','Odebrat z plánu','Zpět','Jídlo se už změnilo.','Změna vrácena.'],
  fr: ['Appuie sur + pour choisir un repas. Tu peux ajouter les ingrédients manquants à ta liste de courses.','Ajouté','Changer le repas','Retirer du planning','Annuler','Ce repas a déjà changé.','Modification annulée.'],
  de: ['Tippe auf + und wähle eine Mahlzeit. Fehlende Zutaten kannst du zur Einkaufsliste hinzufügen.','Hinzugefügt','Mahlzeit ändern','Aus dem Plan entfernen','Rückgängig','Diese Mahlzeit wurde bereits geändert.','Änderung rückgängig gemacht.'],
  es: ['Toca + para elegir una comida. Puedes añadir los ingredientes que falten a la lista de la compra.','Añadido','Cambiar comida','Quitar del plan','Deshacer','Esta comida ya ha cambiado.','Cambio deshecho.'],
  pl: ['Stuknij + i wybierz posiłek. Brakujące składniki możesz dodać do listy zakupów.','Dodano','Zmień posiłek','Usuń z planu','Cofnij','Ten posiłek już się zmienił.','Cofnięto zmianę.']
};
function plannerTesterText(index) {
  return (plannerTesterLabels[lang] || plannerTesterLabels.en)[index];
}

function mealLabel(id) {
  const map = { 'raňajky':{sk:'raňajky',en:'Breakfast',fr:'Petit déjeuner',cs:'snídaně',pl:'śniadanie',de:'Frühstück',es:'desayuno'}, 'desiata':{sk:'desiata',en:'Snack',fr:'Collation',cs:'dopolední svačina',pl:'drugie śniadanie',de:'Vormittagssnack',es:'media mañana'}, 'obed':{sk:'obed',en:'Lunch',fr:'Déjeuner',cs:'oběd',pl:'obiad',de:'Mittagessen',es:'almuerzo'}, 'olovrant':{sk:'olovrant',en:'Afternoon',fr:'Goûter',cs:'odpolední svačina',pl:'podwieczorek',de:'Nachmittagssnack',es:'merienda'}, 'večera':{sk:'večera',en:'Dinner',fr:'Dîner',cs:'večeře',pl:'kolacja',de:'Abendessen',es:'cena'} };
  return map[id] ? map[id][lang] || map[id].sk : id;
}

function mealShortLabel(id) {
  const map = { 'raňajky':{sk:'Raň',en:'Brk',fr:'Matin',cs:'Sníd.',pl:'Śniad.',de:'Frühst.',es:'Desay.'}, 'desiata':{sk:'Des',en:'Snk',fr:'Coll.',cs:'Sv.',pl:'II śn.',de:'Snack',es:'M. mañ.'}, 'obed':{sk:'Obed',en:'Lunch',fr:'Déjeuner',cs:'Oběd',pl:'Obiad',de:'Mittag',es:'Alm.'}, 'olovrant':{sk:'Olov',en:'Aft',fr:'Goûter',cs:'Odp.',pl:'Podw.',de:'Nachm.',es:'Mer.'}, 'večera':{sk:'Več',en:'Din',fr:'Dîner',cs:'Več.',pl:'Kol.',de:'Abend',es:'Cena'} };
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

let chosenPlannerView;

function plannerViewMode() {
  if (chosenPlannerView) return chosenPlannerView;
  let preference;
  try { preference = localStorage.getItem('mealnestPlannerView'); } catch (_) {}
  return preference === 'day' ? 'day' : 'week';
}

function setPlannerView(view) {
  if (view !== 'day' && view !== 'week') return;
  chosenPlannerView = view;
  try { localStorage.setItem('mealnestPlannerView', view); } catch (_) {}
  renderPlanner();
}

function selectPlannerDay(idx) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= DAYS.length) return;
  _selectedPlannerDay = idx;
  renderPlanner();
}
function nextPlannerDay() { selectPlannerDay(_selectedPlannerDay + 1); }
function prevPlannerDay() { selectPlannerDay(_selectedPlannerDay - 1); }

// The overview prioritises lunch and dinner. Other meals are always available
// via the day button and the full week option. Neither view changes the plan.
let showAllPlannerMeals;
function allPlannerMealsVisible() {
  if (showAllPlannerMeals === undefined) {
    try { showAllPlannerMeals = localStorage.getItem('mealnestPlannerColumns') === 'all'; }
    catch (_) { showAllPlannerMeals = false; }
  }
  return showAllPlannerMeals;
}
function togglePlannerColumns() {
  showAllPlannerMeals = !allPlannerMealsVisible();
  try { localStorage.setItem('mealnestPlannerColumns', showAllPlannerMeals ? 'all' : 'main'); } catch (_) {}
  setPlannerView('week');
}
function openPlannedRecipe(button) {
  const { day, meal, week } = button.dataset;
  const recipe = getSlotRecipe(getWeekPlan(week)[day]?.[meal]);
  if (!recipe || !recipeLocaleReady(recipe)) return openMealSlotActions(day, meal, week);
  document.querySelectorAll('.weekly-slot.selected').forEach(slot => slot.classList.remove('selected'));
  button.classList.add('selected');
  viewRecipe(recipe.id, false, [planType, week, day, meal]);
}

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
  const showAll = allPlannerMealsVisible();
  // A plan change in the left pane must not leave the previous meal selected.
  const selectedSlot = weeklyGrid.querySelector('.weekly-slot.selected');
  if (selectedSlot && document.querySelector('#detail-modal.active') &&
      (showAll || dayMode || selectedSlot.dataset.week !== weekKey ||
       selectedSlot.dataset.plan !== planType ||
       String(getSlotRecipe(weekPlan[selectedSlot.dataset.day]?.[selectedSlot.dataset.meal])?.id) !== selectedSlot.dataset.recipeId)) {
    closeModal('detail-modal');
  }
  const columns = MEALS.filter(meal => showAll || meal.id === 'obed' || meal.id === 'večera');
  const switchColumns = document.getElementById('weekly-columns');
  const viewLabel = { sk: 'Všetky jedlá', en: 'All meals', fr: 'Tous les repas', cs: 'Všechna jídla', pl: 'Wszystkie posiłki', de: 'Alle Mahlzeiten', es: 'Todas las comidas' };
  switchColumns.textContent = showAll
    ? [mealLabel('obed'), mealLabel('večera')].map(word => word[0].toLocaleUpperCase(lang) + word.slice(1)).join(' + ')
    : viewLabel[lang] || viewLabel.en;
  switchColumns.hidden = dayMode;
  weeklyGrid.classList.toggle('all-meals', showAll);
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
    const additionalMeals = [];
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
      if (!columns.includes(meal)) {
        if (entry) additionalMeals.push(mealLabel(meal.id));
        return '';
      }
      const label = mealLabel(meal.id);
      const fullName = name || t('Uložené jedlo', 'Saved meal');
      const actions = `openMealSlotActions('${day}','${meal.id}','${weekKey}')`;
      const canView = recipe && recipeLocaleReady(recipe) && !showAll;
      const action = canView ? 'openPlannedRecipe(this)' : entry ? actions : `pickRecipe('${day}','${meal.id}','${weekKey}')`;
      const image = canView && getRecipeImageSource(recipe);
      const thumbnail = image && !renderRecipeAIBadge(recipe, image)
        ? `<img alt="" decoding="async" src="${escAttr(image)}" referrerpolicy="no-referrer" onerror="this.remove()">`
        : '';
      const buttonLabel = dayNames[index] + ' · ' + label + ': ' + (entry ? fullName : t('uiAddMeal'));
      const slotLabel = !entry ? '+' : showAll
        ? fullName.split(/\s+/).map(word => `<span class="weekly-word">${esc(word)}</span>`).join(' ')
        : esc(fullName);
      return `<td><div class="weekly-cell"><button type="button" class="weekly-slot ${entry ? 'filled' : 'empty'}${name.length > 19 ? ' long' : ''}"
          data-day="${day}" data-meal="${meal.id}" data-week="${weekKey}" data-plan="${planType}" data-recipe-id="${escAttr(recipe?.id ?? '')}"
          onclick="${action}" title="${escAttr(name || label)}" aria-label="${escAttr(buttonLabel)}">
          ${thumbnail}<span>${entry?.type === 'custom' ? '<span class="weekly-custom-mark" aria-hidden="true">✎</span> ' : ''}${slotLabel}</span>
        </button>${canView ? `<button class="weekly-edit" type="button" aria-haspopup="dialog" aria-label="${escAttr(t('plannerEditMeal') + ' · ' + buttonLabel)}" onclick="${actions}">⋯</button>` : ''}</div></td>`;
    }).join('');
    if (dayMode) return '';
    const dayLabel = [dayNames[index] + ' ' + date.getDate(), isToday && t('plannerToday'), ...additionalMeals].filter(Boolean).join(' · ');
    return `<tr${isToday ? ' class="weekly-today"' : ''}>
      <th scope="row"><button type="button" class="weekly-day" onclick="showDayDetail('${day}')" aria-haspopup="dialog"
        title="${escAttr(dayLabel)}" aria-label="${escAttr(dayLabel)}" ${isToday ? 'aria-current="date"' : ''}>
        <span>${esc(dayShort)}<br>${date.getDate()}</span>${additionalMeals.length ? `<small>+${additionalMeals.length}</small>` : ''}</button></th>
      ${slots}</tr>`;
  }).join('');

  const headers = columns.map(meal => `<th scope="col" title="${escAttr(mealLabel(meal.id))}">
    <span class="weekly-short" aria-hidden="true">${esc(mealShortLabel(meal.id))}</span>
    <span class="weekly-full">${esc(mealLabel(meal.id))}</span></th>`).join('');
  weeklyGrid.innerHTML = dayMode ? '' : `<table aria-label="${escAttr(range)}">
    <colgroup><col class="weekly-day-column"><col span="${columns.length}"></colgroup>
    <thead><tr><th scope="col" aria-label="${t('plannerDayView')}"></th>${headers}</tr></thead>
    <tbody>${rows}</tbody></table>`;

  const copy = document.getElementById('planner-copy-week');
  const clear = document.getElementById('planner-clear-week');
  copy.textContent = plannerRetestText('copy');
  clear.textContent = plannerRetestText('clear');
  copy.disabled = clear.disabled = totalMeals === 0;
  const hint = document.getElementById('planner-empty-hint');
  if (hint) {
    hint.hidden = totalMeals > 0;
    hint.textContent = plannerTesterText(0);
  }
  const maxMeals = DAYS.length * MEALS.length;
  const mealPct = Math.round(totalMeals / maxMeals * 100);
  if (selectedSlot && document.querySelector('#detail-modal.active')) {
    const {day, meal} = selectedSlot.dataset;
    weeklyGrid.querySelector(`.weekly-slot[data-day="${day}"][data-meal="${meal}"]`)?.classList.add('selected');
  }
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
  const idx = DAYS.indexOf(dayKey);
  if (idx < 0) return;
  const date = plannerWeekStart(plannerWeekOffset);
  date.setDate(date.getDate() + idx);
  const title = new Intl.DateTimeFormat(lang, { weekday: 'long', month: 'short', day: 'numeric' }).format(date);
  const weekKey = currentWeekKey();
  const day = getWeekPlan(weekKey)[dayKey] || {};
  const old = document.getElementById('day-detail-modal');
  if (old) old.remove();
  const dialog = document.createElement('dialog');
  dialog.id = 'day-detail-modal';
  dialog.className = 'entry-sheet meal-slot-dialog planner-day-detail';
  dialog.setAttribute('aria-labelledby', 'day-detail-title');
  dialog.innerHTML = `<div class="sheet-header">
    <h2 id="day-detail-title">${esc(title)}</h2>
    <button type="button" class="sheet-close" aria-label="${escAttr(t('uiClose'))}" data-day-action="close">✕</button>
  </div>
  <div class="planner-day-detail-list">${MEALS.map((meal, index) => {
    const entry = day[meal.id];
    const label = mealLabel(meal.id);
    const action = entry ? t('plannerEditMeal') : t('uiAddMeal');
    const name = getSlotName(entry) || (entry ? t('Uložené jedlo', 'Saved meal') : t('plannerNotPlanned'));
    return `<button type="button" data-day-action="${index}" aria-label="${escAttr(action + ': ' + label + ' · ' + name)}">
      <span aria-hidden="true">${todayIcon(meal.id)}</span><strong>${esc(label)}</strong><span>${esc(name)}</span>
    </button>`;
  }).join('')}</div>`;
  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-day-action]');
    if (!button && event.target !== dialog) return;
    dialog.close();
    const raw = button?.dataset.dayAction;
    const meal = raw && raw !== 'close' ? MEALS[Number(raw)] : null;
    if (meal) openMealSlotActions(dayKey, meal.id, weekKey);
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.appendChild(dialog);
  dialog.showModal();
}

function closeDayDetail() {
  const dialog = document.getElementById('day-detail-modal');
  if (dialog?.open) dialog.close();
}

function setPlanType(type) {
  if (type === planType || !['adults', 'kids'].includes(type)) return;
  planType = type;
  localStorage.setItem('planType', type);
  if (document.body.dataset.tab === 'dashboard') {
    renderDashboard();
    const selected = document.querySelector('.today-plan-types .plan-type-btn.active');
    selected?.focus({ preventScroll: true });
    selected?.scrollIntoView({block:'nearest'});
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
  if (!r) return entry.label || '';
  if (!recipeLocaleReady(r)) return t('Uložené jedlo', 'Saved meal');
  return usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
}
function chooseMoveDay(day,slot,week) {
  const plan = getWeekPlan(week);
  const original = plan[day]?.[slot];
  const type = planType;
  const dialog = document.createElement('dialog');
  dialog.className = 'entry-sheet meal-slot-dialog';
  dialog.classList.add('move-sheet');
  const date = new Date(week + 'T12:00:00');
  const days = DAYS.map((target,i) => {
    const when = new Date(date);
    when.setDate(date.getDate()+i);
    const label = when.toLocaleDateString(lang,{weekday:'long',month:'short',day:'numeric'});
    const occupied = plan[target]?.[slot];
    return `<button class="btn btn-secondary" data-move-day="${target}" ${occupied ? 'disabled' : ''}>
      <span class="move-date">${todayIcon(occupied ? 'tick' : 'arrow')}</span>
      <span class="move-copy">${esc(label)}${occupied ? `<small>${esc(getSlotName(occupied))}</small>` : ''}</span>
      </button>`;
  });
  dialog.setAttribute('aria-label',continuityText('move'));
  dialog.innerHTML = `<div class="sheet-header"><h2>${esc(continuityText('move'))}</h2><button class="sheet-close" aria-label="${escAttr(t('uiClose'))}">✕</button></div>
    <p class="move-caption">${esc(mealLabel(slot))} · ${esc(getSlotName(original))}</p>
    <div class="meal-slot-buttons">${days.join('')}</div>`;
  dialog.addEventListener('click', event => {
    const target = event.target.closest('button')?.dataset.moveDay;
    if (!target && event.target !== dialog && !event.target.closest('.sheet-close')) return;
    dialog.close();
    if (!target || type !== planType || getWeekPlan(week) !== plan || !original ||
        plan[day]?.[slot] !== original || plan[target]?.[slot]) return;
    const from = [type,week,day,slot], to = [type,week,target,slot];
    const recipe = getSlotRecipe(original);
    (plan[target] ||= {})[slot] = original;
    delete plan[day][slot];
    saveWeekPlan();
    if (recipe) {
      const key = selectionKey(from, recipe);
      saveChoice(selectionKey(to,recipe),savedChoice(key));
      saveChoice(key,null);
      const oldProgress = cookingProgressKey(recipe.id,from);
      if (writeLocalState(cookingProgressKey(recipe.id,to),readLocalState(oldProgress))) {
        writeLocalState(oldProgress,null);
      }
      loadShopItems();
      const rows = shopItems.filter(row=>plannedIngredientIndex(row,recipe,from)>=0);
      for (const row of rows) {
        const parts = JSON.parse(row.ingredientKey);
        parts[4] = to;
        row.ingredientKey = JSON.stringify(parts);
      }
      if (rows.length && saveShopItems() === false) loadShopItems();
    }
    renderPlanner();
    const destination = document.querySelector(`.weekly-slot[data-day="${target}"][data-meal="${slot}"]`);
    if (destination) {
      destination.focus({preventScroll:true});
      destination.classList.add('meal-arrived');
      destination.addEventListener('animationend',()=>destination.classList.remove('meal-arrived'),{once:true});
    }
    showToast(getSlotName(original) + ' → ' + new Date(new Date(week+'T12:00:00').getTime() + DAYS.indexOf(target)*86400000).toLocaleDateString(lang,{weekday:'long'}),'success');
    if (document.body.dataset.tab === 'dashboard') renderDashboard();
  });
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.appendChild(dialog);
  dialog.showModal();
}
function selectCustomMeal(day, slot, text, weekKey) {
  const wk = weekKey || currentWeekKey();
  const plan = getWeekPlan(wk);
  if (!plan[day]) plan[day] = {};
  plan[day][slot] = { type: 'custom', text };
  saveWeekPlan();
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
    ${recipe ? `<button type="button" class="btn btn-secondary" data-meal-action="view">${todayIcon('chef')}${t('Otvoriť recept','Open recipe')}</button>` : ''}
    <button type="button" class="btn btn-primary" data-meal-action="replace">${todayIcon('edit')}${esc(plannerTesterText(2))}</button>
    <button type="button" class="btn btn-secondary" data-meal-action="move">${todayIcon('move')}${continuityText('move')}</button>
    <button type="button" class="btn btn-secondary meal-remove" data-meal-action="remove">${todayIcon('trash')}${esc(plannerTesterText(3))}</button>
  </div>`;
  const actions = {
    view: () => { if (recipe) viewRecipe(recipe.id, false, [planType, weekKey, day, slot]); },
    move: () => chooseMoveDay(day,slot,weekKey),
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
  div.onkeydown = function(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePickerModal(); return; }
    if (e.key !== 'Tab') return;
    const items = [...div.querySelectorAll('button, input, [tabindex="0"]')].filter(el => !el.disabled && el.getClientRects().length);
    if (!items.length) return;
    if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
  };
  div.innerHTML = `<div class="picker-sheet entry-sheet" role="dialog" aria-modal="true" aria-labelledby="picker-title">
    <div class="picker-header sheet-header">
      <h2 class="picker-title" id="picker-title">${localizedPhrase('Vybrať recept', 'Pick a recipe')}</h2>
      <button class="picker-close sheet-close" onclick="closePickerModal()" aria-label="${escAttr(t('Zavrieť', 'Close'))}">✕</button>
    </div>
    <div class="picker-search-wrap">
      <input id="picker-search" type="text" placeholder="${t('Hľadať recept...', 'Search recipes...')}" aria-label="${localizedPhrase('Hľadať recepty', 'Search recipes')}" oninput="filterPickerRecipes()">
    </div>
    <div class="picker-chips" id="picker-chips">
      <button type="button" class="picker-chip" data-cat="suggested" onclick="setPickerFilter(this,'suggested')">${t('Odporúčané','Suggested')}</button>
      <button type="button" class="picker-chip" data-cat="" onclick="setPickerFilter(this,'')">${t('Všetky', 'All')}</button>
      <button type="button" class="picker-chip" data-cat="Raňajky" onclick="setPickerFilter(this,'Raňajky')">${t('Raňajky', 'Breakfast')}</button>
      <button type="button" class="picker-chip" data-cat="Polievky" onclick="setPickerFilter(this,'Polievky')">${t('Polievky', 'Soups')}</button>
      <button type="button" class="picker-chip" data-cat="Hlavné jedlá" onclick="setPickerFilter(this,'Hlavné jedlá')">${t('Hlavné', 'Mains')}</button>
      <button type="button" class="picker-chip" data-cat="Šaláty" onclick="setPickerFilter(this,'Šaláty')">${t('Šaláty', 'Salads')}</button>
      <button type="button" class="picker-chip" data-cat="Dezerty" onclick="setPickerFilter(this,'Dezerty')">${t('Dezerty', 'Desserts')}</button>
      <button type="button" class="picker-chip" data-cat="__favs__" onclick="setPickerFilter(this,'__favs__')">${localizedPhrase('Obľúbené', 'Favorites')}</button>
    </div>
    <div class="picker-list" id="picker-recipes"></div>
    <div class="picker-custom-row entry-footer" id="picker-custom-row">
      <input id="picker-custom" type="text" placeholder="${t('Alebo napíš vlastné jedlo...', 'Or type custom meal...')}" aria-label="${t('Vlastné jedlo', 'Custom meal')}">
      <button type="button" class="btn btn-primary" id="picker-custom-btn" onclick="submitCustomMeal()">${t('Pridať', 'Add')}</button>
    </div>
  </div>`;
  document.body.appendChild(div);
  return div;
}

let _pickerDay, _pickerSlot, _pickerWk, _pickerCat = '', _pickerCaller, _stopPickerViewport;

function trackPickerViewport(picker) {
  _stopPickerViewport?.();
  const viewport = window.visualViewport;
  const sync = () => {
    const layoutHeight = document.documentElement.clientHeight;
    const unzoomed = viewport && Math.abs(viewport.scale - 1) < .02;
    const height = unzoomed ? viewport.height : layoutHeight;
    // Android may shrink only the visual viewport, leaving the fixed sheet
    // anchored to the bottom of the larger layout viewport.
    const inset = unzoomed && layoutHeight - height >= 80;
    const editing = picker.contains(document.activeElement) &&
      document.activeElement.matches('input[type="text"]');
    const compact = inset || (height <= 430 &&
      (editing || picker.classList.contains('picker-keyboard')));
    picker.classList.toggle('picker-keyboard', compact);
    picker.classList.toggle('picker-visual-inset', Boolean(inset));
    if (inset) {
      picker.style.setProperty('--picker-visible-top', viewport.offsetTop + 'px');
      picker.style.setProperty('--picker-visible-height', height + 'px');
    } else {
      picker.style.removeProperty('--picker-visible-top');
      picker.style.removeProperty('--picker-visible-height');
    }
  };
  viewport?.addEventListener('resize', sync);
  viewport?.addEventListener('scroll', sync);
  window.addEventListener('resize', sync);
  picker.addEventListener('focusin', sync);
  _stopPickerViewport = () => {
    viewport?.removeEventListener('resize', sync);
    viewport?.removeEventListener('scroll', sync);
    window.removeEventListener('resize', sync);
    picker.removeEventListener('focusin', sync);
    picker.classList.remove('picker-keyboard', 'picker-visual-inset');
    picker.style.removeProperty('--picker-visible-top');
    picker.style.removeProperty('--picker-visible-height');
    _stopPickerViewport = null;
  };
  sync();
}
function openPickerModal(day, slot, wk) {
  _pickerCaller = document.activeElement;
  _pickerDay = day; _pickerSlot = slot; _pickerWk = wk || currentWeekKey(); _pickerCat = 'suggested';
  const previous = document.getElementById('planner-picker');
  if (previous && previous.lang !== lang) previous.remove();
  const el = document.getElementById('planner-picker') || createPickerModal();
  el.classList.add('active');
  trackPickerViewport(el);
  document.getElementById('picker-chips')?.querySelectorAll('.picker-chip').forEach(c => c.classList.toggle('active', c.dataset.cat === _pickerCat));
  document.getElementById('picker-search').value = '';
  const customInput = document.getElementById('picker-custom');
  const weekPlan = getWeekPlan(_pickerWk);
  const cur = weekPlan[day] && weekPlan[day][slot];
  customInput.value = (cur && cur.type === 'custom') ? cur.text : '';
  customInput.onkeydown = function(e) {
    if (e.key === 'Enter' && this.value.trim()) {
      e.preventDefault();
      submitCustomMeal();
    }
  };
  renderPickerRecipes();
  el.querySelector('.picker-close').focus();
}

function closePickerModal() {
  _stopPickerViewport?.();
  document.getElementById('planner-picker')?.classList.remove('active');
  if (_pickerCaller?.isConnected) _pickerCaller.focus();
  else document.querySelector('#planner-container button')?.focus();
  _pickerCaller = null;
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
  let filtered = recipes.filter(recipeLocaleReady);
  if (_pickerCat === 'suggested' && !search) filtered = preferredMealRecipes(filtered, _pickerSlot, planType);
  else if (_pickerCat === '__favs__') filtered = filtered.filter(r => r.favorite);
  else if (_pickerCat && _pickerCat !== 'suggested') filtered = filtered.filter(r => matchingRecipeCategory(r.category, _pickerCat));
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
        <div class="picker-card-meta"><span>${esc(catLabel(r.category))}</span><span>${time}</span>${kcal?`<span>${kcal}</span>`:''}</div>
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

function selectRecipe(day, slot, id, wk, dinnerOrigin = null) {
  const weekKey = wk || currentWeekKey();
  const weekPlan = getWeekPlan(weekKey);
  if (!weekPlan[day]) weekPlan[day] = {};
  const recipe = recipes.find(r => r.id === id);
  const original = weekPlan[day][slot];
  const previous = getSlotRecipe(original);
  const label = recipe && getSlotName({id});
  const selected = label ? {type:'recipe',id,label} : {type:'recipe',id};
  weekPlan[day][slot] = selected;
  if (saveWeekPlan() === false) {
    if (original === undefined) delete weekPlan[day][slot];
    else weekPlan[day][slot] = original;
    return showToast(dinnerCopy('failed'), 'error');
  }
  renderPlanner();
  // Confetti if day is fully filled
  var filled = Object.values(weekPlan[day]).filter(Boolean).length;
  if (filled === MEALS.length) triggerConfetti();
  if (day === DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1] && !plannerIsVisible()) renderDashboard();
  if (dinnerOrigin && recipe) {
    return offerDinnerShopping(recipe, [planType, weekKey, day, slot], dinnerOrigin === 'detail');
  }
  if (previous && previous.id !== id && recipe && recipeLocaleReady(recipe)) {
    const meal = [planType,weekKey,day,slot];
    loadShopItems();
    if (shopItems.some(item => replaceableRow(item,previous,meal))) {
      // The picker closes synchronously after selection, before opening detail.
      setTimeout(() => {
        if (planType !== meal[0] || getSlotRecipe(getWeekPlan(weekKey)[day]?.[slot])?.id !== id) return;
        showConfirmModal(continuityText('review'),'cart',t('uiViewRecipe'),()=>{
          if (planType === meal[0] && getSlotRecipe(getWeekPlan(weekKey)[day]?.[slot])?.id === id) viewRecipe(id,false,meal);
        });
      }, 0);
    }
  }
  if (plannerIsVisible()) return confirmPlannerSelection(weekKey, day, slot, original, selected);
  showToast('✅ ' + t('Pridané do plánovača', 'Added to planner'), 'success', 1500);
}

function confirmPlannerSelection(week, day, slot, previous, selected) {
  const scope = storeNs, type = planType, family = familyCode;
  const date = new Date(week + 'T12:00:00');
  date.setDate(date.getDate() + DAYS.indexOf(day));
  const destination = new Intl.DateTimeFormat(lang, {weekday:'long', day:'numeric', month:'short'}).format(date);
  showPlannerSaveFeedback(plannerTesterText(1) + ': ' + destination + ' · ' + mealLabel(slot), () => {
    if (storeNs !== scope || planType !== type || familyCode !== family) return;
    const weekPlan = getWeekPlan(week);
    if (weekPlan[day]?.[slot] !== selected) return plannerTesterText(5);
    if (previous === undefined) delete weekPlan[day][slot];
    else weekPlan[day][slot] = previous;
    if (saveWeekPlan() === false) {
      weekPlan[day][slot] = selected;
      return dinnerCopy('failed');
    }
    renderPlanner();
    return plannerTesterText(6);
  });
}

function showPlannerSaveFeedback(message, undo) {
  const host = document.getElementById('planner-feedback');
  if (!host) return showToast(message, 'success');
  const status = document.createElement('span');
  status.setAttribute('role','status');
  const action = document.createElement('button');
  action.type = 'button';
  action.textContent = plannerTesterText(4);
  host.replaceChildren(status, action);
  status.textContent = message;
  const clear = () => { if (status.parentNode === host) host.replaceChildren(); };
  const timer = setTimeout(() => {
    if (document.activeElement === action) action.addEventListener('blur', clear, {once:true});
    else clear();
  }, 6500);
  action.addEventListener('click', () => {
    clearTimeout(timer);
    action.remove();
    const result = undo();
    if (!result) return clear();
    status.textContent = result;
    setTimeout(clear, 1800);
  }, {once:true});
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
    loadTasks();
    renderPlanner();
    showToast('🗑️ ' + (t('Odstránené', 'Removed')), 'info', 1200);
  });
}

const plannerRetestCopy = {
  sk: ['Skopírovať týždeň', 'Vymazať týždeň', 'Vymazať všetky jedlá zo zobrazeného týždňa tohto plánu?', 'Týždeň vymazaný.', 'Týždeň skopírovaný.', 'Týždeň sa nepodarilo skopírovať.', 'V tomto týždni nie sú žiadne jedlá.', 'Večera je už naplánovaná.', 'Pridať na večeru'],
  en: ['Copy week', 'Clear week', 'Remove all meals from the displayed week in this plan?', 'Week cleared.', 'Week copied.', 'Could not copy the week.', 'No meals are planned this week.', 'Dinner is already planned.', 'Add for dinner'],
  fr: ['Copier la semaine', 'Vider la semaine', 'Supprimer tous les repas de la semaine affichée dans ce planning ?', 'Semaine vidée.', 'Semaine copiée.', 'Impossible de copier la semaine.', 'Aucun repas prévu cette semaine.', 'Le dîner est déjà prévu.', 'Ajouter au dîner'],
  cs: ['Zkopírovat týden', 'Smazat týden', 'Smazat všechna jídla ze zobrazeného týdne tohoto plánu?', 'Týden smazán.', 'Týden zkopírován.', 'Týden se nepodařilo zkopírovat.', 'Na tento týden nejsou naplánovaná žádná jídla.', 'Večeře už je naplánovaná.', 'Přidat k večeři'],
  pl: ['Skopiuj tydzień', 'Wyczyść tydzień', 'Usunąć wszystkie posiłki z wyświetlanego tygodnia w tym planie?', 'Wyczyszczono tydzień.', 'Skopiowano tydzień.', 'Nie udało się skopiować tygodnia.', 'Na ten tydzień nie zaplanowano posiłków.', 'Kolacja jest już zaplanowana.', 'Dodaj na kolację'],
  de: ['Woche kopieren', 'Woche leeren', 'Alle Mahlzeiten der angezeigten Woche in diesem Plan entfernen?', 'Woche geleert.', 'Woche kopiert.', 'Die Woche konnte nicht kopiert werden.', 'Für diese Woche sind keine Mahlzeiten geplant.', 'Das Abendessen ist schon geplant.', 'Zum Abendessen hinzufügen'],
  es: ['Copiar semana', 'Vaciar semana', '¿Quitar todas las comidas de la semana mostrada en este plan?', 'Semana vaciada.', 'Semana copiada.', 'No se pudo copiar la semana.', 'No hay comidas planificadas esta semana.', 'La cena ya está planificada.', 'Añadir para la cena']
};
const plannerRetestKeys = ['copy', 'clear', 'clearQuestion', 'cleared', 'copied', 'copyError', 'empty', 'dinnerFilled', 'dinnerAdd'];
function plannerRetestText(key) {
  return (plannerRetestCopy[lang] || plannerRetestCopy.en)[plannerRetestKeys.indexOf(key)];
}

function clearPlan() {
  const week = getWeekPlan(currentWeekKey());
  if (!DAYS.some(day => Object.values(week[day] || {}).some(Boolean))) return;
  if (document.getElementById('clear-week-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'clear-week-dialog';
  dialog.className = 'entry-sheet meal-slot-dialog planner-day-detail';
  dialog.setAttribute('aria-labelledby', 'clear-week-title');
  dialog.innerHTML = `<form method="dialog">
    <h2 id="clear-week-title">${esc(plannerRetestText('clear'))}</h2>
    <p>${esc(plannerRetestText('clearQuestion'))}</p>
    <div class="meal-slot-buttons">
      <button value="cancel" class="btn btn-secondary" autofocus>${esc(t('uiCancel'))}</button>
      <button value="clear" class="btn btn-secondary meal-remove">${esc(plannerRetestText('clear'))}</button>
    </div>
  </form>`;
  dialog.addEventListener('close', () => {
    const confirmed = dialog.returnValue === 'clear';
    dialog.remove();
    if (!confirmed) return;
    DAYS.forEach(day => { week[day] = {}; });
    saveWeekPlan();
    renderPlanner();
    renderDashboard();
    showToast(plannerRetestText('cleared'), 'info');
  }, { once: true });
  document.body.appendChild(dialog);
  dialog.showModal();
}

function formatPlannerWeekCopy(week, weekStart) {
  const dayFormat = new Intl.DateTimeFormat(lang, { weekday: 'long' });
  return DAYS.flatMap((day, index) => {
    const meals = MEALS.map(meal => getSlotName(week[day]?.[meal.id])).filter(Boolean);
    if (!meals.length) return [];
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    return dayFormat.format(date) + ': ' + meals.join(', ');
  }).join('\n');
}

async function copyWeekPlan() {
  const text = formatPlannerWeekCopy(getWeekPlan(currentWeekKey()), plannerWeekStart(plannerWeekOffset));
  if (!text) return showToast(plannerRetestText('empty'), 'info');
  try {
    await navigator.clipboard.writeText(text);
    showToast(plannerRetestText('copied'), 'success');
  } catch {
    showToast(plannerRetestText('copyError'), 'error');
  }
}

// Keep these helpers unchanged
function toggleWeekGrid() {}
function resetWeek() { plannerWeekOffset = 0; selectPlannerDay((new Date().getDay() + 6) % 7); }

