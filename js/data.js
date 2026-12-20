// Mealnest — Data init, migrations, export, Pexels
// ==========================================

// ======================== DATA ========================
// Default recipes loaded from external JSON to save 74KB
// Only correct the shipped wording on the original catalog entry.
function correctCatalogWording(recipe) {
  // Existing installs keep local copies. Only patch the shipped instructions, never a custom method.
  if (recipe?.id === 35 && !recipe.source && recipe.name === 'Pečené kura so zeleninou' &&
      recipe.nameEn === 'Roasted chicken with vegetables' &&
      JSON.stringify(recipe.steps) === JSON.stringify(['Kura umyte a osoľte.', 'Zeleninu nakrájajte a dajte na plech.',
        'Položte kura na zeleninu, potrite olejom.', 'Pečte na 190°C 55-60 min.']) &&
      JSON.stringify(recipe.stepsEn) === JSON.stringify(['Clean and season chicken.', 'Chop vegetables on a baking sheet.',
        'Place chicken on vegetables, brush with oil.', 'Roast at 190°C for 55-60 min.'])) {
    return {...recipe, steps:['Kura osoľte.', ...recipe.steps.slice(1)], stepsEn:['Salt the chicken.', ...recipe.stepsEn.slice(1)]};
  }
  if (String(recipe?.id) !== '53' || recipe.source || recipe.name !== 'Bravčové riadky') return recipe;
  const fixed = { ...recipe, id: 53, name: 'Bravčové steaky' };
  if (Array.isArray(recipe.ingredients)) {
    fixed.ingredients = recipe.ingredients.map(line => line === '4 bravčové riadky' ? '4 bravčové steaky' : line);
  }
  return fixed;
}

let bundledRecipeRequest;
function bundledRecipes() {
  if (!bundledRecipeRequest) {
    bundledRecipeRequest = fetch('recipes-default.json', {signal: globalThis.AbortSignal?.timeout?.(9000)}).then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(data => Array.isArray(data) ? data.map(correctCatalogWording) : data)
      .catch(error => { bundledRecipeRequest = null; throw error; });
  }
  return bundledRecipeRequest;
}

const recipeCatalogs = new Map();
const recipeCatalogRequests = new Map();

// A strict locale may not open against an incomplete catalog or a failed fetch.
function usesRecipeCatalog(code) {
  return code === 'fr' || Object.hasOwn(strictRecipeLocaleCopy, code);
}
const strictRecipeLocaleCopy = {
  fr: { loading:'Chargement du livre de recettes…', failed:'Le livre de recettes est indisponible. Vos recettes et le reste de l’application restent accessibles.', retry:'Réessayer' },
  es: {
    loading: 'Cargando las recetas en español…',
    failed: 'No se pudieron cargar las recetas en español. Revisa la conexión y vuelve a intentarlo.',
    retry: 'Volver a intentar'
  },
  de: {
    loading: 'Deutsche Rezepte werden geladen …',
    failed: 'Die deutschen Rezepte konnten nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.',
    retry: 'Erneut versuchen'
  },
  pl: {
    loading: 'Wczytuję przepisy po polsku…',
    failed: 'Nie udało się wczytać przepisów po polsku. Sprawdź połączenie i spróbuj ponownie.',
    retry: 'Spróbuj ponownie'
  },
  cs: {
    loading: 'Načítám české recepty…',
    failed: 'České recepty se nepodařilo načíst. Zkontroluj připojení a zkus to znovu.',
    retry: 'Zkusit znovu'
  }
};
function hasCompleteRecipeCatalog(originals, translations) {
  return originals.length > 0 && originals.every(recipe => {
    const row = translations?.[recipe.id];
    return typeof row?.name === 'string' && row.name.trim() &&
      typeof row.notes === 'string' &&
      ['ingredients','steps','tags'].every(field => Array.isArray(row[field]) &&
        (field === 'tags' || row[field].length === recipe[field]?.length) &&
        row[field].every(line => typeof line === 'string' && line.trim()));
  });
}

function loadRecipeCatalog(code) {
  if (!usesRecipeCatalog(code)) return Promise.resolve();
  if (!recipeCatalogRequests.has(code)) {
    const request = Promise.all([bundledRecipes(), fetch(`locales/${code}/recipes.json`, {signal: globalThis.AbortSignal?.timeout?.(9000)}).then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })]).then(([originals, translations]) => {
      if (strictRecipeLocaleCopy[code] && !hasCompleteRecipeCatalog(originals, translations)) {
        throw new Error('Recipe locale is incomplete');
      }
      recipeCatalogs.set(code, new Map(originals.map(row => [row.id, { original: row, translation: translations[row.id] }])));
    }).catch(error => { recipeCatalogRequests.delete(code); throw error; });
    recipeCatalogRequests.set(code, request);
  }
  return recipeCatalogRequests.get(code);
}

function localizedRecipeField(recipe, field, code = lang) {
  const entry = !recipe.source && recipeCatalogs.get(code)?.get(recipe.id);
  const value = recipe[field];
  if (!entry?.translation || !Object.hasOwn(entry.original, field)) return value;
  const original = entry.original[field];
  const english = recipe[field + 'En'];
  const originalEnglish = entry.original[field + 'En'];
  if (Array.isArray(value)) {
    return value.map((line, index) => {
      if (line !== original[index]) return line;
      if (english?.[index] && english[index] !== originalEnglish?.[index]) return english[index];
      return entry.translation[field]?.[index] ?? line;
    });
  }
  if (value !== original) return value;
  if (english && english !== originalEnglish) return english;
  return entry.translation[field] ?? value;
}

function isOldUnavailableRecipe(row) {
  return row && row.id === 1 && row.name === 'Nový recept' && row.nameEn === 'New recipe' &&
    row.ingredients?.length === 2 && row.ingredients[0] === 'Surovina 1' && row.steps?.[0] === 'Krok 1';
}

