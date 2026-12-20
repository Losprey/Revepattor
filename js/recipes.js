// Mealnest — Recipes CRUD, form, search, seasonal
// ==========================================

// Keep existing catalog/storage keys. Localize the label, never the value.
const recipeCategoryLabels = {
  'Hlavné jedlá':'Main dishes', 'Polievky':'Soups', 'Šaláty':'Salads', 'Dezerty':'Desserts',
  'Pečivo':'Bakery', 'Nápoje':'Drinks', 'Predjedlá':'Appetizers', 'Raňajky':'Breakfast',
  'Prílohy':'Sides', 'Detské':'Kids'
};
const recipeCategoryPhrases = [frenchPhrases, czechPhrases, polishPhrases, germanPhrases, spanishPhrases];
const recipeCategoryAliases = (() => {
  const aliases = new Map([
    ['main course', 'Hlavné jedlá'], ['main dish', 'Hlavné jedlá'], ['soup', 'Polievky'], ['salad', 'Šaláty'],
    ['dessert', 'Dezerty'], ['bread', 'Pečivo'], ['drink', 'Nápoje'], ['appetizer', 'Predjedlá'],
    ['side dish', 'Prílohy'], ['children', 'Detské'], ['deti', 'Detské']
  ]);
  for (const [key,label] of Object.entries(recipeCategoryLabels)) {
    const names = [key,label, ...recipeCategoryPhrases.map(phrases => phrases.get(label))];
    if (key === 'Detské') names.push(...Object.values(LANG).map(copy => copy.uiKids));
    for (const name of names) if (name) aliases.set(normalizeRecipeCategory(name), key);
  }
  return aliases;
})();

function normalizeRecipeCategory(value) {
  return typeof value === 'string' ? value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ') : '';
}

function canonicalRecipeCategory(value) {
  return recipeCategoryAliases.get(normalizeRecipeCategory(value)) || (typeof value === 'string' ? value : '');
}

function matchingRecipeCategory(value, filter) {
  return !filter || canonicalRecipeCategory(value) === canonicalRecipeCategory(filter);
}

// ======================== RECIPES TAB ========================
function render() {
  try {
  if (!Array.isArray(recipes)) recipes = [];
  recipes = recipes.filter(function(r) { return r != null && typeof r === 'object'; });
  const grid = document.getElementById('recipe-grid');
  if (grid && appSettings.masonry) grid.classList.add('masonry');
  const search = document.getElementById('search').value.toLowerCase();
  const normalizedSearch = norm(search);
  document.getElementById('hero-card')?.classList.toggle('search-active',Boolean(search.trim()));
  const cat = document.getElementById('filter-category').value;
  const showFav = document.getElementById('filter-fav')?.checked;
  let filtered = recipes.filter(recipeLocaleReady).filter(r => {
    const name = usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
    const tags = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'tags') : lang === 'en' && r.tagsEn ? r.tagsEn : r.tags) || [];
    const tagMatch = tags.some(tag => typeof tag === 'string' && norm(tag).includes(normalizedSearch));
    const matchSearch = norm(name).includes(normalizedSearch) || tagMatch;
    const matchCat = matchingRecipeCategory(r.category, cat);
    const matchFav = !showFav || r.favorite;
    const matchAge = matchesAgeFilter(r);
    return matchSearch && matchCat && matchFav && matchAge;
  });
  updateFavFilter();
  if (!filtered.length) {
    document.getElementById('recipe-grid').innerHTML = emptyStateHTML({
      icon: search || cat || showFav ? '🔍' : '📖',
      title: t('noRecipes'),
      desc: t('noRecipesHint'),
      actions: [
        { label: '➕ ' + (t('Pridať recept', 'Add recipe')), cls: 'btn-primary', onClick: 'openFormModal()' },
        { label: '🧹 ' + (t('Vyčistiť filtre', 'Clear filters')), cls: 'btn-secondary', onClick: 'clearRecipeFilters()' }
      ]
    });
    if (document.body.dataset.tab === 'home') updateMainHeader('home', 0);
    return;
  }
  const sortBy = document.getElementById('sort-by')?.value || 'name';
  filtered.sort((a, b) => {
    if (sortBy === 'name') {
      const na = usesRecipeCatalog(lang) ? localizedRecipeField(a, 'name') : lang === 'en' && a.nameEn ? a.nameEn : a.name;
      const nb = usesRecipeCatalog(lang) ? localizedRecipeField(b, 'name') : lang === 'en' && b.nameEn ? b.nameEn : b.name;
      return na.localeCompare(nb);
    }
    if (sortBy === 'time') return (a.time||999) - (b.time||999);
    if (sortBy === 'rating') return (b.rating||0) - (a.rating||0);
    return 0;
  });
  if (document.body.dataset.tab === 'home') updateMainHeader('home', filtered.length);
  grid.innerHTML = filtered.map(renderRecipeCard).join('');
  } catch(e) { var el = document.getElementById('boot-status'); if (el) { el.style.display = 'block'; el.style.background = 'rgba(200,0,0,.92)'; el.textContent = '❌ render: ' + (e.message || ''); } }
}

function renderRecipeCard(recipe, index) {
  const name = usesRecipeCatalog(lang) ? localizedRecipeField(recipe, 'name') : lang === 'en' && recipe.nameEn ? recipe.nameEn : recipe.name;
  const image = getRecipeImageSource(recipe);
  const favoriteLabel = t('Obľúbené', 'Favorites') + ': ' + name;
  return `<div class="recipe-card" style="animation-delay:${Math.min(index, 8) * .035}s" data-id="${recipe.id}">
    <button type="button" class="fav-btn${recipe.favorite ? ' fav-active' : ''}" aria-label="${escAttr(favoriteLabel)}"
      aria-pressed="${!!recipe.favorite}" onclick="event.stopPropagation();toggleFav(${recipe.id})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21 3.8 13A5.8 5.8 0 0 1 12 4.8 5.8 5.8 0 0 1 20.2 13Z"/></svg></button>
    <div class="recipe-card-img" id="rcimg-${recipe.id}">
      ${image ? `<img src="${escAttr(image)}" alt="" loading="lazy" onerror="this.remove()" onload="this.classList.add('loaded')">` : ''}
    </div>
    <div class="rc-info">
      <h3 class="rc-name"><button type="button" class="recipe-open">${esc(name)}</button></h3>
      ${recipe.time ? `<div class="rc-meta"><span class="rc-time">⏱ ${esc(recipe.time)} min</span></div>` : ''}
      ${renderRecipeAIBadge(recipe, image)}
    </div>
  </div>`;
}

let searchTimer;
let searchValue = '';
document.getElementById('search').addEventListener('input', function() {
  document.getElementById('search-clear').style.display = this.value ? 'block' : 'none';
  searchValue = this.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function() {
    render();
  }, 220);
});
document.getElementById('filter-category').addEventListener('change', render);

function clearSearch() {
  document.getElementById('search').value = '';
  document.getElementById('search-clear').style.display = 'none';
  render();
}

// ======================== SETTINGS STATE ========================
let settings = {};
// ======================== SETTINGS ========================
let appSettings = {};
function loadSettings() {
  try { appSettings = JSON.parse(localStorage.getItem('appSettings') || '{}'); } catch(e) { appSettings = {}; }
  const D = {
    theme: 'system',
    recipeUnits: 'original',
    lang: localStorage.getItem('lang') || 'en',
    accentColor: localStorage.getItem('accent') || '#d9ff63',
    textSize: 'normal', uiDensity: 'normal',
    homeWidgets: { weather: true, todayTasks: true, hydration: true, calories: true, quickRecipes: true, seasonal: true },
    mealPlanner: { defaultServings: 4, showNutrition: true },
    notifications: { breakfastReminder: false, todayCookingReminder: false, shoppingReminder: false, hydrationReminder: false, childMealReminder: false, eveningPlanningReminder: false },
    shopping: { storeMode: false, autoCategories: true },
    quickAdd: { enabled: false },
    notifTimes: { breakfast: '08:00', whatCook: '10:00', shopping: '16:00', water: '12:00', kids: '07:30', evening: '20:00' },
    weather: { enabled: true, location: '', lat: null, lon: null },
  };
  // Deep merge defaults
  function deepMerge(obj, def) {
    Object.keys(def).forEach(k => {
      if (obj[k] === undefined) obj[k] = def[k];
      else if (typeof def[k] === 'object' && !Array.isArray(def[k]) && def[k] !== null) deepMerge(obj[k], def[k]);
    });
  }
  deepMerge(appSettings, D);
  // Global alias for onclick handlers in settings
  window.s = appSettings;
}
function saveSettings() {
  localStorage.setItem('appSettings', JSON.stringify(appSettings));
  applySettings();
}
function getResolvedTheme() {
  if (appSettings.theme === 'light' || appSettings.theme === 'dark') return appSettings.theme;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
function applyTheme() {
  const resolvedTheme = getResolvedTheme();
  document.documentElement.classList.toggle('light', resolvedTheme === 'light');
  document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  document.documentElement.classList.toggle('dark-only', resolvedTheme === 'dark');
  if (document.body) {
    document.body.classList.toggle('dark', resolvedTheme === 'dark');
    document.body.classList.toggle('light', resolvedTheme === 'light');
  }
  document.getElementById('today-theme')?.setAttribute('aria-pressed', String(resolvedTheme === 'dark'));
  const barColor = getComputedStyle(document.documentElement).getPropertyValue('--today-bg').trim();
  if (barColor) {
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.content = barColor);
  }
}
if (window.matchMedia) {
  try {
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function() {
      if (!appSettings.theme || appSettings.theme === 'system') {
        applyTheme();
        applyAccentColor(appSettings.accentColor);
      }
    });
  } catch(e) {}
}
function applySettings() {
  try {
    applyTheme();
    updateSeason();
  } catch(e) {}
  let langChanged = false;
  if (appSettings.lang !== lang) { lang = appSettings.lang; localStorage.setItem('lang', lang); try { applyLang(); } catch(e) {} langChanged = true; }
  try { applyAccentColor(appSettings.accentColor); } catch(e) {}
  document.documentElement.dataset.textSize = appSettings.textSize;
  document.documentElement.dataset.uiDensity = appSettings.uiDensity;
  document.body.classList.toggle('store-mode', appSettings.shopping.storeMode);
  const fab = document.getElementById('floating-fab');
  if (fab) fab.hidden = !appSettings.quickAdd.enabled;
  if (langChanged) { try {
    render();
    const tab = document.body.dataset.tab;
    if (tab === 'shopping') renderShoppingList();
    if (tab === 'planner') renderPlanner();
    if (tab === 'tasks') renderTasks();
    if (tab === 'dashboard') renderDashboard();
    if (tab === 'board') {
      const page = document.getElementById('board-container-view')?.dataset.morePage;
      if (page) openMorePage(page); else renderMoreHome();
    }
    updateAuthUI();
  } catch(e) {} try {   // Init Lucide icons
  if (typeof lucide !== "undefined") { try { lucide.createIcons(); } catch(e) {} }
  showTipOfDay(); } catch(e) {} }
  try { initNotifications(); } catch(e) {}
}

function resetWidgetsToDefaults() {
  appSettings.homeWidgets = { weather: true, todayTasks: true, hydration: true, calories: true, quickRecipes: true };
  saveSettings();
  renderDashboard();
}
loadSettings();
applySettings();

function openSettings() {
  openMorePageFromAnywhere('settings');
}

function cycleSetting(path, values) {
  const parts = path.split('.');
  let obj = appSettings;
  for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
  const key = parts[parts.length - 1];
  const idx = values.indexOf(obj[key]);
  obj[key] = values[(idx + 1) % values.length];
  saveSettings();
  openSettings();
}
function promptNumber(path, min, max) {
  const parts = path.split('.');
  let obj = appSettings;
  for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
  const key = parts[parts.length - 1];
  const val = prompt(`${t('Zadaj hodnotu','Enter value')} (${min}-${max}):`, obj[key]);
  if (val === null) return;
  const num = parseInt(val);
  if (!isNaN(num) && num >= min && num <= max) { obj[key] = num; saveSettings(); openSettings(); }
}
function editText(path, label) {
  const parts = path.split('.');
  let obj = appSettings;
  for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
  const key = parts[parts.length - 1];
  const val = prompt(label + ':', obj[key] || '');
  if (val === null) return;
  obj[key] = val.trim();
  // Reset weather cache & coords when location changes
  if (path === 'weather.location') { weatherCache = null; weatherCacheTs = 0; appSettings.weather.lat = null; appSettings.weather.lon = null; }
  saveSettings();
  openSettings();
}
function cycleLang() {
  appSettings.lang = ({ en: 'sk', sk: 'fr', fr: 'cs', cs: 'pl', pl: 'de', de: 'es', es: 'en' })[appSettings.lang] || 'en';
  saveSettings();
  openSettings();
}
function applyAccentColor(color) {
  // Keep the chosen swatch in storage. Its companion shades keep foreground
  // text and filled controls legible on both light and dark surfaces.
  const shades = {
    '#22c55e': ['#60ed90', '#146338'],
    '#3b82f6': ['#90bcff', '#174c9c'],
    '#f59e0b': ['#ffc055', '#774200'],
    '#ec4899': ['#ff96c9', '#96225e'],
    '#8b5cf6': ['#c5acff', '#6333a8'],
    '#06b6d4': ['#64e0ed', '#006672']
  };
  const pair = shades[String(color).toLowerCase()];
  const style = document.documentElement.style;
  if (pair) {
    const shade = pair[getResolvedTheme() === 'light' ? 1 : 0];
    style.setProperty('--primary', shade);
    style.setProperty('--primary-rgb', shade.slice(1).match(/../g).map(x => parseInt(x, 16)).join(', '));
  } else {
    style.removeProperty('--primary');
    style.removeProperty('--primary-rgb');
  }
  if (color && localStorage.getItem('accent') !== color) localStorage.setItem('accent', color);
}
function calcPlanningStreak() {
  let streak = 0;
  const today = new Date();
  const plan = planType === 'kids' ? mealPlanKids : mealPlan; // read-only, don't mutate
  for (let i = 0; i < 365; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const key = getWeekKey(d);
    const week = plan[key];
    if (!week) break;
    const dayName = DAYS[d.getDay() === 0 ? 6 : d.getDay() - 1];
    const day = week[dayName];
    if (day && Object.values(day).filter(Boolean).length > 0) streak++;
    else break;
  }
  return streak;
}
function closeSettings() {
  openMorePageFromAnywhere('settings');
}

