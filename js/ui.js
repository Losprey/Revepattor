// Mealnest — Modals, toasts, animations, gestures
// ==========================================

// ======================== MODALS ========================
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
  if (id === 'detail-modal' && location.hash.startsWith('#recipe-')) {
    const tab = localStorage.getItem('lastTab') || 'home';
    history.replaceState({ tab }, '', '#tab-' + tab);
  }
}
function toggleRecipeAiTools() {
  const tools = document.getElementById('recipe-ai-tools');
  const toggle = document.querySelector('.recipe-ai-toggle');
  if (!tools) return;
  const isOpen = tools.classList.toggle('active');
  if (toggle) toggle.classList.toggle('btn-primary', isOpen);
}

function toggleRecipeMoreTools() {
  const tools = document.getElementById('recipe-more-tools');
  const aiTools = document.getElementById('recipe-ai-tools');
  const toggle = document.querySelector('.recipe-more-toggle');
  if (!tools) return;
  const isOpen = tools.classList.toggle('active');
  if (toggle) toggle.classList.toggle('btn-primary', isOpen);
  if (!isOpen && aiTools) aiTools.classList.remove('active');
}
// Close any overlay/modal/sheet by tapping outside the content
document.addEventListener('click', function(e) {
  // Modal overlays (class="modal-overlay")
  var modalOv = e.target.closest('.modal-overlay');
  if (modalOv && e.target === modalOv) {
    closeModal(modalOv.id);
    return;
  }
  // Sheet overlays (class="sheet-overlay")
  var sheetOv = e.target.closest('.sheet-overlay');
  if (sheetOv && e.target === sheetOv) {
    sheetOv.classList.remove('active');
    return;
  }
  // Login overlay (id="login-overlay")
  if (e.target.id === 'login-overlay') {
    // Don't close login — user must pick option
    return;
  }
  // Confirm modal (id="confirm-modal")
  var confirmEl = e.target.closest('#confirm-modal');
  if (confirmEl && e.target === confirmEl) {
    closeConfirmModal();
    return;
  }
  // Cooking mode (id="cooking-mode")
  var cookOv = e.target.closest('#cooking-mode');
  if (cookOv && e.target === cookOv) {
    closeCookingMode();
    return;
  }
});

// =================== SKELETON HELPERS ===================
function renderSkeletonGrid(container, count) {
  if (!container) return;
  count = count || 6;
  let html = '<div class="skeleton-grid">';
  for (let i = 0; i < count; i++) {
    html += '<div class="skeleton-card"><div class="skeleton-img"></div><div class="skeleton-body"><div class="skeleton-line"></div><div class="skeleton-line-short"></div></div></div>';
  }
  html += '</div>';
  container.innerHTML = html;
}

function renderSkeletonPlanner(container) {
  if (!container) return;
  let html = '';
  for (let i = 0; i < 3; i++) {
    html += '<div class="skeleton-planner-day"><div class="skeleton-line" style="width:40%"></div><div class="skeleton-row"></div><div class="skeleton-row"></div><div class="skeleton-row"></div></div>';
  }
  container.innerHTML = html;
}

function renderSkeletonShopping(container) {
  if (!container) return;
  container.innerHTML = '<div class="skeleton-shopping"><div class="skeleton-summary"></div><div class="skeleton-cat"></div><div class="skeleton-cat"></div><div class="skeleton-cat"></div></div>';
}

function animateSkeletonOut(container) {
  if (!container) return;
  container.querySelectorAll('.skeleton-grid, .skeleton-planner-day, .skeleton-shopping').forEach(function(el) {
    el.style.transition = 'opacity .25s ease, transform .25s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(function() { el.remove(); }, 280);
  });
}

function applyPageTransition(el, duration) {
  if (!el) return;
  duration = duration || 400;
  el.style.animation = 'none';
  void el.offsetHeight;
  el.style.animation = 'pageEnter ' + duration + 'ms cubic-bezier(.22,1,.36,1) both';
}

// =================== COUNT-UP ANIMATION ===================
function animateCountUp(el, target) {
  if (!el) return;
  target = parseInt(target) || 0;
  var current = 0;
  var step = Math.max(1, Math.floor(target / 30));
  var duration = 800;
  var interval = Math.max(10, Math.floor(duration / (target / step)));
  if (target < 1) { el.textContent = '0'; return; }
  var timer = setInterval(function() {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = current;
  }, interval);
}

function springBounce(el) {
  if (!el) return;
  el.classList.remove('spring-bounce');
  void el.offsetWidth;
  el.classList.add('spring-bounce');
}

function microCheckmark(el) {
  if (!el) return;
  el.classList.remove('check-pop');
  void el.offsetWidth;
  el.classList.add('check-pop');
}

function dismissTip() {
  const hero = document.getElementById('hero-card');
  hero.style.animation = 'pageExit .25s cubic-bezier(.55,0,.1,1) both';
  setTimeout(() => {
    hero.classList.remove('show');
    hero.style.animation = '';
  }, 260);
  localStorage.setItem('tipDismissed', new Date().toISOString().slice(0,10));
}

function switchTab(tab, historyMode = 'push') {
  const requestedTab = tab;
  if (tab === 'family') tab = 'board';
  haptic(8);
  try { localStorage.setItem('lastTab', requestedTab); } catch(e) {}
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  const btn = document.querySelector(`.nav-item[data-tab="${requestedTab}"]`) || document.querySelector(`.nav-item[data-tab="${tab}"]`);
  if (btn) { btn.classList.add('active'); springBounce(btn); }
  document.body.dataset.tab = tab;
  const hash = '#tab-' + requestedTab;
  if (historyMode === 'replace' || location.hash === hash) history.replaceState({ tab: requestedTab }, '', hash);
  else history.pushState({ tab: requestedTab }, '', hash);
  const dashboard = document.getElementById('dashboard');
  const recipeContainer = document.getElementById('home');
  const plannerContainer = document.getElementById('planner-container');
  const shoppingContainer = document.getElementById('shopping-container');
  const tasksContainer = document.getElementById('tasks-container');
  const boardContainer = document.getElementById('board-container');
  const mainTitle = document.getElementById('main-title');
  const appHeader = document.getElementById('app-header');
  [dashboard, recipeContainer, plannerContainer, shoppingContainer, tasksContainer, boardContainer].forEach(function(el) { if (el) el.style.display = 'none'; });
  if (mainTitle) mainTitle.style.display = tab === 'dashboard' ? 'none' : '';
  if (appHeader) appHeader.style.display = (tab === 'dashboard' || tab === 'board') ? 'none' : '';
  updateMainHeader(tab);
  try {
    document.body.classList.remove('header-collapsed');
    window.scrollTo(0, 0);
  } catch(e) {}
  if (tab === 'dashboard' && dashboard) {
    dashboard.style.display = ''; applyPageTransition(dashboard, 350);
    try { renderDashboard(); } catch(e) {}
  } else if (tab === 'home' && recipeContainer) {
    recipeContainer.style.display = ''; applyPageTransition(recipeContainer, 350);
    var grid = document.getElementById('recipe-grid');
    if (grid && grid.children.length === 0) renderSkeletonGrid(grid, 6);
    try { render(); } catch(e) {}
  } else if (tab === 'shopping' && shoppingContainer) {
    shoppingContainer.style.display = 'block'; applyPageTransition(shoppingContainer, 350);
    var shopView = document.getElementById('shopping-list-view');
    if (shopView && !shopView.children.length) renderSkeletonShopping(shopView);
    try { renderShoppingList(); } catch(e) {}
  } else if (tab === 'planner' && plannerContainer) {
    plannerContainer.style.display = 'block'; applyPageTransition(plannerContainer, 350);
    var weekGrid = document.getElementById('planner-week-grid');
    if (weekGrid && !weekGrid.children.length) renderSkeletonPlanner(weekGrid);
    try { renderPlanner(); } catch(e) {}
  } else if (tab === 'tasks' && tasksContainer) {
    tasksContainer.style.display = 'block'; applyPageTransition(tasksContainer, 350);
    try { renderTasks(); } catch(e) {}
  } else if (tab === 'board' && boardContainer) {
    boardContainer.style.display = 'block'; applyPageTransition(boardContainer, 350);
    const boardView = document.getElementById('board-container-view');
    if (boardView) boardView.innerHTML = '';
    try { requestedTab === 'family' ? openMorePage('family') : renderMoreScreen(); } catch(e) {}
  }
}

function toggleQuickAddSheet() {
  const sheet = document.getElementById('fab-quick-add');
  if (!sheet) return;
  sheet.classList.toggle('open');
}

// Close FAB menu when tapping outside
document.addEventListener('click', function(e) {
  const sheet = document.getElementById('fab-quick-add');
  if (!sheet || !sheet.classList.contains('open')) return;
  if (!e.target.closest('.fab-menu') && !e.target.closest('#floating-fab')) {
    closeQuickAddSheet();
  }
});

// Event delegation — clicks on FAB menu items
document.addEventListener('click', function(e) {
  try {
    const item = e.target.closest('.fab-item');
    if (!item) return;
    const sheet = document.getElementById('fab-quick-add');
    if (!sheet || !sheet.classList.contains('open')) return;
    const action = item.dataset.action;
    if (!action) return;
    closeQuickAddSheet();
    try {
      switch(action) {
        case 'meal': switchTab('planner'); break;
        case 'task': switchTab('tasks'); setTimeout(function() { try { openTaskSheet(); } catch(e) {} }, 120); break;
        case 'food': switchTab('shopping'); setTimeout(function() { try { openAddItemSheet(); } catch(e) {} }, 120); break;
        case 'import': openImportUrlModal(); break;
        case 'ai': aiDailyTip(true); break;
      }
    } catch(e) { console.warn('FAB action error:', e); }
  } catch(e) { console.warn('FAB click error:', e); }
});

function closeQuickAddSheet() {
  const sheet = document.getElementById('fab-quick-add');
  if (!sheet) return;
  sheet.classList.remove('open');
}

function renderMoreScreen() {
  renderMoreHome();
}

function openMorePageFromAnywhere(page) {
  switchTab(page === 'family' ? 'family' : 'board');
  openMorePage(page || 'settings');
}

