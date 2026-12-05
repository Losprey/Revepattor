// Mealnest — Onboarding flow
// ==========================================

// ======================== ONBOARDING ========================
const ONBOARDING_SLIDES = [
  {
    icon: '🌐', title: 'Vyber si jazyk', titleFr: "Choisissez votre langue", titleEn: 'Choose language',
    titleCs: "Vyber si jazyk", subCs: "Vyber jazyk, ve kterém chceš Mealnest používat.",
    titlePl: "Wybierz język", subPl: "Wybierz język, w którym chcesz korzystać z Mealnest.",
    titleDe: "Sprache auswählen", subDe: "Wähle die Sprache, in der du Mealnest nutzen möchtest.",
    titleEs: "Elige un idioma", subEs: "Selecciona el idioma en el que quieres usar Mealnest.",
    sub: 'Vyber si preferovaný jazyk aplikácie.',
    subFr: "Sélectionnez la langue de l’application.", subEn: 'Select your preferred language for the app.',
    langPicker: true
  },
  {
    icon: '👋', title: 'Vitaj v aplikácii Mealnest', titleFr: "Bienvenue dans Mealnest", titleEn: 'Welcome to Mealnest',
    titleCs: "Vítej v Mealnestu", subCs: "Plánuj jídla, nákupy a úkoly pro celou rodinu.",
    titlePl: "Witamy w Mealnest", subPl: "Planuj posiłki, zakupy i zadania dla całej rodziny.",
    titleDe: "Willkommen bei Mealnest", subDe: "Plane Mahlzeiten, Einkäufe und Aufgaben für die ganze Familie.",
    titleEs: "Te damos la bienvenida a Mealnest", subEs: "Planifica comidas, compras y tareas para toda la familia.",
    sub: 'Tvoj moderný plánovač jedál, nákupov a úloh pre celú rodinu.',
    subFr: "Planifiez les repas, les courses et les tâches de toute la famille.", subEn: 'Your modern meal planner, shopping list & task manager for the whole family.',
    mockup: `<div class="onboard-mockup">
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">📅 Plán</div><div class="onboard-mockup-item">📖 Recepty</div><div class="onboard-mockup-item">🛒 Nákup</div></div>
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">✅ Úlohy</div><div class="onboard-mockup-item">🍽️ Recepty</div><div class="onboard-mockup-item">🏠 Domov</div></div>
    </div>`,
    mockupEn: `<div class="onboard-mockup">
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">📅 Plan</div><div class="onboard-mockup-item">📖 Recipes</div><div class="onboard-mockup-item">🛒 Shop</div></div>
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">✅ Tasks</div><div class="onboard-mockup-item">🍽️ Recipes</div><div class="onboard-mockup-item">🏠 Home</div></div>
    </div>`
  },
  {
    icon: '📅', title: 'Plánovač jedál', titleFr: "Planning des repas", titleEn: 'Meal Planner',
    titleCs: "Plánovač jídel", subCs: "Naplánuj si celý týden několika klepnutími. Zvlášť pro dospělé i děti.",
    titlePl: "Plan posiłków", subPl: "Zaplanuj cały tydzień w kilku krokach. Osobno dla dorosłych i dzieci.",
    titleDe: "Essensplaner", subDe: "Plane die ganze Woche mit wenigen Schritten, getrennt für Erwachsene und Kinder.",
    titleEs: "Planificador de comidas", subEs: "Planifica toda la semana en unos pocos pasos. Hay un plan para adultos y otro para niños.",
    sub: 'Naplánuj si celý týždeň na pár kliknutí. Režim pre dospelých aj pre deti.',
    subFr: "Organisez la semaine en quelques gestes, pour les adultes comme pour les enfants.", subEn: 'Plan your whole week in a few taps. Adult & kids mode.',
    mockup: `<div class="onboard-mockup">
      <div class="onboard-mockup-row"><div class="onboard-mockup-item" style="background:var(--primary-light);color:#fff;">🌅 Raňajky: Palacinky</div></div>
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">🍽️ Obed: Rizoto</div></div>
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">🌙 Večera: Losos</div></div>
    </div>`,
    mockupEn: `<div class="onboard-mockup">
      <div class="onboard-mockup-row"><div class="onboard-mockup-item" style="background:var(--primary-light);color:#fff;">🌅 Breakfast: Pancakes</div></div>
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">🍽️ Lunch: Risotto</div></div>
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">🌙 Dinner: Salmon</div></div>
    </div>`
  },
  {
    icon: '📖', title: 'Recepty', titleFr: "Recettes", titleEn: 'Recipes',
    titleCs: "Recepty", subCs: "Ukládej oblíbené recepty, prohlížej výživové hodnoty a importuj recepty z webu.",
    titlePl: "Przepisy", subPl: "Zapisuj ulubione przepisy, sprawdzaj wartości odżywcze i importuj przepisy z internetu.",
    titleDe: "Rezepte", subDe: "Speichere deine Lieblingsrezepte, sieh dir Nährwerte an und importiere Rezepte aus dem Internet.",
    titleEs: "Recetas", subEs: "Guarda tus recetas favoritas, consulta la información nutricional e importa recetas de internet.",
    sub: 'Ukladaj si obľúbené recepty, prezeraj nutričné hodnoty a importuj z webu.',
    subFr: "Enregistrez vos recettes préférées, consultez leurs valeurs nutritionnelles et importez des recettes du Web.", subEn: 'Save your favorite recipes, check nutrition & import from the web.',
    mockup: `<div class="onboard-mockup">
      <div class="onboard-mockup-bar" style="background:var(--primary);width:60%;"></div>
      <div style="font-size:.7rem;color:var(--text2);">🍽️ 65 receptov · 🔥 nutričné hodnoty · ❤️ obľúbené</div>
    </div>`,
    mockupEn: `<div class="onboard-mockup">
      <div class="onboard-mockup-bar" style="background:var(--primary);width:60%;"></div>
      <div style="font-size:.7rem;color:var(--text2);">🍽️ 65 recipes · 🔥 nutrition · ❤️ favorites</div>
    </div>`
  },
  {
    icon: '🌐', title: 'Import z URL', titleFr: "Importer depuis un lien", titleEn: 'Import from URL',
    titleCs: "Import z odkazu", subCs: "Zkopíruj odkaz z webu a Mealnest recept načte.",
    titlePl: "Import z linku", subPl: "Skopiuj link do przepisu, a Mealnest automatycznie go wczyta.",
    titleDe: "Aus einem Link importieren", subDe: "Kopiere den Rezeptlink und Mealnest lädt das Rezept automatisch.",
    titleEs: "Importar desde un enlace", subEs: "Copia el enlace de una receta y Mealnest la cargará automáticamente.",
    sub: 'Stačí skopírovať odkaz na recept z webu a aplikácia ho spracuje za teba.',
    subFr: "Copiez le lien d’une recette pour l’importer automatiquement.", subEn: 'Just copy a recipe link from the web and the app imports it automatically.',
    mockup: `<div class="onboard-steps">
      <div class="onboard-step"><div class="onboard-step-num">1</div><span>Skopíruj URL receptu z webu</span></div>
      <div class="onboard-step"><div class="onboard-step-num">2</div><span>Klikni Import z URL v aplikácii</span></div>
      <div class="onboard-step"><div class="onboard-step-num">3</div><span>Recept sa automaticky spracuje ✨</span></div>
    </div>`,
    mockupEn: `<div class="onboard-steps">
      <div class="onboard-step"><div class="onboard-step-num">1</div><span>Copy a recipe URL from the web</span></div>
      <div class="onboard-step"><div class="onboard-step-num">2</div><span>Tap Import from URL in the app</span></div>
      <div class="onboard-step"><div class="onboard-step-num">3</div><span>The recipe is automatically imported ✨</span></div>
    </div>`
  },
  {
    icon: '🛒', title: 'Nákupný zoznam', titleFr: "Liste de courses", titleEn: 'Shopping List',
    titleCs: "Nákupní seznam", subCs: "Rozděl potraviny do kategorií a odškrtávej je přímo v obchodě.",
    titlePl: "Lista zakupów", subPl: "Posortuj produkty według kategorii i odznaczaj je podczas zakupów.",
    titleDe: "Einkaufsliste", subDe: "Sortiere deine Artikel nach Kategorien und hake sie direkt beim Einkaufen ab.",
    titleEs: "Lista de compras", subEs: "Ordena los productos por categorías y márcalos conforme los compres.",
    sub: 'Vytvor si zoznam potravín, rozdeľ ho do kategórií a odškrtávaj priamo v obchode.',
    subFr: "Créez vos listes par catégorie et cochez vos achats en magasin.", subEn: 'Create grocery lists, organize by categories, and check off items in the store.',
    mockup: `<div class="onboard-mockup">
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">🥦 Zelenina</div><div class="onboard-mockup-item">2/5 ✅</div></div>
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">🥩 Mäso</div><div class="onboard-mockup-item">0/3</div></div>
      <div class="onboard-mockup-bar"><div style="background:var(--success);width:40%;height:100%;border-radius:2px;"></div></div>
    </div>`,
    mockupEn: `<div class="onboard-mockup">
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">🥦 Vegetables</div><div class="onboard-mockup-item">2/5 ✅</div></div>
      <div class="onboard-mockup-row"><div class="onboard-mockup-item">🥩 Meat</div><div class="onboard-mockup-item">0/3</div></div>
      <div class="onboard-mockup-bar"><div style="background:var(--success);width:40%;height:100%;border-radius:2px;"></div></div>
    </div>`
  },
  {
    icon: '✅', title: 'Úlohy', titleFr: "Tâches", titleEn: 'Tasks',
    titleCs: "Úkoly", subCs: "Měj každý den přehled o tom, co uvařit, nakoupit a zařídit.",
    titlePl: "Zadania", subPl: "Sprawdzaj na bieżąco, co ugotować, kupić i załatwić.",
    titleDe: "Aufgaben", subDe: "Behalte im Blick, was du heute kochen, einkaufen und erledigen möchtest.",
    titleEs: "Tareas", subEs: "Lleva un registro de lo que toca cocinar, comprar y hacer cada día.",
    sub: 'Maj prehľad o tom, čo treba uvariť, nakúpiť a vybaviť — každý deň.',
    subFr: "Gardez une vue sur les repas à préparer, les courses et les tâches du jour.", subEn: 'Keep track of what to cook, buy, and organize. Every day.',
    mockup: `<div class="onboard-mockup" style="text-align:left;">
      <div style="font-size:.7rem;">📅 Dnes</div>
      <div style="background:var(--bg);border-radius:6px;padding:.3rem;margin:.2rem 0;font-size:.68rem;">☐ Tvoja úloha <span style="color:var(--primary-light);float:right;">●</span></div>
      <div style="background:var(--bg);border-radius:6px;padding:.3rem;font-size:.68rem;opacity:.5;">Žiadne demo dáta</div>
      <div style="font-size:.65rem;color:var(--text3);text-align:center;margin-top:.3rem;">Reálne úlohy po pridaní</div>
    </div>`,
    mockupEn: `<div class="onboard-mockup" style="text-align:left;">
      <div style="font-size:.7rem;">📅 Today</div>
      <div style="background:var(--bg);border-radius:6px;padding:.3rem;margin:.2rem 0;font-size:.68rem;">☐ Your task <span style="color:var(--primary-light);float:right;">●</span></div>
      <div style="background:var(--bg);border-radius:6px;padding:.3rem;font-size:.68rem;opacity:.5;">No demo data</div>
      <div style="font-size:.65rem;color:var(--text3);text-align:center;margin-top:.3rem;">Real tasks after adding</div>
    </div>`
  },
  {
    icon: '✨', title: 'Všetko pripravené!', titleFr: "Tout est prêt !", titleEn: 'All set!',
    titleCs: "Všechno je připravené!", subCs: "Můžeš začít plánovat a vařit. Dobrou chuť!",
    titlePl: "Wszystko gotowe!", subPl: "Możesz już planować i gotować. Smacznego!",
    titleDe: "Alles bereit!", subDe: "Jetzt kannst du planen und kochen. Guten Appetit!",
    titleEs: "¡Todo listo!", subEs: "Ya puedes planificar y cocinar. ¡Buen provecho!",
    sub: 'Môžeš začať plánovať, variť a organizovať. Dobrú chuť!',
    subFr: "Vous pouvez commencer à planifier et à cuisiner. Bon appétit !", subEn: 'You\'re ready to plan, cook, and organize. Enjoy your meal!',
    mockup: `<div style="font-size:4rem;margin-top:.5rem;">🍽️</div>`
  },
];

