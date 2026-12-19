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
    icon: '🍽️',
    title: 'Naplánuj si prvé jedlo',
    titleEn: 'Plan your first meal',
    titleFr: 'Planifiez votre premier repas',
    titleCs: 'Naplánuj si první jídlo',
    titlePl: 'Zaplanuj pierwszy posiłek',
    titleDe: 'Plane deine erste Mahlzeit',
    titleEs: 'Planifica tu primera comida',
    sub: 'Vyber recept alebo pridaj vlastné jedlo. Suroviny z receptu môžeš potom pridať do nákupného zoznamu.',
    subEn: 'Choose a recipe or add your own meal. You can then add ingredients from the recipe to your shopping list.',
    subFr: 'Choisissez une recette ou ajoutez votre propre repas. Vous pourrez ensuite ajouter les ingrédients de la recette à votre liste de courses.',
    subCs: 'Vyber recept nebo přidej vlastní jídlo. Suroviny z receptu pak můžeš přidat do nákupního seznamu.',
    subPl: 'Wybierz przepis lub dodaj własny posiłek. Składniki z przepisu możesz potem dodać do listy zakupów.',
    subDe: 'Wähle ein Rezept oder füge eine eigene Mahlzeit hinzu. Danach kannst du Zutaten aus dem Rezept zur Einkaufsliste hinzufügen.',
    subEs: 'Elige una receta o añade una comida propia. Después puedes añadir los ingredientes de la receta a tu lista de la compra.',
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
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-labelledby', 'onboard-active-title');
  ov.innerHTML = `<div class="onboard-slides" id="onboard-slides"></div>
    <div class="onboard-footer">
      <button type="button" class="onboard-btn onboard-btn-ghost" id="onboard-skip" onclick="closeOnboarding()"></button>
      <div class="onboard-dots" id="onboard-dots" aria-hidden="true"></div>
      <button type="button" class="onboard-btn onboard-btn-primary" id="onboard-next">${t('Ďalej →', 'Next →')}</button>
    </div>`;
  document.body.appendChild(ov);
  _onboardIndex = 0;
  renderOnboardSlide();
  document.getElementById('onboard-next').onclick = nextOnboardSlide;
  ov.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOnboarding();
    } else if (event.key === 'Tab') {
      const buttons = [...ov.querySelectorAll('button:not([disabled])')].filter(button => !button.closest('[inert]'));
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement?.id === 'onboard-active-title')) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  document.getElementById('onboard-active-title').focus({ preventScroll: true });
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
  const l = lang;
  slides.innerHTML = ONBOARDING_SLIDES.map((s2, i) => {
    let cls = 'onboard-slide';
    if (i < _onboardIndex) cls += ' prev';
    else if (i > _onboardIndex) cls += ' next';
    const title = l === 'es' ? s2.titleEs : l === 'de' ? s2.titleDe : l === 'pl' ? s2.titlePl : l === 'cs' ? s2.titleCs : l === 'fr' ? s2.titleFr : l === 'en' ? s2.titleEn : s2.title;
    const sub = l === 'es' ? s2.subEs : l === 'de' ? s2.subDe : l === 'pl' ? s2.subPl : l === 'cs' ? s2.subCs : l === 'fr' ? s2.subFr : l === 'en' ? s2.subEn : s2.sub;
    const mockup = s2.langPicker
      ? `<div class="onboard-language-grid">
          <button id="onboard-lang-en" aria-pressed="${l === 'en'}" onclick="event.stopPropagation();pickOnboardLang('en')">🇬🇧 English</button>
          <button id="onboard-lang-sk" aria-pressed="${l === 'sk'}" onclick="event.stopPropagation();pickOnboardLang('sk')">🇸🇰 Slovenčina</button>
          <button id="onboard-lang-fr" aria-pressed="${l === 'fr'}" onclick="event.stopPropagation();pickOnboardLang('fr')">🇫🇷 Français</button>
          <button id="onboard-lang-cs" aria-pressed="${l === 'cs'}" onclick="event.stopPropagation();pickOnboardLang('cs')">🇨🇿 Čeština</button>
          <button id="onboard-lang-pl" aria-pressed="${l === 'pl'}" onclick="event.stopPropagation();pickOnboardLang('pl')">🇵🇱 Polski</button>
          <button id="onboard-lang-de" aria-pressed="${l === 'de'}" onclick="event.stopPropagation();pickOnboardLang('de')">🇩🇪 Deutsch</button>
          <button id="onboard-lang-es" aria-pressed="${l === 'es'}" onclick="event.stopPropagation();pickOnboardLang('es')">🇪🇸 Español</button>
        </div>`
      : `${measurePicker()}<button type="button" class="onboard-btn onboard-btn-ghost onboard-change-language" onclick="prevOnboardSlide()">${esc(t('onboardingChangeLanguage'))}</button>`;
    const current = i === _onboardIndex;
    return `<div class="${cls}"${current ? '' : ' inert aria-hidden="true"'}><div class="onboard-illustration" aria-hidden="true">${s2.icon}</div><h2 class="onboard-title"${current ? ' id="onboard-active-title" tabindex="-1"' : ''}>${title}</h2><p class="onboard-sub">${sub}</p>${mockup}</div>`;
  }).join('');
  // Dots
  const dots = document.getElementById('onboard-dots');
  dots.innerHTML = ONBOARDING_SLIDES.map((_, i) => `<div class="onboard-dot${i === _onboardIndex ? ' active' : ''}"></div>`).join('');
  // Button
  const btn = document.getElementById('onboard-next');
  const isLast = _onboardIndex === ONBOARDING_SLIDES.length - 1;
  const skip = document.getElementById('onboard-skip');
  skip.textContent = l === 'es' ? 'Omitir' : l === 'de' ? 'Überspringen' : l === 'pl' ? 'Pomiń' : l === 'cs' ? 'Přeskočit' : l === 'fr' ? 'Passer' : t('Preskočiť', 'Skip');
  btn.textContent = isLast ? ({ sk: 'Otvoriť plán', en: 'Open planner', fr: 'Ouvrir le planning', cs: 'Otevřít plán', pl: 'Otwórz plan', de: 'Plan öffnen', es: 'Abrir el plan' })[l] : (l==='es'?'Siguiente →':l==='de'?'Weiter →':l==='pl'?'Dalej →':l==='cs'?'Další →':l==='fr'?'Suivant →':l==='en'?'Next →':'Ďalej →');
}