async function loadDefaultRecipes() {
  const namespace = storeNs;
  const remembered = localStorage.getItem('recipes');
  if (remembered === null || recipes.some(isOldUnavailableRecipe)) localStorage.setItem('recipeCatalogSeedPending','1');
  // Do not display a pre-upgrade placeholder copied into local storage on a failed fetch.
  recipes = recipes.filter(row => !isOldUnavailableRecipe(row));
  const data = await bundledRecipes();
  if (namespace !== storeNs) return;
  if (!Array.isArray(data) || data.length < 6) { bundledRecipeRequest = null; throw new Error('Invalid recipe book'); }
  if (localStorage.getItem('recipeCatalogSeedPending') !== '1') return;
  // Do not write to Firebase here or replace any existing custom/imported recipe.
  const realRecipes = recipes.filter(row => !isOldUnavailableRecipe(row));
  const present = new Set(realRecipes.map(row => String(row.id)));
  recipes = [...realRecipes, ...structuredClone(data.filter(row => !present.has(String(row.id))))];
  if (!authUser || localStorage.getItem('recipes') !== null) {
    localStorage.setItem('recipes',JSON.stringify(recipes));
  }
  localStorage.removeItem('recipeCatalogSeedPending');
}

// Migrate old raw localStorage data to namespaced keys BEFORE loading data
(function migrateOldDataIfNeeded() {
  if (window._lsGet.call(localStorage, '_migrated_v2') === '1') return;
  const dataKeys = ['mealPlan','mealPlanKids','planType','shoppingItems','tasks','recipes','cookingHistory'];
  dataKeys.forEach(k => {
    var raw = window._lsGet.call(localStorage, k);
    if (raw !== null) { window._lsSet.call(localStorage, storeNs + k, raw); }
  });
  window._lsSet.call(localStorage, '_migrated_v2', '1');
})();

let recipes = (function() { var parsed = JSON.parse(localStorage.getItem('recipes') || 'null'); if (!parsed || !Array.isArray(parsed) || parsed.length === 0) {  return []; } return parsed.filter(function(r) { return r != null && typeof r === 'object'; }); })();
// Migrate: add allergens/difficulty if missing
recipes = recipes.filter(function(r) { return r != null && typeof r === 'object'; }).map(r => ({
  ...correctCatalogWording(r),
  allergens: r.allergens || [],
  difficulty: r.difficulty || (r.time <= 15 ? 1 : r.time <= 35 ? 2 : 3),
}));
let editingId = null, viewingId = null;
let cookingStep = 0, cookingRecipeId = null, cookingTimer = null, cookingTimerRunning = false, cookingTimerSeconds = 0;
let voiceRecognition = null, voiceListening = false;
let ingredientSearchSelected = new Set();
let currentPortion = 2, basePortion = 2;
let cookingHistory = (() => { try { return JSON.parse(localStorage.getItem('cookingHistory') || '[]'); } catch(e) { return []; } })();
const DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
let mealPlan = (() => { try { return JSON.parse(localStorage.getItem('mealPlan') || '{}'); } catch(e) { return {}; } })();
let mealPlanKids = (() => { try { return JSON.parse(localStorage.getItem('mealPlanKids') || '{}'); } catch(e) { return {}; } })();
let planType = localStorage.getItem('planType') || 'adults';
let plannerWeekOffset = 0;
let _selectedPlannerDay = (new Date().getDay() + 6) % 7; // Today's index

function getWeekKey(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return localDateKey(d);
}

function localDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function getWeekLabel(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  const start = new Date(d);
  const end = new Date(d); end.setDate(end.getDate() + 6);
  return `${start.getDate()}.${start.getMonth()+1}. - ${end.getDate()}.${end.getMonth()+1}.${end.getFullYear()}`;
}

function plannerWeekStart(offset) {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
  return monday;
}

function currentWeekKey() {
  return getWeekKey(plannerWeekStart(plannerWeekOffset));
}

function getWeekPlan(weekKey) {
  const plan = planType === 'kids' ? mealPlanKids : mealPlan;
  if (!plan[weekKey]) {
    // Older versions computed Monday locally and then formatted it in UTC.
    const monday = new Date(weekKey + 'T12:00:00');
    for (const offset of [-1, 1]) {
      const legacyDate = new Date(monday);
      legacyDate.setDate(monday.getDate() + offset);
      const legacyWeek = plan[localDateKey(legacyDate)];
      if (legacyWeek) {
        plan[weekKey] = JSON.parse(JSON.stringify(legacyWeek));
        return plan[weekKey];
      }
    }
    plan[weekKey] = {};
    DAYS.forEach(d => { plan[weekKey][d] = {}; });
  }
  return plan[weekKey];
}

function saveWeekPlan() {
  localStorage.setItem('mealPlan', JSON.stringify(mealPlan));
  localStorage.setItem('mealPlanKids', JSON.stringify(mealPlanKids));
  localStorage.setItem('planType', planType);
}

// Migrate old flat meal plans, including snapshots received from older clients.
function migrateFlatMealPlan(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) return {};
  const flatDays = Object.keys(plan).filter(key => DAYS.includes(key));
  if (!flatDays.length) return plan;

  const weekKey = getWeekKey(new Date());
  const migrated = { ...plan };
  const week = { ...plan[weekKey] };
  flatDays.forEach(day => {
    week[day] = { ...plan[day], ...week[day] };
    delete migrated[day];
  });
  migrated[weekKey] = week;
  return migrated;
}

mealPlan = migrateFlatMealPlan(mealPlan);
mealPlanKids = migrateFlatMealPlan(mealPlanKids);

// ======================== LANGUAGE ========================
function localizedPhrase(sk, en) {
  return lang === 'es' ? spanishPhrases.get(en) || en : lang === 'de' ? germanPhrases.get(en) || en : lang === 'pl' ? polishPhrases.get(en) || en : lang === 'cs' ? czechPhrases.get(en) || en : lang === 'fr' ? frenchPhrases.get(en) || en : lang === 'en' ? en : sk;
}
function t(key, enFallback) {
  if (enFallback !== undefined) return localizedPhrase(key, enFallback);
  return (LANG[lang] && LANG[lang][key]) || LANG.sk[key] || key;
}

