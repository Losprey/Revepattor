// Mealnest — Dashboard home screen
// ==========================================

// ======================== DASHBOARD ========================
function renderDashboard() {
  const root = document.getElementById('dash-content');
  if (!root) return;
  loadShopItems();
  loadTasks();
  const now = new Date();
  const today = localDateKey(now);
  const pending = tasks.filter(task => task && !task.completed);
  const due = pending.filter(task => !task.date || task.date <= today);
  const openShoppingItems = shopItems.filter(item => item && !item.checked).length;
  const dark = getResolvedTheme() === 'dark';

  const ctx = getDashboardDayPlan();
  // Prefer the actual plan. An idea for an empty day must never look like a scheduled dinner.
  const slot = featuredMealSlot(ctx.dayPlan, now.getHours());
  const pool = dashboardDinnerPool().filter(recipeLocaleReady);
  const suggestion = pickDashboardDinnerRecipe(pool);
  const featured = slot ? getSlotRecipe(ctx.dayPlan[slot]) : suggestion;

  root.innerHTML = `<div class="mealnest-today">
    <div class="today-feature">
      ${dashboardHero(featured, slot, ctx, dark, pool.length)}
    </div>
    <div class="today-overview">
      <p class="family-write-status" role="status" data-family-write-status ${familyCode ? '' : 'hidden'}>${esc(familyWriteStatus())}</p>
      ${renderMobileMealsCard(ctx, now)}
      <div class="today-shortcuts">
        <button type="button" onclick="switchTab('shopping')">${todayIcon('cart')} <span>${t('Nákup','Shopping')}</span><b>${openShoppingItems}</b></button>
        <button type="button" onclick="switchTab('tasks')">${todayIcon('tasks')} <span>${t('Úlohy','Tasks')}</span><b>${due.length}</b></button>
      </div>
      <div class="today-secondary">
        ${slot ? renderMobileDinnerRecommendation(pool, suggestion) : ''}
        <section class="today-card">
          <div class="today-card-heading">
            <h2>${t('Rodinné úlohy','Family tasks')}</h2>
            <button type="button" class="today-link" onclick="openMorePageFromAnywhere('family')">${t('Rodina','Family')}</button>
          </div>
          ${due.length ? `<div class="today-list">${due.slice(0, 3).map(task =>
            `<button type="button" class="today-task" data-task-id="${escAttr(task.id)}" onclick="toggleTask(this.dataset.taskId); renderDashboard()">
              <span class="today-checkbox" aria-hidden="true"></span><span>${esc(task.title)}</span>${todayIcon('chevron')}
            </button>`).join('')}</div>` : `<p class="today-empty">${t('Na dnes nemáš otvorené úlohy.','No open tasks for today.')}</p>`}
        </section>
        <button type="button" class="today-link today-guide" onclick="showOnboarding(true)">${t('Sprievodca aplikáciou', 'App guide')}</button>
      </div>
    </div>
  </div>`;
}

function dashboardServings(recipe, slot, ctx) {
  const meal = slot && [planType, ctx.weekKey, ctx.todayName, slot];
  const count = (meal && savedChoice(selectionKey(meal, recipe))?.portions) || recipeServingCount(recipe);
  return count + ' ' + portionLabel(count);
}

function dashboardHeadline(title) {
  // Keep the text intact, using the last short phrase for the italic accent.
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return esc(title);
  const end = [words.pop()];
  while (words.length > 1 && end.join(' ').length + words.at(-1).length < 13) end.unshift(words.pop());
  return esc(words.join(' ')) + ' <i>' + esc(end.join(' ')) +
    '<svg class="today-stroke" aria-hidden="true" viewBox="0 0 130 14" preserveAspectRatio="none"><path fill="currentColor" d="M1 12Q58 -4 126 2L128 4Q68 1 20 11L24 9L1 14ZM15 13Q69 -2 130 6L129 9Q80 2 18 14Z"/></svg></i>';
}

// Prefer this part of the day, then the next planned meal. After dinner
// use the most recent recipe. An empty plan still shows a labelled idea.
function featuredMealSlot(day, hour) {
  const order = ['raňajky', 'desiata', 'obed', 'olovrant', 'večera'];
  const start = [10, 12, 15, 17, 24].findIndex(end => hour < end);
  return [...order.slice(start), ...order.slice(0, start).reverse()]
    .find(key => getSlotRecipe(day[key]));
}

function dashboardHero(recipe, slot, ctx, dark, poolSize) {
  const image = recipe && getRecipeImageSource(recipe);
  const credit = image && renderRecipeImageCredit(recipe, image);
  const title = recipe ? getSlotName(recipe) : t('uiRecipes');
  const ready = recipe && recipeLocaleReady(recipe);
  const canCook = ready && recipe.steps?.length;
  const action = ready ? `openDashboardMeal(${Number(recipe.id)}, '${slot || ''}')` : "switchTab('home')";
  return `<div class="today-cover${image ? '' : ' no-photo'}">
      ${image ? `<img class="today-photo" src="${escAttr(image)}" alt="" fetchpriority="high" onerror="this.parentElement.classList.add('no-photo');this.remove()">` : ''}
      <header class="today-bar">
        <span class="today-brand">${todayIcon('brand')} Mealnest</span>
        <div class="today-controls">
          <button type="button" id="today-theme" class="today-icon-button" aria-label="${t('Tmavý režim','Dark mode')}" aria-pressed="${dark}" onclick="appSettings.theme = getResolvedTheme() === 'dark' ? 'light' : 'dark'; saveSettings()">
            <span class="today-sun">${todayIcon('sun')}</span><span class="today-moon">${todayIcon('moon')}</span>
          </button>
          <button type="button" class="today-icon-button today-settings" aria-label="${escAttr(t('uiSettings'))}" onclick="openSettings()">${todayIcon('settings')}</button>
          <button type="button" class="today-icon-button today-profile" aria-label="${t('Profil a nastavenia','Profile and settings')}" onclick="switchTab('board')">${getDashboardAvatar()}</button>
        </div>
      </header>
      <div class="today-caption">
        ${slot ? `<div class="today-slot-label">${esc(t('Dnes','Today'))} · ${esc(mealLabel(slot))}</div>` : ''}
        ${!slot && recipe ? `<div class="today-idea">${t('Tip na večeru','Dinner idea')}
          ${poolSize > 1 ? `<button type="button" onclick="cycleDinnerSuggestion()">${t('Ďalší','Next')} ${todayIcon('chevron')}</button>` : ''}</div>` : ''}
        <div class="today-headline">
          <h1 class="${title.length > 33 ? 'compact' : title.length > 22 ? 'medium' : ''}"><button type="button" onclick="${action}">${dashboardHeadline(title)}</button></h1>
          ${ready ? `<button type="button" class="today-icon-button today-fav" data-fav-id="${Number(recipe.id)}" aria-label="${escAttr(t('navFavs') + ' · ' + title)}" aria-pressed="${!!recipe.favorite}" onclick="toggleFav(${Number(recipe.id)})">${todayIcon('heart')}</button>` : ''}
        </div>
      </div>
    </div>
    <div class="today-summary">
      ${ready ? `<div class="today-facts">
        <span>${todayIcon('clock')} ${recipeDurationLabel(recipe.time)}</span>
        <span>${todayIcon('people')} ${dashboardServings(recipe, slot, ctx)}</span>
        ${credit ? `<details class="today-source"><summary aria-label="${escAttr(t('formImage'))}">${todayIcon('info')}</summary><div>${credit}</div></details>` : ''}
      </div>` : ''}
      <button type="button" class="today-cook" onclick="${canCook ? `openDashboardMeal(${Number(recipe.id)}, '${slot || ''}', true)` : action}">
        ${todayIcon('chef')} ${canCook ? t('Začať variť', 'Start cooking') : ready ? t('uiViewRecipe') : t('uiRecipes')} ${todayIcon('arrow')}
      </button>
      ${!slot && recipe ? dashboardDinnerAction(recipe, !!ctx.dayPlan['večera']) : ''}
    </div>`;
}

