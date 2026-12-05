// Mealnest — DeepSeek AI calls
// ==========================================

// ======================== AI (DEEPSEEK PROXY) ========================
const APP_VERSION = '1.0.54';
const VAPID_PUBLIC_KEY = 'BI6Fga-GXSKggkNJ58R1VEYEfGE6KfWgnuDtI9sHqQLQJzGLshJuIuODmI13AVzX5D2Kd7SBxrr7Cvf-xRAowg0';
const PUSH_PROXY_URL = 'https://receptar.waldis994.workers.dev';

// ======================== AI: CELÝ TÝŽDEŇ + NÁKUP ========================
async function aiGenerateFullWeek() {
  showConfirmModal(lang==='en'?'Generate full week + shopping list? This will replace your current plan.':'Vygenerovať celý týždeň + nákupný zoznam? Prepíše sa aktuálny plán.', '🚀', lang==='en'?'Generate':'Generovať', function() {
    aiGenerateFullWeekRun();
  });
}

async function aiGenerateFullWeekRun() {
  const menuText = await aiWeeklyPlan();
  if (!menuText) return;
  // Remove any existing AI plan modal
  const old = document.getElementById('ai-plan-modal');
  if (old) old.remove();
  // Show the plan in a modal with a custom button
  const div = document.createElement('div');
  div.id = 'ai-plan-modal';
  div.className = 'modal-overlay active';
  div.style.cssText = 'z-index:2000;';
  div.onclick = function(e) { if (e.target === this) this.remove(); };
  div.innerHTML = '<div class="modal" style="max-width:500px;max-height:85vh;overflow-y:auto;">' +
    '<button class="modal-close" onclick="this.closest(\'.modal-overlay\').remove()" aria-label="' + escAttr(t('close')) + '">✕</button>' +
    '<h2>🤖 ' + t('AI návrh jedálnička','AI meal plan') + '</h2>' +
    '<pre id="ai-plan-text" style="white-space:pre-wrap;font-size:.75rem;font-family:inherit;background:var(--bg);padding:.8rem;border-radius:8px;max-height:50vh;overflow-y:auto;">' + esc(menuText) + '</pre>' +
    '<div style="display:flex;gap:.5rem;margin-top:.8rem;flex-wrap:wrap;">' +
      '<button class="btn btn-primary" onclick="parseAndFillAIPlan();showToast(t(\'Nákupný zoznam sa vytvorí…\',\'Generating the shopping list…\'),\'info\');setTimeout(function(){aiGenerateShoppingList()},3000)" style="flex:1;">' + (lang === 'en' ? 'Apply + shopping' : 'Použiť + nákup') + '</button>' +
      '<button class="btn btn-secondary" onclick="parseAndFillAIPlan();this.closest(\'.modal-overlay\').remove()">' + t('Len použiť','Just apply') + '</button>' +
    '</div></div>';
  document.body.appendChild(div);
}