function setRecipeCatalogNotice(code, state) {
  if (lang !== code) return;
  const panel = document.getElementById('locale-catalog-dialog');
  const status = document.getElementById('locale-catalog-status');
  const retry = document.getElementById('locale-catalog-retry');
  if (!panel || !status || !retry) return;
  const copy = strictRecipeLocaleCopy[code] || ({
    sk:{loading:'Načítavam receptár…',failed:'Receptár sa nenačítal. Vlastné recepty a zvyšok aplikácie fungujú.',retry:'Skúsiť znova'},
    en:{loading:'Loading recipe book…',failed:'The recipe book could not load. Your recipes and the rest of the app still work.',retry:'Try again'}
  })[code];
  panel.hidden = !state;
  if (!state) return;
  status.textContent = copy[state];
  retry.textContent = copy.retry;
  retry.hidden = state !== 'failed';
  retry.onclick = () => ensureStrictRecipeLocale(code);
}

function ensureStrictRecipeLocale(code) {
  const scope = storeNs;
  setRecipeCatalogNotice(code, 'loading');
  Promise.all([loadDefaultRecipes(), loadRecipeCatalog(code)]).then(() => {
    if (lang !== code || storeNs !== scope) return;
    setRecipeCatalogNotice(code, '');
    refreshActiveTab();
    showTipOfDay();
  }).catch(() => {
    if (lang !== code || storeNs !== scope) return;
    setRecipeCatalogNotice(code, 'failed');
    refreshActiveTab();
    showTipOfDay();
  });
}

function recipeLocaleReady(recipe) {
  if (!usesRecipeCatalog(lang) || recipe.source || !Number.isInteger(recipe.id) || recipe.id < 1 || recipe.id > 102) return true;
  return recipeCatalogs.has(lang);
}

function applyLang() {
  document.documentElement.lang = lang;
  if (typeof syncPushDisplayLocale === 'function') syncPushDisplayLocale();
  const catalogCode = lang;
  ensureStrictRecipeLocale(catalogCode);
  const loginSub = document.getElementById('login-sub');
  if (loginSub) loginSub.textContent = lang === 'es' ? 'Consulta el plan de comidas, la lista de compras y las tareas en todos tus dispositivos.' : lang === 'de' ? 'Nutze Essensplan, Einkaufsliste und Aufgaben auf mehreren Geräten.' : lang === 'pl' ? 'Korzystaj z planu posiłków, listy zakupów i zadań na różnych urządzeniach.' : lang === 'cs' ? 'Měj jídelníček, nákupní seznam a úkoly na všech zařízeních.' : lang === 'fr' ? 'Retrouvez votre planning, vos courses et vos tâches sur tous vos appareils.' : lang === 'en'
    ? 'Save your meal plan, shopping list and tasks across devices.'
    : 'Ulož si jedálniček, nákupný zoznam a úlohy naprieč zariadeniami.';
  const loginGoogleLabel = document.getElementById('login-google-label');
  if (loginGoogleLabel) loginGoogleLabel.textContent = lang === 'es' ? 'Continuar con Google' : lang === 'de' ? 'Mit Google fortfahren' : lang === 'pl' ? 'Kontynuuj przez Google' : lang === 'cs' ? 'Pokračovat přes Google' : lang === 'fr' ? 'Continuer avec Google' : lang === 'en' ? 'Continue with Google' : 'Pokračovať cez Google';
  const loginGuestBtn = document.getElementById('login-guest-btn');
  if (loginGuestBtn) loginGuestBtn.textContent = lang === 'es' ? 'Continuar sin iniciar sesión' : lang === 'de' ? 'Ohne Anmeldung fortfahren' : lang === 'pl' ? 'Kontynuuj bez logowania' : lang === 'cs' ? 'Pokračovat bez přihlášení' : lang === 'fr' ? 'Continuer sans se connecter' : lang === 'en' ? 'Continue without signing in' : 'Pokračovať bez prihlásenia';
  document.querySelectorAll('[data-lang]').forEach(el => {
    const key = el.dataset.lang;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      if ('placeholder' in el) el.placeholder = t(key);
    } else {
      // preserve leading emoji/icons
      const txt = t(key);
      if (el.children.length === 0 || (el.children.length === 1 && el.querySelector('span'))) {
        el.textContent = txt;
      } else {
        // Set text on text nodes only or last child
        const spans = el.querySelectorAll('span');
        if (spans.length === 1 && spans[0].dataset.lang) {
          spans[0].textContent = txt.replace(/^[^\w]*\s*/,'');
        }
      }
    }
  });
  for (const attr of ['aria-label', 'title', 'placeholder']) {
    document.querySelectorAll('[data-lang-' + attr + ']').forEach(el => {
      el.setAttribute(attr, t(el.getAttribute('data-lang-' + attr)));
    });
  }
  const langToggle = document.getElementById('lang-toggle');
  if (langToggle) langToggle.textContent = lang.toUpperCase();
  document.getElementById('filter-fav')?.setAttribute('aria-label', t('Obľúbené', 'Favorites'));
  // Show/hide English name field in form
  const nameEnGroup = document.getElementById('name-en-group');
  if (nameEnGroup) nameEnGroup.style.display = lang === 'en' ? 'block' : 'none';
  // Update form title
  const formTitle = document.getElementById('form-title');
  if (editingId !== null) {
    if (formTitle) formTitle.textContent = t('formEdit');
  } else {
    if (formTitle) formTitle.textContent = t('formTitle');
  }
  // Planner labels
  const paC = document.getElementById('pa-clear-label'); if (paC) paC.textContent = lang==='es'?'Borrar el plan de esta semana' : lang==='de'?'Plan dieser Woche leeren' : lang==='pl'?'Wyczyść plan tego tygodnia' : lang==='cs'?'Smazat plán na tento týden':lang==='fr'?'Vider le planning de cette semaine':lang==='en'?'Clear current week':'Vymazať aktuálny týždeň';
  // Category dropdowns
  ['filter-category','r-category','ingr-category'].forEach(id => {
    const sel = document.getElementById(id); if (!sel) return;
    for (const opt of sel.options) {
      if (!opt.value) continue;
      const key = canonicalRecipeCategory(opt.value);
      opt.value = key;
      opt.textContent = catLabel(key);
    }
  });
  // Form placeholders
  [['shop-item-name','Názov potraviny','Food name','Nom de l’article'],['shop-item-amount','Množstvo','Quantity','Quantité'],['shop-item-unit','Jednotka (g, ks, ml...)','Unit (g, pcs, ml...)','Unité (g, pièces, ml…)'],['shop-item-note','Poznámka (voliteľné)','Note (optional)','Note (facultative)'],['task-title','Názov úlohy','Task title','Titre de la tâche'],['task-note','✏️ Poznámka (voliteľné)','✏️ Note (optional)','✏️ Note (facultative)']].forEach(p => { const el=document.getElementById(p[0]); if(el) el.placeholder = lang==='fr'?p[3]:t(p[1],p[2]); });
  [['r-kcal','🔥 kcal / porcia','🔥 kcal / serving','🔥 kcal / portion'],['r-protein','💪 bielkoviny g','💪 protein g','💪 protéines (g)'],['r-fat','🧈 tuky g','🧈 fat g','🧈 lipides (g)'],['r-carbs','🍚 sacharidy g','🍚 carbs g','🍚 glucides (g)']].forEach(p => { const el=document.getElementById(p[0]); if(el) {
    el.placeholder = (lang==='fr'?p[3]:t(p[1],p[2])).replace(/^(?:🔥|💪|🧈|🍚)\s*/u, '');
    el.setAttribute('aria-label', el.placeholder);
  } });
  // FAB
  const fbt = document.getElementById('fab-btn-task'); if (fbt) fbt.textContent = Object.hasOwn(strictRecipeLocaleCopy, lang)?t('fabTask'):lang==='fr'?'✅ Tâche':lang==='en'?'✅ Task':'✅ Úloha';
  const fbm = document.getElementById('fab-btn-meal'); if (fbm) fbm.textContent = Object.hasOwn(strictRecipeLocaleCopy, lang)?t('fabMeal'):lang==='fr'?'🍽️ Repas':lang==='en'?'🍽️ Meal':'🍽️ Jedlo';
  const fbf = document.getElementById('fab-btn-food'); if (fbf) fbf.textContent = Object.hasOwn(strictRecipeLocaleCopy, lang)?t('fabFood'):lang==='fr'?'🛒 Article':lang==='en'?'🛒 Grocery':'🛒 Potravina';
  updateMainHeader(document.body.dataset.tab || 'dashboard');
  if (typeof showTipOfDay === 'function') showTipOfDay();
}