function renderMoreHome() {
  try { loadTasks(); } catch(e) {}
  const view = document.getElementById('board-container-view');
  if (!view) return;
  delete view.dataset.morePage;
  const openTasks = Array.isArray(tasks) ? tasks.filter(t => !t.completed).length : 0;
  const shoppingCount = Array.isArray(shopItems) ? shopItems.filter(i => i && !i.checked).length : 0;
  const familyState = familyCode ? t("Rodina pripojená", "Family connected") : t("Pripojiť rodinu", "Connect family");
  view.innerHTML = `<section class="more-screen">
    <div class="more-head">
      <div>
        <span>Mealnest</span>
        <h1>${esc(t("Viac", "More"))}</h1>
        <p>${esc(t("Všetko dôležité na jednom mieste", "Everything important in one place"))}</p>
      </div>
      <button class="more-avatar" onclick="openMorePage('account')">${getDashboardAvatar()}</button>
    </div>
    <div class="more-grid">
      ${renderMoreTile('recipes-shortcut', '📖', t("Recepty", "Recipes"), `${recipes.length} ${esc(t("receptov", "recipes"))}`, t("Receptár a import", "Recipe book and import"))}
      ${renderMoreTile('shopping', '🛒', t("Nákup", "Shopping"), `${shoppingCount} ${esc(t("položiek", "items"))}`, t("Aktuálny zoznam", "Current list"), "switchTab('shopping')")}
      ${renderMoreTile('tasks', '✅', t("Úlohy", "Tasks"), `${openTasks} ${esc(t("otvorených", "open"))}`, t("Pôvodná sekcia úloh", "Task list"), "switchTab('tasks')")}
      ${renderMoreTile('family-board', '📌', t("Nástenka", "Board"), t("Dnešný prehľad", "Today's overview"), t("Jedlá, nákup a úlohy", "Meals, shopping and tasks"))}
      ${renderMoreTile('ai-week', '🚀', t("AI Týždeň", "AI weekly planner"), t("Plán na mieru", "Personalized plan"), t("Preferencie a návrhy AI", "AI preferences and suggestions"))}
      ${renderMoreTile('settings', '⚙️', t("Nastavenia", "Settings"), t("Účet, jazyk, dáta", "Account, language and data"), t("Moderné nastavenia", "App preferences"))}
    </div>
    <div class="more-list">
      ${renderMoreRow('family', '👨‍👩‍👧‍👦', familyState, familyCode ? t("Členovia, zdieľanie a aktivita", "Members, sharing and activity") : t("Pozvánky a spoločné plánovanie", "Invites and shared planning"))}
      ${renderMoreRow('language', '🌐', t("Jazyk", "Language"), 'Slovenčina / English')}
      ${renderMoreRow('notifications', '🔔', t("Oznámenia", "Notifications"), t("Pripomienky a push povolenia", "Reminders and push permissions"))}
      ${renderMoreRow('backup-sync', '☁️', t("Backup a synchronizácia", "Backup and sync"), t("Zálohy, obnovenie a história", "Backups, restore and history"))}
      ${renderMoreRow('privacy-security', '🔒', t("Súkromie a bezpečnosť", "Privacy and security"), t("Oprávnenia, export a vymazanie dát", "Permissions, data export and deletion"))}
      ${renderMoreRow('about', 'ℹ️', t("O aplikácii", "About"), t("Verzia, changelog, licencie", "Version, release notes and licenses"))}
    </div>
  </section>`;
}

function renderMoreTile(page, icon, title, desc, detail, action) {
  const clickAction = action || `openMorePage('${page}')`;
  return `<button class="more-tile" onclick="${clickAction}"><span>${icon}</span><strong>${esc(title)}</strong><small>${esc(desc)}</small><em>${esc(detail)}</em><b>›</b></button>`;
}

function renderMoreRow(page, icon, title, desc) {
  return `<button onclick="openMorePage('${page}')"><span>${icon}</span><div><strong>${esc(title)}</strong><small>${esc(desc)}</small></div><em>›</em></button>`;
}

function openMorePage(page) {
  const view = document.getElementById('board-container-view');
  if (!view) return;
  view.dataset.morePage = page;
  const renderers = {
    family: renderMoreFamilyPage,
    settings: renderMoreSettingsHub,
    appearance: renderMoreAppearancePage,
    'home-settings': renderMoreHomeSettingsPage,
    'meal-settings': renderMoreMealSettingsPage,
    'shopping-settings': renderMoreShoppingSettingsPage,
    'data-settings': renderMoreDataSettingsPage,
    notifications: renderMoreNotificationsPage,
    account: renderMoreAccountPage,
    privacy: renderMorePrivacySecurityPage,
    sync: renderMoreBackupSyncPage,
    board: renderMoreBoardPage,
    'family-board': renderMoreBoardPage,
    'board-cards': () => renderMoreShell(t("Rodinná nástenka", "Family board"), '', '<div id="family-board-cards"></div>'),
    'recipes-shortcut': renderMoreRecipesShortcutPage,
    'family-permissions': renderMoreFamilyPermissionsPage,
    language: renderMoreLanguagePage,
    'ai-week': renderMoreAiWeekPage,
    onboarding: renderMoreOnboardingPage,
    'notifications-account': renderMoreNotificationsAccountPage,
    'backup-sync': renderMoreBackupSyncPage,
    'privacy-security': renderMorePrivacySecurityPage,
    about: renderMoreAboutPage
  };
  view.innerHTML = (renderers[page] || renderMoreSettingsHub)();
  if (page === 'board-cards') window.renderBoard();
  try { window.scrollTo(0, 0); } catch(e) {}
}

function renderMoreShell(title, subtitle, body, action) {
  return `<section class="more-screen more-subpage">
    <div class="more-subhead">
      <button class="more-back" onclick="renderMoreHome()" aria-label="${escAttr(t("Späť", "Back"))}">‹</button>
      <div><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
      ${action || '<span class="more-head-spacer"></span>'}
    </div>
    ${body}
  </section>`;
}

function moreCard(title, content, cls) {
  return `<section class="more-card ${cls || ''}">${title ? `<h2>${title}</h2>` : ''}${content}</section>`;
}

function moreActionRow(icon, title, desc, action, meta) {
  return `<button class="more-action-row" onclick="${action || ''}"><span>${icon}</span><div><strong>${esc(title)}</strong>${desc ? `<small>${esc(desc)}</small>` : ''}</div>${meta ? `<em>${meta}</em>` : '<em>›</em>'}</button>`;
}

function moreInfoRow(icon, title, desc, meta) {
  return `<div class="more-action-row is-static"><span>${icon}</span><div><strong>${esc(title)}</strong>${desc ? `<small>${esc(desc)}</small>` : ''}</div>${meta ? `<em>${esc(meta)}</em>` : ''}</div>`;
}

function morePill(label, active, action) {
  return `<button class="more-pill ${active ? 'active' : ''}" onclick="${action || ''}">${label}</button>`;
}

function moreEmptyState(icon, title, desc, actionLabel, action) {
  return `<div class="more-empty-state">
    <span>${icon}</span>
    <strong>${title}</strong>
    ${desc ? `<small>${desc}</small>` : ''}
    ${actionLabel && action ? `<button class="more-primary" onclick="${action}">${actionLabel}</button>` : ''}
  </div>`;
}

function renderFamilyMemberList() {
  const members = Object.entries(familyMembers).filter(([, member]) => member && member.name);
  if (!members.length) return `<p>${t('Zatiaľ nevidím žiadne pripojené zariadenia.', 'No connected devices found yet.')}</p>`;
  const ownId = getDeviceId();
  return members.map(([id, member]) => {
    const self = id === ownId;
    const status = member.online ? t('Online', 'Online') : t('Offline', 'Offline');
    const detail = self ? t('Toto zariadenie', 'This device') : status;
    return `<div class="more-member"><span>${esc(String(member.name).slice(0, 1).toUpperCase())}</span>
      <div><strong>${esc(member.name)}</strong><small>${esc(detail)}</small></div></div>`;
  }).join('');
}

function renderMoreFamilyPage() {
  const memberContent = familyCode
    ? `<div id="family-member-list" class="more-member-list hub-family-members">${renderFamilyMemberList()}</div>`
    : moreEmptyState('👨‍👩‍👧‍👦', t("Rodina zatiaľ nie je pripojená", "No family is connected yet"), t("Vytvor rodinu alebo sa pripoj k existujúcemu kódu.", "Create a family or join one using a code."), t("Vytvoriť rodinu", "Create a family"), 'createFamily()');
  const body = `
    ${moreCard('', `${memberContent}${familyCode ? `<button class="more-primary family-invite" onclick="copyFamilyInvite()">${esc(t("＋ Pridať člena", "＋ Add member"))}</button>` : ''}`)}
    ${moreCard(t("Zdieľané", "Shared"), `<div class="family-shared-grid">
      <button onclick="switchTab('planner')"><span>🗓️</span><strong>${esc(t("Plány", "Meal plans"))}</strong></button>
      <button onclick="switchTab('shopping')"><span>🛒</span><strong>${esc(t("Nákup", "Shopping"))}</strong></button>
      <button onclick="switchTab('home')"><span>📖</span><strong>${esc(t("Recepty", "Recipes"))}</strong></button>
      <button onclick="switchTab('tasks')"><span>✓</span><strong>${esc(t("Úlohy", "Tasks"))}</strong></button>
    </div>`)}
    ${moreCard(t("Rodinná nástenka", "Family board"), moreActionRow('📌', t("Otvoriť nástenku", "Open board"), t("Poznámky, odkazy a fotky", "Notes, links and photos"), "openMorePage('board-cards')"))}
    ${moreCard(t("Nedávna aktivita", "Recent activity"), renderMoreActivityFeed())}
    ${moreCard(t("Pripojenie", "Connection"), familyCode ? `
      <p class="family-write-status" role="status" data-family-write-status>${esc(familyWriteStatus())}</p>
      ${moreActionRow('🔗',t("Rodinný kód", "Family code"), esc(familyCode), 'copyFamilyInvite()', t("Kopírovať", "Copy"))}
      ${moreActionRow('🔄',t("Synchronizovať teraz", "Sync now"),t("Odošle lokálne dáta do rodiny", "Sends local data to the family"),"pushAllLocalData()")}
      ${moreInputRow('📱',t("Názov zariadenia", "Device name"),t("Zobrazuje sa pri rodinnom syncu", "Shown during family sync"), localStorage.getItem('deviceName') || '', 'setMoreDeviceName(this.value)')}
      ${moreActionRow('🚪',t("Opustiť rodinu", "Leave family"),t("Lokálne dáta ostanú v zariadení", "Local data stays on this device"),'leaveFamily()','›')}
    ` : `
      ${moreActionRow('✨',t("Vytvoriť rodinu", "Create a family"),t("Vygeneruje nový rodinný kód", "Generates a new family code"),'createFamily()')}
      <label class="more-setting-row"><span>🔑</span><div><strong>${esc(t("Pripojiť sa k rodine", "Join a family"))}</strong><small>${esc(t("Zadaj existujúci rodinný kód", "Enter an existing family code"))}</small></div><input id="more-family-code-input" class="more-input" type="text" placeholder="${escAttr(t("Kód", "Code"))}" aria-label="${escAttr(t("Rodinný kód", "Family code"))}"></label>
      <button class="more-primary" onclick="joinFamilyFromMore()">${esc(t("Pripojiť rodinu", "Connect family"))}</button>
    `)}
  `;
  const topAction = familyCode
    ? `<button class="more-top-action" onclick="copyFamilyInvite()">${esc(t("＋ Pridať člena", "＋ Add member"))}</button>`
    : `<button class="more-top-action" onclick="createFamily()">${esc(t("Vytvoriť", "Create"))}</button>`;
  return renderMoreShell(t("Rodina", "Family"), familyCode ? `${esc(t("Kód rodiny", "Family code"))} ${esc(familyCode)}` : t("Rodinné zdieľanie nie je pripojené", "Family sharing is not connected"), body, topAction);
}