function openDashboardMeal(id, slot, cook = false) {
  const ctx = getDashboardDayPlan();
  const meal = slot && getSlotRecipe(ctx.dayPlan[slot])?.id === id
    ? [planType, ctx.weekKey, ctx.todayName, slot] : null;
  viewRecipe(id, false, meal, !slot && !cook);
  if (cook && document.getElementById('detail-modal').classList.contains('active')) openCookingMode();
}

function todayIcon(name) {
  const paths = {
    brand: '<path fill="currentColor" stroke="none" d="M0 12h24a12 12 0 0 1-8 11H8A12 12 0 0 1 0 12ZM11 10C5 10 4 6 4 2Q11 2 11 10ZM13 10Q13 2 22 1Q21 10 13 10Z"/>',
    // Lucide icons, see assets/Lucide-LICENSE.txt.
    chef: '<path d="M10 11v5" /><path d="M14 11v5" /><path d="M6 12.65c0-.457-.316-.844-.727-1.041A4 4 0 0 1 7.52 4.034a1.53 1.53 0 0 0 1.367-.547 4 4 0 0 1 6.225 0 1.53 1.53 0 0 0 1.367.547 4 4 0 0 1 2.248 7.575c-.411.197-.727.584-.727 1.04V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" /><path d="M6 16h12" />',
    people: '<path d="M18 21a8 8 0 0 0-16 0" /><circle cx="10" cy="8" r="5" /><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" />',
    clock: '<circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />',
    arrow: '<path d="M5 12h14" /><path d="m12 5 7 7-7 7" />',
    heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />',
    tag: '<path d="M3 3h9l10 10-9 9L3 12Z"/><circle cx="8" cy="8" r="1"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3m-10 0 1 14q0 1 1 1h10q1 0 1-1l1-14m-9 4v7m4-7v7"/>',
    tick: '<path d="m5 12 4 4L19 6"/>',
    undo: '<path d="m9 4-6 6 6 6M3 10h11a6 6 0 0 1 0 12"/>',
    move: '<path d="M3 6h13l-4-4m4 4-4 4m9 8H8l4-4m-4 4 4 4"/>',
    warning: '<path d="M12 3 2 21h20ZM12 10v4m0 3v.2"/>',
    info: '<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />',
    edit: '<circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />',
    settings: '<path d="M9 5V3h6v2l2 1 2-1 3 5-2 1v2l2 1-3 5-2-1-2 1v2H9v-2l-2-1-2 1-3-5 2-1v-2l-2-1 3-5 2 1Z"/><circle cx="12" cy="12" r="3"/>',
    user: '<circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" />',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    moon: '<path d="M20 16a9 9 0 0 1-12-12 9 9 0 1 0 12 12Z"/>',
    cart: '<path d="M2 4h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
    tasks: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 12 3 3 7-7"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    'raňajky': '<path d="M3 11h18a9 9 0 0 1-18 0Zm6-3 2-4 3 3m2 0 2-2"/>',
    'desiata': '<path d="M5 9h14l-2 12H7L5 9Zm7 0 5-6 2 1-3 5M4 9h16"/>',
    'obed': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
    'olovrant': '<path d="M12 7c-2-3-7-2-8 2-1 6 3 12 6 11l2-1 2 1c3 1 7-5 6-11-1-4-6-5-8-2Zm0 0c0-3 1-4 4-5"/>',
    'večera': '<path d="M2 19h20M4 16h16a8 8 0 0 0-16 0Zm8-8V6"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

function getDashboardUserName() {
  const raw = authUser && (authUser.displayName || authUser.email);
  if (!raw) return '';
  const first = String(raw).split('@')[0].split(/\s+/)[0].trim();
  return first || '';
}

function getDashboardAvatar() {
  if (authUser && authUser.photoURL) return `<img src="${escAttr(authUser.photoURL)}" alt="">`;
  const initial = getDashboardUserName().slice(0, 1).toUpperCase();
  return initial ? `<span>${esc(initial)}</span>` : todayIcon('user');
}
function recipeCountBadge() {
  var rc = Array.isArray(window.recipes) ? window.recipes.length : 0;
  if (rc === 0) return '';
  return ' <span style="font-size:.68rem;color:var(--text3);margin-left:.3rem;">🍽' + rc + '</span>';
}
function formatDashboardDate(date) {
  try {
    return date.toLocaleDateString(lang === 'es' ? 'es-ES' : lang === 'de' ? 'de-DE' : lang === 'pl' ? 'pl-PL' : lang === 'cs' ? 'cs-CZ' : lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'sk-SK', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    });
  } catch(e) {
    return date.toISOString().slice(0, 10);
  }
}

function renderDashboardFamilyAvatars() {
  const members = getRealFamilyMembers();
  const visibleMembers = members.length ? members.slice(0, 3) : [{ name: 'Profil', initial: '👤', photo: '' }];
  return `<div class="mn-family-avatars">${visibleMembers.map(member => `<span title="${escAttr(member.name)}">${member.photo ? `<img src="${escAttr(member.photo)}" alt="">` : esc(member.initial)}</span>`).join('')}<button onclick="toggleQuickAddSheet()" aria-label="${escAttr(t('Pridať', 'Add'))}">+</button></div>`;
}

function getRealFamilyMembers() {
  const members = [];
  if (authUser) {
    const name = authUser.displayName || authUser.email || '';
    members.push({
      name: name || (t('Účet', 'Account')),
      initial: (name || 'U').slice(0, 1).toUpperCase(),
      photo: authUser.photoURL || ''
    });
  }
  try {
    const configured = appSettings && appSettings.family && Array.isArray(appSettings.family.members) ? appSettings.family.members : [];
    configured.forEach(function(member) {
      const name = member && (member.name || member.email);
      if (!name || members.find(m => m.name === name)) return;
      members.push({ name: String(name), initial: String(name).slice(0, 1).toUpperCase(), photo: member.photoURL || member.photo || '' });
    });
  } catch(e) {}
  return members;
}

function renderFamilyHubHero(stats) {
  const dinner = getDashboardDinnerEntry();
  let title = 'Dnes večera ešte nie je naplánovaná';
  let desc = '';
  let cta = 'Naplánovať večeru';
  let action = "switchTab('planner')";
  let image = dinner && dinner.recipe ? getRecipeImageSource(dinner.recipe) : 'family-dinner-hero.png';
  if (dinner && dinner.title) {
    title = dinner.title;
    desc = 'Dnešná večera';
    cta = 'Otvoriť plán';
  }
  // Use inline style for background-image to avoid CSS variable URL resolution issues
  // Must use !important to override styles.css background shorthand
  const bgStyle = image ? `background-image:url('${escAttr(image)}') !important;background-size:cover !important;background-position:center !important;` : '';
  return `<section class="mn-family-hero mn-card" style="${bgStyle}">
    <div class="mn-family-hero-overlay">
      <h2>${esc(title)}</h2>
      ${desc ? `<p>${esc(desc)}</p>` : ''}
      ${renderRecipeAIBadge(dinner?.recipe, image)}
      <button onclick="${action}">${esc(cta)}</button>
    </div>
  </section>`;
}

function getDashboardDinnerEntry() {
  const ctx = getDashboardDayPlan();
  const resolved = resolveMealEntry(ctx.dayPlan['večera']);
  if (!resolved) return null;
  if (resolved.recipe) return { title: resolved.recipe.name, recipe: resolved.recipe };
  return { title: resolved.title || '' };
}

function renderFamilyOverviewCards(stats) {
  const streak = calcPlanningStreak();
  return `<section class="mn-hub-section">
    <div class="mn-mini-label">${lang === 'es' ? 'Día de un vistazo' : lang === 'de' ? 'Tag im Überblick' : lang === 'pl' ? 'Dzień w skrócie' : lang === 'cs' ? 'Dnes v kostce' : 'DNES RÝCHLO'}</div>
    <div class="mn-overview-grid">
    <button class="shop" onclick="switchTab('shopping')"><span>🛒</span><strong>${lang === 'es' ? 'Compras' : lang === 'de' ? 'Einkauf' : lang === 'pl' ? 'Zakupy' : lang === 'cs' ? 'Nákup' : 'Nákup'}</strong><em>${stats.uncheckedShop}</em><small>${lang === 'es' ? 'productos' : lang === 'de' ? 'Artikel' : lang === 'pl' ? 'pozycji' : lang === 'cs' ? 'položek' : 'položky'}</small></button>
    <button class="tasks" onclick="switchTab('tasks')"><span>✓</span><strong>${lang === 'es' ? 'Tareas' : lang === 'de' ? 'Aufgaben' : lang === 'pl' ? 'Zadania' : lang === 'cs' ? 'Úkoly' : 'Úlohy'}</strong><em>${stats.todayTasks}</em><small>${lang === 'es' ? 'pendientes' : lang === 'de' ? 'übrig' : lang === 'pl' ? 'pozostało' : lang === 'cs' ? 'čeká' : 'čakajú'}</small></button>
    <button class="meals" onclick="switchTab('planner')"><span>📊</span><strong>${lang === 'es' ? 'Racha' : lang === 'de' ? 'Serie' : lang === 'pl' ? 'Seria' : lang === 'cs' ? 'Série' : 'Šnúra'}</strong><em>${streak > 0 ? streak : '—'}</em><small>${streak > 0 ? (lang === 'es' ? 'días' : lang === 'de' ? 'Tage' : lang === 'pl' ? 'dni' : 'dní') : (lang === 'es' ? 'empieza hoy' : lang === 'de' ? 'heute starten' : lang === 'pl' ? 'zacznij dziś' : 'začni dnes')}</small></button>
    </div>
  </section>`;
}

function renderFamilyActivityCard() {
  const activity = getRealFamilyActivity();
  return `<section class="mn-activity-card mn-card">
    <div class="mn-section-head compact"><h2>${lang === 'es' ? 'ACTIVIDAD FAMILIAR' : lang === 'de' ? 'FAMILIENAKTIVITÄT' : lang === 'pl' ? 'AKTYWNOŚĆ RODZINY' : lang === 'cs' ? 'AKTIVITA RODINY' : 'AKTIVITA RODINY'}</h2><button onclick="openMorePageFromAnywhere('family')">${lang === 'es' ? 'Familia' : lang === 'de' ? 'Familie' : lang === 'pl' ? 'Rodzina' : lang === 'cs' ? 'Rodina' : 'Rodina'}</button></div>
    ${activity.length ? `<div class="mn-activity-feed">${activity.slice(0, 4).map(item => `<div><span>${esc(item.icon || '•')}</span><strong>${esc(item.title || '')}</strong>${item.time ? `<small>${esc(item.time)}</small>` : ''}</div>`).join('')}</div>` : `<div class="mn-empty-inline"><span>👨‍👩‍👧‍👦</span><strong>Zatiaľ žiadna aktivita rodiny.</strong><small>Pozvi členov rodiny a začnite plánovať spoločne.</small><button class="btn btn-primary" onclick="openMorePageFromAnywhere('family')" style="margin-top:.5rem;font-size:.75rem;padding:.3rem .7rem;">➕ Pozvať rodinu</button></div>`}
  </section>`;
}

function getRealFamilyActivity() {
  try {
    const stored = JSON.parse(localStorage.getItem('familyActivity') || '[]');
    if (Array.isArray(stored)) {
      return stored.filter(item => item && item.title).map(item => ({
        icon: item.icon || '•',
        title: item.title,
        time: item.time || item.date || ''
      }));
    }
  } catch(e) {}
  return [];
}

function renderMobileHeroCard(stats) {
  const openMeals = Math.max(0, stats.totalMeals - stats.todayMeals);
  return `<section class="mn-hero-card mn-card">
    <div class="mn-hero-top">
      <div class="mn-progress-ring" style="--pct:${stats.mealPct}">
        <svg viewBox="0 0 44 44" aria-hidden="true"><circle class="mn-ring-bg" cx="22" cy="22" r="18"/><circle class="mn-ring-fg" cx="22" cy="22" r="18"/></svg>
        <strong>${stats.todayMeals}</strong>
      </div>
      <div class="mn-hero-copy">
        <span>${lang === 'es' ? 'Plan de hoy' : lang === 'de' ? 'Plan für heute' : lang === 'pl' ? 'Plan na dziś' : lang === 'cs' ? 'Dnešní plán' : 'Dnešný plán'}</span>
        <h2>${stats.todayMeals} / ${stats.totalMeals} jedál naplánovaných</h2>
        <p>${openMeals ? openMeals + ' jedál ešte chýba' : 'Jedlá sú pripravené'}</p>
      </div>
    </div>
    <div class="mn-hero-stats">
      <button onclick="switchTab('shopping')"><span>🛒</span><strong class="mn-count-up" data-target="${stats.uncheckedShop}">0</strong><small>${lang === 'es' ? 'Compras' : lang === 'de' ? 'Einkauf' : lang === 'pl' ? 'Zakupy' : lang === 'cs' ? 'Nákup' : 'Nákup'}</small></button>
      <button onclick="switchTab('tasks')"><span>✅</span><strong class="mn-count-up" data-target="${stats.todayTasks}">0</strong><small>${lang === 'es' ? 'Tareas' : lang === 'de' ? 'Aufgaben' : lang === 'pl' ? 'Zadania' : lang === 'cs' ? 'Úkoly' : 'Úlohy'}</small></button>
      <button onclick="switchTab('planner')"><span>🔥</span><strong class="mn-count-up" data-target="${stats.streak}">0</strong><small>${lang === 'es' ? 'Racha' : lang === 'de' ? 'Serie' : lang === 'pl' ? 'Seria' : lang === 'cs' ? 'Série' : 'Streak'}</small></button>
    </div>
    <button class="mn-primary-cta" onclick="switchTab('planner')">${lang === 'es' ? 'Planificar el día' : lang === 'de' ? 'Tag planen' : lang === 'pl' ? 'Zaplanuj dzień' : lang === 'cs' ? 'Naplánovat den' : 'Naplánovať deň'}</button>
  </section>`;
}

function renderMobileWeekSelector() {
  const todayIndex = (new Date().getDay() + 6) % 7;
  const labels = ['Po','Ut','St','Št','Pi','So','Ne'];
  return `<section class="mn-day-picker" aria-label="${escAttr(t('Dni v týždni', 'Days of the week'))}">
    ${labels.map((label, index) => `<button class="${index === todayIndex ? 'active' : ''}" onclick="switchTab('planner')"><span>${label}</span></button>`).join('')}
  </section>`;
}

function getDashboardDayPlan() {
  const weekKey = getWeekKey(new Date());
  const todayName = DAYS[(new Date().getDay() + 6) % 7];
  const plan = getWeekPlan(weekKey);
  return { weekKey, todayName, dayPlan: plan[todayName] || {} };
}

function resolveMealEntry(entry) {
  if (!entry) return null;
  let recipe = null;
  if (typeof entry === 'number') recipe = recipes.find(rec => rec.id === entry);
  else if (entry.type === 'recipe') recipe = recipes.find(rec => rec.id === entry.id);
  if (recipe) return { type: 'recipe', recipe };
  if (entry.type === 'custom') return { type: 'custom', title: entry.text || '—' };
  return null;
}

function renderMobileMealsCard(ctx, now) {
  return `<section class="today-card today-meals">
    <div class="today-card-heading"><h2>${t('Dnes', 'Today')}</h2>
      <time datetime="${localDateKey(now)}">${esc(now.toLocaleDateString(lang, { weekday:'long', day:'numeric', month:'numeric' }))}</time>
    </div>
    <div class="weekly-types today-plan-types" role="group" aria-label="${t('Typ plánu','Meal plan type')}">
      <button type="button" class="plan-type-btn${planType !== 'kids' ? ' active' : ''}" data-pt="adults" aria-pressed="${planType !== 'kids'}" onclick="setPlanType('adults')">${t('Dospelí','Adults')}</button>
      <button type="button" class="plan-type-btn${planType === 'kids' ? ' active' : ''}" data-pt="kids" aria-pressed="${planType === 'kids'}" onclick="setPlanType('kids')">${t('Deti','Kids')}</button>
    </div>
    <div class="today-list">${MEALS.map(meal => renderMobileMealRow(meal, ctx)).join('')}</div>
    <button type="button" class="today-link" onclick="switchTab('planner')">${t('Plán','Plan')} ${todayIcon('chevron')}</button>
  </section>`;
}

function renderMobileMealRow(meal, ctx) {
  const entry = ctx.dayPlan[meal.id];
  const recipe = getSlotRecipe(entry);
  const title = getSlotName(entry);
  const label = lang === 'sk' ? dashboardMealLabel(meal.id) : mealLabel(meal.id);
  const image = recipe && getRecipeImageSource(recipe);
  const edit = `pickRecipe('${ctx.todayName}','${meal.id}','${ctx.weekKey}')`;
  const view = recipe && recipeLocaleReady(recipe);
  return `<div class="today-meal-row">
    <button type="button" class="today-meal" onclick="${view ? `openDashboardMeal(${Number(recipe.id)}, '${meal.id}')` : edit}">
      <span class="today-meal-icon">${todayIcon(meal.id)}${image ? `<img src="${escAttr(image)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>
      <span class="today-meal-copy"><strong>${esc(label)}</strong>
        <span class="${title ? 'today-meal-planned' : ''}">${esc(title || t('Pridať jedlo','Add meal'))}</span>
        ${renderRecipeAIBadge(recipe, image)}
      </span>
      ${view ? '' : todayIcon('chevron')}
    </button>
    ${view ? `<button type="button" class="today-icon-button today-edit" aria-label="${escAttr(t('Vymeniť jedlo','Replace meal') + ' · ' + label)}" onclick="${edit}">${todayIcon('edit')}</button>` : ''}
  </div>`;
}

function dashboardMealLabel(id) {
  const map = { 'raňajky':'Raňajky', 'desiata':'Desiata', 'obed':'Obed', 'olovrant':'Olovrant', 'večera':'Večera' };
  return map[id] || id;
}

function dashboardDinnerPool() {
  const preferred = preferredMealRecipes(recipes, 'večera', planType);
  const planned = new Set(getTodayRecipes().map(recipe => recipe.id));
  const unplanned = preferred.filter(recipe => !planned.has(recipe.id));
  const pool = unplanned.length ? unplanned : preferred;
  // Keep every recommendation reachable. Start with a real photo when available.
  return pool.filter(getRecipeImageSource).concat(pool.filter(recipe => !getRecipeImageSource(recipe)));
}

function pickDashboardDinnerRecipe(pool = dashboardDinnerPool()) {
  if (!pool.length) return null;
  const dayKey = localDateKey(new Date());
  const seed = dayKey.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const preferenceSeed = (appSettings.dietPrefs || []).join('|').split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const photos = pool.filter(getRecipeImageSource).length;
  const start = (seed + preferenceSeed) % (photos || pool.length);
  return pool[(start + _dinnerSuggestionIndex) % pool.length];
}

function dashboardDinnerAction(recipe, filled) {
  return `<div class="today-dinner-actions">${filled ? `<span class="today-empty">${esc(plannerRetestText('dinnerFilled'))}</span>` : `<button type="button" class="today-plan-action" onclick="addDashboardRecommendationToPlan(${Number(recipe.id)})">${esc(plannerRetestText('dinnerAdd'))}</button>`}</div>`;
}

function renderMobileDinnerRecommendation(pool, recipe) {
  const title = recipe && (usesRecipeCatalog(lang) ? localizedRecipeField(recipe, 'name') : lang === 'en' ? recipe.nameEn || recipe.name : recipe.name);
  const dinnerFilled = !!getDashboardDayPlan().dayPlan['večera'];
  const image = recipe && getRecipeImageSource(recipe);
  return `<section class="today-card today-dinner">
    <div class="today-card-heading"><h2>${t('Tip na večeru','Dinner idea')}</h2>
      ${pool.length > 1 ? `<button type="button" class="today-link mn-ai-next" onclick="cycleDinnerSuggestion()">${t('Ďalší','Next')}</button>` : ''}
    </div>
    ${recipe ? `<button type="button" class="today-recipe" onclick="openDashboardMeal(${recipe.id}, '')">
      ${image ? `<img src="${escAttr(image)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
      <strong>${esc(title)}</strong>
      ${renderRecipeAIBadge(recipe, image)}
    </button>
    ${dashboardDinnerAction(recipe, dinnerFilled)}` : `<p class="today-empty">${t('Pridaj recept a zobrazí sa tu návrh.','Add a recipe to see a suggestion.')}</p>`}
  </section>`;
}

let _dinnerSuggestionIndex = 0;

function cycleDinnerSuggestion() {
  _dinnerSuggestionIndex++;
  renderDashboard();
}

function addDashboardRecommendationToPlan(recipeId) {
  const ctx = getDashboardDayPlan();
  if (ctx.dayPlan['večera']) return showToast(plannerRetestText('dinnerFilled'), 'info');
  selectRecipe(ctx.todayName, 'večera', recipeId, ctx.weekKey, 'dashboard');
}

function renderMobileQuickActions() {
  const actions = [
    { icon:'📖', label: 'Recepty', action:"switchTab('home')" },
    { icon:'🛒', label: 'Nákup', action:"switchTab('shopping')" },
    { icon:'✅', label: 'Úlohy', action:"switchTab('tasks')" },
    { icon:'🌐', label: 'Import receptu', action:'openImportUrlModal()' },
  ];
  return `<section class="mn-quick-grid">${actions.map(item => `<button onclick="${item.action}"><span>${item.icon}</span><strong>${item.label}</strong></button>`).join('')}</section>`;
}

function renderMobileTaskPreview() {
  const todayTasks = getTodayTasks().slice(0, 3);
  if (!todayTasks.length) {
    return `<section class="mn-preview-card mn-card">
      <div class="mn-section-head"><h2>${lang === 'es' ? 'Tareas de hoy' : lang === 'de' ? 'Heutige Aufgaben' : lang === 'pl' ? 'Dzisiejsze zadania' : lang === 'cs' ? 'Dnešní úkoly' : 'Dnešné úlohy'}</h2><button onclick="switchTab('tasks')">${lang === 'es' ? 'Ver todas' : lang === 'de' ? 'Alle anzeigen' : lang === 'pl' ? 'Pokaż wszystkie' : lang === 'cs' ? 'Zobrazit vše' : 'Zobraziť všetky'}</button></div>
      <div class="mn-empty-inline"><span>✅</span><strong>${lang === 'es' ? 'No hay tareas para hoy' : lang === 'de' ? 'Keine Aufgaben für heute' : lang === 'pl' ? 'Nie masz dziś zadań' : lang === 'cs' ? 'Dnes nemáš žádné úkoly' : 'Dnes nemáš žiadne úlohy'}</strong><small>${lang === 'es' ? 'Las tareas nuevas aparecerán aquí al añadirlas.' : lang === 'de' ? 'Neue Aufgaben erscheinen hier, sobald du sie hinzufügst.' : lang === 'pl' ? 'Nowe zadania pojawią się po dodaniu.' : lang === 'cs' ? 'Nové úkoly se zobrazí hned po přidání.' : 'Nové úlohy sa zobrazia hneď po pridaní.'}</small></div>
    </section>`;
  }
  return `<section class="mn-preview-card mn-card">
    <div class="mn-section-head"><h2>${lang === 'es' ? 'Tareas de hoy' : lang === 'de' ? 'Heutige Aufgaben' : lang === 'pl' ? 'Dzisiejsze zadania' : lang === 'cs' ? 'Dnešní úkoly' : 'Dnešné úlohy'}</h2><button onclick="switchTab('tasks')">${lang === 'es' ? 'Ver todas' : lang === 'de' ? 'Alle anzeigen' : lang === 'pl' ? 'Pokaż wszystkie' : lang === 'cs' ? 'Zobrazit vše' : 'Zobraziť všetky'}</button></div>
    <div class="mn-task-preview">
      ${todayTasks.map(task => `<button class="${task.completed ? 'done' : ''}" onclick="toggleTask('${task.id}');renderDashboard();"><span>${task.completed ? '☑' : '☐'}</span><strong>${esc(task.title)}</strong></button>`).join('')}
    </div>
  </section>`;
}

function renderMobileShoppingPreview(uncheckedShop) {
  const label = uncheckedShop === 1
    ? '1 položka čaká'
    : uncheckedShop + ' položiek čaká';
  return `<section class="mn-shopping-card mn-card">
    <div><span>🛒</span><strong>${esc(label)}</strong><small>${lang === 'es' ? 'Lista de compras' : lang === 'de' ? 'Einkaufsliste' : lang === 'pl' ? 'Lista zakupów' : lang === 'cs' ? 'Nákupní seznam' : 'Nákupný zoznam'}</small></div>
    <button onclick="switchTab('shopping')">${lang === 'es' ? 'Abrir lista de compras' : lang === 'de' ? 'Einkaufsliste öffnen' : lang === 'pl' ? 'Otwórz listę zakupów' : lang === 'cs' ? 'Otevřít nákupní seznam' : 'Otvoriť nákup'}</button>
  </section>`;
}

function renderDashboardCockpit(data) {
  const mealLabel = t('jedál', 'meals');
  const shopLabel = t('nákup', 'shopping');
  const favLabel = t('obľúb.', 'favorite');
  const recipeLabel = t('receptov', 'recipes');
  return `<section class="dash-cockpit">
    <div class="dash-cockpit-bg"></div>
    <div class="dash-cockpit-main">
      <div class="dash-cockpit-copy">
        <div class="dash-greeting" id="dash-greeting">${esc(data.greeting)}</div>
        <div class="dash-date" id="dash-date">${esc(data.dateText)}</div>
        <h1 class="dash-message" id="dash-message">${t('Dnes v kuchyni', 'Today in the kitchen')}</h1>
        <div class="dash-message-sub" id="dash-message-sub">${esc(data.message)}</div>
      </div>
      <button class="dash-plan-btn" onclick="switchTab('planner')">${localizedPhrase('Plánovať', 'Plan')} ›</button>
    </div>
    <div class="dash-progress-strip">
      <div class="dash-ring" style="--pct:${data.mealPct}">
        <span>${data.todayMeals}/${data.totalMeals}</span>
      </div>
      <div class="dash-progress-copy">
        <strong>${data.mealPct}% ${t('naplánované', 'planned')}</strong>
        <span>${data.totalKcal} kcal · ${Math.max(0, data.totalMeals - data.todayMeals)} ${t('miest voľných', 'slots open')}</span>
      </div>
    </div>
    <div class="dash-stats-row" id="dash-stats-row">
      <span class="dash-stat-pill">🛒 <strong class="count-up" data-target="${data.uncheckedShop}">0</strong> ${shopLabel}</span>
      <span class="dash-stat-pill">❤️ <strong class="count-up" data-target="${data.favCount}">0</strong> ${favLabel}</span>
      <span class="dash-stat-pill">📖 <strong class="count-up" data-target="${data.recipeCount}">0</strong> ${recipeLabel}</span>
    </div>
  </section>`;
}

function getTodayMealCount() {
  const weekKey = getWeekKey(new Date());
  const todayName = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const plan = getWeekPlan(weekKey);
  const dayPlan = plan[todayName] || {};
  return Object.values(dayPlan).filter(Boolean).length;
}

function getTodayKcal() {
  const weekKey = getWeekKey(new Date());
  const todayName = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const plan = getWeekPlan(weekKey);
  const dayPlan = plan[todayName] || {};
  let total = 0;
  Object.values(dayPlan).filter(Boolean).forEach(entry => {
    let r = null;
    if (typeof entry === 'number') r = recipes.find(rec => rec.id === entry);
    else if (entry.type === 'recipe') r = recipes.find(rec => rec.id === entry.id);
    if (r && r.nutrition) total += r.nutrition.kcal || 0;
  });
  return total;
}

function renderTodayFocusPanel(stats) {
  const remainingMeals = Math.max(0, MEALS.length - stats.todayMeals);
  const taskLabel = stats.todayTasks
    ? (lang === 'es' ? 'Tareas pendientes: ' + stats.todayTasks : lang === 'de' ? 'Offene Aufgaben: ' + stats.todayTasks : lang === 'pl' ? 'Zadania do wykonania: ' + stats.todayTasks : lang === 'cs' ? 'Úkoly k dokončení: ' + stats.todayTasks : lang === 'en' ? stats.todayTasks + ' tasks left' : stats.todayTasks + ' úloh zostáva')
    : (lang === 'es' ? 'No hay tareas para hoy' : lang === 'de' ? 'Keine Aufgaben für heute' : lang === 'pl' ? 'Brak zadań na dziś' : lang === 'cs' ? 'Dnes bez úkolů' : lang === 'en' ? 'No tasks today' : 'Dnes bez úloh');
  const mealLabel = remainingMeals
    ? (lang === 'es' ? 'Comidas por planificar: ' + remainingMeals : lang === 'de' ? 'Noch zu planende Mahlzeiten: ' + remainingMeals : lang === 'pl' ? 'Posiłki do zaplanowania: ' + remainingMeals : lang === 'cs' ? 'Jídla k naplánování: ' + remainingMeals : lang === 'en' ? remainingMeals + ' meals open' : remainingMeals + ' jedál chýba')
    : (lang === 'es' ? 'Comidas planificadas' : lang === 'de' ? 'Mahlzeiten geplant' : lang === 'pl' ? 'Posiłki zaplanowane' : lang === 'cs' ? 'Jídla jsou naplánovaná' : lang === 'en' ? 'Meals planned' : 'Jedlá naplánované');
  const shopLabel = stats.uncheckedShop
    ? (lang === 'es' ? 'Pendiente de comprar: ' + stats.uncheckedShop : lang === 'de' ? 'Noch zu kaufen: ' + stats.uncheckedShop : lang === 'pl' ? 'Pozostało do kupienia: ' + stats.uncheckedShop : lang === 'cs' ? 'Zbývá nakoupit: ' + stats.uncheckedShop : lang === 'en' ? stats.uncheckedShop + ' shopping items' : stats.uncheckedShop + ' položiek v nákupe')
    : (lang === 'es' ? 'Compras hechas' : lang === 'de' ? 'Einkauf erledigt' : lang === 'pl' ? 'Zakupy zrobione' : lang === 'cs' ? 'Nákup je hotový' : lang === 'en' ? 'Shopping clear' : 'Nákup čistý');
  return `<div class="today-focus-card dash-card">
    <div class="today-focus-head">
      <div>
        <div class="today-focus-kicker">${localizedPhrase('Dnes', 'Today')}</div>
        <div class="today-focus-title">${t('Prehľad dňa', 'Your day at a glance')}</div>
      </div>
    </div>
    <div class="today-focus-grid">
      <button class="today-focus-item" onclick="switchTab('planner')"><span>🍽️</span><strong>${stats.todayMeals}/${MEALS.length}</strong><small>${mealLabel}</small></button>
      <button class="today-focus-item" onclick="switchTab('tasks')"><span>✅</span><strong>${stats.todayDone}/${stats.todayDone + stats.todayTasks}</strong><small>${taskLabel}</small></button>
      <button class="today-focus-item" onclick="switchTab('shopping')"><span>🛒</span><strong>${stats.uncheckedShop}</strong><small>${shopLabel}</small></button>
      <button class="today-focus-item" onclick="switchTab('planner')"><span>✨</span><strong>${stats.streak}</strong><small>${t('dní v rade', 'day streak')}</small></button>
    </div>
  </div>`;
}

function renderMealTimeline() {
  const weekKey = getWeekKey(new Date());
  const todayName = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const plan = getWeekPlan(weekKey);
  const dayPlan = plan[todayName] || {};
  return MEALS.map(m => {
    const entry = dayPlan[m.id];
    let r = null, name = '', img = '', kcal = '', time = '';
    if (entry) {
      if (typeof entry === 'number') r = recipes.find(rec => rec.id === entry);
      else if (entry.type === 'recipe') r = recipes.find(rec => rec.id === entry.id);
      if (r) {
        const rName = usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
        name = esc(rName); img = getRecipeImageSource(r); kcal = r.nutrition ? '🔥' + (r.nutrition.kcal||'') : ''; time = '⏱' + r.time;
      } else if (entry.type === 'custom') {
        name = esc(entry.text || '—');
      }
    }
    const filled = !!entry;
    const defImg = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 40 40%22%3E%3Crect fill=%22%23252220%22 width=%2240%22 height=%2240%22/%3E%3Ctext x=%2220%22 y=%2226%22 text-anchor=%22middle%22 font-size=%2214%22 fill=%22%2378716c%22%3E${m.icon}%3C/text%3E%3C/svg%3E';
    return `<div class="meal-timeline-item ${filled?'filled':''}${(!filled||(entry&&entry.type==='custom'))?'':''} card-enter" onclick="${filled?'':'pickRecipe(\''+todayName+'\',\''+m.id+'\',\''+weekKey+'\')'}">
      <span class="meal-dot"></span>
      <span class="meal-icon">${m.icon}</span>
      ${filled && img ? `<img class="meal-img" src="${escAttr(img)}" alt="${name}" loading="lazy" onerror="this.style.display='none'">` : ''}
      <div class="meal-info">
        <div class="meal-label">${mealLabel(m.id)}</div>
        ${filled ? `<div class="meal-name">${name}</div>` : `<div class="meal-empty-text">${t('+ Pridať', '+ Add meal')}</div>`}
        ${renderRecipeAIBadge(r, img)}
        ${filled && time ? `<div class="meal-meta"><span>${time}</span>${kcal ? `<span>${kcal}</span>` : ''}</div>` : ''}
      </div>
      ${filled ? `<div class="meal-actions">
        <button class="meal-action-btn" onclick="event.stopPropagation();pickRecipe('${todayName}','${m.id}','${weekKey}')" title="${t('Vymeniť', 'Replace')}" aria-label="${t('Vymeniť jedlo', 'Replace meal')}">↻</button>
        <button class="meal-action-btn" onclick="event.stopPropagation();removeSlot('${todayName}','${m.id}','${weekKey}')" title="${t('Odstrániť', 'Remove')}" aria-label="${t('Odstrániť jedlo', 'Remove meal')}">✕</button>
      </div>` : ''}
    </div>`;
  }).join('');
}

function renderDailySummary() {
  const totalKcal = getTodayKcal();
  const planned = getTodayMealCount();
  const allRecipesToday = getTodayRecipes();
  const totalProtein = allRecipesToday.reduce((s,r) => s + ((r.nutrition&&r.nutrition.protein)||0), 0);
  const totalFat = allRecipesToday.reduce((s,r) => s + ((r.nutrition&&r.nutrition.fat)||0), 0);
  const totalCarbs = allRecipesToday.reduce((s,r) => s + ((r.nutrition&&r.nutrition.carbs)||0), 0);
  const avgDifficulty = allRecipesToday.length ? Math.round(allRecipesToday.reduce((s,r) => s + (r.difficulty||1), 0) / allRecipesToday.length * 10) / 10 : 0;
  const progress = Math.min(100, Math.round(planned / MEALS.length * 100));
  return `
    <div class="summary-widget highlight">
      <div class="circular-progress">
        <svg viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="17"/><circle class="fg" cx="20" cy="20" r="17" stroke-dasharray="106.8" stroke-dashoffset="${106.8 - (106.8 * progress / 100)}"/></svg>
        <span class="center">${progress}%</span>
      </div>
      <div class="widget-label">${t('Plán', 'Planned')}</div>
    </div>
    <div class="summary-widget">
      <span class="widget-icon">🔥</span>
      <span class="widget-value">${totalKcal}</span>
      <span class="widget-label">${lang === 'en' ? 'kcal' : 'kcal'}</span>
    </div>
    <div class="summary-widget">
      <span class="widget-icon">💪</span>
      <span class="widget-value">${totalProtein}g</span>
      <span class="widget-label">${t('Bielkov.', 'Protein')}</span>
    </div>
    <div class="summary-widget">
      <span class="widget-icon">🍚</span>
      <span class="widget-value">${totalCarbs}g</span>
      <span class="widget-label">${t('Sachar.', 'Carbs')}</span>
    </div>
    <div class="summary-widget">
      <span class="widget-icon">🧈</span>
      <span class="widget-value">${totalFat}g</span>
      <span class="widget-label">${t('Tuky', 'Fat')}</span>
    </div>
    <div class="summary-widget">
      <span class="widget-icon">${avgDifficulty <= 1.5 ? '🟢' : avgDifficulty <= 2.5 ? '🟡' : '🔴'}</span>
      <span class="widget-value">${avgDifficulty || '—'}</span>
      <span class="widget-label">${localizedPhrase('Náročnosť', 'Difficulty')}</span>
    </div>
  `;
}

function getTodayRecipes() {
  const weekKey = getWeekKey(new Date());
  const todayName = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const plan = getWeekPlan(weekKey);
  const dayPlan = plan[todayName] || {};
  const result = [];
  Object.values(dayPlan).filter(Boolean).forEach(entry => {
    let r = null;
    if (typeof entry === 'number') r = recipes.find(rec => rec.id === entry);
    else if (entry.type === 'recipe') r = recipes.find(rec => rec.id === entry.id);
    if (r && recipeLocaleReady(r)) result.push(r);
  });
  return result;
}

function renderSuggestions() {
  const isHot = (new Date().getMonth() >= 5 && new Date().getMonth() <= 7);
  const isCold = (new Date().getMonth() <= 2 || new Date().getMonth() >= 10);

  // Quick recipes (≤20 min)
  const quick = recipes.filter(r => recipeLocaleReady(r) && r.time > 0 && r.time <= 20).sort(() => Math.random() - .5).slice(0, 4);

  // Weather-inspired
  const weatherRecipes = recipes.filter(recipeLocaleReady).filter(r => {
    const t = [...(r.tags||[]), ...(r.tagsEn||[])];
    if (isHot) return t.some(tag => ['šalát','salad','studené','cold','gril','grill','osviežujúce','refreshing','letné','summer'].includes(tag));
    if (isCold) return t.some(tag => ['polievka','soup','teplý','warm','sýta','hearty','pečené','baked','zima','winter'].includes(tag));
    return false;
  }).sort(() => Math.random() - .5).slice(0, 4);

  // Favorite dinners
  const dinners = recipes.filter(recipeLocaleReady).filter(r => {
    const t = [...(r.tags||[]), ...(r.tagsEn||[])];
    return t.some(tag => ['večera','dinner','hlavné','main'].includes(tag)) || canonicalRecipeCategory(r.category) === 'Hlavné jedlá';
  }).sort((a,b) => (b.rating||0) - (a.rating||0)).slice(0, 4);

  const suggs = weatherRecipes.length >= 2 ? weatherRecipes : quick;
  const extra = dinners.slice(0, 2);
  const all = [...suggs, ...extra].slice(0, 6);

  return all.map(r => {
    const name = usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
    const tags = [...(r.tags||[]), ...(r.tagsEn||[])];
    const category = canonicalRecipeCategory(r.category);
    let icon = '🍽️';
    if (isCold && tags.some(t => ['polievka','soup'].includes(t))) icon = '🍲';
    else if (isHot && tags.some(t => ['šalát','salad'].includes(t))) icon = '🥗';
    else if (category === 'Dezerty') icon = '🍰';
    else if (category === 'Raňajky') icon = '🌅';
    else if (category === 'Polievky') icon = '🥣';
    else if (category === 'Nápoje') icon = '🍹';
    return `<div class="suggestion-card press-scale" onclick="viewRecipe(${r.id})">
      <div class="sugg-icon">${icon}</div>
      <div class="sugg-name">${esc(name)}</div>
      <div class="sugg-meta">⏱${esc(r.time)} · ${esc(catLabel(category))}</div>
    </div>`;
  }).join('');
}

function dismissWaterReminder() {
  const el = document.getElementById('water-reminder');
  if (el) el.style.display = 'none';
}

// ===== DASHBOARD WIDGET =====
function renderTaskWidget() {
  const el = document.getElementById('dash-tasks');
  if (!el) return;
  const todayTasks = getTodayTasks();
  const { total, done, remaining } = getTodayProgress();
  const maxShow = 5;
  const showTasks = todayTasks.slice(0, maxShow);
  const circumference = 2 * Math.PI * 13;
  const offset = total > 0 ? circumference * (1 - done / total) : circumference;

  let html = `<div class="tasks-widget">
    <div class="tw-header">
      <div class="tw-title">✅ ${t('tasksHomeTitle')}</div>
      <div class="tw-progress">
        <span style="font-size:.65rem;color:var(--text3);font-weight:600;">${done}/${total}</span>
        <div class="tw-progress-circle">
          <svg viewBox="0 0 32 32"><circle class="bg" cx="16" cy="16" r="13"/><circle class="fg" cx="16" cy="16" r="13" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"/></svg>
          <span class="center">${total > 0 ? Math.round(done/total*100) : 0}%</span>
        </div>
      </div>
    </div>`;

  if (!showTasks.length) {
    html += `<div style="text-align:center;padding:.3rem 0;font-size:.7rem;color:var(--text3);">✨ ${t('tasksHomeEmpty')}</div>`;
  } else {
    html += `<div class="tw-items">${showTasks.map(t => {
      const ci = taskCatInfo(t.category);
      return `<div class="tw-item${t.completed?' done':''}" onclick="toggleTask('${t.id}');renderTaskWidget();">
        <span class="tw-cat-icon">${ci.icon}</span>
        <span class="tw-check${t.completed?' done':''}" onclick="event.stopPropagation();toggleTask('${t.id}');renderTaskWidget();">${t.completed?'✓':''}</span>
        <span class="tw-text">${esc(t.title)}</span>
      </div>`;
    }).join('')}</div>`;
    if (todayTasks.length > maxShow) {
      html += `<div class="tw-more" onclick="switchTab('tasks')"><span data-lang="tasksShowAll">${lang === 'es' ? 'Ver todas' : lang === 'de' ? 'Alle anzeigen' : lang === 'pl' ? 'Pokaż wszystkie' : lang === 'cs' ? 'Zobrazit vše' : 'Zobraziť všetky'}</span> →</div>`;
    }
  }

  // Quick add
  html += `<div class="tw-add-quick">
    <input id="tw-quick-input" placeholder="${localizedPhrase('Rýchlo pridať...', 'Quick add...')}" aria-label="${t('Rýchlo pridať úlohu', 'Quick add task')}" onkeydown="if(event.key==='Enter')quickAddTask()">
    <button onclick="quickAddTask()" aria-label="${escAttr(t('Pridať úlohu', 'Add task'))}" title="${escAttr(t('Pridať úlohu', 'Add task'))}">+</button>
  </div></div>`;

  el.innerHTML = html;
}

function quickAddTask() {
  const input = document.getElementById('tw-quick-input');
  const title = input.value.trim();
  if (!title) return;
  const today = localDateKey(new Date());
  const cat = guessTaskCategory(title);
  tasks.push({ id: generateTaskId(), title, category: cat, completed: false, date: today, time: '', priority: 'medium', repeat: 'none', note: '', source: 'manual', completedDate: '' });
  saveTasks();
  input.value = '';
  renderTaskWidget();
}

function guessTaskCategory(title) {
  const n = title.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/var(en|iť|enie)|kuch|pečie|pečte|obed|večer|raňajk|desiat|koláč|recept|uvar/i.test(n)) return 'cooking';
  if (/nakup|kúpiť|kúp|obchod|mlieko|chlieb|potravin/i.test(n)) return 'shopping';
  if (/uprat|čist|kuchyn|chladničk|práčka|umy|vysáva/i.test(n)) return 'household';
  if (/dieťa|baby|deti|plienk|detsk|škol/i.test(n)) return 'kid';
  return 'custom';
}