function updateMainHeader(tab, count) {
  const title = document.getElementById('main-title');
  if (!title) return;
  const keys = { home:'uiRecipes', planner:'uiMealPlanner', shopping:'uiShopping', tasks:'uiTasks', board:'navBoard' };
  const label = tab === 'dashboard' ? '' : t(keys[tab] || keys.home);
  title.innerHTML = esc(label) + ' <span id="recipe-count"></span>';
  const countEl = document.getElementById('recipe-count');
  if (countEl) countEl.textContent = count != null ? '(' + count + ')' : '';
}

function switchLang() {
  appSettings.lang = lang === 'en' ? 'sk' : 'en';
  saveSettings();
}

function setAgeFilter(age) {
  ageFilter = age;
  document.querySelectorAll('#age-filter .age-btn').forEach(b => {
    const isActive = b.dataset.age === age;
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-pressed', String(isActive));
    if (isActive) springBounce(b);
  });
  render();
}

function matchesAgeFilter(recipe) {
  if (!ageFilter) return true;
  const map = { 'baby-6m': ['deti-6m','baby-6m'], 'baby-8m': ['deti-8m','baby-8m'], 'baby-1': ['deti-1','baby-1y'], 'baby-2': ['deti-2','baby-2y'], 'baby-3': ['deti-3','baby-3y'] };
  const targets = map[ageFilter] || []; const rtags = [...(recipe.tags||[]), ...(recipe.tagsEn||[])];
  return targets.some(t => rtags.includes(t));
}

// ======================== EXPORT/IMPORT ========================
function importRecipes(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    try {
      const data = JSON.parse(ev.target.result);
      if (!Array.isArray(data) || !data.length || !data[0].name) throw new Error('bad');
      showConfirmModal(`${lang === 'es' ? '¿Importar recetas (' + data.length + ')?' : lang === 'de' ? 'Rezepte importieren (' + data.length + ')?' : lang === 'pl' ? 'Zaimportować przepisy (' + data.length + ')?' : lang === 'cs' ? 'Importovat recepty (' + data.length + ')?' : t('importConfirm') + ' ' + data.length + ' receptov?'}`, '📥', lang==='es'?'Importar' : lang==='de'?'Importieren' : lang==='pl'?'Importuj' : lang==='cs'?'Importovat':lang==='en'?'Import':'Importovať', async function() {
        const changes = data.map(after => ({before:recipes.find(r=>r.id===after.id), after}));
        if (!await commitRecipes(changes)) return;
        render();
        showToast(t('importOk')+' '+data.length+'.','success');
      });
    } catch(err) { showToast(t('exportError'),'error'); }
  };
  reader.readAsText(file);
  e.target.value = '';
}