function renderMoreFamilyPermissionsPage() {
  const body = `
    ${moreCard(t("Oprávnenia", "Permissions"), `
      ${familyCode
        ? moreInfoRow('🔗', t("Rodinné zdieľanie", "Family sharing"), t("Prístup k zdieľaným dátam je viazaný na rodinný kód.", "The family code grants access to shared data."))
        : moreEmptyState('🔒', t("Žiadne rodinné oprávnenia", "No family permissions"), t("Najprv pripoj alebo vytvor rodinu.", "Join or create a family first."), t("Otvoriť rodinu", "Open family"), "openMorePage('family')")}
    `)}
    ${moreCard(t("Záznam aktivity", "Activity log"), renderMoreActivityFeed())}
  `;
  return renderMoreShell(t("Oprávnenia", "Permissions"), t("Rodinné role a oprávnenia", "Family roles and permissions"), body, `<button class="more-top-action" onclick="openMorePage('family')">${esc(t("Rodina", "Family"))}</button>`);
}

async function copyFamilyInvite() {
  if (!familyCode) {
    showToast(t("Najprv vytvor alebo pripoj rodinu", "Create or join a family first"), 'warning');
    return;
  }
  const code = familyCode;
  try {
    await navigator.clipboard.writeText(code);
    showToast(t("Rodinný kód skopírovaný.", "Family code copied."), 'success');
  } catch (error) {
    showToast(t("Rodinný kód:", "Family code:") + " " + code, 'info', 5000);
  }
}

function renderMoreActivityFeed() {
  const recentCompleted = getRecentCompleted().slice(0, 3);
  if (!recentCompleted.length) {
    return moreEmptyState('🕘', t("Zatiaľ žiadna aktivita", "No activity yet"), t("Tu sa zobrazia nedávno dokončené úlohy.", "Recently completed tasks will appear here."));
  }
  return `<div class="more-feed">${recentCompleted.map(task => `<div><span>✅</span><strong>${esc(task.title)}</strong><small>${task.completedDate ? formatTaskDate(task.completedDate.slice(0,10)) : t("Dokončené", "Completed")}</small></div>`).join('')}</div>`;
}

function renderMoreSettingsHub() {
  const cards = [
    ['appearance','🎨',t("Vzhľad", "Appearance"),t("Téma, akcent, text a hustota", "Theme, accent, text and density")],
    ['notifications','🔔',t("Oznámenia", "Notifications"),t("Pripomienky a push nastavenia", "Reminders and push settings")],
    ['account','👤',t("Účet", "Account"),t("Profil, prihlásenie a odhlásenie", "Profile, sign in and sign out")],
    ['language','🌐',t("Jazyk", "Language"),t('Slovenčina alebo angličtina', 'Slovak or English')],
    ['family','👨‍👩‍👧‍👦',t("Rodina", "Family"),t("Kód, členovia a synchronizácia", "Code, members and sync")],
    ['privacy-security','🔒',t("Súkromie", "Privacy"),t("Oprávnenia a export dát", "Permissions and data export")],
    ['backup-sync','☁️',t("Synchronizácia", "Sync"),t("Backup, restore a rodinný sync", "Backup, restore and family sync")],
    ['data-settings','🧰',t("Dáta", "Data"),t("Import, export a údržba", "Import, export and maintenance")]
  ];
  const body = `<div class="more-grid">${cards.map(c => renderMoreTile(c[0], c[1], c[2], c[3], t("Otvoriť", "Open"))).join('')}</div>`;
  return renderMoreShell(t("Nastavenia", "Settings"), t("Len dôležité nastavenia aplikácie", "Essential app settings"), body);
}

function renderMoreAppearancePage() {
  loadSettings();
  const s = appSettings;
  const colors = ['#22C55E','#3B82F6','#F59E0B','#EC4899','#8B5CF6','#06B6D4'];
  const body = `
    ${moreCard(t("Farba zvýraznenia", "Accent color"), `<div class="more-color-grid">${colors.map(c => `<button class="more-color ${s.accentColor === c ? 'active' : ''}" style="--swatch:${c}" onclick="setMoreAccent('${c}')"><span></span></button>`).join('')}</div>`)}
    ${moreCard(t("Ukážkové karty", "Preview cards"), (function() { const tp = getTodayRecipes(); return `<div class="more-preview"><div><strong>${esc(t("Dnešný plán", "Today's plan"))}</strong><small>${tp.length} / 5 ${esc(t('jedál naplánovaných','meals planned'))}</small></div><button onclick="switchTab('planner')">${esc(t("Naplánovať deň", "Plan the day"))}</button></div>`; })())}
    ${moreCard(t("Veľkosť písma", "Text size"), `<div class="more-option-grid">${['compact','normal','large'].map(v => morePill(v === 'compact' ? t("Kompaktné", "Compact") : v === 'normal' ? t("Bežné", "Normal") : t("Veľké", "Large"), s.textSize === v, `setMoreTextSize('${v}')`)).join('')}</div>`)}
    ${moreCard(t("Hustota rozhrania", "UI density"), `<div class="more-option-grid">${['compact','normal'].map(v => morePill(v === 'compact' ? t("Kompaktné", "Compact") : t("Pohodlné", "Comfortable"), (s.uiDensity === v || (v === 'normal' && s.uiDensity === 'large')), `setMoreDensity('${v}')`)).join('')}</div>`)}

  `;
  return renderMoreShell(t("Vzhľad", "Appearance"), t("Téma, farby a čitateľnosť", "Theme, colors and readability"), body);
}

function setMoreTheme(value) { appSettings.theme = value; saveSettings(); applySettings(); openMorePage('appearance'); }
function setMoreAccent(value) { appSettings.accentColor = value; saveSettings(); applySettings(); openMorePage('appearance'); }
function setMoreTextSize(value) { appSettings.textSize = value; saveSettings(); applySettings(); openMorePage('appearance'); }
function setMoreDensity(value) { appSettings.uiDensity = value; saveSettings(); applySettings(); openMorePage('appearance'); }

function moreToggleRow(icon, title, desc, checked, action) {
  return `<div class="more-setting-row"><span>${icon}</span><div><strong>${title}</strong>${desc ? `<small>${desc}</small>` : ''}</div><label class="toggle-switch"><input type="checkbox" ${checked ? 'checked' : ''} onchange="${action}"><span class="toggle-slider"></span></label></div>`;
}

function moreInputRow(icon, title, desc, value, action, type) {
  return `<label class="more-setting-row"><span>${icon}</span><div><strong>${title}</strong>${desc ? `<small>${desc}</small>` : ''}</div><input class="more-input" type="${type || 'text'}" value="${escAttr(value || '')}" onchange="${action}"></label>`;
}

function setNestedSetting(path, value, page) {
  const parts = path.split('.');
  let target = appSettings;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!target[parts[i]]) target[parts[i]] = {};
    target = target[parts[i]];
  }
  target[parts[parts.length - 1]] = value;
  saveSettings();
  if (page) openMorePage(page);
}

function setMoreCheckbox(path, checked, page) {
  setNestedSetting(path, !!checked, page);
}

function setMoreNumber(path, value, min, max, page) {
  const num = parseInt(value, 10);
  if (Number.isNaN(num) || num < min || num > max) {
    showToast(`${esc(t("Zadaj číslo", "Enter a number"))} ${min}-${max}`, 'warning');
    if (page) openMorePage(page);
    return;
  }
  setNestedSetting(path, num, page);
}

function setMoreWeatherLocation(value) {
  setNestedSetting('weather.location', (value || '').trim(), 'home-settings');
}

function setMoreChildAge(value) {
  const clean = String(value || '').trim();
  if (clean && Number.isNaN(parseFloat(clean))) {
    showToast(t("Zadaj vek ako číslo", "Enter age as a number"), 'warning');
    openMorePage('home-settings');
    return;
  }
  if (clean) localStorage.setItem('childAge', clean);
  else localStorage.removeItem('childAge');
  showToast(t("Uložené", "Saved"), 'success');
  openMorePage('home-settings');
}

function setMoreDeviceName(value) {
  const clean = String(value || '').trim();
  if (!clean) return;
  localStorage.setItem('deviceName', clean);
  if (familyDbRef) {
    try { familyDbRef.child('members').child(getDeviceId()).update({ name: clean }); } catch(e) {}
  }
  showToast(t("Názov zariadenia uložený", "Device name saved"), 'success');
  openMorePage('family');
}

function joinFamilyFromMore() {
  const input = document.getElementById('more-family-code-input');
  const code = input ? input.value.trim() : '';
  if (!code) {
    showToast(t("Zadaj rodinný kód", "Enter a family code"), 'warning');
    return;
  }
  joinFamily(code);
}