async function toggleFav(id) {
  const r = recipes.find(rec => rec.id === id);
  if (!r) return;
  const favorite = !r.favorite;
  if (!await commitRecipes([{before:r, after:{...r,favorite}}])) return;
  haptic(8);
  document.querySelectorAll(`[data-fav-id="${id}"]`).forEach(button => button.setAttribute('aria-pressed', String(favorite)));
  const card = document.querySelector(`.recipe-card[data-id="${id}"]`);
  if (card) {
    const btn = card.querySelector('.fav-btn');
    if (btn) {
      btn.classList.toggle('fav-active', favorite);
      btn.setAttribute('aria-pressed', String(favorite));
      springBounce(btn);
    }
  }
  if (document.getElementById('filter-fav')?.checked && document.body.dataset.tab === 'home') render();
}

function setRecipeFavorites(favorites) {
  document.getElementById('filter-fav').checked = favorites;
  render();
}

function updateFavFilter() {
  const favorites = document.getElementById('filter-fav').checked;
  const [all, saved] = document.querySelectorAll('.recipe-tabs button');
  all.textContent = t('Všetky', 'All');
  saved.textContent = t('navFavs');
  all.setAttribute('aria-pressed', String(!favorites));
  saved.setAttribute('aria-pressed', String(favorites));
}

function setTextSafe(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value == null ? '' : String(value);
}
function setHtmlSafe(id, value) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = value == null ? '' : String(value);
}
function setValueSafe(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value == null ? '' : value;
}

// ======================== RANDOM ========================
function randomRecipe() {
  const available = recipes.filter(recipeLocaleReady);
  if (!available.length) return;
  const r = available[Math.floor(Math.random() * available.length)];
  viewRecipe(r.id);
}

function toggleRecipeToolsPanel() {
  const panel = document.getElementById('recipe-tools-panel');
  const toggle = document.querySelector('.recipe-tools-toggle');
  if (!panel) return;
  const isOpen = panel.classList.toggle('active');
  if (toggle) {
    toggle.classList.toggle('btn-primary', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
  }
}

// ======================== FORM ========================
function clearValidationErrors() {
  ['r-name', 'r-ingredients', 'r-steps', 'r-time', 'r-category', 'r-tags'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) {
      el.classList.remove('input-error');
      el.style.borderColor = '';
      el.style.boxShadow = '';
      if (el.dataset.lang) el.placeholder = t(el.dataset.lang);
    }
  });
}

let importedRecipeSource = null;
let localizedFormSnapshot = null;
const formRecipeFields = {name:['r-name',''], ingredients:['r-ingredients','\n'], steps:['r-steps','\n'], tags:['r-tags', ', ']};

function formRecipeValue(recipe, field) {
  if (!recipe) return '';
  const localeValue = Object.hasOwn(strictRecipeLocaleCopy, lang) ? localizedRecipeField(recipe, field) : recipe[field];
  return Array.isArray(localeValue) ? localeValue.join(formRecipeFields[field][1]) : localeValue || '';
}
function preserveUnchangedRecipeFields(recipe, fields, snapshot) {
  if (!snapshot || snapshot.id !== recipe.id) return fields;
  const preserved = {...fields};
  for (const [field, [input]] of Object.entries(formRecipeFields)) {
    if (document.getElementById(input).value === snapshot.inputs[field]) preserved[field] = recipe[field];
  }
  return preserved;
}

// Compare the entire form, including imported values and a pending upload.
let editingOriginal = null;
let recipeFormBaseline = null;
function recipeFormState() {
  const fields = document.querySelectorAll('#form-modal input, #form-modal select, #form-modal textarea');
  return JSON.stringify(Array.from(fields, input => input.type === 'file'
    ? Array.from(input.files, f => [f.name, f.size, f.lastModified]) : input.value));
}
function recipeFormDirty() {
  return recipeFormBaseline !== null && document.querySelector('#form-modal.active') &&
    recipeFormState() !== recipeFormBaseline;
}
function canLeaveRecipeForm(onDiscard) {
  if (recipeFormDirty()) {
    const question = {
    sk:'Zahodiť neuložené zmeny receptu?',en:'Discard unsaved recipe changes?',
    cs:'Zahodit neuložené změny receptu?',fr:'Abandonner les modifications non enregistrées de la recette ?',
    de:'Ungespeicherte Änderungen am Rezept verwerfen?',pl:'Odrzucić niezapisane zmiany w przepisie?',
    es:'¿Descartar los cambios sin guardar de la receta?'
    }[lang];
    const snapshot = recipeFormState();
    showConfirmModal(question,'discard',decisionLabel('discard'),()=>{
      if (snapshot !== recipeFormState()) return;
      clearFormDraft();
      onDiscard();
    });
    return false;
  }
  clearFormDraft();
  return true;
}
function clearFormDraft() {
  recipeFormBaseline = null;
  releaseFormDraft();
  activeDraftRevision = null;
  activeDraftKey = null;
  window.removeEventListener('beforeunload', warnRecipeExit);
  return true;
}
function warnRecipeExit(event) {
  if (!recipeFormDirty()) return;
  event.preventDefault();
  event.returnValue = true;
}

let activeDraftKey = null, activeDraftRevision = null;
function releaseFormDraft() {
  // A second tab may have continued the same draft while the first was saving.
  if (activeDraftKey && activeDraftRevision && readLocalState(activeDraftKey)?.revision === activeDraftRevision) {
    writeLocalState(activeDraftKey,null);
  }
}
function saveFormDraft() {
  if (!activeDraftKey || !document.querySelector('#form-modal.active')) return;
  const inputs = document.querySelectorAll('#form-modal input:not([type=file]), #form-modal select, #form-modal textarea');
  const fields = Object.fromEntries([...inputs].map(input => [input.id,input.value]));
  const preview = document.getElementById('r-image-preview');
  const photo = preview.style.display !== 'none' && preview.src.startsWith('data:image/') ? preview.src : '';
  if (!recipeFormDirty()) return releaseFormDraft();
  const revision = Date.now()+'-'+Math.random();
  const draft = {fields, source:importedRecipeSource, photo, revision};
  if (writeLocalState(activeDraftKey,draft)) activeDraftRevision = revision;
  else {
    if (photo && writeLocalState(activeDraftKey, {...draft, photo:''})) activeDraftRevision = revision;
    showToast(continuityText('full'), 'warning');
  }
}
function restoreFormDraft(recipe, importing) {
  activeDraftRevision = null;
  activeDraftKey = 'recipeDraft:' + JSON.stringify([familyCode, recipe?.id ?? (importing ? 'import' : 'new'), recipe ? lang : '']);
  if (importing) return;
  const importKey = 'recipeDraft:' + JSON.stringify([familyCode,'import','']);
  const key = !recipe && !readLocalState(activeDraftKey) && readLocalState(importKey) ? importKey : activeDraftKey;
  const draft = readLocalState(key);
  if (!draft?.fields) return;
  const scope = storeNs;
  showConfirmModal(continuityText('draft') + '\n' + draft.fields['r-name'],'info',decisionLabel('restore'),()=>{
    if (storeNs === scope && document.querySelector('#form-modal.active')) applyFormDraft(key,draft);
  });
}
function applyFormDraft(key,draft) {
  activeDraftKey = key;
  activeDraftRevision = draft.revision || null;
  for (const field of document.querySelectorAll('#form-modal input:not([type=file]), #form-modal select, #form-modal textarea')) {
    if (typeof draft.fields[field.id] === 'string') field.value = draft.fields[field.id];
  }
  importedRecipeSource = draft.source || null;
  if (draft.photo?.startsWith('data:image/')) {
    const preview = document.getElementById('r-image-preview');
    preview.src = draft.photo;
    preview.style.display = 'block';
  } else document.getElementById('r-image').dispatchEvent(new Event('input'));
  if (!draft.revision) saveFormDraft();
}
function openFormModal(recipe, importing = false) {
  importedRecipeSource = null;
  editingId = recipe ? recipe.id : null;
  editingOriginal = recipe ? structuredClone(recipe) : null;
  clearValidationErrors();
  applyLang();
  setTextSafe('form-title', recipe ? t('formEdit') : t('formTitle'));
  setTextSafe('form-submit-btn', recipe ? t('save') : t('btnAdd'));
  setValueSafe('r-name', formRecipeValue(recipe, 'name'));
  setValueSafe('r-nameEn', recipe && recipe.nameEn ? recipe.nameEn : '');
  setValueSafe('r-category', (recipe && canonicalRecipeCategory(recipe.category)) || 'Hlavné jedlá');
  setValueSafe('r-difficulty', recipe ? (recipe.difficulty || 1) : 1);
  setValueSafe('r-time', recipe ? recipe.time : '');
  setValueSafe('r-image', recipe && recipe.image && !recipe.imageData ? recipe.image : '');
  setValueSafe('r-ingredients', formRecipeValue(recipe, 'ingredients'));
  setValueSafe('r-steps', formRecipeValue(recipe, 'steps'));
  setValueSafe('r-tags', formRecipeValue(recipe, 'tags'));
  localizedFormSnapshot = recipe && Object.hasOwn(strictRecipeLocaleCopy, lang) ? {
    id: recipe.id,
    inputs:Object.fromEntries(Object.entries(formRecipeFields).map(([field,[input]]) =>
      [field, document.getElementById(input).value]))
  } : null;
  setValueSafe('r-kcal', recipe && recipe.nutrition ? recipe.nutrition.kcal || '' : '');
  setValueSafe('r-protein', recipe && recipe.nutrition ? recipe.nutrition.protein || '' : '');
  setValueSafe('r-fat', recipe && recipe.nutrition ? recipe.nutrition.fat || '' : '');
  setValueSafe('r-carbs', recipe && recipe.nutrition ? recipe.nutrition.carbs || '' : '');
  setValueSafe('r-portions', recipe && recipe.portions ? recipe.portions : (appSettings.mealPlanner.defaultServings || 4));
  setHtmlSafe('nutrition-status', '');
  setTextSafe('nutrition-portion-info', '');
  const imagePreview = document.getElementById('r-image-preview');
  if (imagePreview) imagePreview.style.display = 'none';
  if (recipe && recipe.imageData) {
    if (imagePreview) {
      imagePreview.src = recipe.imageData;
      imagePreview.style.display = 'block';
    }
  }
  document.getElementById('r-image-file').value = '';
  document.querySelectorAll('#form-modal details').forEach(section => section.open = false);
  recipeFormBaseline = recipeFormState();
  window.addEventListener('beforeunload', warnRecipeExit);
  openModal('form-modal');
  restoreFormDraft(recipe, importing);
  document.querySelector('#form-modal .modal').scrollTop = 0;
}

document.getElementById('form-modal').addEventListener('input',saveFormDraft);
window.addEventListener('pagehide',saveFormDraft);
document.getElementById('r-image-file').addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    if (document.getElementById('r-image-file').files[0] !== file) return;
    const preview = document.getElementById('r-image-preview');
    preview.src = ev.target.result;
    preview.style.display = 'block';
    document.getElementById('r-image').value = '';
    saveFormDraft();
  };
  reader.readAsDataURL(file);
});

function saveRecipe() {
  const name = document.getElementById('r-name').value.trim();
  const nameEn = document.getElementById('r-nameEn').value.trim() || '';
  const category = document.getElementById('r-category').value;
  const time = parseInt(document.getElementById('r-time').value) || 0;
  const image = document.getElementById('r-image').value.trim();
  const imageData = document.getElementById('r-image-preview').src && document.getElementById('r-image-preview').style.display !== 'none'
    ? (document.getElementById('r-image-preview').src.startsWith('data:') ? document.getElementById('r-image-preview').src : '') : '';
  const ingredients = document.getElementById('r-ingredients').value.split('\n').map(s => s.trim()).filter(Boolean);
  const steps = document.getElementById('r-steps').value.split('\n').map(s => s.trim()).filter(Boolean);
  const tags = document.getElementById('r-tags').value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const difficulty = parseInt(document.getElementById('r-difficulty').value) || 1;
  const kcal = parseFloat(document.getElementById('r-kcal').value) || 0;
  const protein = parseFloat(document.getElementById('r-protein').value) || 0;
  const fat = parseFloat(document.getElementById('r-fat').value) || 0;
  const carbs = parseFloat(document.getElementById('r-carbs').value) || 0;
  const portionInput = document.getElementById('r-portions');
  const portions = Number(portionInput.value);
  if (!Number.isInteger(portions) || portions < 1 || portions > 50) {
    portionInput.focus();
    showToast(t('Zadaj pôvodný počet porcií od 1 do 50.', 'Enter the original serving count from 1 to 50.'), 'warning');
    return;
  }
  // Auto-detect season from ingredients
  var autoSeason = autoSeasonTag(ingredients, name);
  autoSeason.tags.forEach(function(t) { if (tags.indexOf(t) < 0) tags.push(t); });
  // Show a small indicator on save
  if (autoSeason.tags.length) {
    document.getElementById('season-status').textContent = (t('Detekovaná sezóna: ', 'Detected season: ')) + autoSeason.tags.map(function(t) { return {jar:'🌸',leto:'🌞',jesen:'🍂',zima:'❄️'}[t]||t; }).join(' ');
  }
  // Clear previous validation errors before checking
  clearValidationErrors();
  if (!name) {
    var nameEl = document.getElementById('r-name');
    nameEl.classList.add('input-error');
    nameEl.placeholder = t('Názov receptu je povinný', 'Recipe name is required');
    nameEl.focus();
    return showToast(lang === 'es' ? 'Introduce un nombre para la receta.' : lang === 'de' ? 'Gib einen Rezeptnamen ein.' : lang === 'pl' ? 'Wpisz nazwę przepisu.' : lang === 'cs' ? 'Zadej název receptu.' : t('formName')+(t(' je povinný.', ' is required.')),'error');
  }
  if (!ingredients.length) {
    var ingEl = document.getElementById('r-ingredients');
    ingEl.classList.add('input-error');
    ingEl.placeholder = t('Suroviny sú povinné', 'Ingredients are required');
    ingEl.focus();
    return showToast(lang === 'es' ? 'Añade al menos un ingrediente.' : lang === 'de' ? 'Füge mindestens eine Zutat hinzu.' : lang === 'pl' ? 'Dodaj co najmniej jeden składnik.' : lang === 'cs' ? 'Zadej alespoň jednu surovinu.' : t('formIngredients')+(t(' sú povinné.', ' are required.')),'error');
  }
  const nutrition = {kcal,protein,fat,carbs};
  const previous = editingId ? editingOriginal : null;
  const fields = previous ? preserveUnchangedRecipeFields(previous,{name, ingredients, steps, tags},localizedFormSnapshot)
    : {name, ingredients, steps, tags};
  const item = {...(previous || {rating:0, notes:'', notesEn:'', favorite:false}),
    ...fields, nameEn, category, time, image, imageData, nutrition, difficulty, portions,
    allergens:previous?.allergens || [], ...(importedRecipeSource ? {source:importedRecipeSource} : {})};
  const persist = async (copy = false) => {
    const submit = document.getElementById('form-submit-btn');
    if (submit.disabled) return;
    submit.disabled = true;
    const before = copy ? null : previous;
    const after = {...item, id:before?.id ?? Date.now()*1000+Math.floor(Math.random()*1000)};
    const conflict = () => showConfirmModal(continuityText('conflict'),'info',continuityText('copy'),()=>persist(true));
    try {
      if (!await commitRecipes([{before,after}], conflict)) return;
      editingId = editingOriginal = null;
      recipeFormBaseline = null;
      closeModal('form-modal');
      render();
    } finally { submit.disabled = false; }
  };
  const check = sanitizeNutrition(nutrition, portions);
  if (check.hasWarnings) {
    showConfirmModal(t('Nutričné hodnoty na porciu vyzerajú vysoké. Uložiť aj tak?', 'Per-serving nutrition looks high. Save anyway?'),
      '⚠️', t('Uložiť', 'Save'), persist);
    return;
  }
  return persist();
}