// ======================== AUTOMATED BACKUP ========================
const BACKUP_COPY = {
  sk: ['Skontroluj údaje nahradené zálohou:', 'Obnoviť', 'Recepty', 'Plán dospelých', 'Detský plán', 'Nákup', 'Úlohy', 'História varenia', 'Nastavenia', 'Pôvodný údaj o veku', 'Pred obnovou sa vytvorí miestna záchranná kópia.', 'Neplatný súbor zálohy.', 'Záloha obnovená.', 'Najprv odpoj rodinné zdieľanie. Obnova je len miestna.', 'Obnova zlyhala. Záchrannú kópiu nájdeš v nastaveniach zálohy.', 'Záchrannú kópiu sa nepodarilo vytvoriť. Údaje zostali nezmenené.', 'Záloha stiahnutá.', 'Záchrannú kópiu sa nepodarilo načítať.'],
  en: ['Review the data this backup will replace:', 'Restore', 'Recipes', 'Adult plan', 'Kids plan', 'Shopping', 'Tasks', 'Cooking history', 'Settings', 'Previous child age entry', 'A local recovery copy will be saved first.', 'Invalid backup file.', 'Backup restored.', 'Disconnect family sharing first. Restoring is local only.', 'Restore failed. Find the recovery copy in backup settings.', 'Could not save a recovery copy. Your data was not changed.', 'Backup downloaded.', 'Could not load the recovery copy.'],
  fr: ['Vérifiez les données que la sauvegarde remplacera :', 'Restaurer', 'Recettes', 'Menu des adultes', 'Menu des enfants', 'Courses', 'Tâches', 'Historique de cuisine', 'Réglages', 'Ancienne valeur de l’âge', 'Une copie de secours locale sera d’abord enregistrée.', 'Fichier de sauvegarde non valide.', 'Sauvegarde restaurée.', 'Désactivez d’abord le partage familial. La restauration est uniquement locale.', 'Échec de la restauration. La copie de secours est dans les réglages de sauvegarde.', 'Impossible d’enregistrer une copie de secours. Vos données restent inchangées.', 'Sauvegarde téléchargée.', 'Impossible de charger la copie de secours.'],
  cs: ['Zkontrolujte údaje, které záloha nahradí:', 'Obnovit', 'Recepty', 'Plán dospělých', 'Dětský plán', 'Nákup', 'Úkoly', 'Historie vaření', 'Nastavení', 'Původní údaj o věku', 'Nejprve se uloží místní záchranná kopie.', 'Neplatný soubor zálohy.', 'Záloha obnovena.', 'Nejprve odpojte rodinné sdílení. Obnova je pouze místní.', 'Obnova selhala. Záchranná kopie je v nastavení záloh.', 'Záchrannou kopii nelze uložit. Data zůstala nezměněna.', 'Záloha stažena.', 'Záchrannou kopii nelze načíst.'],
  pl: ['Sprawdź dane, które zastąpi kopia zapasowa:', 'Przywróć', 'Przepisy', 'Plan dorosłych', 'Plan dzieci', 'Zakupy', 'Zadania', 'Historia gotowania', 'Ustawienia', 'Poprzedni wpis wieku', 'Najpierw zapiszemy lokalną kopię awaryjną.', 'Nieprawidłowy plik kopii zapasowej.', 'Przywrócono kopię zapasową.', 'Najpierw odłącz udostępnianie rodzinne. Przywracanie działa tylko lokalnie.', 'Przywracanie nie powiodło się. Kopię awaryjną znajdziesz w ustawieniach kopii zapasowych.', 'Nie udało się zapisać kopii awaryjnej. Dane nie zostały zmienione.', 'Pobrano kopię zapasową.', 'Nie udało się wczytać kopii awaryjnej.'],
  de: ['Prüfe, welche Daten durch die Sicherung ersetzt werden:', 'Wiederherstellen', 'Rezepte', 'Plan für Erwachsene', 'Kinderplan', 'Einkauf', 'Aufgaben', 'Kochverlauf', 'Einstellungen', 'Bisherige Altersangabe', 'Zuerst wird eine lokale Wiederherstellungskopie gespeichert.', 'Ungültige Sicherungsdatei.', 'Sicherung wiederhergestellt.', 'Beende zuerst die Familienfreigabe. Die Wiederherstellung erfolgt nur lokal.', 'Wiederherstellung fehlgeschlagen. Die Rettungskopie findest du in den Sicherungseinstellungen.', 'Rettungskopie konnte nicht gespeichert werden. Deine Daten wurden nicht geändert.', 'Sicherung heruntergeladen.', 'Rettungskopie konnte nicht geladen werden.'],
  es: ['Revisa los datos que esta copia reemplazará:', 'Restaurar', 'Recetas', 'Plan de adultos', 'Plan infantil', 'Compra', 'Tareas', 'Historial de cocina', 'Ajustes', 'Dato anterior de edad', 'Primero se guardará una copia local de recuperación.', 'Archivo de copia de seguridad no válido.', 'Copia restaurada.', 'Desconecta primero la función familiar. La restauración es solo local.', 'No se pudo restaurar. La copia de recuperación está en los ajustes de copias.', 'No se pudo guardar una copia de recuperación. Tus datos no han cambiado.', 'Copia de seguridad descargada.', 'No se pudo cargar la copia de recuperación.']
};
const BACKUP_KEYS = ['recipes', 'mealPlan', 'mealPlanKids', 'shoppingItems', 'tasks', 'cookingHistory', 'appSettings', 'childAge', 'planType'];
const backupStrings = () => BACKUP_COPY[lang] || BACKUP_COPY.en;
const backupObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const backupId = value => (typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && value.trim() !== '');
const backupArrayOfStrings = value => Array.isArray(value) && value.every(item => typeof item === 'string');
const preRestoreKey = (namespace = storeNs) => namespace + '_preRestoreBackup';
function backupSnapshot() {
  let childAge = localStorage.getItem('childAge');
  if (childAge !== null && !/^\d{1,3}$/.test(childAge)) childAge = null;
  return { version: '1.9', exportedAt: new Date().toISOString(), app: 'Mealnest',
    recipes, mealPlan, mealPlanKids, planType, shoppingItems: shopItems || [], tasks,
    cookingHistory, appSettings, childAge };
}

function downloadBackupData(data, prefix) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = prefix + '-' + localDateKey(new Date()) + '.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 100);
}