function renderMoreHomeSettingsPage() {
  loadSettings();
  const w = appSettings.homeWidgets || {};
  const widgets = [
    ['weather','🌤️',t("Počasie", "Weather"),t("Teplota a sezónna veta v hlavičke", "Temperature and seasonal note in the header")],
    ['todayTasks','✅',t("Dnešné úlohy", "Today's tasks"),t("Prehľad úloh na dashboarde", "Task overview on the dashboard")],
    ['hydration','💧',t("Pitný režim", "Hydration"),t("Voliteľný widget", "Optional widget")],
    ['calories','🔥',t("Kalórie", "Calories"),t("Nutričný súhrn", "Nutrition summary")],
    ['quickRecipes','🍽️',t("Rýchle recepty", "Quick recipes"),t("Rýchle návrhy jedál", "Quick meal ideas")],
    ['seasonal','🌿',t("Sezónny kalendár", "Seasonal calendar"),t("Sezónne odporúčania", "Seasonal suggestions")]
  ];
  const body = `
    ${moreCard(t("Widgety domova", "Home widgets"), widgets.map(([key, icon, title, desc]) => moreToggleRow(icon, title, desc, !!w[key], `setMoreCheckbox('homeWidgets.${key}', this.checked, 'home-settings')`)).join(''))}
    ${moreCard(t("Počasie", "Weather"), `
      ${moreToggleRow('🌤️',t("Počasie aktívne", "Weather enabled"),t("Použije sa v kompaktnej hlavičke", "Shown in the compact header"), !!appSettings.weather.enabled, "setMoreCheckbox('weather.enabled', this.checked, 'home-settings')")}
      ${moreInputRow('📍',t("Mesto", "City"),t("Prázdne = automaticky alebo bez lokality", "Leave blank for automatic location or no location"), appSettings.weather.location || '', "setMoreWeatherLocation(this.value)")}
    `)}
    ${moreCard(t("Dieťa", "Child"), `${moreInputRow('👶',t("Vek dieťaťa", "Child's age"),t("Používa sa pre detské odporúčania", "Used for meal suggestions for kids"), localStorage.getItem('childAge') || '', "setMoreChildAge(this.value)", 'number')}`)}
    ${moreCard(t("Obnoviť", "Reset"), `<button class="more-secondary" onclick="resetWidgetsToDefaults();openMorePage('home-settings')">${esc(t("Obnoviť predvolené widgety", "Reset default widgets"))}</button>`)}
  `;
  return renderMoreShell(t("Domov", "Home"), t("Widgety, počasie a detské nastavenia", "Widgets, weather and settings for kids"), body);
}

function renderMoreMealSettingsPage() {
  loadSettings();
  const m = appSettings.mealPlanner || {};
  const body = `
    ${moreCard(t("Jedálniček", "Meal plan"), `
      ${moreInputRow('🍽️',t("Predvolené porcie", "Default servings"),t("Použité pri plánovaní a receptoch", "Used in planning and recipes"), m.defaultServings || 4, "setMoreNumber('mealPlanner.defaultServings', this.value, 1, 8, 'meal-settings')", 'number')}
      ${moreToggleRow('📊',t("Zobrazovať nutričné hodnoty", "Show nutrition"),t("Kalórie a makrá v pláne", "Calories and macros in the plan"), !!m.showNutrition, "setMoreCheckbox('mealPlanner.showNutrition', this.checked, 'meal-settings')")}
    `)}
    ${moreCard(t("AI plánovanie", "AI planning"), `
      ${moreActionRow('🚀',t("AI Týždeň", "AI weekly planner"),t("Generovanie týždenného plánu", "Generate a weekly plan"),"openMorePage('ai-week')")}
      ${moreActionRow('📅',t("Týždenný plán", "Weekly plan"),t("Otvoriť plánovač", "Open planner"),"switchTab('planner')")}
    `)}
  `;
  return renderMoreShell(t("Jedálniček", "Meal plan"), t("Porcie, výživa a plánovanie", "Servings, nutrition and planning"), body);
}

function renderMoreShoppingSettingsPage() {
  loadSettings();
  const shopping = appSettings.shopping || {};
  const quickAdd = appSettings.quickAdd || {};
  const body = `
    ${moreCard(t("Nákup", "Shopping"), `
      ${moreToggleRow('🛒',t("Režim obchodu", "Store mode"),t("Prispôsobí nákupný zoznam pre obchod", "Adapts the shopping list for use in the store"), !!shopping.storeMode, "setMoreCheckbox('shopping.storeMode', this.checked, 'shopping-settings')")}
      ${moreToggleRow('📦',t("Auto kategórie", "Auto-categorize"),t("Automaticky triedi položky", "Automatically sorts items by category"), !!shopping.autoCategories, "setMoreCheckbox('shopping.autoCategories', this.checked, 'shopping-settings')")}
      ${moreToggleRow('🤖',t("AI nákupný zoznam", "AI shopping list"),t("AI návrhy položiek z plánu", "AI suggestions from the meal plan"), !!shopping.aiShoppingList, "setMoreCheckbox('shopping.aiShoppingList', this.checked, 'shopping-settings')")}
      ${moreToggleRow('➕',t("Rýchle pridanie", "Quick add"),t("Plávajúce tlačidlo pre pridanie", "Floating quick-add button"), !!quickAdd.enabled, "setMoreCheckbox('quickAdd.enabled', this.checked, 'shopping-settings')")}
    `)}
    ${moreCard(t("Prepojenia", "Shortcuts"), `
      ${moreActionRow('🛒',t("Aktuálny nákup", "Current shopping list"),t("Otvoriť nákupný zoznam", "Open shopping list"),"switchTab('shopping')")}
      ${moreActionRow('👨‍👩‍👧‍👦',t("Zdieľané položky", "Shared items"), familyCode ? t("Aktívne s rodinou", "Active with family") : t("Rodina nepripojená", "Family not connected"),"openMorePage('family')")}
    `)}
  `;
  return renderMoreShell(t("Nákup nastavenia", "Shopping settings"), t("Režim obchodu, kategórie a AI", "Store mode, categories and AI"), body);
}

function renderMoreDataSettingsPage() {
  const recipeCount = Array.isArray(recipes) ? recipes.length : 0;
  const taskCount = Array.isArray(tasks) ? tasks.length : 0;
  const shoppingCount = Array.isArray(shopItems) ? shopItems.length : 0;
  const body = `
    ${moreCard(t("Aktuálne dáta", "Current data"), `<div class="more-stat-grid"><div><strong>${recipeCount}</strong><small>${esc(t("recepty", "recipes"))}</small></div><div><strong>${taskCount}</strong><small>${esc(t("úlohy", "tasks"))}</small></div><div><strong>${shoppingCount}</strong><small>${esc(t("nákup", "shopping"))}</small></div></div>`)}
    ${moreCard(t("Import a recepty", "Imports and recipes"), `
      ${moreActionRow('🌐',t("Import receptu z URL", "Import recipe from URL"),t("Otvorí import URL obrazovku", "Opens the recipe link importer"),'showImportUrlModal()')}
      ${moreActionRow('🖼️',t("Obnoviť obrázky", "Refresh images"),t("Znovu načíta obrázky receptov", "Reloads recipe images"),"refreshRecipeImages();openMorePage('data-settings')")}
      ${moreActionRow('🤖',t("AI nutričné hodnoty", "AI nutrition estimates"),t("Doplniť výživu cez AI", "Estimate nutrition with AI"),'aiBatchNutrition()')}
    `)}
    ${moreCard(t("Záloha", "Backup"), `
      ${moreActionRow('📦',t("Export / backup", "Export / backup"),t("Stiahnuť zálohu dát", "Download a data backup"),"createBackup();openMorePage('data-settings')")}
      ${moreActionRow('☁️',t("Backup a sync", "Backup and sync"),t("Zálohy a rodinná synchronizácia", "Backups and family sync"),"openMorePage('backup-sync')")}
    `)}
    ${moreCard(t("Údržba", "Maintenance"), `
      ${moreActionRow('❓',t("Onboarding centrum", "Getting started"),t("Návody bez modálneho okna", "Guides you can open any time"),"openMorePage('onboarding')")}
      ${moreActionRow('🧪',t("Demo recepty", "Demo recipes"),t("Obnoviť demo recepty cez potvrdenie", "Restore demo recipes after confirmation"),'__confirmDemo && __confirmDemo()')}
      ${moreActionRow('🗑️',t("Vymazať všetky dáta", "Delete all data"),t("Nebezpečná akcia cez potvrdenie", "Requires confirmation"),'__confirmDeleteAll && __confirmDeleteAll()','›')}
    `)}
  `;
  return renderMoreShell(t("Dáta a údržba", "Data and maintenance"), t("Import, export a servisné akcie", "Import, export and maintenance tools"), body);
}

function renderMoreTaskRows(items, emptyText, actionLabel) {
  if (!items.length) {
    return moreEmptyState('✅', emptyText, t("Zobrazujú sa iba tvoje reálne úlohy.", "Only your actual tasks are shown here."), actionLabel, "switchTab('tasks')");
  }
  return `<div class="more-feed">${items.slice(0, 4).map(t => `<div><span>${t.completed ? '☑' : '☐'}</span><strong>${esc(t.title)}</strong><small>${t.date ? formatTaskDate(t.date) : (t.completedDate ? formatTaskDate(t.completedDate.slice(0,10)) : '')}</small></div>`).join('')}</div>`;
}

function renderMoreRecipesShortcutPage() {
  const recent = Array.isArray(recipes) ? recipes.slice(-5).reverse() : [];
  const favorites = Array.isArray(recipes) ? recipes.filter(r => r.favorite).slice(0, 4) : [];
  const body = `
    ${moreCard(t("Receptár", "Recipe book"), `<div class="more-stat-grid"><div><strong>${recipes.length}</strong><small>${esc(t("receptov", "recipes"))}</small></div><div><strong>${favorites.length}</strong><small>${esc(t("obľúbené", "favorites"))}</small></div></div>`)}
    ${moreCard(t("Nedávne recepty", "Recent recipes"), recent.length ? `<div class="more-feed">${recent.map(r => `<div onclick="viewRecipe(${r.id})" style="cursor:pointer"><span>🍽️</span><strong>${esc(lang === 'en' ? r.nameEn || r.name : r.name)}</strong><small>${r.time || 20} min</small></div>`).join('')}</div>` : moreEmptyState('📖', t("Zatiaľ žiadne recepty", "No recipes yet"), t("Importuj alebo vytvor prvý recept.", "Import or create your first recipe."), t("Otvoriť recepty", "Open recipes"), "switchTab('home')"))}
    ${moreCard(t("Akcie", "Actions"), `<div class="more-option-grid">${[
      [t("Otvoriť recepty", "Open recipes"),"switchTab('home')"],
      [t("Importovať URL", "Import from a link"),"showImportUrlModal()"],
      [t("AI odporúčanie", "AI suggestions"),"aiDailyTip()"]
    ].map(x => morePill(x[0], false, x[1])).join('')}</div>`)}
  `;
  return renderMoreShell(t("Recepty", "Recipes"), t("Receptár, import a odporúčania", "Recipes, import and suggestions"), body, `<button class="more-top-action" onclick="switchTab('home')">${esc(t("Receptár", "Recipe book"))}</button>`);
}