// ======================== PREPOČET PORCIÍ ========================
function scaleAmount(text, factor, language = lang) {
  if (factor === 1) return text;
  if (/^\s*[1-9]\d{0,2}[.,]\d{3}(?!\d)/.test(text)) return text;
  text = text.replace(/^\s*\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?=\s*(?:kg|g|ml|mg|l|oz|lb)(?!\p{L}))/iu,
    value=>value.replace(/\s/g,''));
  text = text.replace(/^(\s*)[.,](?=\d)/, '$10.');
  // A second value in parentheses is a source equivalent, not another serving.
  if (text.includes('(') && typeof measurePattern !== 'undefined') {
    const [main, equivalent] = text.matchAll(measurePattern);
    if (equivalent && main.index === 0 && /^\s*\(\s*$/.test(text.slice(main[0].length,equivalent.index)) &&
        /^\s*\)/.test(text.slice(equivalent.index + equivalent[0].length))) {
      return scaleAmount(main[0],factor,language) + text.slice(main[0].length,equivalent.index) +
        scaleAmount(equivalent[0],factor,language) + text.slice(equivalent.index + equivalent[0].length);
    }
  }
  const first = readIngredientAmount(text);
  if (!first) return text;
  const rest = text.slice(first.length);
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 8, useGrouping: false });
  const range = rest.match(/^\s*(?:[-–—]|až|to\b|bis\b|à|a\b|do\b)\s*/i);
  const last = range ? readIngredientAmount(rest.slice(range[0].length)) : null;
  const scaled = format.format(first.value * factor);
  if (last) {
    const ending = rest.slice(range[0].length + last.length);
    return scaled + '–' + format.format(last.value * factor) + (/^\p{L}/u.test(ending) ? ' ' : '') + ending;
  }
  return scaled + (/^\p{L}/u.test(rest) ? ' ' : '') + rest;
}

function scaleIngredients(ingredients, oldPortions, newPortions, language = lang) {
  return (ingredients || []).map(ingredient => scaleAmount(ingredient, newPortions / oldPortions, language));
}

function recipeServingCount(recipe) {
  const servings = Number(recipe.portions);
  return Number.isInteger(servings) && servings > 0 ? servings : 4;
}

// Keep recipe text intact. Only short names have room for a second, italic line.
function dishHeading(value) {
  const title = String(value || '').trim();
  const space = title.indexOf(' ');
  return space > 0 && title.length <= 27
    ? esc(title.slice(0, space)) + ' <i>' + esc(title.slice(space + 1)) + '</i>'
    : esc(title);
}