// Match both catalog ID and dish name so an edited or imported recipe cannot inherit an unrelated photo.
const DEFAULT_RECIPE_PHOTOS = {
  5: {"name": "Lievance s jahodami", "nameEn": "Pancakes with strawberries", "url": "https://images.pexels.com/photos/53483/strawberries-crepe-dessert-sweet-53483.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  13: {"name": "Vyprážaný syr", "nameEn": "Fried cheese", "url": "images/recipes/13.jpg", "source": "https://commons.wikimedia.org/wiki/File:SMAZENY_SYR_2020.jpg", "author": "GALAXY 2018 A7", "license": "CC0 1.0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"},
  14: {"name": "Šalát Caprese", "nameEn": "Caprese salad", "url": "https://images.pexels.com/photos/34307857/pexels-photo-34307857.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  18: {"name": "Domáci chlieb", "nameEn": "Homemade bread", "url": "https://images.pexels.com/photos/30895291/pexels-photo-30895291.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  25: {"name": "Pečené zemiaky s rozmarínom", "nameEn": "Roasted rosemary potatoes", "url": "https://images.pexels.com/photos/273825/pexels-photo-273825.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  32: {"name": "Lasagne", "nameEn": "Lasagna", "url": "https://images.pexels.com/photos/6046493/pexels-photo-6046493.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  37: {"name": "Tekvicová polievka", "nameEn": "Pumpkin soup", "url": "https://images.pexels.com/photos/1277483/pexels-photo-1277483.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  40: {"name": "Gazpacho", "nameEn": "Gazpacho", "url": "https://images.pexels.com/photos/3832348/pexels-photo-3832348.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  44: {"name": "Hummus", "nameEn": "Hummus", "url": "https://images.pexels.com/photos/17749740/pexels-photo-17749740.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  48: {"name": "Domáci burger", "nameEn": "Homemade burger", "url": "https://images.pexels.com/photos/7715715/pexels-photo-7715715.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  55: {"name": "Jablkový závin", "nameEn": "Apple strudel", "url": "https://images.pexels.com/photos/8520760/pexels-photo-8520760.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  64: {"name": "Domáce hranolky", "nameEn": "Homemade fries", "url": "https://images.pexels.com/photos/3926126/pexels-photo-3926126.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  88: {"name": "Jogurt s ovocím", "nameEn": "Yogurt with fruit", "url": "https://images.pexels.com/photos/4397236/pexels-photo-4397236.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  93: {"name": "Slivkové pyré", "nameEn": "Plum puree", "url": "images/recipes/93.jpg", "source": "https://commons.wikimedia.org/wiki/File:%D0%A1%D0%BB%D0%B8%D0%B2%D0%BE%D0%B2%D0%BE%D0%B5_%D0%BF%D1%8E%D1%80%D0%B5_01.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Anastasiya Lvova"},
  95: {"name": "Hokkaido tekvicové pyré", "nameEn": "Hokkaido pumpkin puree", "url": "images/recipes/95.jpg", "source": "https://commons.wikimedia.org/wiki/File:Pumpkin_Puree_Drained_(4107746280).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "Veganbaking.net"},
};

function normalizeDishPhotoName(name) {
  return typeof name === 'string'
    ? name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
    : '';
}

const CATALOG_PHOTOS_BY_NAME = new Map();
for (const photo of Object.values(DEFAULT_RECIPE_PHOTOS)) {
  for (const name of [photo.name, photo.nameEn]) {
    const key = normalizeDishPhotoName(name);
    if (!key) continue;
    if (!CATALOG_PHOTOS_BY_NAME.has(key)) CATALOG_PHOTOS_BY_NAME.set(key, photo);
    else if (CATALOG_PHOTOS_BY_NAME.get(key) !== photo) CATALOG_PHOTOS_BY_NAME.set(key, null);
  }
}

function catalogPhoto(recipe) {
  const photo = DEFAULT_RECIPE_PHOTOS[recipe.id];
  if (photo?.name === recipe.name) return photo;
  // Bundled and imported recipes retain their existing photo rules.
  if (recipe.source || !(Number(recipe.id) > 102)) return null;
  return CATALOG_PHOTOS_BY_NAME.get(normalizeDishPhotoName(recipe.name)) || null;
}

function getRecipeImageSource(recipe) {
  if (recipe.imageData) return recipe.imageData;
  if (recipe.image && !recipe.image.includes('placehold.co')) return recipe.image;
  return catalogPhoto(recipe)?.url || '';
}

function renderRecipeImageCredit(recipe, image) {
  const photo = catalogPhoto(recipe);
  if (!photo || photo.url !== image) return '';
  if (!photo.source) {
    const id = photo.url.match(/\/photos\/(\d+)\//)[1];
    return `<a href="https://www.pexels.com/photo/${id}/" target="_blank" rel="noopener noreferrer">Pexels</a>`;
  }
  return `<a href="${escAttr(photo.source)}" target="_blank" rel="noopener noreferrer">${esc(photo.author)} · Wikimedia Commons</a>
    · <a href="${escAttr(photo.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(photo.license)}</a>`;
}

function refreshRecipeImages() {
  render();
  renderDashboard();
  showTipOfDay();
  showToast(t('Obrázky boli obnovené', 'Images refreshed'), 'success');
}