function renderMoreBoardPage() {
  const todaysRecipes = getTodayRecipes();
  const shoppingCount = Array.isArray(shopItems) ? shopItems.filter(i => i && !i.checked).length : 0;
  const todayTasks = getTodayTasks();
  const openTasks = Array.isArray(tasks) ? tasks.filter(t => !t.completed).length : 0;
  const aiRecipe = pickDashboardAiRecipe();
  const body = `
    ${moreCard(t("Dnešné jedlá", "Today's meals"), todaysRecipes.length ? `<div class="more-feed">${todaysRecipes.slice(0, 3).map(r => `<div><span>🍽️</span><strong>${esc(lang === 'en' ? r.nameEn || r.name : r.name)}</strong><small>${r.time || 20} min</small></div>`).join('')}</div>` : `<div class="more-empty-line">${esc(t("Dnes ešte nie sú naplánované jedlá.", "No meals are planned for today yet."))}</div>`)}
    ${moreCard(t("Nákup", "Shopping"), `<div class="more-board-row"><span>🛒</span><strong>${shoppingCount} ${esc(t("položiek čaká", "items left"))}</strong><button onclick="switchTab('shopping')">${esc(t("Otvoriť", "Open"))}</button></div>`)}
    ${moreCard(t("Úlohy", "Tasks"), todayTasks.length ? renderMoreTaskRows(todayTasks, '', t("Otvoriť úlohy", "Open tasks")) : `<div class="more-board-row"><span>✅</span><strong>${openTasks} ${esc(t("otvorených úloh spolu", "open tasks in total"))}</strong><button onclick="switchTab('tasks')">${esc(t("Otvoriť", "Open"))}</button></div>`)}
    ${moreCard(t("AI odporúčanie", "AI suggestions"), aiRecipe ? `<div class="more-board-row"><span>🤖</span><strong>${esc(lang === 'en' ? aiRecipe.nameEn || aiRecipe.name : aiRecipe.name)}</strong><button onclick="viewRecipe(${aiRecipe.id})">${esc(t("Pozrieť", "View"))}</button></div>` : moreEmptyState('🤖', t("AI nemá návrh", "No AI suggestion"), t("Pridaj recepty pre odporúčanie.", "Add recipes to get suggestions.")))}
  `;
  return renderMoreShell(t("Nástenka", "Board"), t("Dnešný prehľad jedál, nákupu a úloh", "Today's meals, shopping and tasks"), body);
}

function renderMoreLanguagePage() {
  const current = appSettings.lang || lang || 'sk';
  const body = `
    ${moreCard(t("Výber jazyka", "Language cards"), `<div class="more-language-grid">
      <button class="${current === 'sk' ? 'active' : ''}" onclick="setMoreLanguage('sk')"><span>🇸🇰</span><strong>Slovenčina</strong><small>${esc(t("Okamžitý náhľad aplikácie", "Instant app preview"))}</small></button>
      <button class="${current === 'en' ? 'active' : ''}" onclick="setMoreLanguage('en')"><span>🇬🇧</span><strong>English</strong><small>${esc(t("Okamžitý náhľad aplikácie", "Instant app preview"))}</small></button>
    </div>`)}
    ${moreCard(t("Živý náhľad", "Instant preview"), `<div class="more-live-preview"><span>🌐</span><div><strong>${current === 'sk' ? t("Dnešné jedlá", "Today's meals") : "Today's meals"}</strong><small>${current === 'sk' ? 'Recepty, nákup, úlohy a plánovač v slovenčine' : 'Recipes, shopping, tasks and planner in English'}</small></div><button onclick="setMoreLanguage('${current === 'sk' ? 'en' : 'sk'}')">↻</button></div>`)}
  `;
  return renderMoreShell(t("Jazyk", "Language"), t("Vyber jazyk aplikácie", "Choose the app language"), body);
}

function setMoreLanguage(value) {
  if (value !== 'en' && value !== 'sk') return;
  appSettings.lang = value;
  saveSettings();
  openMorePage('language');
}

function renderMoreAiWeekPage() {
  const plannedMeals = Object.values(mealPlan || {}).reduce((sum, week) => sum + Object.values(week || {}).reduce((daySum, day) => daySum + Object.values(day || {}).filter(Boolean).length, 0), 0);
  const childAge = localStorage.getItem('childAge') || '';
  const previousPlans = plannedMeals
    ? `<div class="more-feed"><div><span>📅</span><strong>${esc(t("Aktuálny plán", "Current plan"))}</strong><small>${plannedMeals} ${esc(t("jedál v plánovači", "meals in the planner"))}</small></div></div>`
    : moreEmptyState('📅', t("Zatiaľ žiadny uložený plán", "No saved plan yet"), t("Keď naplánuješ týždeň, zobrazí sa tu reálny stav.", "Your plan will appear here after you plan a week."));
  const body = `
    ${moreCard(t("Vytvoriť týždenný plán", "Generate week plan"), `<div class="more-ai-panel"><span>🚀</span><strong>${esc(t("AI pripraví týždeň podľa aktuálnych dát", "AI creates a week of meals using your current data"))}</strong><small>${esc(t("Recepty:", "Recipes:"))} ${recipes.length} ${esc(t("· naplánované jedlá:", "· planned meals:"))} ${plannedMeals}</small><button class="more-primary" onclick="aiGenerateFullWeek()">${esc(t("Generovať plán", "Generate plan"))}</button></div>`)}
    ${moreCard(t("Rodina a dieťa", "Family and child"), `<div class="more-chip-row"><span>${familyCode ? t("👨👩👧👦 Rodina pripojená", "👨👩👧👦 Family connected") : t("👤 Lokálny režim", "👤 Local mode")}</span>${childAge ? `<span>${esc(t("👶 Dieťa", "👶 Child"))} ${esc(childAge)} ${esc(t("rokov", "years old"))}</span>` : `<span>${esc(t("👶 Vek dieťaťa nenastavený", "👶 Child's age not set"))}</span>`}<button class="more-pill" onclick="openMorePage('home-settings')" style="border-color:var(--primary);color:var(--primary)">${esc(t("✏️ Upraviť", "✏️ Edit"))}</button></div>`)}
    ${moreCard(t("Stravovacie preferencie", "Diet preferences"), (appSettings.dietPrefs && appSettings.dietPrefs.length) ? `<div class="more-chip-row">${appSettings.dietPrefs.map(d => `<span>${d}</span>`).join('')}</div>` : moreEmptyState('🥗', t("Diétne preferencie nie sú nastavené", "No dietary preferences set"), t("Nastav ich v Nastavenia → Jedálniček pre lepšie AI návrhy.", "Set them in Settings → Meal plan for better AI suggestions."), t("Nastaviť", "Set up"), "openMorePage('meal-settings')"))}
    ${moreCard(t("Aktuálny plán", "Current plan"), previousPlans + `<button class="more-secondary" onclick="switchTab('planner')" style="margin-top:.5rem">📅 ${lang==='en' ? 'Open planner' : t("Otvoriť plánovač", "Open planner")}</button>`)}
    ${moreCard(t("Návrhy AI", "AI suggestions"), recipes.length ? `<div class="more-feed">${recipes.slice(0, 5).map(r => `<div onclick="viewRecipe(${r.id})" style="cursor:pointer"><span>🍽️</span><strong>${esc(lang === 'en' ? r.nameEn || r.name : r.name)}</strong><small>${r.time || 20} min</small></div>`).join('')}</div><small class="more-muted" style="display:block;margin-top:.3rem;color:var(--text3);font-size:.7rem">${lang==='en' ? 'Click a recipe to view details' : 'Klikni na recept pre zobrazenie detailu'}</small>` : moreEmptyState('🤖', t("AI nemá z čoho odporúčať", "Not enough recipes for AI suggestions"), t("Pridaj recepty alebo importuj recept z URL.", "Add recipes or import a recipe from a link.")))}
  `;
  return renderMoreShell(t("AI Týždeň", "AI weekly planner"), t("Plánovanie s preferenciami", "Planning with your preferences"), body);
}

function renderMoreOnboardingPage() {
  const onboardDone = localStorage.getItem('onboardingCompleted') ? true : false;
  const hasData = recipes.length > 0 || tasks.length > 0 || Object.keys(mealPlan || {}).length > 0;
  const hasFamily = !!familyCode;
  const hasAiPlan = localStorage.getItem('_aiPlanGenerated') ? true : false;
  const steps = [
    { label: t("Úvod", "Introduction"), desc: t("Základy aplikácie", "App basics"), done: onboardDone },
    { label: t("Funkcie", "Features"), desc: t("Jedlá, recepty, nákup, úlohy", "Meals, recipes, shopping and tasks"), done: hasData },
    { label: t("Rodinná synchronizácia", "Family sync"), desc: t("Zdieľanie v rodine", "Family sharing"), done: hasFamily },
    { label: t("Import receptov", "Recipe import"), desc: t("Import receptov z URL", "Import recipes from a link"), done: recipes.length > 0 },
    { label: t("AI plánovač", "AI planner"), desc: t("Týždenný plán cez AI", "Weekly AI meal plan"), done: hasAiPlan }
  ];
  const completed = steps.filter(s => s.done).length;
  const progress = Math.round(completed / steps.length * 100);
  const body = `
    ${moreCard(t("Postup návodu", "Tutorial progress"), `<div class="more-progress"><span style="width:${progress}%"></span></div><small class="more-muted">${progress}% ${esc(t('dokončené','complete'))}</small>`)}
    ${moreCard(t("Začíname", "Onboarding center"), `<div class="more-feed">${steps.map(i => `<div><span>${i.done ? '✅' : '❓'}</span><strong>${i.label}</strong><small>${i.desc}</small></div>`).join('')}</div>`)}
    ${moreCard(t("Ďalší krok", "Next step"), `<div class="more-option-grid">${[
      [t("Importovať recept", "Import recipe"),"showImportUrlModal()"],
      [t("Nastaviť rodinu", "Set up family sharing"),"openMorePage('family')"],
      [t("AI plánovač", "AI planner"),"openMorePage('ai-week')"]
    ].map(x => morePill(x[0], false, x[1])).join('')}</div>`)}
  `;
  return renderMoreShell(t("Začíname", "Onboarding"), t("Návody bez modálneho okna", "Guides you can open any time"), body);
}