// The portable file contains logical recipe/edition ids only. Rebuild all
// IndexedDB keys under the receiving profile, never trust an imported key.
function cookbookBackupLabel() {
  return ({
    sk:'Zahrnúť kuchárku, venovania, rodinné fotky a rukopisy',
    en:'Include cookbook, dedications, family photos and handwritten recipes',
    cs:'Zahrnout kuchařku, věnování, rodinné fotky a rukopisy',
    fr:'Inclure le livre, les dédicaces, les photos de famille et les manuscrits',
    pl:'Dołącz książkę, dedykacje, zdjęcia rodzinne i rękopisy',
    de:'Kochbuch, Widmungen, Familienfotos und handgeschriebene Rezepte einschließen',
    es:'Incluir recetario, dedicatorias, fotos familiares y recetas manuscritas'
  })[lang];
}
function bookAssetIds(rows) {
  return new Set([...bookEditions.map(id=>'gift-'+id), ...rows.map(r=>String(r.id))]);
}
function validBookBackup(data) {
  const book = data.cookbook;
  if (!backupObject(book) || !Array.isArray(data.recipes) || !Array.isArray(book.photos)) return false;
  const settings = book.settings;
  if (settings !== null) {
    if (!backupObject(settings) || (settings.edition != null && !bookEditions.includes(settings.edition))) return false;
    if (settings.volumes != null && (!backupObject(settings.volumes) ||
      !Object.entries(settings.volumes).every(([key,v])=>bookEditions.includes(key) && backupObject(v) &&
        ['message','to','from','title'].every(k=>v[k]==null || typeof v[k]==='string')))) return false;
  }
  const ids = bookAssetIds(data.recipes), seen = new Set();
  for (const photo of book.photos) {
    if (!backupObject(photo) || !ids.has(photo.id) || seen.has(photo.id) ||
        typeof photo.jpeg !== 'string' || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo.jpeg)) return false;
    seen.add(photo.id);
  }
  return true;
}

async function bookMediaTransaction(owner, ids, replacement) {
  const db = await openDB();
  if (storeNs !== owner) throw Error('Profile changed');
  return new Promise((resolve,reject)=>{
    const tx = db.transaction('data',replacement ? 'readwrite' : 'readonly');
    const storage = tx.objectStore('data'), photos = [];
    tx.oncomplete = ()=>resolve(photos);
    tx.onabort = ()=>reject(tx.error || Error('Cookbook transaction failed'));
    try {
      for (const id of ids) {
        const key = manuscriptKey(owner,id);
        if (replacement) {
          if (replacement.has(id)) storage.put({key,value:replacement.get(id)});
          else storage.delete(key);
        } else {
          const read = storage.get(key);
          read.onsuccess = ()=>{ if (read.result?.value) photos.push({id,jpeg:read.result.value}); };
        }
      }
    } catch (error) { tx.abort(); reject(error); }
  });
}

async function snapshotWithBook(owner,include) {
  const data = backupSnapshot();
  if (include) {
    const settings = JSON.parse(localStorage.getItem('familyCookbook.v1') || 'null');
    const photos = await bookMediaTransaction(owner,bookAssetIds(data.recipes));
    data.cookbook = {settings,photos};
    if (!validBookBackup(data)) throw Error('Invalid cookbook');
  }
  if (owner !== storeNs) throw Error('Profile changed');
  return data;
}

async function createBackup() {
  let data;
  try {
    data = await snapshotWithBook(storeNs,document.getElementById('backup-cookbook')?.checked);
  } catch {
    showToast(({sk:'Zálohu sa nepodarilo vytvoriť.',en:'Could not create backup.',cs:'Zálohu se nepodařilo vytvořit.',fr:'Impossible de créer la sauvegarde.',de:'Sicherung konnte nicht erstellt werden.',pl:'Nie udało się utworzyć kopii zapasowej.',es:'No se pudo crear la copia de seguridad.'})[lang],'error');
    return;
  }
  downloadBackupData(data, 'mealnest-backup');
  showToast(backupStrings()[16], 'success');
  try {
    localStorage.setItem('_lastBackup', String(Date.now()));
    const history = JSON.parse(localStorage.getItem('_backupHistoryLocal') || '[]');
    history.push(data.exportedAt);
    localStorage.setItem('_backupHistoryLocal', JSON.stringify(history.slice(-5)));
  } catch(e) {}
  const panel = typeof document !== 'undefined' && document.getElementById?.('board-container-view');
  if (['sync', 'backup-sync'].includes(panel?.dataset?.morePage)) panel.innerHTML = renderMoreBackupSyncPage();
  return data;
}

function hasPreRestoreBackup() { return localStorage.getItem('_hasPreRestoreBackup') === '1'; }
async function downloadPreRestoreBackup() {
  const saved = await dbGet(preRestoreKey());
  if (!saved) { showToast(backupStrings()[17], 'error'); return; }
  downloadBackupData(saved, 'mealnest-recovery');
  showToast(backupStrings()[16], 'success');
}

