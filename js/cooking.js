// Mealnest — Cooking mode, timer, voice
// ==========================================

// Read the first explicit, unambiguous duration. Only adjacent, descending
// units are combined ("1 h 20 min", not "1 h and then 20 min").
function cookingStepDurationSeconds(text) {
  const source = String(text || '').toLowerCase().normalize('NFD')
    .replace(/\ba\u0300(?=\s)/g, 'to').replace(/\p{M}/gu, '');
  const amounts = /((?:\d+\s*)?[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:[.,]\d+)?|[.,]\d+)\s*(h(?:ours?|rs?|od(?:in(?:a|y|u|ou|ami)?)?|eur(?:es?)?|oras?)?|stunden?|std|godz(?:in(?:a|e|y|ami)?)?|min(?:uten|utes?|ut(?:a|e|u|y|ach|ami|os?)?)?|s(?:ec(?:onds?|ondes?|undos?)?|ek(?:und(?:a|e|u|y|en|os?)?)?)?)(?!\p{L})/gu;
  const scale = unit => /^(?:h|stund|std|godz)/.test(unit) ? 3600 : /^m/.test(unit) ? 60 : 1;
  const fractions = {'¼':1/4,'½':1/2,'¾':3/4,'⅓':1/3,'⅔':2/3,'⅛':1/8,'⅜':3/8,'⅝':5/8,'⅞':7/8};
  const dashedRange = /^\s*[-–—−/]\s*$/;
  const namedRange = /^\s*(?:to|up to|az(?: do)?|do|bis(?: zu)?|hasta|through|or|albo|oder|ou|alebo|nebo|o)\s*$/;
  const abbreviation = /^(?:h|hrs?|hod|std|godz|min|s|sec|sek)$/;
  let total = 0, lastEnd = 0, lastScale = Infinity, lastUnit = '', between = false;
  for (const match of source.matchAll(amounts)) {
    let gap = source.slice(lastEnd, match.index);
    const unitScale = scale(match[2]);
    if (!total) {
      if (/[\p{L}\p{N}.,/]$/u.test(gap)) continue;
      if (/(?:\d\s*(?:[-–—−/]|to|up to|az(?: do)?|do|bis(?: zu)?|a|hasta)\s*|[-−]\s*)$/.test(gap)) return 0;
      between = /\b(?:between|entre|zwischen|medzi|mezi|miedzy)\s*$/.test(gap);
    } else {
      if (abbreviation.test(lastUnit)) gap = gap.replace(/^\./, '');
      const joining = /^\s*(?:,\s*|(?:and|a|et|i|und|y)\s+)?$/.test(gap);
      if (dashedRange.test(gap) || namedRange.test(gap) || (joining && between) ||
        (/^\s*a\s+$/.test(gap) && unitScale >= lastScale)) return 0;
      if (!joining || unitScale >= lastScale) break;
    }
    const fraction = fractions[match[1].at(-1)];
    const amount = fraction ? Number(match[1].slice(0, -1)) + fraction : Number(match[1].replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    total += amount * unitScale;
    lastScale = unitScale;
    lastEnd = match.index + match[0].length;
    lastUnit = match[2];
  }
  // Don't offer a partial timer for an unsupported compact tail ("1h20").
  if (/^\d/.test(source.slice(lastEnd))) return 0;
  return total > 0 && total <= 999 * 60 ? Math.round(total) : 0;
}

function formatCookingDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  return `${String(mins).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function cookingVoiceAvailable(SpeechRecognition) {
  return ['en', 'sk'].includes(lang) && typeof SpeechRecognition === 'function';
}

// ======================== COOKING MODE ========================
function cookingProgressKey(id, meal = shoppingMeal) {
  return 'cookingProgress:' + JSON.stringify([familyCode, id, meal]);
}
function openCookingMode() {
  cookingRecipeId = viewingId;
  cookingStep = 0;
  const r = recipes.find(rec => rec.id === cookingRecipeId);
  if (!r) return;
  const progress = readLocalState(cookingProgressKey(r.id));
  if (progress && progress.steps === JSON.stringify(r.steps) && Number.isInteger(progress.step) &&
      progress.step > 0 && progress.step < r.steps.length && Date.now() - progress.time < 86400000) {
    return showConfirmModal(continuityText('resume') + ' ' + (progress.step + 1) + '?','chef',
      decisionLabel('resume'),()=>begin(progress.step),()=>begin(0),decisionLabel('restart'));
  }
  begin(0);
  function begin(step) {
    if (viewingId !== r.id) return;
    cookingStep = step;
    document.getElementById('detail-modal').classList.remove('active');
    document.getElementById('cooking-mode').classList.add('active');
    renderCookingStep();
  }
}

function renderCookingStep() {
  const r = recipes.find(rec => rec.id === cookingRecipeId);
  if (!r) return;
  const voice = document.getElementById('voice-btn');
  voice.style.display = cookingVoiceAvailable(window.SpeechRecognition || window.webkitSpeechRecognition) ? '' : 'none';
  const total = r.steps.length;
  writeLocalState(cookingProgressKey(r.id), cookingStep ? {step:cookingStep, time:Date.now(), steps:JSON.stringify(r.steps)} : null);
  const name = usesRecipeCatalog(lang) ? localizedRecipeField(r, 'name') : lang === 'en' && r.nameEn ? r.nameEn : r.name;
  const stps = (usesRecipeCatalog(lang) ? localizedRecipeField(r, 'steps') : lang === "en" && r.stepsEn ? r.stepsEn : r.steps) || [];
  document.getElementById('cooking-title').innerHTML = dishHeading(name);
  document.getElementById('cooking-duration').innerHTML = r.time ? dishTime(r.time) : '';
  document.getElementById('cooking-mode').style.setProperty('--step-count', total);
  const imgEl = document.getElementById('cooking-img');
  if (imgEl.dataset.recipeId !== String(r.id)) {
    imgEl.outerHTML = `<div id="cooking-img" class="cooking-img" data-recipe-id="${escAttr(String(r.id))}"></div>`;
    const node = document.getElementById('cooking-img');
    const image = getRecipeImageSource(r);
    const credit = image && renderRecipeImageCredit(r, image);
    const creditEl = document.getElementById('cooking-image-credit');
    creditEl.innerHTML = credit || '';
    if (image) node.innerHTML = `<img src="${escAttr(image)}" alt="" decoding="async" onload="this.classList.add('loaded')" onerror="document.getElementById('cooking-image-credit').replaceChildren();this.remove()">`;
  }
  document.getElementById('cooking-step-indicator').textContent = `${lang==='es'?'Paso':lang==='de'?'Schritt':lang==='pl'?'Krok':lang==='fr'?'Étape':lang==='en'?'Step':'Krok'} ${cookingStep+1}/${total}`;
  document.getElementById('cooking-step-text').textContent = displayRecipeMeasures(stps[cookingStep]);
  document.getElementById('cooking-step-text').scrollTop = 0;
  document.getElementById('cooking-step-count').textContent = `${cookingStep+1}/${total}`;
  document.getElementById('cooking-progress-bar').style.width = `${((cookingStep+1)/total)*100}%`;
  document.getElementById('cooking-prev').disabled = cookingStep === 0;
  document.getElementById('cooking-next').innerHTML = cookingStep === total-1 ? `✓ ${lang==='es'?'Listo' : lang==='de'?'Fertig' : lang==='pl'?'Gotowe' : lang==='cs'?'Hotovo':lang==='fr'?'Terminé':lang==='en'?'Done':'Hotovo'}` : `${lang==='es'?'Siguiente' : lang==='de'?'Weiter' : lang==='pl'?'Dalej' : lang==='cs'?'Další':lang==='fr'?'Suivant':lang==='en'?'Next':'Ďalší'} →`;
  const stepDuration = cookingStepDurationSeconds(stps[cookingStep]);
  const timerBtn = document.getElementById('cooking-timer-btn');
  if (stepDuration) {
    timerBtn.style.display = 'inline-flex';
    timerBtn.textContent = `⏱ ${formatCookingDuration(stepDuration)}`;
    timerBtn.onclick = () => {
      if (!cookingTimerRunning) return startTimer(stepDuration);
      showConfirmModal(continuityText('timer')+'\n'+formatCookingDuration(cookingTimerSeconds)+' → '+formatCookingDuration(stepDuration),
        'chef',formatCookingDuration(stepDuration),()=>startTimer(stepDuration));
    };
  } else {
    timerBtn.style.display = 'none';
    timerBtn.onclick = null;
  }
}

function cookingNext() {
  const r = recipes.find(rec => rec.id === cookingRecipeId);
  if (!r) return;
  if (cookingStep < r.steps.length - 1) { cookingStep++; renderCookingStep(); }
  else closeCookingMode(false, () => {
    writeLocalState(cookingProgressKey(r.id), null);
    logCooking(r.id);
    showToast(t('cookingDone'),'success');
  });
}
function cookingPrev() { if (cookingStep > 0) { cookingStep--; renderCookingStep(); } }

document.addEventListener('keydown', function(e) {
  if (document.querySelector('#confirm-modal[open]') || !document.getElementById('cooking-mode').classList.contains('active')) return;
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest?.('button, a, input, select, textarea')) return;
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cookingNext(); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); cookingPrev(); }
  if (e.key === 'Escape') { closeCookingMode(); }
});

function closeCookingMode(approved = false, afterClose) {
  if (cookingTimerRunning && approved !== true) {
    const message = ({
      sk:'Zavretím varenia zastavíš časovač. Pokračovať?',en:'Closing cooking mode stops the timer. Continue?',
      fr:'Quitter le mode cuisine arrête le minuteur. Continuer ?',cs:'Zavřením vaření zastavíš časovač. Pokračovat?',
      de:'Beim Schließen des Kochmodus stoppt der Timer. Fortfahren?',pl:'Zamknięcie trybu gotowania zatrzyma minutnik. Kontynuować?',
      es:'Al cerrar el modo de cocina se detendrá el temporizador. ¿Continuar?'
    })[lang];
    showConfirmModal(message,'⚠️',t('uiClose'),()=>closeCookingMode(true,afterClose));
    return false;
  }
  document.getElementById('cooking-mode').classList.remove('active');
  const photo = document.getElementById('cooking-img');
  photo.outerHTML = '<div id="cooking-img" class="cooking-img"></div>';
  document.getElementById('cooking-image-credit').replaceChildren();
  stopTimer();
  stopVoice();
  if (location.hash === '#recipe-' + cookingRecipeId && viewingId === cookingRecipeId) {
    openModal('detail-modal');
    document.querySelector('#detail-modal [onclick="openCookingMode()"]')?.focus({ preventScroll: true });
  }
  afterClose?.();
  return true;
}

// ======================== TIMER ========================
function toggleTimer() {
  if (cookingTimerRunning) { stopTimer(); }
  else {
    const mins = prompt(t('Časovač (minúty):', 'Timer (minutes):'), '5');
    if (mins === null) return;
    const val = Number(mins);
    if (!/^\d+$/.test(mins.trim()) || !Number.isInteger(val) || val < 1 || val > 999) { showToast(t('Zadaj 1-999 minút.', 'Enter 1-999 minutes.'),'warning'); return; }
    startTimer(val * 60);
  }
}

function startTimer(seconds) {
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 999 * 60) return;
  // Starting another duration replaces the original interval, rather than
  // creating a second tick source. Wall-clock time survives tab throttling.
  stopTimer();
  const until = Date.now() + seconds * 1000;
  cookingTimerSeconds = seconds;
  cookingTimerRunning = true;
  document.getElementById('cooking-timer').classList.add('running');
  updateTimerDisplay();
  cookingTimer = setInterval(() => {
    cookingTimerSeconds = Math.ceil((until - Date.now()) / 1000);
    if (cookingTimerSeconds <= 0) { stopTimer(); showToast('⏰ '+(t('Timer dobehol!', 'Time up!')),'warning'); }
    else updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  cookingTimerRunning = false;
  cookingTimerSeconds = 0;
  if (cookingTimer !== null) { clearInterval(cookingTimer); cookingTimer = null; }
  const timer = document.getElementById('cooking-timer');
  timer.classList.remove('running');
  timer.style.color = '';
  timer.textContent = '⏱️ 00:00';
}

function updateTimerDisplay() {
  document.getElementById('cooking-timer').textContent = `⏱️ ${formatCookingDuration(cookingTimerSeconds)}`;
  if (cookingTimerSeconds <= 60) document.getElementById('cooking-timer').style.color = '#ef4444';
  else document.getElementById('cooking-timer').style.color = '';
}

// ======================== VOICE ========================
function toggleVoice() {
  if (voiceSearchListening) stopVoiceSearch();
  if (voiceListening) { stopVoice(); return; }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!cookingVoiceAvailable(SpeechRecognition)) return;
  const recognition = new SpeechRecognition();
  voiceRecognition = recognition;
  recognition.lang = lang === 'en' ? 'en-US' : 'sk-SK';
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.onresult = function(e) {
    if (voiceRecognition !== recognition) return;
    const txt = e.results[e.results.length-1][0].transcript.toLowerCase();
    if (txt.includes('next') || txt.includes('ďalší') || txt.includes('dalej') || txt.includes('hotovo') || txt.includes('done')) cookingNext();
    if (txt.includes('previous') || txt.includes('predošlý') || txt.includes('späť') || txt.includes('back')) cookingPrev();
    if (txt.includes('close') || txt.includes('zavrieť') || txt.includes('koniec') || txt.includes('exit')) closeCookingMode();
    if (txt.includes('timer') || txt.includes('časovač')) toggleTimer();
    if (txt.includes('stop') || txt.includes('halt')) stopTimer();
  };
  recognition.onend = recognition.onerror = () => { if (voiceRecognition === recognition) stopVoice(); };
  try { recognition.start(); }
  catch { stopVoice(); return; }
  voiceListening = true;
  document.getElementById('voice-btn').classList.add('listening');
  document.getElementById('voice-btn').textContent = '🎤';
}

function stopVoice() {
  const recognition = voiceRecognition;
  voiceRecognition = null;
  if (recognition) { try { recognition.stop(); } catch(e) {} }
  voiceListening = false;
  document.getElementById('voice-btn').classList.remove('listening');
  document.getElementById('voice-btn').textContent = '🎤';
}



// ======================== VOICE SEARCH ========================
function toggleVoiceSearch() {
  if (voiceListening) stopVoice();
  if (voiceSearchListening) { stopVoiceSearch(); return; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast(t('Hlasové vyhľadávanie nie je podporené.', 'Voice search not supported.'),'warning'); return; }
  voiceSearch = new SR();
  voiceSearch.lang = lang === 'es' ? 'es-ES' : lang === 'de' ? 'de-DE' : lang === 'pl' ? 'pl-PL' : lang === 'cs' ? 'cs-CZ' : lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'sk-SK';
  voiceSearch.interimResults = false;
  voiceSearch.onresult = function(e) {
    const txt = e.results[0][0].transcript;
    document.getElementById('search').value = txt;
    document.getElementById('search-clear').style.display = txt ? 'block' : 'none';
    render();
    stopVoiceSearch();
  };
  voiceSearch.onerror = function() { stopVoiceSearch(); };
  voiceSearch.start();
  voiceSearchListening = true;
  document.getElementById('voice-search-btn').textContent = '🎤';
  document.getElementById('voice-search-btn').style.background = '#ef4444';
  document.getElementById('voice-search-btn').style.color = '#fff';
}

function stopVoiceSearch() {
  if (voiceSearch) { try { voiceSearch.stop(); } catch(e) {} voiceSearch = null; }
  voiceSearchListening = false;
  const btn = document.getElementById('voice-search-btn');
  if (btn) { btn.textContent = '🎤'; btn.style.background = ''; btn.style.color = ''; }
}