function renderMoreNotificationsPage() {
  loadSettings();
  const notifications = appSettings.notifications || {};
  const times = appSettings.notifTimes || {};
  const rows = [
    ['breakfastReminder','breakfast','🌅',t("Pripomenutie raňajok", "Breakfast reminder")],
    ['todayCookingReminder','whatCook','🍳',t("Čo variť dnes", "What to cook today")],
    ['shoppingReminder','shopping','🛒',t("Ísť nakúpiť", "Shopping reminder")],
    ['hydrationReminder','water','💧',t("Pitný režim", "Hydration")],
    ['childMealReminder','kids','👶',t("Jedlo pre dieťa", "Meal for your child")],
    ['eveningPlanningReminder','evening','🌙',t("Večerné plánovanie", "Evening planning")]
  ];
  const body = `
    ${moreCard(t("Oznámenia", "Notifications"), rows.map(([key, timeKey, icon, title]) => `<div class="more-setting-row"><span>${icon}</span><div><strong>${title}</strong><small>${times[timeKey] || '--:--'} · ${notifications[key] ? t("Zapnuté", "On") : t("Vypnuté", "Off")}</small></div><input class="more-time-input" type="time" value="${escAttr(times[timeKey] || '')}" onchange="setNestedSetting('notifTimes.${timeKey}', this.value, 'notifications')"><label class="toggle-switch"><input type="checkbox" ${notifications[key] ? 'checked' : ''} onchange="setMoreCheckbox('notifications.${key}', this.checked, 'notifications')"><span class="toggle-slider"></span></label></div>`).join(''))}
    ${moreCard(t("Oprávnenia", "Permissions"), `${moreActionRow('🔔',t("Push povolenia", "Push permissions"), typeof Notification === 'undefined' ? t('Nedostupné', 'Unavailable') : ({granted:t('Povolené', 'Allowed'),denied:t('Zablokované', 'Blocked'),default:t('Nenastavené', 'Not set')}[Notification.permission] || t('Nenastavené', 'Not set')), 'pushNotifSetup()')}`)}
  `;
  return renderMoreShell(t("Oznámenia", "Notifications"), t("Pripomienky a povolenia", "Reminders and permissions"), body);
}

function renderMoreAccountPage() {
  const user = authUser ? (authUser.displayName || authUser.email || t("Používateľ", "User")) : t("Hosť", "Guest");
  const authAction = authUser
    ? `<button class="more-danger" onclick="signOutUser()">${esc(t("Odhlásiť", "Sign out"))}</button>`
    : `<button class="more-primary" onclick="signInWithGoogle()">${esc(t("Prihlásiť cez Google", "Sign in with Google"))}</button>`;
  const body = `
    ${moreCard(t("Účet", "Account"), `<div class="more-account-card"><button class="more-avatar">${getDashboardAvatar()}</button><div><strong>${esc(user)}</strong><small>${authUser ? t("Prihlásený účet", "Signed-in account") : t("Režim hosťa", "Guest mode")}</small></div></div>`)}
    ${moreCard(t("E-mail", "Email"), `${moreInfoRow('✉️',t("E-mail", "Email"), authUser && authUser.email ? authUser.email : t("Nepripojený", "Not connected"), authUser ? 'Google' : '')}`)}
    ${moreCard(t("Plán", "Plan"), `${moreInfoRow('⭐','Mealnest',t("Aktuálne free plán", "Currently on the free plan"), t("Bezplatný", "Free"))}`)}
    ${moreCard(authUser ? t("Odhlásenie", "Logout") : t("Prihlásenie", "Login"), authAction)}
  `;
  return renderMoreShell(t("Účet", "Account"), t("Profil a prihlásenie", "Profile and sign-in"), body);
}

function renderMoreNotificationsAccountPage() {
  const body = `
    ${moreCard(t("Oznámenia", "Notifications"), `${moreActionRow('🔔',t("Push notifikácie", "Push notifications"),t("Raňajky, nákup a plánovanie", "Breakfast, shopping and meal planning"),"openMorePage('notifications')")}`)}
    ${moreCard(t("E-mail", "Email"), `${moreActionRow('✉️',t("E-mail", "Email"),t("Nastavenia emailovej komunikácie", "Email preferences"),"openMorePage('account')")}`)}
    ${moreCard(t("Účet", "Account"), `${moreActionRow('👤',t("Účet", "Account"),t("Profil a prihlásenie", "Profile and sign-in"),"openMorePage('account')")}`)}
    ${moreCard(t("Predplatné", "Subscription"), `${moreActionRow('⭐',t("Predplatné", "Subscription"),t("Free plán", "Free plan"),"openMorePage('account')")}`)}
    ${moreCard(authUser ? t("Odhlásenie", "Logout") : t("Prihlásenie", "Login"), authUser ? `<button class="more-danger" onclick="signOutUser()">${esc(t("Odhlásenie", "Logout"))}</button>` : `<button class="more-primary" onclick="signInWithGoogle()">${esc(t("Prihlásiť cez Google", "Sign in with Google"))}</button>`)}
  `;
  return renderMoreShell(t("Notifikácie a účet", "Notifications and account"), t("Komunikácia, účet a predplatné", "Communication, account and subscription"), body);
}

function renderMoreBackupSyncPage() {
  const syncText = familyCode ? t("Rodinný sync aktívny", "Family sync active") : t("Lokálny režim", "Local mode");
  const lastBackup = parseInt(localStorage.getItem('_lastBackup') || '0', 10);
  const lastBackupText = lastBackup ? new Date(lastBackup).toLocaleString(lang === 'en' ? 'en-GB' : 'sk-SK') : t("Zatiaľ nebola vytvorená záloha", "No backup has been created yet");
  let backupHistory = [];
  try { backupHistory = JSON.parse(localStorage.getItem('_backupHistoryLocal') || '[]'); } catch(e) { backupHistory = []; }
  const body = `
    ${moreCard(t("Posledná synchronizácia", "Last sync"), `<div class="more-board-row"><span>☁️</span><strong>${syncText}</strong><small>${familyCode ? t("Aktívne", "Active") : t("Bez rodiny", "No family connected")}</small></div>`)}
    ${moreCard(t("Zálohovať teraz", "Backup now"), `<button class="more-primary" onclick="createBackup()">${lang==='en' ? t("Zálohovať teraz", "Backup now") : 'Zálohovať teraz'}</button>`)}
    ${moreCard(t("Posledná záloha", "Last backup"), `<div class="more-board-row"><span>📦</span><strong>${esc(lastBackupText)}</strong><small>${lang==='en' ? 'This device' : 'Lokálne zariadenie'}</small></div>`)}
    ${moreCard(t("Obnoviť zálohu", "Restore backup"), `<button class="more-secondary" onclick="restoreBackupFromFile()">${lang==='en' ? t("Obnoviť zálohu", "Restore backup") : 'Obnoviť zálohu'}</button>`)}
    ${moreCard(t("Stav rodinnej synchronizácie", "Family sync status"), `${moreActionRow('👨‍👩‍👧‍👦',t("Stav rodinnej synchronizácie", "Family sync status"), syncText, "openMorePage('family')")}`)}
    ${moreCard(t("História", "History"), backupHistory.length ? `<div class="more-feed">${backupHistory.slice(-3).reverse().map(item => `<div><span>📦</span><strong>${esc(t("Záloha", "Backup"))}</strong><small>${esc(item)}</small></div>`).join('')}</div>` : moreEmptyState('📦', t("Zatiaľ žiadna história záloh", "No backup history yet"), t("Keď vytvoríš backup, zobrazí sa tu reálny čas.", "Your backups will appear here with their time.")))}
  `;
  return renderMoreShell(t("Backup a sync", "Backup and sync"), t("Zálohy, obnovenie a história", "Backups, restore and history"), body);
}

function renderMorePrivacySecurityPage() {
  const body = `
    ${moreCard(t("Heslo", "Password"), `${moreActionRow('🔑',t("Heslo", "Password"),t("Správa hesla účtu", "Manage your account password"),"openMorePage('account')")}`)}
    ${moreCard(t("Nastavenia súkromia", "Privacy controls"), `${moreActionRow('🛡️',t("Nastavenia súkromia", "Privacy controls"),t("Rodinné zdieľanie a viditeľnosť", "Family sharing and visibility"),"openMorePage('family')")}`)}
    ${moreCard(t("Oprávnenia", "Permissions"), `${moreActionRow('🔔',t("Oprávnenia", "Permissions"),t("Notifikácie a lokálne úložisko", "Notifications and local storage"),"openMorePage('notifications')")}`)}
    ${moreCard(t("Exportovať dáta", "Export data"), `<button class="more-secondary" onclick="createBackup()">${esc(t("Exportovať dáta", "Export data"))}</button>`)}
    ${moreCard(t("Vymazať lokálne dáta", "Delete local data"), `<button class="more-danger" onclick="__confirmDeleteAll && __confirmDeleteAll()">${esc(t("Vymazať lokálne dáta", "Delete local data"))}</button>`)}
  `;
  return renderMoreShell(t("Súkromie", "Privacy"), t("Bezpečnosť, dáta a oprávnenia", "Security, data and permissions"), body);
}

function renderMoreAboutPage() {
  const body = `
    ${moreCard(t("Verzia", "Version"), `<div class="more-board-row"><span>🍽️</span><strong>Mealnest</strong><small>v${APP_VERSION} · ${lang==='en' ? 'GitHub build' : 'GitHub build'}</small></div>`)}
    ${moreCard(t("Prehľad zmien", "Changelog"), `<div class="more-feed"><div><span>✨</span><strong>${lang==='en' ? 'Dashboard & More section' : 'Nový Dashboard a Viac'}</strong><small>${lang==='en' ? 'Premium mobile design' : 'Prémiový mobilný dizajn'}</small></div><div><span>🛒</span><strong>${lang==='en' ? 'Shopping & Tasks' : 'Nákup a úlohy'}</strong><small>${lang==='en' ? 'Quick overviews' : 'Rýchle prehľady'}</small></div></div>`)}
    ${moreCard(t("Licencie", "Licenses"), `${moreInfoRow('📄',t("Licencie", "Licenses"),t("Open-source knižnice a assety", "Open-source libraries and assets"),t("Informácie", "Info"))}`)}
    ${moreCard(t("Kontakt", "Contact"), `${moreInfoRow('✉️',t("Kontakt", "Contact"),t("Podpora aplikácie", "App support"),'mealnest@app.com')}`)}
    ${moreCard(t("Podmienky", "Terms"), `${moreInfoRow('📜',t("Podmienky", "Terms"),t("Podmienky používania", "Terms of use"),t("Súkromie", "Privacy"))}`)}
    ${moreCard(t("Zásady ochrany súkromia", "Privacy policy"), `${moreActionRow('🔒',t("Zásady ochrany súkromia", "Privacy policy"),t("Ochrana súkromia", "Privacy protection"),"window.open('privacy-policy.html', '_blank')")}`)}
  `;
  return renderMoreShell(t("O aplikácii", "About"), t("Verzia, licencie a dokumenty", "Version, licenses and documents"), body);
}