function validateMealnestBackup(data) {
  if (!backupObject(data) || data.app !== 'Mealnest' || !BACKUP_KEYS.some(key => Object.hasOwn(data, key))) return false;
  const dataList = (key, check) => !Object.hasOwn(data, key) || (Array.isArray(data[key]) && data[key].every(check));
  const records = (item, label) => backupObject(item) && backupId(item.id) && typeof item[label] === 'string' && item[label].trim() !== '';
  const row = value => value == null || backupId(value) ||
    (backupObject(value) && (value.type === 'custom' ? typeof value.text === 'string' : backupId(value.id ?? value.recipeId)));
  const day = value => backupObject(value) && Object.values(value).every(row);
  const week = value => backupObject(value) && Object.values(value).every(day);
  const plan = value => backupObject(value) && Object.entries(value).every(([key, value]) => DAYS.includes(key) ? day(value) : /^\d{4}-\d{2}-\d{2}$/.test(key) && week(value));
  const compatible = (input, current) => current == null ? input == null || typeof input === 'number' :
    Array.isArray(current) ? backupArrayOfStrings(input) : typeof input === typeof current && input != null;
  const settings = value => backupObject(value) &&
    Object.keys(appSettings).every(k => !Object.hasOwn(value, k) || (backupObject(appSettings[k]) ?
      backupObject(value[k]) && Object.keys(appSettings[k]).every(sub => !Object.hasOwn(value[k], sub) || compatible(value[k][sub], appSettings[k][sub])) :
      compatible(value[k], appSettings[k]))) &&
    (!Object.hasOwn(value, 'lang') || Object.hasOwn(BACKUP_COPY, value.lang)) &&
    ['homeWidgets','mealPlanner','notifications','shopping','quickAdd','notifTimes','weather'].every(k => !Object.hasOwn(value, k) || backupObject(value[k])) &&
    (!Object.hasOwn(value, 'dietPrefs') || backupArrayOfStrings(value.dietPrefs));
  const history = item => backupObject(item) && backupId(item.recipeId) && typeof item.date === 'string';
  return dataList('recipes', r => records(r, 'name') && ['ingredients','steps','tags','ingredientsEn','stepsEn','tagsEn','allergens'].every(k => !Object.hasOwn(r,k) || backupArrayOfStrings(r[k]))) &&
    (!Object.hasOwn(data,'cookbook') || validBookBackup(data)) &&
    dataList('shoppingItems', r => records(r, 'name')) && dataList('tasks', r => records(r, 'title')) &&
    dataList('cookingHistory', history) &&
    ['mealPlan','mealPlanKids'].every(k => !Object.hasOwn(data,k) || plan(data[k])) &&
    (!Object.hasOwn(data,'appSettings') || settings(data.appSettings)) &&
    (!Object.hasOwn(data,'planType') || ['adults','kids'].includes(data.planType)) &&
    (!Object.hasOwn(data,'childAge') || data.childAge === null || (['number','string'].includes(typeof data.childAge) && /^\d{1,3}$/.test(String(data.childAge))));
}

function backupRestorePreview(data) {
  const copy = backupStrings();
  const names = BACKUP_KEYS.slice(0,8).flatMap((key, index) => {
    if (!Object.hasOwn(data,key)) return [];
    const value = data[key];
    return [copy[index + 2] + (Array.isArray(value) ? ' (' + value.length + ')' : '')];
  });
  if (Object.hasOwn(data, 'planType') && !Object.hasOwn(data, 'appSettings')) names.push(copy[8]);
  return copy[0] + ' ' + names.join(', ') + '. ' + copy[10] +
    (data.cookbook ? '\n'+cookbookBackupLabel()+' ('+data.cookbook.photos.length+')' : '');
}

let backupRestoreInProgress = false;
async function applyConfirmedBackup(data, namespace) {
  if (backupRestoreInProgress) return;
  backupRestoreInProgress = true;
  try { await writeConfirmedBackup(data, namespace); }
  finally { backupRestoreInProgress = false; }
}

async function writeConfirmedBackup(data, namespace) {
  const copy = backupStrings();
  if (familyCode || namespace !== storeNs) { showToast(copy[13], 'warning'); return; }
  let recovered, recovery;
  try {
    recovery = await snapshotWithBook(namespace,Boolean(data.cookbook));
    recovered = await dbSet(preRestoreKey(namespace), recovery);
  } catch { recovered = false; }
  if (!recovered) { showToast(copy[15], 'error'); return; }
  if (familyCode || namespace !== storeNs) { showToast(copy[13], 'warning'); return; }
  const updates = new Map();
  for (const key of BACKUP_KEYS) {
    if (!Object.hasOwn(data, key)) continue;
    let value = data[key];
    if (key === 'recipes') value = value.map(correctCatalogWording);
    if (key === 'mealPlan' || key === 'mealPlanKids') value = migrateFlatMealPlan(value);
    if (key === 'appSettings') {
      // Preserve current defaults and accept only keys already understood by this build.
      value = Object.fromEntries(Object.keys(appSettings).map(k => {
        if (!Object.hasOwn(value, k)) return [k, appSettings[k]];
        if (backupObject(appSettings[k]) && backupObject(value[k])) return [k, Object.assign({}, appSettings[k],
          Object.fromEntries(Object.keys(appSettings[k]).filter(sub => Object.hasOwn(value[k], sub)).map(sub => [sub, value[k][sub]])))];
        return [k, value[k]];
      }));
    }
    updates.set(key, key === 'planType' ? value : key === 'childAge' ? (value === null ? null : String(value)) : JSON.stringify(value));
  }
  if (data.cookbook) {
    updates.set('familyCookbook.v1',data.cookbook.settings === null ? null : JSON.stringify(data.cookbook.settings));
  }
  const previous = new Map([...updates.keys()].map(k => [k, localStorage.getItem(k)]));
  const write = ([key,value]) => value === null ? localStorage.removeItem(key) : localStorage.setItem(key,value);
  try {
    localStorage.setItem('_hasPreRestoreBackup', '1');
    // Free space before the writes; rollback restores these exact previous values.
    for (const [key] of updates) localStorage.removeItem(key);
    for (const entry of updates) write(entry);
    if (data.cookbook) {
      const photos = new Map(data.cookbook.photos.map(photo=>[photo.id,photo.jpeg]));
      await bookMediaTransaction(namespace,bookAssetIds(data.recipes),photos);
    }
  } catch(e) {
    try {
      // A profile may have changed while awaiting the photo transaction.
      if (namespace !== storeNs) {
        for (const [key,value] of previous) {
          if (GLOBAL_KEYS.has(key)) continue;
          if (value === null) window._lsRemove.call(localStorage,namespace+key);
          else window._lsSet.call(localStorage,namespace+key,value);
        }
        return;
      }
      for (const [key] of updates) localStorage.removeItem(key);
      for (const entry of previous) write(entry);
    } catch(rollbackError) {}
    showToast(copy[14], 'error');
    return;
  }
  if (namespace !== storeNs) return;
  if (Object.hasOwn(data, 'recipes')) recipes = JSON.parse(updates.get('recipes'));
  if (Object.hasOwn(data, 'mealPlan')) mealPlan = JSON.parse(updates.get('mealPlan'));
  if (Object.hasOwn(data, 'mealPlanKids')) mealPlanKids = JSON.parse(updates.get('mealPlanKids'));
  if (Object.hasOwn(data, 'planType')) planType = data.planType;
  if (Object.hasOwn(data, 'shoppingItems')) shopItems = data.shoppingItems;
  if (Object.hasOwn(data, 'tasks')) tasks = data.tasks;
  if (Object.hasOwn(data, 'cookingHistory')) cookingHistory = data.cookingHistory;
  if (Object.hasOwn(data, 'appSettings')) { loadSettings(); applySettings(); }
  try { localStorage.setItem('_lastBackupRestore', String(Date.now())); } catch(e) {}
  render();
  renderTasks();
  renderShoppingList();
  openMorePage('backup-sync');
  showToast(backupStrings()[12], 'success');
}