function nextOnboardSlide() {
  if (_onboardIndex < ONBOARDING_SLIDES.length - 1) {
    _onboardIndex++;
    renderOnboardSlide();
    document.getElementById('onboard-active-title').focus({ preventScroll: true });
  } else closeOnboarding(true);
}
function prevOnboardSlide() {
  if (_onboardIndex > 0) {
    _onboardIndex--;
    renderOnboardSlide();
    document.getElementById('onboard-active-title').focus({ preventScroll: true });
  }
}
function closeOnboarding(openPlanner = false) {
  document.getElementById('onboarding-overlay')?.remove();
  localStorage.setItem('onboardingCompleted', '1');
  if (openPlanner && !pendingSharedRecipe) {
    switchTab('planner');
    document.getElementById('weekly-title').focus({ preventScroll: true });
  } else openPendingSharedRecipe();
}

function pickOnboardLang(l) {
  const hadKeyboardFocus = document.activeElement?.id === 'onboard-lang-' + l;
  appSettings.lang = l;
  saveSettings();
  renderOnboardSlide();
  if (hadKeyboardFocus && !document.getElementById('locale-catalog-dialog')?.open)
    document.getElementById('onboard-lang-' + l)?.focus({ preventScroll: true });
}

// Show onboarding on first visit (after data loads)
setTimeout(() => showOnboarding(), 300);