window.renderMoreScreen = renderMoreScreen;
window.renderMoreHome = renderMoreHome;
window.openMorePage = openMorePage;
window.switchTab = switchTab;
window.renderTasks = renderTasks;
window.copyFamilyInvite = copyFamilyInvite;
window.setMoreTheme = setMoreTheme;
window.setMoreAccent = setMoreAccent;
window.setMoreTextSize = setMoreTextSize;
window.setMoreDensity = setMoreDensity;
window.setMoreLanguage = setMoreLanguage;

// =================== PULL TO REFRESH ===================
var _ptrState = null;
function initPullToRefresh() {
  var ptrEl = document.createElement('div');
  ptrEl.className = 'ptr-indicator';
  ptrEl.innerHTML = '<div class="ptr-spinner"></div><span class="ptr-text">' + (lang==='en'?'Pull to refresh':'Potiahnite pre obnovenie') + '</span>';
  document.body.appendChild(ptrEl);
  
  var main = document.querySelector('.container') || document.body;
  main.addEventListener('touchstart', function(e) {
    if (window.scrollY > 5) return;
    if (e.target.closest('input') || e.target.closest('button') || e.target.closest('.bottom-nav') || e.target.closest('.modal-overlay.active') || e.target.closest('.sheet-overlay') || e.target.closest('.cooking-overlay.active')) return;
    _ptrState = { startY: e.touches[0].clientY, pulled: false, ready: false };
  }, { passive: true });
  
  main.addEventListener('touchmove', function(e) {
    if (!_ptrState || _ptrState.refreshing) return;
    var dy = e.touches[0].clientY - _ptrState.startY;
    if (dy < 0) { _ptrState = null; ptrEl.classList.remove('ptr-visible', 'ptr-ready'); return; }
    dy = Math.min(dy, 120);
    ptrEl.style.transform = 'translateY(' + (dy * 0.4) + 'px)';
    ptrEl.style.opacity = Math.min(1, dy / 80);
    _ptrState.pulled = dy > 40;
    if (dy > 80 && !_ptrState.ready) {
      _ptrState.ready = true;
      ptrEl.classList.add('ptr-ready');
      ptrEl.querySelector('.ptr-text').textContent = lang==='en' ? 'Release to refresh' : 'Pustite pre obnovenie';
    } else if (dy <= 80 && _ptrState.ready) {
      _ptrState.ready = false;
      ptrEl.classList.remove('ptr-ready');
      ptrEl.querySelector('.ptr-text').textContent = lang==='en' ? 'Pull to refresh' : 'Potiahnite pre obnovenie';
    }
  }, { passive: true });
  
  main.addEventListener('touchend', function(e) {
    if (!_ptrState) return;
    if (_ptrState.ready && _ptrState.pulled) {
      ptrEl.classList.add('ptr-visible');
      ptrEl.style.transform = '';
      ptrEl.style.opacity = '1';
      ptrEl.querySelector('.ptr-text').textContent = lang==='en' ? 'Refreshing...' : 'Obnovujem...';
      _ptrState.refreshing = true;
      doPullRefresh();
    } else {
      ptrEl.style.transform = '';
      ptrEl.style.opacity = '0';
      ptrEl.classList.remove('ptr-visible', 'ptr-ready');
    }
    _ptrState = null;
  }, { passive: true });
}

function doPullRefresh() {
  var tab = document.body.dataset.tab;
  if (tab === 'home') render();
  else if (tab === 'shopping') renderShoppingList();
  else if (tab === 'planner') renderPlanner();
  else if (tab === 'tasks') renderTasks();
  else if (tab === 'dashboard') renderDashboard();
  var ptrEl = document.querySelector('.ptr-indicator');
  setTimeout(function() {
    if (ptrEl) {
      ptrEl.classList.remove('ptr-visible', 'ptr-ready');
      ptrEl.querySelector('.ptr-text').textContent = lang==='en' ? 'Pull to refresh' : 'Potiahnite pre obnovenie';
    }
    var el = document.querySelector('.ptr-indicator');
    if (el) { el.style.opacity = '0'; setTimeout(function() { el.style.opacity = ''; }, 300); }
  }, 500);
}

// =================== PREVENT CONTEXT MENU ===================
// Capture phase — blocks Chrome native image context menu at browser level
document.addEventListener('contextmenu', function(e) {
  if (!e.target.closest('input, textarea, [contenteditable]')) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}, true);

document.addEventListener('contextmenu', function(e) {
  // Allow context menu on input/textarea
  if (e.target.closest && !e.target.closest('input, textarea, [contenteditable]')) {
    e.preventDefault();
    haptic(6);
  }
});
document.addEventListener('selectstart', function(e) {
  if (e.target.closest && !e.target.closest('input, textarea, [contenteditable]')) {
    e.preventDefault();
  }
});