function restoreBackupFromFile() {
  if (familyCode) { showToast(backupStrings()[13], 'warning'); return; }
  const namespace = storeNs;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.onchange = async function(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!validateMealnestBackup(data)) throw new Error('invalid-backup');
      if (!document.getElementById('confirm-modal')) return;
      showConfirmModal(backupRestorePreview(data), '📥', backupStrings()[1], () => applyConfirmedBackup(data, namespace));
    } catch(err) { showToast(backupStrings()[11], 'error'); }
  };
  input.click();
}

// Daily backup into IndexedDB (local fallback)
function saveLocalBackup() {
  var data = {
    date: new Date().toISOString().slice(0,10),
    recipes: recipes,
    mealPlan: mealPlan,
    shoppingItems: shopItems || [],
    tasks: tasks
  };
  dbSet('_dailyBackup', data);
  // Keep last 3 backups
  dbGet('_backupHistory').then(function(h) {
    h = h || [];
    h.push(data.date);
    if (h.length > 3) h.shift();
    dbSet('_backupHistory', h);
  });
}

// Check and run daily backup
function checkDailyBackup() {
  var last = parseInt(localStorage.getItem('_lastBackup') || '0');
  var now = Date.now();
  if (now - last > 86400000) {
    saveLocalBackup();
  }
}

// Schedule daily backup check
setTimeout(function() {
  checkDailyBackup();
  setInterval(checkDailyBackup, 3600000); // Check every hour
}, 5000);

// =================== INDEXEDDB WRAPPER ===================
var DB_VERSION = 1;
var DB_NAME = 'MealnestDB';
var dbInstance = null;

function openDB() {
  return new Promise(function(resolve, reject) {
    if (dbInstance) { resolve(dbInstance); return; }
    try {
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function(e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains('data')) {
          db.createObjectStore('data', { keyPath: 'key' });
        }
      };
      req.onsuccess = function(e) {
        dbInstance = e.target.result;
        resolve(dbInstance);
      };
      req.onerror = function(e) { reject(e.target.error); };
    } catch(e) { reject(e); }
  });
}

function dbGet(key) {
  return openDB().then(function(db) {
    return new Promise(function(resolve, reject) {
      var tx = db.transaction('data', 'readonly');
      var store = tx.objectStore('data');
      var req = store.get(key);
      req.onsuccess = function(e) { resolve(e.target.result ? e.target.result.value : null); };
      req.onerror = function(e) { reject(e.target.error); };
    });
  }).catch(function() { return null; });
}

function dbSet(key, value) {
  return openDB().then(function(db) {
    return new Promise(function(resolve, reject) {
      var tx = db.transaction('data', 'readwrite');
      var store = tx.objectStore('data');
      store.put({ key: key, value: value });
      tx.oncomplete = function() { resolve(true); };
      tx.onerror = function(e) { reject(e.target.error); };
    });
  }).catch(function() { return false; });
}

function checkStorageLimit() {
  try {
    var total = 0;
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      var val = window._lsGet.call(localStorage,key);
      if (val) total += val.length * 2;
    }
    // Warn at ~4MB (80% of 5MB limit)
    if (total > 4000000) {
      var existing = document.querySelector('.storage-warning');
      if (!existing) {
        var warn = document.createElement('div');
        warn.className = 'storage-warning';
        warn.innerHTML = '💾 ' + (lang==='es'?'El almacenamiento está casi lleno. Elimina datos antiguos para liberar espacio.' : lang==='de'?'Der Speicher ist fast voll. Lösche alte Daten, um Platz zu schaffen.' : lang==='pl'?'Pamięć jest prawie pełna. Usuń stare dane, aby zwolnić miejsce.' : lang==='cs'?'Úložiště je téměř plné. Uvolni místo smazáním starých dat.':lang==='en'?'Local storage nearly full! Clean up old data.':'Úložisko je takmer plné! Vymaž staré dáta.');
        document.body.appendChild(warn);
        setTimeout(function() { warn.remove(); }, 8000);
      }
    }
  } catch(e) {}
}

function dbDelete(key) {
  return openDB().then(function(db) {
    return new Promise(function(resolve, reject) {
      var tx = db.transaction('data', 'readwrite');
      var store = tx.objectStore('data');
      store.delete(key);
      tx.oncomplete = function() { resolve(true); };
      tx.onerror = function(e) { reject(e.target.error); };
    });
  }).catch(function() { return false; });
}

// Migrate localStorage -> IndexedDB on first run
function migrateToIndexedDB() {
  if (localStorage.getItem('_idbMigrated') === '1') return;
  var keys = ['recipes','mealPlan','mealPlanKids','shoppingItems','tasks','cookingHistory','planType'];
  keys.forEach(function(key) {
    try {
      var val = localStorage.getItem(storeNs + key) || localStorage.getItem(key);
      if (val) { var parsed = JSON.parse(val); if (parsed) dbSet(key, parsed); }
    } catch(e) {}
  });
  localStorage.setItem('_idbMigrated', '1');
}
setTimeout(migrateToIndexedDB, 2000);
setTimeout(checkStorageLimit, 3000);