function dishTime(minutes) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>${recipeDurationLabel(minutes)}`;
}

function portionLabel(count) {
  const forms = {
    sk:['porcia', 'porcie'], cs:['porce', 'porce'], en:['portion'], fr:['portion'], es:['porción'],
    de:['Portion'], pl:['porcja', 'porcje']
  }[lang];
  const plural = new Intl.PluralRules(lang).select(count);
  if (plural === 'one' && forms) return forms[0];
  if (plural === 'few' && forms?.[1]) return forms[1];
  return t('portionUnit');
}

// Keep unstructured, fractional and user-defined measures as one line unless
// both the amount and its unit can be separated without guessing.
function friendlyQuantity(line, scaled = false) {
  if (typeof displayRecipeMeasures === 'function') line = displayRecipeMeasures(line,undefined,undefined,scaled);
  if (scaled) {
    line = line.replace(/^(\d+(?:[.,]\d+)?)(?:–(\d+(?:[.,]\d+)?))?(?=\s|$)/, (raw,a,b) => {
      const measured = /^\s*(?:mg|kg|g|ml|dl|cl|l|oz|lb|cm|inches?)(?!\p{L})/iu.test(line.slice(raw.length));
      const format = part => {
        const value = Number(part.replace(',','.'));
        const whole = Math.floor(value), fraction = value - whole;
        if (!measured) {
          const mark = [[1/3,'⅓'],[2/3,'⅔'],[.25,'¼'],[.5,'½'],[.75,'¾']].find(([q])=>Math.abs(fraction-q)<1e-6);
          if (mark) return (whole||'')+mark[1];
        }
        const digits = value >= 100 ? 0 : value >= 10 ? 1 : value >= 1 ? 2 : 4;
        const rounded = value.toLocaleString(lang,{maximumFractionDigits:digits,useGrouping:false});
        return rounded==='0' && value ? part : rounded;
      };
      if (!b) return format(a);
      const lower = format(a), upper = format(b);
      return lower === upper && a !== b ? raw : lower+'–'+upper;
    });
  }
  return line.replace(/^(\d+)[.,](25|5|75)(?=\s+(?!(?:g|kg|mg|ml|cl|dl|l|oz|lb|to|až|bis|à|a|do)\s)\p{L})/iu, (_, whole, fraction) =>
    (whole === '0' ? '' : whole) + ({25:'¼',5:'½',75:'¾'})[fraction]);
}
function ingredientLine(line, scaled = false) {
  line = friendlyQuantity(line,scaled);
  const match = line.match(/^(\d+(?:[.,]\d+)?(?:–\d+(?:[.,]\d+)?)?\s*(?:g|kg|mg|ml|dl|l|oz|lb|cups?|tsp|tbsp|ks|PL|ČL|lyžic[ae]|lyžíc|strúčik(?:y|ov)?))\s+(.+)$/iu);
  return match ? `<b>${esc(match[1].replace(/(\d)(?=\p{L})/u, '$1 '))}</b> ${esc(match[2])}` : esc(line);
}

function renderShoppingIngredientChoices(ingredients) {
  return scaleIngredients(ingredients, basePortion, currentPortion).map((line, index) =>
    `<li><label><input type="checkbox" value="${index}" ${isPlainWater(ingredients[index]) ? '' : 'checked'}> <span>${ingredientLine(line,line !== ingredients[index])}</span></label></li>`
  ).join('');
}

function changePortions(delta) {
  const recipe = getCurrentRecipe();
  if (!recipe) return;
  currentPortion = Math.max(1, Math.min(50, currentPortion + delta));
  document.getElementById('portion-display').textContent = currentPortion;
  document.getElementById('portion-label').textContent = portionLabel(currentPortion);
  const ingredients = usesRecipeCatalog(lang) ? localizedRecipeField(recipe, 'ingredients') : lang === 'en' && recipe.ingredientsEn ? recipe.ingredientsEn : recipe.ingredients;
  const labels = document.querySelectorAll('#ingredient-list label span');
  scaleIngredients(ingredients, basePortion, currentPortion).forEach((line, index) => {
    labels[index].innerHTML = ingredientLine(line,line !== ingredients[index]);
  });
  const hint = document.getElementById('adjusted-quantity-hint');
  if (hint) hint.hidden = currentPortion === basePortion;
  rememberPlannedSelection();
  updateRecipeNutrition(recipe);
}

function updateRecipeNutrition(recipe) {
  const grid = document.getElementById('detail-nutrition-grid');
  if (!grid) return;
  const total = Boolean(window._showTotalNutri);
  const multiplier = total ? currentPortion : 1;
  const nutrients = { kcal: 'kcal', protein: 'g', fat: 'g', carbs: 'g' };
  grid.innerHTML = Object.entries(nutrients).map(([key, unit]) => {
    const value = Number(recipe.nutrition?.[key]);
    return `<div class="nutrition-item"><div class="val">${value > 0 ? esc(String(Math.round(value * multiplier * 10) / 10)) + ' ' + unit : '—'}</div><div class="lbl">${t(key)}</div></div>`;
  }).join('');
  document.getElementById('detail-nutrition-label').textContent = total
    ? t('Spolu za vybrané porcie', 'Total for selected servings') + ' (' + currentPortion + ')'
    : t('Na jednu porciu', 'Per serving');
  document.querySelectorAll('[data-nutrition-total]').forEach(button => {
    button.setAttribute('aria-pressed', String((button.dataset.nutritionTotal === 'true') === total));
  });
}

function showRecipeNutritionTotal(total) {
  window._showTotalNutri = total;
  const recipe = getCurrentRecipe();
  if (recipe) updateRecipeNutrition(recipe);
}

function getCurrentRecipe() {
  const el = document.getElementById('recipe-detail');
  if (!el || !el.dataset.rid) return null;
  return recipes.find(r => r.id === parseInt(el.dataset.rid));
}

function openRecipePlanPicker(recipeId, dinnerIdea = false) {
  const dialog = document.createElement('dialog');
  dialog.className = 'entry-sheet meal-slot-dialog';
  dialog.setAttribute('aria-labelledby', 'recipe-plan-title');
  const today = (new Date().getDay() + 6) % DAYS.length;
  const dayNames = lang === 'es' ? DAYS_ES : lang === 'de' ? DAYS_DE : lang === 'pl' ? DAYS_PL : lang === 'cs' ? DAYS_CS : lang === 'fr' ? DAYS_FR : lang === 'en' ? DAYS_EN : DAYS_SK;
  dialog.innerHTML = `<form>
    <div class="sheet-header"><h2 id="recipe-plan-title">${t('Pridať do plánu', 'Add to plan')}</h2>
      <button type="button" class="sheet-close" aria-label="${t('Zavrieť','Close')}">✕</button></div>
    <div class="meal-slot-buttons">
      <p>${planType === 'kids' ? t('Plán pre deti', 'Kids’ plan') : t('Plán pre dospelých', 'Adults’ plan')} · ${t('Tento týždeň', 'This week')}</p>
      <label>${t('Deň', 'Day')} <select name="day">${DAYS.map((day, index) => `<option value="${day}" ${index === today ? 'selected' : ''}>${esc(dayNames[index])}</option>`).join('')}</select></label>
      <label>${t('Jedlo', 'Meal')} <select name="meal">${MEALS.map(meal => `<option value="${meal.id}">${esc(mealLabel(meal.id))}</option>`).join('')}</select></label>
      <button type="submit" class="btn btn-primary">${t('Pridať do plánu', 'Add to plan')}</button>
    </div>
  </form>`;
  if (dinnerIdea) dialog.querySelector('select[name=meal]').value = 'večera';
  dialog.querySelector('.sheet-close').onclick = () => dialog.close();
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const day = form.get('day'), slot = form.get('meal');
    const week = getWeekKey(plannerWeekStart(0));
    const entry = getWeekPlan(week)[day]?.[slot];
    dialog.close();
    const add = () => selectRecipe(day, slot, recipeId, week, dinnerIdea ? 'detail' : null);
    if (entry) showConfirmModal(t('Vymeniť jedlo v tomto políčku?', 'Replace the meal in this slot?'), '🍽️', t('Vymeniť','Replace'), add);
    else add();
  };
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.appendChild(dialog);
  dialog.showModal();
}

function emptyStateHTML(opts) {
  opts = opts || {};
  const actions = (opts.actions || []).map(a => `<button class="btn ${a.cls || 'btn-secondary'}" onclick="${a.onClick || ''}">${a.label || ''}</button>`).join('');
  return `<div class="empty-state-v2 action-empty">
    <div class="empty-orb">${opts.icon || '✨'}</div>
    <div class="empty-title">${esc(opts.title || (t('Zatiaľ tu nič nie je', 'Nothing here yet')))}</div>
    <div class="empty-desc">${esc(opts.desc || (t('Začni pridaním prvej položky.', 'Start by adding the first item.')))}</div>
    ${actions ? `<div class="empty-actions">${actions}</div>` : ''}
  </div>`;
}

function clearRecipeFilters() {
  const searchEl = document.getElementById('search');
  const catEl = document.getElementById('filter-category');
  const favEl = document.getElementById('filter-fav');
  if (searchEl) searchEl.value = '';
  if (catEl) catEl.value = '';
  if (favEl) favEl.checked = false;
  const clearEl = document.getElementById('search-clear');
  if (clearEl) clearEl.style.display = 'none';
  ingredientSearchSelected.clear();
  render();
}

const failedDetailPhotos = new Map();

function markDetailPhotoFailed(img) {
  if (!img.isConnected) return;
  const id = Number(img.dataset.recipeId);
  failedDetailPhotos.set(id, img.dataset.recipeImage);
  document.getElementById('recipe-image-credit')?.replaceChildren();
  const retry = document.getElementById('recipe-retry-photo');
  if (retry && retry.dataset.recipeId === String(id)) retry.hidden = false;
  img.remove();
}

// Local UI state, isolated from family sync. Never change the recipe yield.
function continuityText(key) {
  const copy = {
    move:['Presunúť na iný deň','Move to another day','Přesunout na jiný den','Déplacer à un autre jour','Auf einen anderen Tag verschieben','Przenieś na inny dzień','Mover a otro día'],
    resume:['Pokračovať od kroku','Resume from step','Pokračovat od kroku','Reprendre à l’étape','Fortsetzen ab Schritt','Kontynuować od kroku','Continuar desde el paso'],
    draft:['Obnoviť rozpísaný recept?','Restore recipe draft?','Obnovit rozepsaný recept?','Restaurer le brouillon de recette ?','Rezeptentwurf wiederherstellen?','Przywrócić szkic przepisu?','¿Recuperar el borrador de la receta?'],
    writeError:['Recept sa neuložil. Skontroluj voľné miesto a skús to znova.','Recipe not saved. Check free space and retry.','Recept se neuložil. Zkontroluj volné místo a zkus to znovu.','Recette non enregistrée. Vérifiez l’espace disponible et réessayez.','Rezept nicht gespeichert. Prüfe den Speicherplatz und versuche es erneut.','Nie zapisano przepisu. Sprawdź wolne miejsce i spróbuj ponownie.','No se guardó la receta. Revisa el espacio disponible e inténtalo de nuevo.'],
    changed:['Recept sa medzitým zmenil. Znova ho načítaj.','Recipe changed. Reload it.','Recept se mezitím změnil. Načti ho znovu.','Recette modifiée. Rechargez-la.','Rezept geändert. Bitte neu laden.','Przepis się zmienił. Wczytaj go ponownie.','La receta cambió. Vuelve a cargarla.'],
    conflict:['Recept sa medzitým zmenil. Uložiť tvoje zmeny ako kópiu?','Recipe changed. Save your changes as a copy?','Recept se změnil. Uložit změny jako kopii?','Recette modifiée. Enregistrer vos modifications dans une copie ?','Rezept geändert. Deine Änderungen als Kopie speichern?','Przepis się zmienił. Zapisać zmiany jako kopię?','La receta cambió. ¿Guardar tus cambios en una copia?'],
    copy:['Uložiť kópiu','Save copy','Uložit kopii','Créer une copie','Kopie speichern','Zapisz kopię','Guardar copia'],
    timer:['Nahradiť bežiaci časovač?','Replace the running timer?','Nahradit běžící časovač?','Remplacer le minuteur en cours ?','Laufenden Timer ersetzen?','Zastąpić aktywny minutnik?','¿Reemplazar el temporizador activo?'],
    popup:['Povoľ otvorenie okna tlače.','Allow the print window to open.','Povol otevření okna tisku.','Autorisez la fenêtre d’impression.','Erlaube das Druckfenster.','Zezwól na otwarcie okna drukowania.','Permite abrir la ventana de impresión.'],
    quantities:['Pri zmene porcií sa riaď množstvami v zozname surovín.','For adjusted servings, use the amounts in the ingredient list.','Při změně porcí se řiď množstvím v seznamu surovin.','Si vous changez le nombre de portions, suivez les quantités de la liste des ingrédients.','Bei geänderter Portionszahl gelten die Mengen in der Zutatenliste.','Po zmianie liczby porcji użyj ilości z listy składników.','Si cambias las porciones, usa las cantidades de la lista de ingredientes.'],
    full:['Koncept sa nepodarilo uložiť.','Could not save draft.','Koncept se nepodařilo uložit.','Échec de l’enregistrement du brouillon.','Entwurf konnte nicht gespeichert werden.','Nie udało się zapisać szkicu.','No se pudo guardar el borrador.'],
    replace:['Aktualizovať nákup? Odstránia sa tieto pôvodné položky.','Update shopping list? These old items will be removed.','Aktualizovat nákup? Tyto původní položky se odstraní.','Mettre à jour la liste ? Ces anciens articles seront supprimés.','Einkaufsliste aktualisieren? Diese bisherigen Artikel werden entfernt.','Zaktualizować zakupy? Te poprzednie pozycje zostaną usunięte.','¿Actualizar la compra? Se eliminarán estos artículos anteriores.'],
    review:['V nákupe sú suroviny pôvodného jedla. Vybrať nové namiesto nich?','The old ingredients are on your list. Choose replacements?','V nákupu jsou původní suroviny. Vybrat místo nich nové?','Les anciens ingrédients sont sur la liste. Choisir les nouveaux ?','Die bisherigen Zutaten stehen auf der Einkaufsliste. Neue auswählen?','Na liście są składniki poprzedniego dania. Wybrać nowe?','Los ingredientes anteriores están en la lista. ¿Elegir otros?']
  };
  return copy[key][['sk','en','cs','fr','de','pl','es'].indexOf(lang)] || copy[key][1];
}
function readLocalState(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function writeLocalState(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
}
function selectionKey(meal, recipe) {
  return JSON.stringify([storeNs, familyCode, meal, recipe.id, recipeServingCount(recipe), recipe.ingredients]);
}
function selectionStorageKey(key) {
  const [,family,meal] = JSON.parse(key);
  return 'mealChoice:' + JSON.stringify([family,meal]);
}
function savedChoice(key) {
  const saved = readLocalState(selectionStorageKey(key));
  const choice = plannedSelections.get(key) || (saved?.key === key ? saved : null);
  if (Array.isArray(choice?.checked) && Number.isInteger(choice.portions) && choice.portions >= 1 && choice.portions <= 50) return choice;
}
function saveChoice(key, choice) {
  if (writeLocalState(selectionStorageKey(key), choice && {...choice,key}) || !choice) plannedSelections.delete(key);
  else plannedSelections.set(key,choice);
}

const plannedSelections = new Map();
let activeSelectionKey = null;
function rememberPlannedSelection() {
  if (!activeSelectionKey) return;
  const checked = Array.from(document.querySelectorAll('#ingredient-list input:checked'), el => Number(el.value));
  saveChoice(activeSelectionKey, {portions: currentPortion, checked});
  if (plannedSelections.size > 200) plannedSelections.delete(plannedSelections.keys().next().value);
}
document.getElementById('recipe-detail').addEventListener('change', event => {
  if (event.target.matches('#ingredient-list input')) rememberPlannedSelection();
});

function viewRecipe(id, restoringHistory = false, plannedMeal = null, dinnerIdea = false) {
  const pageScrollY = window.scrollY || window.pageYOffset || 0;
  const detailWasOpen = !!document.querySelector('#detail-modal.active');
  const sameRecipeOpen = detailWasOpen && viewingId === id;
  if ((restoringHistory || sameRecipeOpen) && history.state?.id === id && history.state.dinnerIdea) dinnerIdea = true;
  viewingId = id;
  const r = recipes.find(rec => rec.id === id);
  if (!r || !recipeLocaleReady(r)) return;
  if (!sameRecipeOpen || plannedMeal) shoppingMeal = plannedMeal;
  basePortion = recipeServingCount(r);
  const key = shoppingMeal ? selectionKey(shoppingMeal, r) : null;
  const selection = key && savedChoice(key);
  if (!sameRecipeOpen || key !== activeSelectionKey) {
    currentPortion = selection?.portions ?? basePortion;
    window._showTotalNutri = false;
  }
  activeSelectionKey = key;
  const name = usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
  const ingr = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'ingredients') : lang === 'en' && r.ingredientsEn ? r.ingredientsEn : r.ingredients) || [];
  const stps = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'steps') : lang === 'en' && r.stepsEn ? r.stepsEn : r.steps) || [];
  const tgs = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'tags') : lang === 'en' && r.tagsEn ? r.tagsEn : r.tags) || [];
  const n = r.nutrition;
  const el = document.getElementById('recipe-detail'); el.dataset.rid = id;
  const sanCat = esc(catLabel(r.category));
  const image = getRecipeImageSource(r);
  el.innerHTML = `
    <div class="recipe-detail-shell">
    <div class="dish-cover">
      <button type="button" class="dish-favorite" data-fav-id="${id}" aria-pressed="${!!r.favorite}" aria-label="${escAttr(t('navFavs') + ': ' + name)}" onclick="toggleFav(${id})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg></button>
      <h2 class="dish-name">${dishHeading(name)}</h2>
      <div id="detail-img-wrap" class="detail-img recipe-detail-hero">
      ${image ? `<img src="${escAttr(image)}" alt="" decoding="async" data-recipe-id="${id}" data-recipe-image="${escAttr(image)}" onerror="markDetailPhotoFailed(this)" onload="this.classList.add('loaded');failedDetailPhotos.delete(Number(this.dataset.recipeId))">` : ''}
    </div>
    </div>
    <div id="recipe-image-credit" class="recipe-image-credit">${renderRecipeImageCredit(r, image)}</div>
    ${parseRecipeSourceUrl(r.source) && !r.imageData ? `<button type="button" id="recipe-retry-photo" data-recipe-id="${id}" class="btn btn-secondary" ${image ? 'hidden' : ''} onclick="fillMissingRecipePhoto(${id}, this)">${recipeImportCopy('photo')}</button>` : ''}
    <div class="recipe-detail-head">
      <span class="dish-time">${dishTime(r.time)}</span>
      <div class="recipe-detail-controls">
        <span class="portion-stepper">
          <button onclick="changePortions(-1)" aria-label="${escAttr(t('Menej porcií', 'Less portions'))}">−</button>
          <strong id="portion-display">${currentPortion}</strong>
          <small id="portion-label">${portionLabel(currentPortion)}</small>
          <button onclick="changePortions(1)" aria-label="${escAttr(t('Viac porcií', 'More portions'))}">+</button>
        </span>
      </div>
    </div>
    <div class="recipe-detail-columns">
      <div class="detail-section"><h3>${t('Suroviny', 'Ingredients')}</h3>
        ${ingr.length ? `<p id="ingredient-choice-hint">${t('Odškrtni suroviny, ktoré máš doma.', 'Uncheck ingredients you already have.')}</p>` : ''}
        <ul id="ingredient-list" aria-describedby="ingredient-choice-hint">${renderShoppingIngredientChoices(ingr)}</ul>
        <div class="recipe-detail-primary">
          ${ingr.length ? `<button type="button" class="btn btn-secondary dish-cart" onclick="confirmShoppingIngredientChoices()" aria-label="${escAttr(t('Pridať suroviny do nákupu', 'Add ingredients to shopping list'))}" title="${escAttr(t('Pridať suroviny do nákupu', 'Add ingredients to shopping list'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18" /><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25" /><circle cx="18" cy="20" r="2" /><circle cx="8" cy="20" r="2" /></svg></button>` : ''}
          ${stps.length ? `<button type="button" class="btn btn-primary dish-start" onclick="openCookingMode()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 11v5" /><path d="M14 11v5" /><path d="M6 12.65c0-.457-.316-.844-.727-1.041A4 4 0 0 1 7.52 4.034a1.53 1.53 0 0 0 1.367-.547 4 4 0 0 1 6.225 0 1.53 1.53 0 0 0 1.367.547 4 4 0 0 1 2.248 7.575c-.411.197-.727.584-.727 1.04V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" /><path d="M6 16h12" /></svg><span>${t('Začať variť', 'Start cooking')}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg></button>` : ''}
        </div>
        <div id="dish-shop-status" role="status" aria-live="polite"></div>
        <button type="button" class="btn btn-secondary dish-plan" onclick="openRecipePlanPicker(${id}, ${dinnerIdea})">${t('Pridať do plánu', 'Add to plan')}</button>
      </div>
    <div class="detail-meta recipe-detail-meta">
      <span>${sanCat}</span>
      <span>${'●'.repeat(r.difficulty||1)}${Math.max(0,3-(r.difficulty||1)) > 0 ? '○'.repeat(Math.max(0,3-(r.difficulty||1))) : ''}</span>
      ${tgs.length ? `<span>${todayIcon('tag')} ${tgs.slice(0, 3).map(esc).join(', ')}</span>` : ''}
      ${(r.allergens||[]).length ? `<span>${todayIcon('warning')} ${r.allergens.map(esc).join(', ')}</span>` : ''}
    </div>

      <div class="detail-section recipe-steps"><h3>${t('Postup', 'Steps')}</h3>${stepAmountNote(stps) ? '<p id="adjusted-quantity-hint"'+(currentPortion===basePortion?' hidden':'')+'>'+esc(stepAmountNote(stps))+'</p>' : ''}<ol>${stps.map(step => `<li>${esc(displayRecipeMeasures(step))}</li>`).join('')}</ol></div>
    </div>
    <div class="detail-section">
      <div class="dish-rating">
        <h3 id="dish-rating-label">${lang === 'es' ? 'Valoración' : lang === 'de' ? 'Bewertung' : lang === 'pl' ? 'Ocena' : lang === 'cs' ? 'Hodnocení' : lang === 'fr' ? 'Évaluation' : lang === 'en' ? 'Rating' : 'Hodnotenie'}</h3>
        <div class="star-rating" role="group" aria-labelledby="dish-rating-label">${[1,2,3,4,5].map(i => `<button type="button" class="star ${i<=Math.round(r.rating)?'active':''}" aria-label="${i} / 5" aria-pressed="${i===Math.round(r.rating)}" onclick="setRating(${id},${i})">★</button>`).join('')}</div>
      </div>
    </div>
    ${appSettings.mealPlanner.showNutrition ? `<div class="detail-section">
      <h3>${t('recipeNutri')}</h3>
      ${n && Object.values(n).some(value => Number(value) > 0) ? `<div class="detail-nutrition-switch">
        <button type="button" class="btn btn-secondary" data-nutrition-total="false" onclick="showRecipeNutritionTotal(false)">${t('Na porciu', 'Per serving')}</button>
        <button type="button" class="btn btn-secondary" data-nutrition-total="true" onclick="showRecipeNutritionTotal(true)">${t('Spolu', 'Total')}</button>
      </div>
      <p id="detail-nutrition-label"></p>
      <div class="nutrition-grid" id="detail-nutrition-grid"></div>` : `<p>${t('Nutričné hodnoty nie sú k dispozícii.', 'Nutrition values are unavailable.')}</p>`}
    </div>` : ''}
    <div class="detail-section"><h3><label for="recipe-notes">${t('Poznámky', 'Notes')}</label></h3>
      <textarea id="recipe-notes" style="width:100%;padding:.45rem;border:1px solid var(--border);border-radius:6px;min-height:45px;font-family:inherit;font-size:.82rem;background:var(--input-bg);color:var(--text);" onchange="saveNotes(${id},this.value)">${esc((usesRecipeCatalog(lang)?localizedRecipeField(r, 'notes'):lang==='en'&&r.notesEn?r.notesEn:r.notes)||'')}</textarea></div>
    </div>
  `;
  if (selection) document.querySelectorAll('#ingredient-list input').forEach(input => {
    input.checked = selection.checked.includes(Number(input.value));
  });
  updateRecipeNutrition(r);
  const state = {modal:'detail', id, dinnerIdea, meal:shoppingMeal, fromTab: detailWasOpen || restoringHistory ? history.state?.fromTab : location.hash.startsWith('#tab-')};
  if (detailWasOpen || restoringHistory) history.replaceState(state, '', '#recipe-' + id);
  else history.pushState(state, '', '#recipe-' + id);
  openModal('detail-modal');
  const detailModal = document.querySelector('#detail-modal .modal');
  if (detailModal) detailModal.scrollTop = 0;
  // Add swipe-to-close gesture on detail modal
  setupDetailSwipeClose();
  requestAnimationFrame(function() {
    try { window.scrollTo(0, pageScrollY); } catch(e) {}
  });

}

// ======================== SHARE ========================

async function setRating(id, val) {
  const r = recipes.find(rec => rec.id === id);
  if (!r) return;
  const rating = r.rating === val ? 0 : val;
  if (!await commitRecipes([{before:r, after:{...r,rating}}])) return;
  document.querySelectorAll('#recipe-detail .star').forEach((star, index) => {
    star.classList.toggle('active', index < rating);
    star.setAttribute('aria-pressed', String(index + 1 === rating));
  });
  render();
}

async function saveNotes(id, val) {
  const r = recipes.find(rec => rec.id === id);
  if (!r) return;
  await commitRecipes([{before:r, after:{...r, [lang === 'en' ? 'notesEn' : 'notes']:val}}]);
}

function editCurrent() {
  const r = recipes.find(rec => rec.id === viewingId);
  if (!r) return;
  closeModal('detail-modal');
  openFormModal(r);
}

function deleteCurrent() {
  showConfirmModal(t('Naozaj chceš vymazať tento recept?','Delete this recipe?'), '🗑️', t('Áno, vymazať','Yes, delete'), async function() {
    const deletedRecipe = recipes.find(r => r.id === viewingId);
    const deletedIndex = recipes.findIndex(r => r.id === viewingId);
    if (!deletedRecipe) return;
    const label = getSlotName(deletedRecipe);
    if (!await commitRecipes([{before:deletedRecipe,after:null}])) return;
    for (const plan of [mealPlan, mealPlanKids]) {
      for (const week of Object.values(plan)) for (const day of Object.values(week)) {
        for (const [slot,value] of Object.entries(day)) {
          if (value === deletedRecipe.id || (value?.type === 'recipe' && value.id === deletedRecipe.id && !value.label)) {
            day[slot] = {type:'recipe',id:deletedRecipe.id,label};
          }
        }
      }
    }
    saveWeekPlan();
    closeModal('detail-modal');
    render();
    showUndoToast('🗑️ ' + (t('Recept vymazaný', 'Recipe deleted')), async function() {
      if (!await commitRecipes([{before:null,after:deletedRecipe,index:deletedIndex}])) return;
      render();
      showToast(t('Recept obnovený', 'Recipe restored'), 'success', 1200);
    });
  });
}

// ======================== PRINT ========================
// Steps can also contain times, pan sizes and temperatures. Never multiply free text.
function stepAmountNote(steps) {
  return steps.some(step=>/[\d¼½¾⅓⅔]\s*(?:mg|kg|g|ml|cl|dl|l|oz|lb|cups?|tsp|tbsp|PL|ČL)(?!\p{L})/iu.test(step)) ? continuityText('quantities') : '';
}
function currentRecipeOutput(r) {
  const field = key => usesRecipeCatalog(lang) ? localizedRecipeField(r,key) :
    (lang === 'en' && r[key+'En']) || r[key];
  const count = currentPortion;
  const portions = count+' '+portionLabel(count);
  const source = field('ingredients') || [];
  const ingredients = scaleIngredients(source,basePortion,count)
    .map((line,index)=>friendlyQuantity(line,line !== source[index]));
  const steps = (field('steps')||[]).map(step=>displayRecipeMeasures(step));
  return {name:field('name'),portions,ingredients,steps,note:count!==basePortion ? stepAmountNote(field('steps')||[]) : '',tags:field('tags')||[]};
}

function currentRecipeText(r) {
  const {name,portions,ingredients,steps,tags,note} = currentRecipeOutput(r);
  return ['🍽️ '+name, [r.time ? r.time+' min' : '',portions,catLabel(r.category)].filter(Boolean).join(' · '),
    '',t('uiIngredients'),...ingredients.map(line=>'• '+line),
    ...(steps.length ? ['',t('uiSteps'),...(note?[note]:[]),...steps.map((step,i)=>(i+1)+'. '+step)] : []),
    ...(tags.length ? ['','🏷 '+tags.join(', ')] : [])].join('\n');
}

function printRecipe() {
  const r = recipes.find(rec => rec.id === viewingId);
  if (!r) return;
  const {name,portions,ingredients,steps,note} = currentRecipeOutput(r);
  const san = esc(name);
  const win = window.open('', '_blank');
  if (!win) return showToast(continuityText('popup'),'warning');
  const list = rows => rows.map(row=>'<li>'+esc(row)+'</li>').join('');
  win.document.write(`<!doctype html><html lang="${escAttr(lang)}"><meta charset="utf-8">
    <title>${san}</title><style>
    body{font:12pt/1.5 system-ui,sans-serif;margin:2rem;color:#102b20;overflow-wrap:anywhere}
    h1,h2{font-family:Georgia,serif;break-after:avoid}li{break-inside:avoid}
    @media print{body{margin:0}}</style><body>
    <h1>${san}</h1><p>${esc([portions,r.time ? r.time+' min' : '',catLabel(r.category),Number(r.nutrition?.kcal)>0 ? r.nutrition.kcal+' kcal ('+t('Na jednu porciu', 'Per serving')+')' : ''].filter(Boolean).join(' · '))}</p>
    <h2>${esc(t('uiIngredients'))}</h2><ul>${list(ingredients)}</ul>
    ${steps.length ? '<h2>'+esc(t('uiSteps'))+'</h2>'+(note?'<p>'+esc(note)+'</p>':'')+'<ol>'+list(steps)+'</ol>' : ''}
    </body></html>`);
  win.document.close();
  win.print();
}

// ======================== SHARE ========================
function shareRecipe() {
  const r = recipes.find(rec => rec.id === viewingId);
  if (!r) return;
  const {name} = currentRecipeOutput(r);
  const text = currentRecipeText(r);
  if (navigator.share) {
    navigator.share({title: name, text: text}).catch(() => {});
  } else {
    const a = document.createElement('div');
    a.style.cssText = 'position:fixed;bottom:2rem;left:50%;transform:translateX(-50%);background:var(--surface);padding:1rem;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.2);z-index:3000;display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;border:1px solid var(--border);';
    a.className = 'share-popup';
    const btns = [
      {label:Object.hasOwn(strictRecipeLocaleCopy, lang) ? t('btnCopy') : '📋 Copy', fn:()=>{copyText(text)}},
      {label:`📱 ${t('shareWhatsApp')}`, fn:()=>{window.open('https://api.whatsapp.com/send?text='+encodeURIComponent(text),'_blank')}},
      {label:`💬 ${t('shareMessenger')}`, fn:()=>{window.open('https://www.facebook.com/sharer/sharer.php?quote='+encodeURIComponent(text),'_blank')}},
      {label:`✉️ ${t('shareEmail')}`, fn:()=>{window.location.href='mailto:?subject='+encodeURIComponent(name)+'&body='+encodeURIComponent(text)}},
      {label:'✕', fn:()=>{a.remove()}, cls:'btn-primary'}
    ];
    btns.forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'btn ' + (b.cls || 'btn-secondary');
      btn.textContent = b.label;
      btn.onclick = b.fn;
      a.appendChild(btn);
    });
    document.body.appendChild(a);
  }
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => showToast(t('Skopírované!', 'Copied!'),'success')).catch(() => prompt(lang === 'es' ? 'Copiar texto:' : lang === 'de' ? 'Text kopieren:' : lang === 'pl' ? 'Skopiuj tekst:' : lang === 'cs' ? 'Zkopíruj text:' : 'Copy:', text));
}

// ======================== COPY RECIPE ========================
function copyRecipe(e) {
  const r = recipes.find(rec => rec.id === viewingId);
  if (!r) return;
  const text = currentRecipeText(r);
  navigator.clipboard.writeText(text).then(() => {
    const btn = (e && e.target) ? e.target.closest('.btn') : document.querySelector('.modal-footer .btn:last-child');
    if (btn) { const orig = btn.textContent; btn.textContent = '✓ OK!'; setTimeout(() => btn.textContent = orig, 1500); }
  }).catch(() => prompt(lang === 'es' ? 'Copiar texto:' : lang === 'de' ? 'Text kopieren:' : lang === 'pl' ? 'Skopiuj tekst:' : lang === 'cs' ? 'Zkopíruj text:' : 'Copy:', text));
}

// ======================== INGREDIENT SEARCH ========================
function openIngredientSearch() {
  const allIngrs = [...new Set(recipes.flatMap(r => {
    const ingr = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'ingredients') : lang === "en" && r.ingredientsEn ? r.ingredientsEn : r.ingredients) || [];
    return ingr;
  }))].sort();
  document.getElementById('ingredient-modal').dataset.all = JSON.stringify(allIngrs);
  renderIngredientSearch();
  openModal('ingredient-modal');
}

function renderIngredientSearch() {
  const all = JSON.parse(document.getElementById('ingredient-modal').dataset.all || '[]');
  const filter = norm(document.getElementById('ingr-search').value);
  const visible = filter ? all.filter(i => norm(i).includes(filter)) : all;
  const list = document.getElementById('ingr-list');
  list.innerHTML = visible.map(i =>
    `<span class="ingr-tag ${ingredientSearchSelected.has(i)?'selected':''}" data-ingr="${escAttr(i)}">${esc(i)}</span>`
  ).join('');
  const matchEl = document.getElementById('ingr-match');
  if (ingredientSearchSelected.size === 0) { matchEl.innerHTML = ''; return; }
  const sel = [...ingredientSearchSelected];
  const cat = document.getElementById('ingr-category').value;
  const fullMatch = recipes.filter(recipeLocaleReady).filter(r => {
    const ingr = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'ingredients') : lang === "en" && r.ingredientsEn ? r.ingredientsEn : r.ingredients) || [];
    return matchingRecipeCategory(r.category, cat) && sel.every(s => ingr.some(i => norm(i).includes(norm(s))));
  });
  const partialMatch = recipes.filter(recipeLocaleReady).filter(r => {
    const ingr = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'ingredients') : lang === "en" && r.ingredientsEn ? r.ingredientsEn : r.ingredients) || [];
    return matchingRecipeCategory(r.category, cat) && !fullMatch.includes(r) && sel.some(s => ingr.some(i => norm(i).includes(norm(s))));
  });
  let html = '';
  if (fullMatch.length) html += `<div style="color:var(--success);">✅ ${fullMatch.length} ${t('matchCount')}</div>`;
  else html += `<div style="color:var(--danger);">❌ ${t('noMatch')}</div>`;
  if (partialMatch.length) html += `<div style="color:var(--text2);">⚠️ ${partialMatch.length} ${t('matchPart')}</div>`;
  matchEl.innerHTML = html;
}

function toggleIngrSearch(ingr) {
  if (ingredientSearchSelected.has(ingr)) ingredientSearchSelected.delete(ingr);
  else ingredientSearchSelected.add(ingr);
  renderIngredientSearch();
}

function clearIngredientSearch() { ingredientSearchSelected.clear(); renderIngredientSearch(); }

// Close ingredient modal -> update recipe grid
document.getElementById('ingredient-modal').addEventListener('click', function(e) {
  if (e.target === this) {
    closeModal('ingredient-modal');
    applyIngredientSearch();
  }
});
document.getElementById('ingr-list').addEventListener('click', function(e) {
  const tag = e.target.closest('.ingr-tag');
  if (tag) toggleIngrSearch(tag.dataset.ingr);
});

// ======================== COLLECTIONS ========================
// ======================== TIP OF THE DAY ========================
function showTipOfDay() {
  if (localStorage.getItem('tipDismissed') === new Date().toISOString().slice(0,10)) return;
  const available = recipes.filter(recipeLocaleReady);
  if (!available.length) {
    document.getElementById('hero-card')?.classList.remove('show');
    return;
  }
  const daySeed = new Date().toISOString().slice(0,10).split('-').reduce((a,b) => a + parseInt(b), 0);
  const r = available[daySeed % available.length];
  const name = usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
  const card = document.getElementById('hero-card');
  const bg = document.getElementById('hero-bg');
  document.getElementById('hero-title').textContent = name;
  document.getElementById('hero-time').textContent = recipeDurationLabel(r.time);
  document.getElementById('hero-kcal').textContent = (r.nutrition&&r.nutrition.kcal)||'?';
  const image = getRecipeImageSource(r);
  if (image) {
    bg.style.backgroundImage = 'url("' + escAttr(image).replace(/[()\\]/g, c => '\\' + c) + '")';
  } else {
    bg.style.background = 'linear-gradient(135deg, var(--primary), #1e1e1e)';
  }
  document.getElementById('hero-ai-label').innerHTML = renderRecipeAIBadge(r, image);
  card.dataset.id = r.id;
  card.classList.add('show');
}

setTimeout(function() {
  setDynamicGradient();
  initPullToRefresh();
  initScrollHeader();
  initLongPress();
  // Toggle masonry grid if setting enabled
  var grid = document.getElementById('recipe-grid');
  if (grid && appSettings.masonry) grid.classList.add('masonry');
  // Add staggered animation class to shopping
  var shopView = document.getElementById('shopping-list-view');
  if (shopView) shopView.classList.add('shop-animate-stagger');
}, 500);

// =================== SEASONAL CALENDAR ===================
var SEASONAL_PROD = [
  {m:0,produce:[],emoji:'❄️',label:'Zima',labelEn:'Winter',desc:'Koreňová zelenina, kapusta, citrusy',descEn:'Root veg, cabbage, citrus'},
  {m:1,produce:[],emoji:'❄️',label:'Zima',labelEn:'Winter',desc:'Pór, zeler, petržlen, pomaranče',descEn:'Leek, celery, parsley, oranges'},
  {m:2,produce:[],emoji:'🌸',label:'Jar',labelEn:'Spring',desc:'Rebarbora, špargľa, špenát, hlávkový šalát',descEn:'Rhubarb, asparagus, spinach, lettuce'},
  {m:3,produce:[],emoji:'🌸',label:'Jar',labelEn:'Spring',desc:'Špargľa, reďkovka, jarná cibuľka, žerucha',descEn:'Asparagus, radish, spring onion, cress'},
  {m:4,produce:[],emoji:'🌸',label:'Jar',labelEn:'Spring',desc:'Jahody, reďkovka, špenát, mladé zemiaky',descEn:'Strawberries, radish, spinach, new potatoes'},
  {m:5,produce:[],emoji:'🌞',label:'Leto',labelEn:'Summer',desc:'Čerešne, jahody, hrach, cuketa, uhorky',descEn:'Cherries, strawberries, peas, zucchini'},
  {m:6,produce:[],emoji:'🌞',label:'Leto',labelEn:'Summer',desc:'Maliny, ríbezle, broskyne, paradajky, paprika',descEn:'Raspberries, currants, peaches, tomatoes'},
  {m:7,produce:[],emoji:'🌞',label:'Leto',labelEn:'Summer',desc:'Slivky, marhule, kukurica, baklažán, fazuľa',descEn:'Plums, apricots, corn, eggplant, beans'},
  {m:8,produce:[],emoji:'🌞',label:'Leto',labelEn:'Summer',desc:'Hrozno, jablká, hrušky, tekvica, cesnak',descEn:'Grapes, apples, pears, pumpkin, garlic'},
  {m:9,produce:[],emoji:'🍂',label:'Jeseň',labelEn:'Autumn',desc:'Hrozno, jablká, orechy, kapusta, mrkva',descEn:'Grapes, apples, nuts, cabbage, carrots'},
  {m:10,produce:[],emoji:'🍂',label:'Jeseň',labelEn:'Autumn',desc:'Tekvica, gaštany, hrušky, cvikla, zemiaky',descEn:'Pumpkin, chestnuts, pears, beetroot'},
  {m:11,produce:[],emoji:'❄️',label:'Zima',labelEn:'Winter',desc:'Kapusta, kel, citrusy, datle, orechy',descEn:'Cabbage, kale, citrus, dates, nuts'},
];

function getSeasonalMonth() {
  var now = new Date();
  var m = now.getMonth();
  return SEASONAL_PROD[m] || SEASONAL_PROD[0];
}

function getSeasonalRecipes() {
  // Find recipes with tags matching the current season
  var seasonMap = {0:'zima',1:'zima',2:'jar',3:'jar',4:'jar',5:'leto',6:'leto',7:'leto',8:'leto',9:'jesen',10:'jesen',11:'zima'};
  var season = seasonMap[new Date().getMonth()] || 'leto';
  var seasonEn = {zima:'winter',jar:'spring',leto:'summer',jesen:'autumn'}[season];
  return recipes.filter(recipeLocaleReady).filter(function(r) {
    var tags = (lang==='en' && r.tagsEn ? r.tagsEn : r.tags) || [];
    return tags.some(function(t) { return t === season || t === seasonEn; });
  }).slice(0, 3);
}

function renderSeasonalWidget(compact) {
  var sm = getSeasonalMonth();
  var sr = getSeasonalRecipes();
  var label = lang === 'es' ? ({Winter:'Invierno',Spring:'Primavera',Summer:'Verano',Autumn:'Otoño'}[sm.labelEn] || 'Temporada') : lang === 'de' ? ({Winter:'Winter',Spring:'Frühling',Summer:'Sommer',Autumn:'Herbst'}[sm.labelEn] || 'Saison') : lang === 'pl' ? ({Winter:'Zima',Spring:'Wiosna',Summer:'Lato',Autumn:'Jesień'}[sm.labelEn] || 'Sezon') : lang === 'cs' ? ({Winter:'Zima',Spring:'Jaro',Summer:'Léto',Autumn:'Podzim'}[sm.labelEn] || 'Sezóna') : lang === 'fr' ? ({Winter:'Hiver',Spring:'Printemps',Summer:'Été',Autumn:'Automne'}[sm.labelEn] || sm.labelEn) : lang === 'en' ? sm.labelEn : sm.label;
  var desc = lang === 'es' ? ["Hortalizas de raíz, col y cítricos", "Puerro, apio, perejil y naranjas", "Ruibarbo, espárragos, espinacas y lechuga", "Espárragos, rábanos, cebolla tierna y berro", "Fresas, rábanos, espinacas y papas nuevas", "Cerezas, fresas, guisantes, calabacín y pepino", "Frambuesas, grosellas, duraznos, tomates y pimientos", "Ciruelas, albaricoques, maíz, berenjena y frijoles", "Uvas, manzanas, peras, calabazas y ajo", "Uvas, manzanas, nueces, col y zanahoria", "Calabazas, castañas, peras, remolacha y papas", "Col, cítricos, dátiles y nueces"][sm.m] : lang === 'de' ? ["Wurzelgemüse, Kohl und Zitrusfrüchte", "Lauch, Sellerie, Petersilie und Orangen", "Rhabarber, Spargel, Spinat und Salat", "Spargel, Radieschen, Frühlingszwiebeln und Kresse", "Erdbeeren, Radieschen, Spinat und Frühkartoffeln", "Kirschen, Erdbeeren, Erbsen, Zucchini und Gurken", "Himbeeren, Johannisbeeren, Pfirsiche, Tomaten und Paprika", "Pflaumen, Aprikosen, Mais, Auberginen und Bohnen", "Trauben, Äpfel, Birnen, Kürbisse und Knoblauch", "Trauben, Äpfel, Nüsse, Kohl und Möhren", "Kürbisse, Maronen, Birnen, Rote Bete und Kartoffeln", "Kohl, Zitrusfrüchte, Datteln und Nüsse"][sm.m] : lang === 'pl' ? ["Warzywa korzeniowe, kapusta i cytrusy", "Por, seler, pietruszka i pomarańcze", "Rabarbar, szparagi, szpinak i sałata", "Szparagi, rzodkiewka, dymka i rzeżucha", "Truskawki, rzodkiewka, szpinak i młode ziemniaki", "Czereśnie, truskawki, groszek, cukinia i ogórki", "Maliny, porzeczki, brzoskwinie, pomidory i papryka", "Śliwki, morele, kukurydza, bakłażany i fasola", "Winogrona, jabłka, gruszki, dynie i czosnek", "Winogrona, jabłka, orzechy, kapusta i marchew", "Dynie, kasztany, gruszki, buraki i ziemniaki", "Kapusta, cytrusy, daktyle i orzechy"][sm.m] : lang === 'cs' ? ["Kořenová zelenina, zelí a citrusy", "Pórek, celer, petržel a pomeranče", "Rebarbora, chřest, špenát a salát", "Chřest, ředkvičky, jarní cibulka a řeřicha", "Jahody, ředkvičky, špenát a nové brambory", "Třešně, jahody, hrášek, cuketa a okurky", "Maliny, rybíz, broskve, rajčata a papriky", "Švestky, meruňky, kukuřice, lilky a fazole", "Hrozny, jablka, hrušky, dýně a česnek", "Hrozny, jablka, ořechy, zelí a mrkev", "Dýně, kaštany, hrušky, řepa a brambory", "Zelí, citrusy, datle a ořechy"][sm.m] : lang === 'fr' ? ["Légumes-racines, chou et agrumes", "Poireau, céleri, persil et oranges", "Rhubarbe, asperges, épinards et laitue", "Asperges, radis, oignons nouveaux et cresson", "Fraises, radis, épinards et pommes de terre nouvelles", "Cerises, fraises, petits pois, courgettes et concombres", "Framboises, groseilles, pêches, tomates et poivrons", "Prunes, abricots, maïs, aubergines et haricots", "Raisins, pommes, poires, courges et ail", "Raisins, pommes, noix, chou et carottes", "Courges, châtaignes, poires, betteraves et pommes de terre", "Choux, agrumes, dattes et noix"][sm.m] : lang === 'en' ? sm.descEn : sm.desc;
  var html = '<div class="dash-card seasonal-card' + (compact ? ' seasonal-card-compact' : '') + '"><div class="seasonal-header"><span class="seasonal-icon">' + sm.emoji + '</span><div><div class="seasonal-title">' + (t('Sezóna: ', 'In season: ')) + label + '</div><div class="seasonal-desc">' + desc + '</div></div></div>';
  if (sr.length) {
    html += '<div class="seasonal-recipes">' + sr.map(function(r) {
      var name = usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
      return '<div class="seasonal-recipe" onclick="viewRecipe(' + r.id + ')">🍽️ ' + esc(name) + '</div>';
    }).join('') + '</div>';
  }
  html += '<div style="font-size:.62rem;color:var(--text3);margin-top:.25rem;">' + (t('Podľa sezónnych surovín', 'Based on seasonal produce')) + '</div></div>';
  return html;
}

// =================== AUTO SEASON TAGGING ===================
var SEASONAL_KEYS = {
  jar: { en: 'spring', keywords: ['spargla','asparagus','rebarbora','rhubarb','mlady','mlada','mlade','redkovka','radish','jarna','jahoda','strawberry','jahody','strawberries','spenat','spinach','hrach','pea','pazitka','chives','bylinky','herbs','mata','mint','kopor','dill','zerucha','cress'] },
  leto: { en: 'summer', keywords: ['paradajka','tomato','paradajky','tomatoes','uhorka','cucumber','paprika','pepper','cuketa','zucchini','baklazan','eggplant','kukurica','corn','fazula','bean','ceresne','cherries','bros kyna','peach','bros kyne','peaches','marhula','apricot','slivka','plum','malina','raspberry','maliny','raspberries','ribezle','currants','melon','gril','grill','salat','salad','cvikla','beetroot','sosovica','lentil','osviezujuci'] },
  jesen: { en: 'autumn', keywords: ['tekvica','pumpkin','gastan','chestnut','gastany','chestnuts','hrozno','grapes','jablko','apple','jablka','apples','hruska','pear','hrusky','pears','orech','nut','orechy','nuts','huby','mushrooms','hrfb','hrfby','kapusta','cabbage','kel','kale','batat','sweet potato','pastrnak','parsnip','peeeny','peena','peene'] },
  zima: { en: 'winter', keywords: ['pomaranc','orange','mandarinka','mandarin','citron','lemon','limetka','lime','datle','dates','figy','figs','zemiak','potato','zemiaky','potatoes','vyvar','broth','teply','klobasa','sausage','kapustnica','korenova','cibula','onion','cesnak','garlic'] }
};

function autoSeasonTag(ingredients, name) {
  if (!ingredients || !ingredients.length) return { tags: [], tagsEn: [] };
  var text = ingredients.join(' ').toLowerCase();
  if (name) text += ' ' + name.toLowerCase();
  // Normalize
  text = text.replace(/\u010d/g,'c').replace(/\u010f/g,'d').replace(/\u013e/g,'l').replace(/\u0148/g,'n').replace(/\u0155/g,'r').replace(/\u0161/g,'s').replace(/\u0165/g,'t').replace(/\u017e/g,'z').replace(/\u00e1/g,'a').replace(/\u00e4/g,'a').replace(/\u00e9/g,'e').replace(/\u00ed/g,'i').replace(/\u00f3/g,'o').replace(/\u00f4/g,'o').replace(/\u00fa/g,'u').replace(/\u00fd/g,'y');
  var result = [], resultEn = [];
  for (var season in SEASONAL_KEYS) {
    var data = SEASONAL_KEYS[season];
    var score = 0;
    for (var k = 0; k < data.keywords.length; k++) {
      if (text.indexOf(data.keywords[k]) >= 0) score += data.keywords[k].length;
    }
    if (score >= 5) {
      result.push(season);
      resultEn.push(data.en);
    }
  }
  if (result.length === 0) {
    // Guess based on category if available
    return { tags: [], tagsEn: [] };
  }
  return { tags: result, tagsEn: resultEn };
}

function previewSeasonTags() {
  var text = document.getElementById('r-ingredients').value;
  var name = document.getElementById('r-name').value;
  var result = autoSeasonTag(text.split('\n').map(function(s) { return s.trim(); }).filter(Boolean), name);
  var el = document.getElementById('season-status');
  if (el) {
    if (result.tags.length) {
      el.textContent = (t('Sezóna: ', 'Season: ')) + result.tags.map(function(t) { return (lang === 'es' ? {jar:'🌸 primavera',leto:'🌞 verano',jesen:'🍂 otoño',zima:'❄️ invierno'} : lang === 'de' ? {jar:'🌸 Frühling',leto:'🌞 Sommer',jesen:'🍂 Herbst',zima:'❄️ Winter'} : lang === 'pl' ? {jar:'🌸 wiosna',leto:'🌞 lato',jesen:'🍂 jesień',zima:'❄️ zima'} : lang === 'cs' ? {jar:'🌸 jaro',leto:'🌞 léto',jesen:'🍂 podzim',zima:'❄️ zima'} : {jar:'🌸 jar',leto:'🌞 leto',jesen:'🍂 jeseň',zima:'❄️ zima'})[t]||t; }).join(', ');
    } else {
      el.textContent = '';
    }
  }
}

// ======================== COOKING HISTORY ========================
function logCooking(recipeId) {
  const date = localDateKey(new Date());
  const existing = cookingHistory.find(h => h.recipeId === recipeId && h.date === date);
  if (existing) {
    existing.count = (existing.count || 1) + 1;
  } else {
    cookingHistory.push({ recipeId, date, notes: '', count: 1 });
  }
  localStorage.setItem('cookingHistory', JSON.stringify(cookingHistory));
}

function openHistory() {
  const el = document.getElementById('history-list');
  const sorted = [...cookingHistory].sort((a,b) => b.date.localeCompare(a.date));
  if (!sorted.length) {
    el.innerHTML = `<p style="color:var(--text2);padding:.5rem 0;" data-lang="historyEmpty">${esc(t('historyEmpty'))}</p>`;
  } else {
    el.innerHTML = sorted.slice(0, 50).map(h => {
      const r = recipes.find(rec => rec.id === h.recipeId);
      const name = r ? (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang==='en'&&r.nameEn?r.nameEn:r.name) : '?';
      return `<div style="display:flex;align-items:center;gap:.4rem;padding:.3rem .4rem;border-bottom:1px solid var(--border);font-size:.85rem;">
        <span style="flex:1;">${esc(name)}${h.count > 1 ? ` <span style="color:var(--text2);font-size:.75rem;">×${h.count}</span>` : ''}</span>
        <span style="color:var(--text2);font-size:.75rem;">${esc(h.date)}</span>
      </div>`;
    }).join('');
  }
  openModal('history-modal');
}

function clearHistory() {
  showConfirmModal(t('Vymazať celú históriu?', 'Clear cooking history?'), '🗑️', localizedPhrase('Vymazať', 'Clear'), function() {
  
  cookingHistory = [];
  localStorage.setItem('cookingHistory', JSON.stringify(cookingHistory));
  openHistory();
  });
}

// ======================== DEEP SEARCH ========================
function applyIngredientSearch() {
  if (ingredientSearchSelected.size > 0) {
    const sel = [...ingredientSearchSelected];
    const cat = document.getElementById('ingr-category').value;
    const matching = recipes.filter(r => {
      const ingr = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'ingredients') : lang === "en" && r.ingredientsEn ? r.ingredientsEn : r.ingredients) || [];
      return sel.some(s => ingr.some(i => norm(i).includes(norm(s)))) && matchingRecipeCategory(r.category, cat);
    });
    const grid = document.getElementById('recipe-grid');
    if (!matching.length) { grid.innerHTML = `<div class="empty-state"><h3>😕 ${t('noRecipes')}</h3></div>`; return; }
    grid.innerHTML = matching.map(renderRecipeCard).join('');
  } else {
    render();
  }
}

// ======================== IMPORT FROM URL ========================
function cleanHtml(text) {
  if (!text || typeof text !== 'string') return '';
  let t = text;
  // Decode HTML entities (run twice for double-encoded entities)
  for (let pass = 0; pass < 2; pass++) {
    t = t.replace(/&aacute;/gi, '\u00e1').replace(/&eacute;/gi, '\u00e9').replace(/&iacute;/gi, '\u00ed')
      .replace(/&oacute;/gi, '\u00f3').replace(/&uacute;/gi, '\u00fa').replace(/&yacute;/gi, '\u00fd')
      .replace(/&Aacute;/gi, '\u00c1').replace(/&Eacute;/gi, '\u00c9').replace(/&Iacute;/gi, '\u00cd')
      .replace(/&Oacute;/gi, '\u00d3').replace(/&Uacute;/gi, '\u00da')
      .replace(/&scaron;/gi, '\u0161').replace(/&Scaron;/gi, '\u0160')
      .replace(/&ccaron;/gi, '\u010d').replace(/&Ccaron;/gi, '\u010c')
      .replace(/&zcaron;/gi, '\u017e').replace(/&Zcaron;/gi, '\u017d')
      .replace(/&ncaron;/gi, '\u0148').replace(/&dcaron;/gi, '\u010f').replace(/&tcaron;/gi, '\u0165')
      .replace(/&lcaron;/gi, '\u013e').replace(/&rcaron;/gi, '\u0159')
      .replace(/&auml;/gi, '\u00e4').replace(/&ouml;/gi, '\u00f6').replace(/&uuml;/gi, '\u00fc')
      .replace(/&ocirc;/gi, '\u00f4')
      .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"').replace(/&apos;/gi, "'")
      .replace(/&nbsp;/gi, ' ').replace(/&#160;/gi, ' ')
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
  }
  // Convert HTML breaks to newlines
  t = t.replace(/<br\s*\/?>/gi, '\n').replace(/<p[^>]*>/gi, '\n').replace(/<\/p>/gi, '\n');
  t = t.replace(/<\/li>/gi, '\n').replace(/<li[^>]*>/gi, '');
  t = t.replace(/<\/div>/gi, '\n').replace(/<div[^>]*>/gi, '');
  t = t.replace(/<ol[^>]*>/gi, '').replace(/<\/ol>/gi, '\n');
  t = t.replace(/<ul[^>]*>/gi, '').replace(/<\/ul>/gi, '\n');
  // Strip all remaining HTML tags
  t = t.replace(/<[^>]+>/g, '');
  // Normalize
  t = t.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  t = t.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
  t = t.replace(/[ \t]{2,}/g, ' ').replace(/^\d+\.\s+/, ''); // Strip "1. " but not ingredient amounts like "1.5".
  return t.trim();
}

function extractImportedRecipeSteps(instructions) {
  const steps = [];
  function pushText(value) {
    if (typeof value !== 'string') return;
    for (const line of cleanHtml(value).split('\n')) {
      if (line.trim()) steps.push(line.trim());
    }
  }
  function walk(node, depth) {
    if (depth > 20 || steps.length >= 1000 || node == null) return;
    if (typeof node === 'string') { pushText(node); return; }
    if (Array.isArray(node)) { node.forEach(child => walk(child, depth + 1)); return; }
    if (typeof node !== 'object') return;
    const type = [node['@type']].flat().filter(value => typeof value === 'string');
    const isSection = type.some(value => /(?:^|[/:#])HowToSection$/i.test(value));
    const nested = node.itemListElement ?? node.recipeInstructions ?? node.steps ?? node.item;
    if (isSection || nested != null) {
      const before = steps.length;
      walk(nested, depth + 1);
      if (steps.length === before) pushText(node.text);
      return;
    }
    // Schema producers sometimes represent individual steps solely by name.
    pushText(typeof node.text === 'string' && node.text.trim() ? node.text : node.name);
  }
  walk(instructions, 0);
  return steps;
}

function extractImportedRecipeIngredients(ingredients) {
  return [ingredients].flat().flatMap(line => cleanHtml(line).split('\n')).filter(Boolean);
}

// Lidl's older template copies DOM text into JSON-LD without list/block
// separators. Read the actual recipe markup, not numbers guessed from prose.
function readLidlRecipeMarkup(page, url) {
  if (!/^(?:www\.)?kuchynalidla\.sk$/i.test(url.hostname) || !url.pathname.startsWith('/recepty/')) return null;
  const article = page.querySelector('.article-content');
  if (!article) return null;
  const ingredients = [...article.querySelectorAll('.ing li')].map(li => cleanHtml(li.textContent)).filter(Boolean);
  const headers = [...article.querySelectorAll('h2, h3, h4')];
  const label = node => norm(node.textContent.trim()).replace(/\s*:\s*$/, '');
  const start = headers.find(node => /^(?:postup(?: pripravy)?|priprava)$/.test(label(node)));
  const steps = [];
  for (let node = start?.nextElementSibling; node; node = node.nextElementSibling) {
    if (/^H[1-6]$/.test(node.tagName)) {
      if (/^(?:servirovanie|podavanie)$/.test(label(node))) continue;
      break;
    }
    if (!/^(?:P|UL|OL)$/.test(node.tagName)) break;
    const blocks = node.tagName === 'P' ? [node] : [...node.children].filter(child => child.tagName === 'LI');
    for (const block of blocks) {
      for (const line of cleanHtml(block.innerHTML).split('\n').filter(Boolean)) {
        // Long, unnumbered paragraphs are one block in the source but make
        // unwieldy cooking steps. Use locale-aware sentence boundaries only.
        if (line.length >= 250 && typeof Intl.Segmenter === 'function') {
          steps.push(...Array.from(new Intl.Segmenter('sk', {granularity:'sentence'}).segment(line), item => item.segment.trim()).filter(Boolean));
        } else steps.push(line);
      }
    }
  }
  return {ingredients, steps};
}

function parseRecipeSourceUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value);
    return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch { return null; }
}

function parseImportedRecipePage(raw) {
  let html = raw;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed?.contents === 'string') html = parsed.contents;
  } catch {}
  // Source scripts and images stay in the inert template, never the app DOM.
  const template = document.createElement('template');
  template.innerHTML = html;
  const page = template.content;
  const jsonlds = [];
  for (const script of page.querySelectorAll('script[type]')) {
    if (script.type.split(';')[0].trim().toLowerCase() !== 'application/ld+json') continue;
    try { jsonlds.push(JSON.parse(script.textContent)); } catch {}
  }
  const nodes = jsonlds.flat().flatMap(item => [item, ...(Array.isArray(item?.['@graph']) ? item['@graph'] : [])]);
  const recipe = nodes.find(item => [item?.['@type']].flat().some(type => typeof type === 'string' && /(?:^|[/:#])Recipe$/i.test(type)));
  return {page, recipe, html};
}

function fetchRecipeSource(url) {
  const proxy = 'https://mealnest-scraper.waldis994.workers.dev?url=' + encodeURIComponent(url.href);
  const fetchUrl = url.origin === window.location.origin || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname) ? url.href : proxy;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  return fetch(fetchUrl, {cache:'no-store', signal:controller.signal})
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .finally(() => clearTimeout(timeout));
}

const recipeImportCopyByLocale = {
  sk: ['Doplniť chýbajúcu fotku zo zdroja', 'Zdroj nemá dostupnú fotku.', 'Zdroj sa nepodarilo načítať. Fotka sa nezmenila.', 'Fotka zo zdroja bola pridaná.', 'Zdroj neobsahuje čitateľný postup. Pred uložením ho skontroluj a doplň.'],
  en: ['Fill missing photo from source', 'No usable photo is available at the source.', 'Could not load the source. The photo was not changed.', 'A photo from the source was added.', 'No readable steps were found. Review and add the steps before saving.'],
  fr: ['Ajouter la photo d’origine manquante', 'Aucune photo utilisable dans la source.', 'Impossible de charger la source. La photo n’a pas été modifiée.', 'Une photo d’origine a été ajoutée.', 'Aucune étape lisible trouvée. Vérifiez et ajoutez les étapes avant d’enregistrer.'],
  cs: ['Doplnit chybějící fotku ze zdroje', 'Ve zdroji není použitelná fotka.', 'Zdroj se nepodařilo načíst. Fotka se nezměnila.', 'Fotka ze zdroje byla přidána.', 'Zdroj neobsahuje čitelný postup. Před uložením ho zkontrolujte a doplňte.'],
  pl: ['Uzupełnij brakujące zdjęcie ze źródła', 'Brak odpowiedniego zdjęcia w źródle.', 'Nie udało się wczytać źródła. Zdjęcie nie uległo zmianie.', 'Dodano zdjęcie ze źródła.', 'Nie znaleziono czytelnej instrukcji. Sprawdź i dodaj kroki przed zapisaniem.'],
  de: ['Fehlendes Foto aus der Quelle ergänzen', 'In der Quelle ist kein brauchbares Foto verfügbar.', 'Quelle konnte nicht geladen werden. Das Foto wurde nicht geändert.', 'Ein Foto aus der Quelle wurde hinzugefügt.', 'Keine lesbaren Schritte gefunden. Prüfe und ergänze die Schritte vor dem Speichern.'],
  es: ['Añadir la foto que falta desde la fuente', 'No hay una foto utilizable en la fuente.', 'No se pudo cargar la fuente. La foto no ha cambiado.', 'Se añadió una foto de la fuente.', 'No se encontraron pasos legibles. Revísalos y añádelos antes de guardar.']
};
function recipeImportCopy(key) {
  const keys = ['photo','noPhoto','fetchFailed','photoAdded','noSteps'];
  return (recipeImportCopyByLocale[lang] || recipeImportCopyByLocale.en)[keys.indexOf(key)];
}

async function fillMissingRecipePhoto(id, button) {
  const initial = recipes.find(recipe => recipe.id === id);
  const url = parseRecipeSourceUrl(initial?.source);
  const currentImage = getRecipeImageSource(initial);
  const knownBroken = failedDetailPhotos.get(id);
  if (!url || !button?.isConnected || button.disabled || (currentImage && (currentImage !== knownBroken || initial.imageData))) return;
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  try {
    const {recipe,page} = parseImportedRecipePage(await fetchRecipeSource(url));
    const img = document.createElement('img');
    const candidate = recipe && await selectImportPhoto(importPhotoCandidates(recipe, page, url.href).filter(src => src !== knownBroken), button, img);
    if (!button.isConnected) return;
    if (!candidate) { showToast(recipeImportCopy('noPhoto'), 'warning'); return; }
    // If the user navigated away or another device added a photo, don't replace it.
    const latest = recipes.find(recipe => recipe.id === id);
    if (!latest || latest.source !== initial.source || (getRecipeImageSource(latest) && (getRecipeImageSource(latest) !== knownBroken || latest.imageData))) return;
    failedDetailPhotos.delete(id);
    if (!await commitRecipes([{before:latest,after:{...latest,image:candidate}}])) return;
    viewRecipe(id, true);
    render();
    showToast(recipeImportCopy('photoAdded'), 'success');
  } catch {
    if (button.isConnected) showToast(recipeImportCopy('fetchFailed'), 'warning');
  } finally {
    if (button.isConnected) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
}

const IMPORT_URL_HISTORY_KEY = 'importUrlHistory';
const SUPPORTED_SITES = ['varecha.pravda.sk', 'mnamky.sk', 'recepty.sk', 'kuchynalidla.sk', 'allrecipes.com', 'bbcgoodfood.com', 'foodnetwork.com'];

function showImportUrlModal(focusInput = true) {
  importRequestVersion++;
  const input = document.getElementById('import-url-input');
  if (input) { input.value = ''; input.className = ''; }
  setImportStatus('');
  setImportBusy(false);
  // Show supported site chips
  const chips = document.getElementById('import-url-chips');
  if (chips) {
    chips.innerHTML = SUPPORTED_SITES.map(site =>
      `<span class="site-chip" onclick="document.getElementById('import-url-input').value='https://${site}/';document.getElementById('import-url-input').focus();validateImportUrl()">${esc(site)}</span>`
    ).join('');
  }
  // Hide any old history
  const hist = document.getElementById('import-url-history');
  if (hist) hist.style.display = 'none';
  openModal('import-url-modal');
  if (focusInput) setTimeout(function() { if (input) input.focus(); }, 300);
}

function validateImportUrl() {
  const input = document.getElementById('import-url-input');
  const btn = document.getElementById('import-url-btn');
  if (!input) return;
  const url = input.value.trim();
  if (!url) { input.className = ''; if (btn) btn.disabled = true; setImportStatus(''); return; }
  try {
    if (!parseRecipeSourceUrl(url)) throw new Error();
    input.className = 'valid';
    if (btn) btn.disabled = false;
    setImportStatus('✅ ' + (t('Platná URL', 'Valid URL')));
  } catch(e) {
    input.className = 'invalid';
    if (btn) btn.disabled = true;
    setImportStatus('⚠️ ' + (t('Neplatná URL', 'Invalid URL')));
  }
}

function pasteImportUrl() {
  navigator.clipboard.readText().then(text => {
    const input = document.getElementById('import-url-input');
    if (input && text) { input.value = text; validateImportUrl(); }
  }).catch(function() {
    showToast(t('Nedá sa pristúpiť ku schránke', 'Cannot access clipboard'));
  });
}

function openImportUrlModal() {
  showImportUrlModal();
}

function setImportStatus(message) {
  const status = document.getElementById('import-url-status');
  if (status) status.textContent = message || '';
}

function setImportBusy(isBusy) {
  const btn = document.getElementById('import-url-btn');
  if (btn) btn.disabled = !!isBusy;
}

function parseImportedServings(yieldValue) {
  const values = Array.isArray(yieldValue) ? yieldValue : [yieldValue];
  const counts = values.map(value => {
    const match = String(value ?? '').trim().match(/^(?:(?:serves|výťažnosť|porcie)\s*)?(\d+)(?:\s*(?:servings?|portions?|porc\p{L}*|osoby|osôb|people|persons?))?$/iu);
    return match ? Number(match[1]) : null;
  }).filter(count => count >= 1 && count <= 50);
  return counts.length && counts.every(count => count === counts[0]) ? counts[0] : null;
}

function parseImportedNutrition(nutrition, portions) {
  if (!nutrition) return {};
  const calories = String(nutrition.calories ?? '');
  const serving = String(nutrition.servingSize ?? '');
  const per100 = /(?:per|na|\/|pro)\s*100\s*(?:g|ml)\b/i;
  const fullRecipe = /(?:whole|entire|full)\s+recipe|cel[ýého]+\s+recept|total\s+recipe/i;
  let divisor = 1;
  if (per100.test(calories) || per100.test(serving) || /^100\s*(?:g|ml)$/i.test(serving.trim())) return {};
  if (fullRecipe.test(calories + ' ' + serving)) {
    if (!portions) return {};
    divisor = portions;
  }
  const numeric = (value, energy) => {
    if (value == null) return null;
    const match = String(value).trim().match(/^(\d+(?:[\s.,]\d+)*)/);
    if (!match) return null;
    const compact = match[1].replace(/\s/g, '');
    const grouped = /^\d{1,3}([.,])\d{3}(?:\1\d{3})+$/.test(compact) ||
      (energy && /^[1-9]\d{0,2}[.,]\d{3}$/.test(compact));
    const decimal = compact.lastIndexOf(',') > compact.lastIndexOf('.') ? ',' : '.';
    const amount = Number(grouped ? compact.replace(/[.,]/g, '')
      : compact.replace(decimal === ',' ? /\./g : /,/g, '').replace(',', '.'));
    return Number.isFinite(amount) ? amount : null;
  };
  const result = {};
  for (const [key, value] of Object.entries({ kcal: nutrition.calories, protein: nutrition.proteinContent, fat: nutrition.fatContent, carbs: nutrition.carbohydrateContent })) {
    if (per100.test(String(value))) continue;
    const amount = numeric(value, key === 'kcal');
    if (amount === null) continue;
    const firstUnit = String(value).match(/\b(kcal|kJ|mg|g)\b/i)?.[1].toLowerCase();
    const conversion = key === 'kcal' && firstUnit === 'kj' ? 4.184 : key !== 'kcal' && firstUnit === 'mg' ? 1000 : 1;
    result[key] = Math.round(amount / divisor / conversion * 10) / 10;
  }
  return result;
}

function fillImportedRecipe(data) {
  openFormModal(null,true);
  importedRecipeSource = data.source || null;
  setValueSafe('r-name', data.name || '');
  setValueSafe('r-image', data.image || '');
  setValueSafe('r-ingredients', data.ingredients || '');
  setValueSafe('r-steps', data.steps || '');
  setValueSafe('r-time', data.time || '');
  if (data.category) setValueSafe('r-category', data.category);
  setValueSafe('r-tags', (data.tags || []).join(', '));
  for (const key of ['kcal', 'protein', 'fat', 'carbs']) setValueSafe('r-' + key, data.nutrition?.[key] ?? '');
  setValueSafe('r-portions', data.portions ?? '');
  if (!data.portions) setTextSafe('nutrition-portion-info', t('Zdroj neuvádza jednoznačný počet porcií. Doplň ho pred uložením.', 'The source has no unambiguous serving count. Enter it before saving.'));
  else if (!Object.keys(data.nutrition || {}).length) setTextSafe('nutrition-portion-info', t('Zdroj neuvádza spoľahlivé hodnoty na porciu. Môžeš ich doplniť alebo použiť odhad.', 'The source has no reliable per-serving nutrition. Enter it or use the estimate.'));

  const imageInput = document.getElementById('r-image');
  if (imageInput) imageInput.dispatchEvent(new Event('input'));
}

function importPhotoCandidates(recipe, page, source) {
  const urls = new Set();
  function add(value, social = false) {
    if (typeof value !== 'string' || !value.trim() || /^[?#]/.test(value.trim())) return;
    let url;
    try { url = new URL(value.trim(), source); } catch { return; }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
    if (url.hostname === 'placehold.co' || /(?:^|[_.\/-])(?:placeholder|favicon|logo)(?:[_.\/-]|$)/i.test(url.pathname)) return;
    if (social && /(?:^|[_.\/-])(?:default|avatar|icon|sitewide)(?:[_.\/-]|$)/i.test(url.pathname)) return;
    urls.add(url.href);
  }
  for (const entry of [recipe.image].flat()) {
    if (typeof entry === 'string') add(entry);
    else if (entry) { add(entry.contentUrl); add(entry.url); }
  }
  for (const key of ['og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src']) {
    for (const meta of page.querySelectorAll(`meta[property="${key}" i],meta[name="${key}" i]`)) {
      add(meta.content, true);
    }
  }
  return [...urls];
}

async function selectImportPhoto(urls, review, img) {
  const deadline = Date.now() + 9000;
  for (const url of urls) {
    const remaining = deadline - Date.now();
    if (!review.isConnected || remaining <= 0) break;
    const loaded = await new Promise(resolve => {
      const finish = success => {
        clearTimeout(timer);
        img.onload = img.onerror = null;
        resolve(success);
      };
      const timer = setTimeout(() => finish(false), Math.min(3000, remaining));
      img.onload = () => finish(img.naturalWidth > 1 && img.naturalHeight > 1);
      img.onerror = () => finish(false);
      img.src = url;
    });
    if (loaded) return url;
  }
  return '';
}

async function showImportReview(data) {
  const old = document.getElementById('import-review-modal');
  if (old) old.remove();
  const ingredientsCount = data.ingredients ? data.ingredients.split('\n').filter(Boolean).length : 0;
  const stepsCount = data.steps ? data.steps.split('\n').filter(Boolean).length : 0;
  const div = document.createElement('div');
  div.id = 'import-review-modal';
  div.className = 'modal-overlay active';
  div.innerHTML = `<div class="modal import-review-modal">
    <button class="modal-close" onclick="document.getElementById('import-review-modal').remove()" aria-label="${escAttr(t('Zavrieť', 'Close'))}">✕</button>
    <h2>🌐 ${t('Skontrolovať import', 'Review import')}</h2>
    <div class="import-review-card">
      <img class="import-review-img" style="display:none" alt="">
      <div class="import-review-info">
        <div class="import-review-title">${esc(data.name || (t('Recept bez názvu', 'Untitled recipe')))}</div>
        <div class="import-review-meta">
          <span>⏱ ${recipeDurationLabel(data.time)}</span>
          <span>🍽️ ${esc(String(data.portions ?? '—'))}</span>
          <span>🥣 ${ingredientsCount}</span>
          <span>📝 ${stepsCount}</span>
        </div>
        <div class="import-photo-status" role="status"></div>
        <div class="import-review-source">${esc(data.source || '')}</div>
      </div>
    </div>
    <div class="import-review-columns">
      <div><strong>${Object.hasOwn(strictRecipeLocaleCopy, lang) ? t('uiIngredients') : lang === 'fr' ? 'Ingrédients' : lang === 'en' ? 'Ingredients' : 'Suroviny'}</strong><pre>${esc(displayRecipeMeasures(data.ingredients || ''))}</pre></div>
      <div><strong>${Object.hasOwn(strictRecipeLocaleCopy, lang) ? t('uiSteps') : lang === 'fr' ? 'Étapes' : lang === 'en' ? 'Steps' : 'Postup'}</strong><pre>${esc(displayRecipeMeasures(data.steps || ''))}</pre></div>
    </div>
    ${!stepsCount ? `<p class="form-hint" role="status">${recipeImportCopy('noSteps')}</p>` : ''}
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="document.getElementById('import-review-modal').remove()">${Object.hasOwn(strictRecipeLocaleCopy, lang) ? t('uiCancel') : lang === 'fr' ? 'Annuler' : lang === 'en' ? 'Cancel' : 'Zrušiť'}</button>
      <button class="btn btn-primary" disabled onclick="acceptImportedRecipe()">${t('Použiť recept', 'Use this recipe')}</button>
    </div>
  </div>`;
  window._pendingImportRecipe = data;
  document.body.appendChild(div);
  const img = div.querySelector('.import-review-img');
  const status = div.querySelector('.import-photo-status');
  status.textContent = t('Načítavam fotku zo zdroja…', 'Loading source photo…');
  data.image = await selectImportPhoto(data.photoCandidates, div, img);
  if (!div.isConnected) return;
  if (data.image) {
    img.style.display = '';
    status.textContent = '';
  } else {
    img.remove();
    status.textContent = t('Zdroj nemá dostupnú fotku. Recept môžeš uložiť aj bez nej.', 'No usable source photo. You can save without one.');
  }
  div.querySelector('.btn-primary').disabled = false;
}

function acceptImportedRecipe() {
  try {
    if (window._pendingImportRecipe) fillImportedRecipe(window._pendingImportRecipe);
    const review = document.getElementById('import-review-modal');
    if (review) review.remove();
    closeModal('import-url-modal');
  } catch(e) {
    console.error('Import accept error:', e);
    showToast(t('Import sa nepodarilo otvoriť vo formulári.', 'Import could not open the form.'), 'warning');
  }
}

function importedRecipeTimeMinutes(value) {
  if (typeof value !== 'string') return null;
  const iso = value.trim().match(/^PT(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  if (iso && iso.slice(1).some(Boolean)) return Number(iso[1] || 0) * 60 + Number(iso[2] || 0) + Number(iso[3] || 0) / 60;
  if (/^\d+$/.test(value.trim())) return Number(value);
  return cookingStepDurationSeconds(value) / 60 || null;
}

function recipeDurationLabel(value) {
  return Number(value) > 0 ? esc(String(value)) + ' min' : ({
    sk:'Čas neuvedený', en:'Time not specified', fr:'Durée non indiquée', cs:'Čas neuvedený',
    de:'Zeit nicht angegeben', pl:'Nie podano czasu', es:'Tiempo no indicado'
  })[lang] || 'Time not specified';
}

function importedRecipeDuration(recipe) {
  const total = importedRecipeTimeMinutes(recipe.totalTime);
  const preparation = importedRecipeTimeMinutes(recipe.prepTime);
  const cooking = importedRecipeTimeMinutes(recipe.cookTime);
  const minutes = total > 0 ? total : (preparation || 0) + (cooking || 0);
  return Number.isFinite(minutes) && minutes > 0 ? Math.ceil(minutes) : 0;
}

function importedCategory(value) {
  return [value].flat().map(canonicalRecipeCategory).find(key => Object.hasOwn(recipeCategoryLabels, key)) || '';
}

function buildImportedRecipeData(recipe, page, url) {
  const portions = parseImportedServings(recipe.recipeYield);
  const tags = [recipe.recipeCuisine,recipe.keywords].flat().filter(value => typeof value === 'string')
    .flatMap(value => value.split(',')).map(value => value.trim().toLowerCase()).filter(Boolean);
  let ingredients = extractImportedRecipeIngredients(recipe.recipeIngredient);
  let steps = extractImportedRecipeSteps(recipe.recipeInstructions);
  const lidl = readLidlRecipeMarkup(page, url);
  if (lidl && ingredients.length < 2 && lidl.ingredients.length > ingredients.length) ingredients = lidl.ingredients;
  if (lidl?.steps.length && (!steps.length || typeof recipe.recipeInstructions === 'string')) steps = lidl.steps;
  return {
    name: cleanHtml(recipe.name),
    photoCandidates: importPhotoCandidates(recipe, page, url.href),
    ingredients: ingredients.join('\n'),
    steps: steps.join('\n'),
    time: importedRecipeDuration(recipe),
    category: importedCategory(recipe.recipeCategory),
    tags: [...new Set(tags)],
    nutrition: parseImportedNutrition(recipe.nutrition, portions),
    portions,
    source: url.href
  };
}

let importRequestVersion = 0;
async function importFromUrl() {
  const request = ++importRequestVersion;
  const input = document.getElementById('import-url-input');
  if (!input?.value.trim()) return;
  const url = parseRecipeSourceUrl(input.value);
  if (!url) { setImportStatus('❌ ' + t('Neplatný formát URL', 'Invalid URL format')); return; }
  const active = () => request === importRequestVersion &&
    document.getElementById('import-url-modal').classList.contains('active');
  setImportBusy(true);
  try {
    let raw;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!active()) return;
      setImportStatus('⏳ ' + (attempt ? t('Skúšam znova…', 'Trying again…') : t('Načítavam recept…', 'Loading the recipe…')));
      try { raw = await fetchRecipeSource(url); break; }
      catch (err) {
        if (attempt === 2) throw err;
        if (active()) await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }
    if (!active()) return;
    const {html,page,recipe} = parseImportedRecipePage(raw);
    if (!recipe) {
      setImportStatus(html.length < 200 ? t('importUrlFail') + ' ' + t('(prázdna odpoveď)', '(empty response)') : t('importUrlBad'));
      return;
    }
    const data = buildImportedRecipeData(recipe, page, url);
    setImportStatus(t('importUrlOk'));
    await showImportReview(data);
  } catch (err) {
    if (active()) {
      setImportStatus(t('importUrlFail'));
      console.error('Scraper error:', err);
    }
  } finally {
    if (request === importRequestVersion) setImportBusy(false);
  }
}