let _onboardIndex = 0;
function showOnboarding(forceShow) {
  if (!forceShow && localStorage.getItem('onboardingCompleted') === '1') return;
  const existing = document.getElementById('onboarding-overlay');
  if (existing) existing.remove();
  const ov = document.createElement('div');
  ov.id = 'onboarding-overlay';
  ov.className = 'active';
  ov.innerHTML = `<div class="onboard-slides" id="onboard-slides"></div>
    <div class="onboard-footer">
      <button type="button" class="onboard-btn onboard-btn-ghost" id="onboard-skip" onclick="closeOnboarding()"></button>
      <div class="onboard-dots" id="onboard-dots"></div>
      <button class="onboard-btn onboard-btn-primary" id="onboard-next">${t('Ďalej →', 'Next →')}</button>
    </div>`;
  document.body.appendChild(ov);
  _onboardIndex = 0;
  renderOnboardSlide();
  document.getElementById('onboard-next').onclick = nextOnboardSlide;
  let start;
  ov.addEventListener('touchstart', event => { start = event.touches[0]; }, { passive: true });
  ov.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  ov.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) nextOnboardSlide();
    else prevOnboardSlide();
  }, { passive: true });
}

function renderOnboardSlide() {
  const slides = document.getElementById('onboard-slides');
  const s = ONBOARDING_SLIDES[_onboardIndex];
  const l = lang;
  slides.innerHTML = ONBOARDING_SLIDES.map((s2, i) => {
    let cls = 'onboard-slide';
    if (i < _onboardIndex) cls += ' prev';
    else if (i > _onboardIndex) cls += ' next';
    const title = l === 'es' ? s2.titleEs : l === 'de' ? s2.titleDe : l === 'pl' ? s2.titlePl : l === 'cs' ? s2.titleCs : l === 'fr' ? s2.titleFr : l === 'en' ? s2.titleEn : s2.title;
    const sub = l === 'es' ? s2.subEs : l === 'de' ? s2.subDe : l === 'pl' ? s2.subPl : l === 'cs' ? s2.subCs : l === 'fr' ? s2.subFr : l === 'en' ? s2.subEn : s2.sub;
    const mockup = s2.langPicker
      ? `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem;margin-top:1rem;width:min(100%,22rem);">
          <button id="onboard-lang-en" aria-pressed="${l === 'en'}" onclick="event.stopPropagation();pickOnboardLang('en')" style="padding:.55rem .35rem;min-height:44px;border-radius:12px;border:2px solid var(--border);background:var(--surface);color:var(--text);font-size:.92rem;font-weight:700;cursor:pointer;overflow-wrap:anywhere;">🇬🇧 English</button>
          <button id="onboard-lang-sk" aria-pressed="${l === 'sk'}" onclick="event.stopPropagation();pickOnboardLang('sk')" style="padding:.55rem .35rem;min-height:44px;border-radius:12px;border:2px solid var(--border);background:var(--surface);color:var(--text);font-size:.92rem;font-weight:700;cursor:pointer;overflow-wrap:anywhere;">🇸🇰 Slovenčina</button>
          <button id="onboard-lang-fr" aria-pressed="${l === 'fr'}" onclick="event.stopPropagation();pickOnboardLang('fr')" style="padding:.55rem .35rem;min-height:44px;border-radius:12px;border:2px solid var(--border);background:var(--surface);color:var(--text);font-size:.92rem;font-weight:700;cursor:pointer;overflow-wrap:anywhere;">🇫🇷 Français</button>
          <button id="onboard-lang-cs" aria-pressed="${l === 'cs'}" onclick="event.stopPropagation();pickOnboardLang('cs')" style="padding:.55rem .35rem;min-height:44px;border-radius:12px;border:2px solid var(--border);background:var(--surface);color:var(--text);font-size:.92rem;font-weight:700;cursor:pointer;overflow-wrap:anywhere;">🇨🇿 Čeština</button>
          <button id="onboard-lang-pl" aria-pressed="${l === 'pl'}" onclick="event.stopPropagation();pickOnboardLang('pl')" style="padding:.55rem .35rem;min-height:44px;border-radius:12px;border:2px solid var(--border);background:var(--surface);color:var(--text);font-size:.92rem;font-weight:700;cursor:pointer;overflow-wrap:anywhere;">🇵🇱 Polski</button>
          <button id="onboard-lang-de" aria-pressed="${l === 'de'}" onclick="event.stopPropagation();pickOnboardLang('de')" style="padding:.55rem .35rem;min-height:44px;border-radius:12px;border:2px solid var(--border);background:var(--surface);color:var(--text);font-size:.92rem;font-weight:700;cursor:pointer;overflow-wrap:anywhere;">🇩🇪 Deutsch</button>
          <button id="onboard-lang-es" aria-pressed="${l === 'es'}" onclick="event.stopPropagation();pickOnboardLang('es')" style="padding:.55rem .35rem;min-height:44px;border-radius:12px;border:2px solid var(--border);background:var(--surface);color:var(--text);font-size:.92rem;font-weight:700;cursor:pointer;overflow-wrap:anywhere;">🇪🇸 Español</button>
        </div>`
      : ['es', 'de', 'pl', 'cs', 'fr'].includes(l) ? '' : l === 'en' && s2.mockupEn ? s2.mockupEn : s2.mockup || '';
    return `<div class="${cls}"><div class="onboard-illustration">${s2.icon}</div><div class="onboard-title">${title}</div><div class="onboard-sub">${sub}</div>${mockup}</div>`;
  }).join('');
  // Dots
  const dots = document.getElementById('onboard-dots');
  dots.innerHTML = ONBOARDING_SLIDES.map((_, i) => `<div class="onboard-dot${i === _onboardIndex ? ' active' : ''}"></div>`).join('');
  // Button
  const btn = document.getElementById('onboard-next');
  const isLast = _onboardIndex === ONBOARDING_SLIDES.length - 1;
  const skip = document.getElementById('onboard-skip');
  skip.hidden = isLast;
  skip.textContent = l === 'es' ? 'Omitir' : l === 'de' ? 'Überspringen' : l === 'pl' ? 'Pomiń' : l === 'cs' ? 'Přeskočit' : l === 'fr' ? 'Passer' : t('Preskočiť', 'Skip');
  btn.textContent = isLast ? (l==='es'?'Empezar a usar Mealnest':l==='de'?'Mealnest starten':l==='pl'?'Zacznij korzystać z Mealnest':l==='cs'?'Začít používat Mealnest':l==='fr'?'Commencer':l==='en'?'Start using Mealnest':'Začať používať') : (l==='es'?'Siguiente →':l==='de'?'Weiter →':l==='pl'?'Dalej →':l==='cs'?'Další →':l==='fr'?'Suivant →':l==='en'?'Next →':'Ďalej →');
}

function nextOnboardSlide() {
  if (_onboardIndex < ONBOARDING_SLIDES.length - 1) { _onboardIndex++; renderOnboardSlide(); }
  else closeOnboarding();
}
function prevOnboardSlide() {
  if (_onboardIndex > 0) { _onboardIndex--; renderOnboardSlide(); }
}
function closeOnboarding() {
  document.getElementById('onboarding-overlay')?.remove();
  localStorage.setItem('onboardingCompleted', '1');
  openPendingSharedRecipe();
}

function pickOnboardLang(l) {
  appSettings.lang = l;
  saveSettings();
  renderOnboardSlide();
}

// Show onboarding on first visit (after data loads)
setTimeout(() => showOnboarding(), 300);