// =================== HAPTIC FEEDBACK ===================
function haptic(ms) {
  try {
    if (!navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    navigator.vibrate(ms || 8);
  } catch(e) {}
}

// =================== ANIMATED HEADER ON SCROLL ===================
function initScrollHeader() {
  var ticking = false;
  var body = document.body;
  window.addEventListener('scroll', function() {
    if (!ticking) {
      requestAnimationFrame(function() {
        var scrollY = window.scrollY || window.pageYOffset;
        body.classList.toggle('header-collapsed', scrollY > 60);
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
}

// =================== LONG PRESS ON RECIPES ===================
function initLongPress() {
  document.addEventListener('touchstart', function(e) {
    var card = e.target.closest('.recipe-card');
    if (!card) return;
    _longPressTimer = setTimeout(function() {
      showLongPressMenu(card, e.touches[0].clientX, e.touches[0].clientY);
    }, 400);
  }, { passive: true });
  document.addEventListener('touchend', function() { clearTimeout(_longPressTimer); }, { passive: true });
  document.addEventListener('touchmove', function() { clearTimeout(_longPressTimer); }, { passive: true });
}

var _longPressTimer = null;
function showLongPressMenu(card, x, y) {
  var id = card.dataset.id;
  if (!id) return;
  document.querySelectorAll('.longpress-menu').forEach(function(m) { m.remove(); });
  var menu = document.createElement('div');
  menu.className = 'longpress-menu';
  var r = card.getBoundingClientRect();
  var left = Math.min(x, window.innerWidth - 170);
  var top = Math.min(y, window.innerHeight - 200);
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';
  menu.innerHTML = '<button onclick="viewRecipe(' + id + ');this.closest(\'.longpress-menu\').remove()">📖 ' + (lang==='en'?'View':'Zobraziť') + '</button><button onclick="var r=recipes.find(x=>x.id==' + id + ');if(r){openFormModal(r)};this.closest(\'.longpress-menu\').remove()">✏️ ' + (lang==='en'?'Edit':'Upraviť') + '</button><button onclick="toggleFav(' + id + ');this.closest(\'.longpress-menu\').remove()">❤️ ' + (lang==='en'?'Favorite':'Obľúbené') + '</button><button class=\"danger\" onclick=\"if(confirm(\'' + (lang==='en'?'Delete this recipe?':'Zmazať tento recept?') + '\')){var ri=recipes.findIndex(x=>x.id==' + id + ');if(ri>=0){recipes.splice(ri,1);saveToLS();render()}};this.closest(\'.longpress-menu\').remove()\">🗑 ' + (lang==='en'?'Delete':'Zmazať') + '</button>';
  document.body.appendChild(menu);
  haptic(15);
  var closer = function(x) {
    if (!x.target.closest('.longpress-menu')) { menu.remove(); document.removeEventListener('click', closer); }
  };
  setTimeout(function() { document.addEventListener('click', closer); }, 100);
}

// Initialize on load
// ======================== CLOSE MODAL ON OUTSIDE CLICK ========================
document.addEventListener('click', function(e) {
  var modal = e.target.closest('.modal-overlay.active, #confirm-modal');
  if (modal && e.target === modal) {
    // Clicked on overlay background, close it
    var closeBtn = modal.querySelector('.modal-close, .sheet-close');
    if (closeBtn) closeBtn.click();
    else { modal.classList.remove('active'); setTimeout(function() { modal.style.display = 'none'; }, 200); }
  }
});

// ======================== SWIPE TO CLOSE MODAL ========================
function setupDetailSwipeClose() {
  var overlay = document.getElementById('detail-modal');
  if (!overlay || overlay.dataset.swipeInit) return;
  overlay.dataset.swipeInit = '1';
  var startX = 0, startY = 0, swiping = false;
  overlay.addEventListener('touchstart', function(e) {
    if (overlay.style.display === 'none') return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    swiping = false;
  }, { passive: true });
  overlay.addEventListener('touchmove', function(e) {
    if (!startX) return;
    var dx = e.touches[0].clientX - startX;
    var dy = e.touches[0].clientY - startY;
    // Only trigger for horizontal right swipe from left edge
    if (Math.abs(dy) > Math.abs(dx) * 0.8) { swiping = false; return; }
    if (dx > 30 && startX < 40) {
      swiping = true;
      overlay.style.transform = 'translateX(' + (dx * 0.5) + 'px)';
      overlay.style.transition = 'none';
    }
  }, { passive: true });
  overlay.addEventListener('touchend', function(e) {
    if (!startX) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (swiping && dx > 80 && startX < 40) {
      closeModal('detail-modal');
    }
    overlay.style.transform = '';
    overlay.style.transition = '';
    startX = 0; startY = 0; swiping = false;
  }, { passive: true });
}

// ======================== TOAST NOTIFICATIONS ========================
function showToast(msg, type, duration) {
  type = type || 'info';
  duration = duration || 3000;
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type + ' toast-stacked';
  toast.innerHTML = '<span class="toast-icon">' + (icons[type] || 'ℹ️') + '</span><span class="toast-text">' + esc(msg) + '</span>';
  // Stack positioning - shift existing toasts up
  var existing = container.querySelectorAll('.toast');
  existing.forEach(function(t) {
    t.style.transform = 'translateY(-' + (existing.length * 6) + 'px)';
    t.style.opacity = Math.max(0.3, 1 - existing.length * 0.12);
  });
  container.appendChild(toast);
  setTimeout(function() {
    toast.style.animation = 'toastOut .3s ease forwards';
    setTimeout(function() {
      toast.remove();
      // Restore remaining toasts
      container.querySelectorAll('.toast').forEach(function(t, i) {
        t.style.transform = '';
        t.style.opacity = '';
      });
    }, 300);
  }, duration);
}

function showUndoToast(msg, undoFn, duration) {
  duration = duration || 5000;
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  let used = false;
  const toast = document.createElement('div');
  toast.className = 'toast toast-info toast-stacked toast-undo';
  toast.innerHTML = '<span class="toast-icon">↩️</span><span class="toast-text">' + esc(msg) + '</span><button class="toast-action">' + (lang === 'en' ? 'Undo' : 'Späť') + '</button>';
  const action = toast.querySelector('.toast-action');
  if (action) {
    action.onclick = function(e) {
      e.stopPropagation();
      if (used) return;
      used = true;
      try { undoFn && undoFn(); } catch(err) { console.error('Undo failed:', err); }
      toast.remove();
    };
  }
  container.appendChild(toast);
  setTimeout(function() {
    if (used || !toast.parentNode) return;
    toast.style.animation = 'toastOut .3s ease forwards';
    setTimeout(function() { toast.remove(); }, 300);
  }, duration);
}

// =================== GLOBAL ERROR HANDLER ===================
window.onerror = function(msg, url, line, col, err) {
  var el = document.getElementById('boot-status');
  if (el) {
    el.style.display = 'block';
    el.style.background = 'rgba(220,38,38,.9)';
    el.textContent = '⚠️ Chyba: ' + (msg || '').slice(0,80);
    setTimeout(function() { el.style.display = 'none'; }, 5000);
  }
  console.error('GLOBAL:', msg, url, line);
};
window.addEventListener('unhandledrejection', function(e) {
  console.warn('Unhandled promise rejection:', e.reason);
  e.preventDefault();
});

document.addEventListener('selectstart', function(e) {
  if (e.target.closest && !e.target.closest('input, textarea, [contenteditable]')) {
    e.preventDefault();
  }
});

// =================== HAPTIC FEEDBACK ===================
function haptic(ms) {
  try {
    if (!navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    navigator.vibrate(ms || 8);
  } catch(_) {}
}

// =================== CONFETTI ===================
function triggerConfetti() {
  try {
    var colors = ['#10b981','#34d399','#06b6d4','#f59e0b','#a78bfa','#f472b6','#ef4444'];
    for (var i = 0; i < 30; i++) {
      var c = document.createElement('div');
      c.style.cssText = 'position:fixed;width:6px;height:6px;border-radius:2px;z-index:99999;pointer-events:none;' +
        'background:' + colors[Math.floor(Math.random() * colors.length)] + ';' +
        'left:' + (Math.random() * 100) + 'vw;' +
        'top:-10px;' +
        'opacity:' + (.6 + Math.random() * .4) + ';' +
        'transform:rotate(' + (Math.random() * 360) + 'deg);';
      document.body.appendChild(c);
      var x = parseFloat(c.style.left);
      var drift = (Math.random() - .5) * 100;
      var fall = 300 + Math.random() * 400;
      var rot = 360 + Math.random() * 720;
      c.animate([
        { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
        { transform: 'translateY(' + fall + 'px) translateX(' + drift + 'px) rotate(' + rot + 'deg)', opacity: 0 }
      ], { duration: 1200 + Math.random() * 800, easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'forwards' });
      setTimeout(function() { c.remove(); }, 2500);
    }
  } catch(_) {}
}

// =================== BUTTON TOUCH RIPPLE ===================

function __confirmDemo() {
  showConfirmModal(
    (lang==='en'?'Reset to demo recipes? All existing recipes will be lost.':'Naozaj obnoviť demo recepty? Všetky existujúce sa stratia.'),
    '⚠️', lang==='en'?'Reset':'Obnoviť',
    function() { resetRecipes(); }
  );
}
function __confirmDeleteAll() {
  showConfirmModal(
    (lang==='en'?'Delete all data? This cannot be undone.':'Naozaj vymazať všetky dáta? Táto akcia je nenávratná.'),
    '☢️', lang==='en'?'Delete all':'Vymazať všetko',
    function() { deleteAllData(); }
  );
}

function addRipple(e, el) {
  try {
    var btn = el || e.currentTarget;
    if (!btn || typeof btn.getBoundingClientRect !== 'function') return;
    var rect = btn.getBoundingClientRect();
    var ripple = document.createElement('span');
    ripple.className = 'btn-ripple';
    var size = Math.max(rect.width, rect.height) * 1.5;
    var cx = (e.clientX || rect.left + rect.width/2) - rect.left;
    var cy = (e.clientY || rect.top + rect.height/2) - rect.top;
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (cx - size/2) + 'px';
    ripple.style.top = (cy - size/2) + 'px';
    btn.appendChild(ripple);
    setTimeout(function() { ripple.remove(); }, 500);
  } catch(_) { /* silent */ }
}
document.addEventListener('click', function(e) {
  try {
    var target = e.target;
    if (!target || !target.closest) return;
    var btn = target.closest('.btn, .nav-item, .age-btn, .pln-btn, .plan-type-btn, .pa-btn, .shop-add-btn, .fab-trigger, .hero-btn');
    if (btn && !btn.closest('.bottom-nav')) addRipple(e, btn);
  } catch(_) {}
}, { passive: true });

// =================== LONG PRESS ON BOTTOM NAV ===================
(function initNavLongPress() {
  var longPressTimer = null;
  var longPressTarget = null;

  document.addEventListener('touchstart', function(e) {
    var navItem = e.target.closest('.bottom-nav .nav-item');
    if (!navItem || navItem.dataset.tab === 'tasks') { longPressTarget = null; return; }
    longPressTarget = navItem;
    longPressTimer = setTimeout(function() {
      if (!longPressTarget) return;
      haptic(12);
      var tab = longPressTarget.dataset.tab;
      var actions = {
        dashboard: [
          { icon: '🌙', label: t("Tmavý režim", "Dark mode"), action: 'toggleDark' },
          { icon: '🌐', label: t("Jazyk", "Language"), action: 'toggleLang' },
          { icon: '🤖', label: t("AI tip", "AI tip"), action: 'aiTip' }
        ],
        planner: [
          { icon: '🤖', label: t("AI týždeň", "AI week"), action: 'aiWeek' },
          { icon: '↺', label: t("Obnoviť", "Reset"), action: 'resetWeek' }
        ],
        shopping: [
          { icon: '🏪', label: t("Režim obchodu", "Store mode"), action: 'storeMode' },
          { icon: '🧹', label: t("Vyčistiť hotové", "Clear completed"), action: 'clearShop' }
        ],
        home: [
          { icon: '🌐', label: 'Import URL', action: 'importUrl' },
          { icon: '🥕', label: t("Čo mám doma", "What I have at home"), action: 'ingredientSearch' },
          { icon: '🎲', label: t("Náhodný recept", "Random recipe"), action: 'randomRecipe' }
        ]
      };
      var menu = actions[tab];
      if (!menu) { longPressTarget = null; return; }
      showNavContextMenu(longPressTarget, menu);
      longPressTarget = null;
    }, 400);
  }, { passive: true });

  document.addEventListener('touchend', function(e) {
    clearTimeout(longPressTimer);
    longPressTarget = null;
  }, { passive: true });
  document.addEventListener('touchmove', function() {
    clearTimeout(longPressTimer);
    longPressTarget = null;
  }, { passive: true });


  function showNavContextMenu(anchor, items) {
    var existing = document.getElementById('nav-context-menu');
    if (existing) existing.remove();
    var el = document.createElement('div');
    el.id = 'nav-context-menu';
    el.style.cssText = 'position:fixed;bottom:calc(92px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:10001;background:rgba(18,18,18,.96);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:6px;backdrop-filter:blur(20px);box-shadow:0 8px 32px rgba(0,0,0,.5);min-width:200px;animation:ctxUp .22s cubic-bezier(.22,1,.36,1) both;';
    el.innerHTML = items.map(function(item, i) {
      return '<div class="nav-ctx-item" data-idx="' + i + '" style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-size:.85rem;color:#fff;transition:background .15s;" onmouseover="this.style.background=\'rgba(255,255,255,.06)\'" onmouseout="this.style.background=\'\'">' +
        '<span style="font-size:1.1rem;">' + item.icon + '</span><span>' + item.label + '</span></div>';
    }).join('');
    el.addEventListener('click', function(ev) {
      var ctxItem = ev.target.closest('.nav-ctx-item');
      if (!ctxItem) return;
      var idx = parseInt(ctxItem.dataset.idx);
      var action = items[idx].action;
      el.remove();
      executeNavAction(action);
    });
    document.body.appendChild(el);
    // Add keyframe
    if (!document.getElementById('ctx-up-style')) {
      var s = document.createElement('style');
      s.id = 'ctx-up-style';
      s.textContent = '@keyframes ctxUp {from{opacity:0;transform:translateX(-50%) translateY(12px) scale(.96)}to{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}}';
      document.head.appendChild(s);
    }
    // Tap outside to close
    setTimeout(function() {
      document.addEventListener('click', function closeCtx(ce) {
        if (!ce.target.closest('#nav-context-menu')) {
          var m = document.getElementById('nav-context-menu');
          if (m) m.remove();
          document.removeEventListener('click', closeCtx);
        }
      }, { once: false });
    }, 10);
  }

  function executeNavAction(action) {
    switch(action) {
      case 'toggleDark':
        try { toggleDarkMode(); } catch(e) {}
        break;
      case 'toggleLang':
        try { openMorePageFromAnywhere('language'); } catch(e) {}
        break;
      case 'aiTip':
        try { aiDailyTip(true); } catch(e) {}
        break;
      case 'aiWeek':
        try { switchTab('planner'); setTimeout(function() { try { aiGenerateFullWeek(); } catch(e) {} }, 200); } catch(e) {}
        break;
      case 'resetWeek':
        try { switchTab('planner'); setTimeout(function() { try { resetWeek(); } catch(e) {} }, 200); } catch(e) {}
        break;
      case 'storeMode':
        try { switchTab('shopping'); setTimeout(function() { try { toggleStoreMode(); } catch(e) {} }, 200); } catch(e) {}
        break;
      case 'clearShop':
        try { switchTab('shopping'); setTimeout(function() { try { clearCheckedItems(); } catch(e) {} }, 200); } catch(e) {}
        break;
      case 'importUrl':
        try { switchTab('home'); setTimeout(function() { try { showImportUrlModal(); } catch(e) {} }, 200); } catch(e) {}
        break;
      case 'ingredientSearch':
        try { document.querySelector('.recipe-tools-toggle')?.click(); setTimeout(function() { try { document.querySelector('[onclick*=\"ingredientSearch\"]')?.click(); } catch(e) {} }, 150); } catch(e) {}
        break;
      case 'randomRecipe':
        try { switchTab('home'); setTimeout(function() { try { randomRecipe(); } catch(e) {} }, 200); } catch(e) {}
        break;
    }
  }
})();
