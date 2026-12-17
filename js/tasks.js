// Mealnest — Tasks and to-dos
// ==========================================

// ======================== TASKS ========================
const TASK_CATEGORIES = [
  { id: 'cooking',  icon: '🥘', color: '#dc2626' },
  { id: 'shopping', icon: '🛒', color: '#f59e0b' },
  { id: 'household',icon: '🧹', color: '#10b981' },
  { id: 'kid',     icon: '👶', color: '#8b5cf6' },
  { id: 'custom',  icon: '⭐', color: '#6b7280' },
];
let tasks = [];
function loadTasks() {
  try { tasks = JSON.parse(localStorage.getItem('tasks') || '[]'); } catch(e) { tasks = []; }
  if (!Array.isArray(tasks)) tasks = [];
  processRecurringTasks();
}
function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}
// Family writes are a durable journal of row-level intents, not a delayed snapshot overwrite.
const familyTaskRuns = new Map();
let latestFamilyTaskSnapshot = null;

function familyTaskRows(data) {
  return (data && typeof data === 'object' ? Object.values(data) : [])
    .filter(row => row && typeof row === 'object' && row.id != null);
}

function familyTaskChanges(before, after) {
  const prior = new Map(familyTaskRows(before).map(row => [String(row.id), row]));
  const changes = [];
  for (const row of familyTaskRows(after)) {
    const id = String(row.id), old = prior.get(id);
    prior.delete(id);
    if (!old) {
      changes.push({id, kind:'create', row:{...row}});
      continue;
    }
    const keys = new Set([...Object.keys(old), ...Object.keys(row)]);
    keys.delete('id');
    const fields = Object.fromEntries([...keys].filter(key => row[key] !== old[key])
      .map(key => [key, row[key] ?? null]));
    if (Object.keys(fields).length) changes.push({id, kind:'patch', fields});
  }
  for (const [id] of prior) changes.push({id, kind:'remove'});
  return changes;
}

function applyFamilyTaskChanges(data, changes) {
  // Preserve numeric keys of legacy dense and sparse RTDB task lists.
  const next = Object.fromEntries(Object.entries(data || {}));
  let lastKey = Object.keys(next).reduce((max, key) =>
    /^(0|[1-9]\d{0,8})$/.test(key) ? Math.max(max, Number(key)) : max, -1);
  const keys = new Map(Object.entries(next).filter(([, row]) => row?.id != null)
    .map(([key, row]) => [String(row.id), key]));
  for (const change of changes) {
    const key = keys.get(change.id);
    if (change.kind === 'remove' && key !== undefined) {
      delete next[key];
      keys.delete(change.id);
    } else if (change.kind === 'patch' && key !== undefined) {
      const row = {...next[key]};
      for (const [field, value] of Object.entries(change.fields || {})) {
        if (value === null) delete row[field];
        else row[field] = value;
      }
      next[key] = row;
    } else if (change.kind === 'create' && key === undefined) {
      const newKey = String(++lastKey);
      next[newKey] = {...change.row};
      keys.set(change.id, newKey);
    }
  }
  return Object.keys(next).length ? next : null;
}

function taskJournalKey(code) { return 'pendingFamilyTasks:' + code; }

function familyTaskJournal(code) {
  try {
    const journal = JSON.parse(localStorage.getItem(taskJournalKey(code)) || '[]');
    return Array.isArray(journal) ? journal : [];
  } catch (_) { return []; }
}

function knownFamilyTaskIds(code) {
  try {
    const saved = localStorage.getItem('remoteTaskIds:' + code);
    if (saved !== null) {
      const ids = JSON.parse(saved);
      return new Set(Array.isArray(ids) ? ids.map(String) : []);
    }
    // Upgrade the previous version's remembered remote task list when one exists.
    const old = JSON.parse(localStorage.getItem('remoteCollectionBaseline:tasks') || 'null');
    if (old?.family === code) return new Set(familyTaskRows(JSON.parse(old.snapshot)).map(row => String(row.id)));
  } catch (_) {}
  return new Set();
}

function mergeFamilyTaskSnapshot(code, local, remote) {
  const priorIds = knownFamilyTaskIds(code);
  const remoteRows = familyTaskRows(remote);
  const remoteIds = new Set(remoteRows.map(row => String(row.id)));
  const localOnly = familyTaskRows(local).filter(row =>
    !priorIds.has(String(row.id)) && !remoteIds.has(String(row.id)));
  localStorage.setItem('remoteTaskIds:' + code, JSON.stringify([...remoteIds]));
  return familyTaskRows(applyFamilyTaskChanges([...localOnly, ...remoteRows], familyTaskJournal(code)));
}

function acceptFamilyTaskSnapshot(code, local, remote) {
  latestFamilyTaskSnapshot = {scope:storeNs + ':' + code, data:remote};
  return mergeFamilyTaskSnapshot(code, local, remote);
}

function enqueueFamilyTaskOperations(changes) {
  if (!familyCode) return Promise.resolve(true);
  if (changes.length) {
    const journal = familyTaskJournal(familyCode);
    const queued = changes.map(change => ({...change, token:generateTaskId()}));
    localStorage.setItem(taskJournalKey(familyCode), JSON.stringify([...journal, ...queued]));
    familyWrites.set('tasks', {state:'pending'});
    updateFamilyWriteStatus();
  }
  return flushFamilyTaskChanges();
}

function queueFamilyTaskChanges(previousTasks) {
  return enqueueFamilyTaskOperations(familyTaskChanges(previousTasks, tasks));
}

function seedFamilyTasks() {
  const known = knownFamilyTaskIds(familyCode);
  return enqueueFamilyTaskOperations(familyTaskRows(tasks).filter(row => !known.has(String(row.id)))
    .map(row => ({id:String(row.id), kind:'create', row:{...row}})));
}

function flushFamilyTaskChanges() {
  const code = familyCode, family = familyDbRef, namespace = storeNs;
  if (!code) return Promise.resolve(true);
  if (!family) return Promise.resolve(!familyTaskJournal(code).length);
  const scope = namespace + ':' + code;
  const running = familyTaskRuns.get(scope);
  if (running) {
    familyWrites.set('tasks', {state:'pending'});
    updateFamilyWriteStatus();
    return running;
  }
  if (!familyTaskJournal(code).length) return Promise.resolve(true);
  const isActive = () => familyCode === code && storeNs === namespace;
  const setState = state => {
    if (isActive()) {
      familyWrites.set('tasks', {state});
      updateFamilyWriteStatus();
    }
  };
  const operation = Promise.resolve().then(async () => {
    setState('pending');
    const list = family.child('tasks');
    // Warm SDK cache; the transaction can retry against the current server collection.
    await list.once('value');
    while (isActive()) {
      const changes = familyTaskJournal(code);
      if (!changes.length) { setState('shared'); return true; }
      const beforeTransaction = latestFamilyTaskSnapshot;
      const result = await list.transaction(data =>
        isActive() ? applyFamilyTaskChanges(data, changes) : undefined, undefined, false);
      if (!isActive()) return false;
      if (!result.committed) { setState('error'); return false; }
      const acked = new Set(changes.map(change => change.token));
      const remaining = familyTaskJournal(code).filter(change => !acked.has(change.token));
      localStorage.setItem(taskJournalKey(code), JSON.stringify(remaining));
      const current = JSON.parse(localStorage.getItem('tasks') || '[]');
      const remote = latestFamilyTaskSnapshot?.scope === scope && latestFamilyTaskSnapshot !== beforeTransaction
        ? latestFamilyTaskSnapshot.data : result.snapshot.val();
      const merged = mergeFamilyTaskSnapshot(code, current, remote);
      localStorage.setItem('tasks', JSON.stringify(merged));
      reloadFromLocalStorage('tasks', merged);
    }
    return false;
  }).catch(() => { setState('error'); return false; }).finally(() => familyTaskRuns.delete(scope));
  familyTaskRuns.set(scope, operation);
  return operation;
}

const TASK_DAY_MS = 86400000;

// Date inputs are calendar days, not instants. Use UTC only for day arithmetic.
function taskDayOrdinal(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return NaN;
  return Date.parse(key + 'T00:00:00Z') / TASK_DAY_MS;
}
function shiftTaskDay(key, days) {
  return new Date((taskDayOrdinal(key) + days) * TASK_DAY_MS).toISOString().slice(0, 10);
}
function completedTaskDay(task) {
  if (Number.isFinite(task.completedAt)) return localDateKey(new Date(task.completedAt));
  const key = String(task.completedDate || '').slice(0, 10);
  return Number.isFinite(taskDayOrdinal(key)) ? key : '';
}
function processRecurringTasks(now = new Date()) {
  const today = localDateKey(now);
  let changed = false;
  tasks.forEach(task => {
    const interval = task.repeat === 'daily' ? 1 : task.repeat === 'weekly' ? 7 : 0;
    if (!task.completed || !interval) return;
    const completeKey = completedTaskDay(task);
    const due = Number.isFinite(taskDayOrdinal(task.date)) ? task.date : '';
    const anchor = due || completeKey;
    const anchorDay = taskDayOrdinal(anchor);
    const completionDay = completeKey ? taskDayOrdinal(completeKey) : anchorDay;
    const elapsed = taskDayOrdinal(today) - anchorDay;
    const latestCycle = Math.floor(elapsed / interval);
    // Keep the scheduled weekday even when completion was early or late.
    const nextCycle = Math.max(1, Math.floor((completionDay - anchorDay) / interval) + 1);
    if (!Number.isFinite(latestCycle) || latestCycle < nextCycle) return;
    // Catch up to the latest due occurrence without creating duplicates.
    task.date = shiftTaskDay(anchor, latestCycle * interval);
    task.completed = false;
    task.completedDate = '';
    delete task.completedAt;
    changed = true;
  });
  if (changed) saveTasks();
}
function generateTaskId() {
  return 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
}
function taskCatInfo(catId) {
  return TASK_CATEGORIES.find(c => c.id === catId) || TASK_CATEGORIES[4];
}

function getTodayTasks(now = new Date()) {
  processRecurringTasks(now);
  return getDateTasks(localDateKey(now));
}
function getDateTasks(dateStr) {
  return tasks.filter(t => t.date === dateStr && !t.completed);
}
function getWeekTasks(now = new Date()) {
  processRecurringTasks(now);
  const start = getWeekKey(now);
  const end = shiftTaskDay(start, 6);
  return tasks.filter(t => !t.completed && t.date >= start && t.date <= end);
}
function taskCompletionTime(task) {
  if (Number.isFinite(task.completedAt)) return task.completedAt;
  // Old backups only carry a date (or occasionally a full timestamp).
  const key = String(task.completedDate || '');
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(key) ? key + 'T00:00:00' : key).getTime();
}
function getCompletedTasks() {
  return tasks.filter(t => t.completed).sort((a,b) => (taskCompletionTime(b) || 0) - (taskCompletionTime(a) || 0));
}
function getRecentCompleted() {
  const now = Date.now();
  return tasks.filter(task => {
    const elapsed = now - taskCompletionTime(task);
    return task.completed && elapsed >= 0 && elapsed < TASK_DAY_MS;
  });
}
function clearCompletedTasks() {
  showConfirmModal(t('Vymazať všetky dokončené úlohy?', 'Delete all completed tasks?'), '🗑️', localizedPhrase('Vymazať', 'Delete'), function() {
  
  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  renderTasks();
  renderDashboard();
  });
}
function getTodayProgress(now = new Date()) {
  processRecurringTasks(now);
  const today = localDateKey(now);
  const dayTasks = tasks.filter(t => t.date === today);
  const total = dayTasks.length;
  const done = dayTasks.filter(t => t.completed).length;
  return { total, done, remaining: total - done };
}

function formatTaskDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + (dateStr.includes('T') ? '' : 'T00:00:00'));
  if (!Number.isFinite(d.getTime())) return '';
  const diff = taskDayOrdinal(localDateKey(d)) - taskDayOrdinal(localDateKey(new Date()));
  if (diff === 0) return localizedPhrase('Dnes', 'Today');
  if (diff === 1) return localizedPhrase('Zajtra', 'Tomorrow');
  if (diff > 0 && diff < 7) return d.toLocaleDateString(lang === 'es' ? 'es-ES' : lang === 'de' ? 'de-DE' : lang === 'pl' ? 'pl-PL' : lang === 'cs' ? 'cs-CZ' : lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-GB' : 'sk-SK', { weekday: 'long' });
  return d.toLocaleDateString(lang === 'es' ? 'es-ES' : lang === 'de' ? 'de-DE' : lang === 'pl' ? 'pl-PL' : lang === 'cs' ? 'cs-CZ' : lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-GB' : 'sk-SK', { day: 'numeric', month: 'short' });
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
      html += `<div class="tw-more" onclick="switchTab('tasks')"><span data-lang="tasksShowAll">${t('tasksShowAll')}</span> →</div>`;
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
  const task = { id: generateTaskId(), title, category: cat, completed: false, date: today, time: '', priority: 'medium', repeat: 'none', note: '', source: 'manual', completedDate: '' };
  tasks.push(task);
  if (saveTasks() === false) {
    loadTasks();
    showToast(t('Úlohu sa nepodarilo uložiť. Skús to znova.', 'Could not save the task. Try again.'), 'error');
    return;
  }
  notifyNewFamilyTask(task);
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

// ===== TASKS SCREEN =====
function renderTasks() {
  const container = document.getElementById('tasks-view');
  loadTasks();
  const today = localDateKey(new Date());
  const tomStr = shiftTaskDay(today, 1);
  const weekTasks = getWeekTasks();
  const todayTasks = getTodayTasks();
  const tomTasks = getDateTasks(tomStr);
  const completedList = getCompletedTasks();

  const sections = [
    { title: localizedPhrase('Dnes', 'Today'), icon: '📅', tasks: todayTasks },
    { title: localizedPhrase('Zajtra', 'Tomorrow'), icon: '🌟', tasks: tomTasks },
    { title: localizedPhrase('Tento týždeň', 'This Week'), icon: '📆', tasks: weekTasks.filter(t => t.date !== today && t.date !== tomStr) },
  ];

  let html = '';

  const openTasks = tasks.filter(t => !t.completed).length;
  const doneTasks = tasks.filter(t => t.completed).length;
  const restWeekTasks = weekTasks.filter(t => t.date !== today && t.date !== tomStr);
  const activeTaskFilterClass = filter => _taskFilter === filter ? ' active' : '';

  html += `<div class="task-filters">
    <button class="task-filter-chip${activeTaskFilterClass('all')}" onclick="filterTasksTab(this,'all')">${t('Všetky','All')}</button>
    <button class="task-filter-chip${activeTaskFilterClass('today')}" onclick="filterTasksTab(this,'today')">📅 ${localizedPhrase('Dnes', 'Today')}</button>
    <button class="task-filter-chip${activeTaskFilterClass('tomorrow')}" onclick="filterTasksTab(this,'tomorrow')">🌟 ${localizedPhrase('Zajtra', 'Tomorrow')}</button>
    <button class="task-filter-chip${activeTaskFilterClass('week')}" onclick="filterTasksTab(this,'week')">📆 ${t('Týždeň', 'Week')}</button>
    <button class="task-filter-chip${activeTaskFilterClass('done')}" onclick="filterTasksTab(this,'done')">✅ ${localizedPhrase('Hotové', 'Done')}</button>
  </div>`;

  const headerLen = html.length; // track header length for empty state check
  const renderPriorityGroups = function(list) {
    const groups = [
      { key: 'high', title: t('Vysoká priorita', 'High priority') },
      { key: 'medium', title: t('Stredná priorita', 'Medium priority') },
      { key: 'low', title: t('Nízka priorita', 'Low priority') }
    ];
    let out = '';
    groups.forEach(group => {
      const items = list.filter(t => (t.priority || 'medium') === group.key);
      if (!items.length) return;
      out += `<div class="task-section-title">${group.title}</div>`;
      out += `<div class="task-priority-group">${items.map(t => renderTaskCard(t)).join('')}</div>`;
    });
    return out;
  };
  // Filter-aware section rendering
  if (_taskFilter === 'today') {
    html += renderPriorityGroups(todayTasks);
  } else if (_taskFilter === 'tomorrow') {
    html += renderPriorityGroups(tomTasks);
  } else if (_taskFilter === 'week') {
    html += renderPriorityGroups(weekTasks);
  } else if (_taskFilter === 'done') {
    const recentDone = getRecentCompleted();
    const olderDone = completedList.filter(t => !recentDone.find(r => r.id === t.id));
    if (recentDone.length) {
      html += `<div class="task-section-title">🕐 ${t('Posledných 24 hodín', 'Last 24 hours')} <span class="task-section-count">${recentDone.length}</span></div>`;
      html += recentDone.map(t => renderTaskCard(t)).join('');
    }
    if (olderDone.length) {
      html += `<div class="task-section-title">📦 ${t('Staršie', 'Older')} <span class="task-section-count">${olderDone.length}</span></div>`;
      html += olderDone.slice(0, 20).map(t => renderTaskCard(t)).join('');
    }
    if (completedList.length) {
      html += `<button class="shop-add-btn" onclick="clearCompletedTasks()" style="color:var(--danger);border-color:var(--danger);margin-top:.3rem;">🗑 ${t('Vymazať dokončené', 'Delete all completed')}</button>`;
    }
  } else {
    html += renderPriorityGroups(tasks.filter(t => !t.completed));
    if (completedList.length) {
      const recentDone = getRecentCompleted();
      if (recentDone.length) {
        html += `<div class="task-section-title">✅ ${t('Nedávno dokončené', 'Recently completed')} <span class="task-section-count">${recentDone.length}</span></div>`;
        html += recentDone.slice(0, 5).map(t => renderTaskCard(t)).join('');
      }
      if (completedList.length > 10) {
        html += `<button class="shop-add-btn" onclick="clearCompletedTasks()" style="color:var(--danger);border-color:var(--danger);margin-top:.3rem;">🗑 ${t('Vymazať dokončené', 'Delete completed')}</button>`;
      }
    }
  }

  const hasRenderedTasks = html.length !== headerLen;
  if (hasRenderedTasks) {
    html = html.slice(0, headerLen) + html.slice(headerLen);
  }
  if (!hasRenderedTasks) {
    const emptyCopy = {
      today: [t('Dnes voľno', 'Free day'), t('Na dnes nemáš žiadne úlohy. Pridaj si niečo, ak treba.', 'No tasks for today. Add one if something comes up.')],
      tomorrow: [t('Zajtra je čisto', 'Tomorrow is clear'), t('Na zajtra zatiaľ nič nemáš.', 'Nothing scheduled for tomorrow yet.')],
      week: [t('Týždeň vyzerá pokojne', 'Week looks calm'), t('Vo zvyšku týždňa nie sú žiadne úlohy.', 'No upcoming tasks in the rest of the week.')],
      done: [t('Žiadne hotové úlohy', 'No completed tasks'), t('Dokončené úlohy sa zobrazia tu.', 'Completed tasks will appear here.')],
      all: [t('Zatiaľ žiadne úlohy', 'No tasks yet'), t('Vytvor prvú úlohu a udrž deň pod kontrolou.', 'Create your first task and keep the day organized.')]
    };
    const copy = emptyCopy[_taskFilter] || emptyCopy.all;
    html += emptyStateHTML({
      icon: '✅',
      title: copy[0],
      desc: copy[1],
      actions: [
        { label: '✏️ ' + (localizedPhrase('Pridať úlohu', 'Add task')), cls: 'btn-primary', onClick: 'openTaskSheet()' }
      ]
    });
  }

  if (hasRenderedTasks) {
    html += `<button class="task-primary-add" onclick="openTaskSheet()">＋ ${localizedPhrase('Pridať úlohu', 'Add task')}</button>`;
    html += renderTaskProductivityCard();
  }

  container.innerHTML = html;
}

function renderTaskProductivityCard() {
  const labels = lang === 'es' ? ['Lu','Ma','Mi','Ju','Vi','Sá','Do'] : lang === 'de' ? ['Mo','Di','Mi','Do','Fr','Sa','So'] : lang === 'pl' ? ['Pn','Wt','Śr','Cz','Pt','So','Nd'] : lang === 'cs' ? ['Po','Út','St','Čt','Pá','So','Ne'] : lang === 'fr' ? ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'] : ['Po','Ut','St','Št','Pi','So','Ne'];
  const start = getWeekKey(new Date());
  const counts = labels.map((_, index) => {
    const key = shiftTaskDay(start, index);
    return tasks.filter(task => task.completed && completedTaskDay(task) === key).length;
  });
  const max = Math.max(1, ...counts);
  const total = counts.reduce((sum, count) => sum + count, 0);
  return `<section class="task-productivity">
    <h2>${t('Tvoja produktivita', 'Your productivity')}</h2>
    <div class="task-productivity-grid">
      <div><strong>${total}</strong><small>${t('dokončené úlohy tento týždeň', 'tasks completed this week')}</small></div>
      <div class="task-bars">${counts.map((count, index) => `<span><b style="height:${Math.max(12, Math.round((count / max) * 64))}px"></b><em>${labels[index]}</em></span>`).join('')}</div>
    </div>
  </section>`;
}

let _taskFilter = 'today';
function filterTasksTab(el, filter) {
  _taskFilter = filter;
  renderTasks();
}

function getTaskHeroCopy(data) {
  const totalOpenSk = data.openTasks + ' otvorené celkovo';
  const totalOpenEn = data.openTasks + ' open total';
  const doneSk = data.doneTasks + ' hotové';
  const doneEn = data.doneTasks + ' done';
  const totalOpenFr = data.openTasks + ' à faire au total';
  const totalOpenCs = 'Otevřené celkem: ' + data.openTasks;
  const totalOpenPl = 'Otwarte łącznie: ' + data.openTasks;
  const totalOpenDe = 'Insgesamt offen: ' + data.openTasks;
  const totalOpenEs = 'Pendientes en total: ' + data.openTasks;
  const doneEs = 'Completadas: ' + data.doneTasks;
  const doneDe = 'Erledigt: ' + data.doneTasks;
  const donePl = 'Ukończono: ' + data.doneTasks;
  const doneCs = 'Hotovo: ' + data.doneTasks;
  const doneFr = data.doneTasks + ' terminé(s)';
  if (data.filter === 'tomorrow') {
    return {
      title: data.tomorrowCount ? (t('Zajtra treba vybaviť', 'Tomorrow needs attention')) : (localizedPhrase('Zajtra je čisto', 'Tomorrow is clear')),
      sub: lang === 'es' ? `Para mañana: ${data.tomorrowCount} · ${totalOpenEs}` : lang === 'de' ? `Für morgen: ${data.tomorrowCount} · ${totalOpenDe}` : lang === 'pl' ? `Na jutro: ${data.tomorrowCount} · ${totalOpenPl}` : lang === 'cs' ? `Na zítra: ${data.tomorrowCount} · ${totalOpenCs}` : lang === 'fr' ? `${data.tomorrowCount} demain · ${totalOpenFr}` : lang === 'en' ? `${data.tomorrowCount} tomorrow · ${totalOpenEn}` : `${data.tomorrowCount} na zajtra · ${totalOpenSk}`
    };
  }
  if (data.filter === 'week') {
    return {
      title: data.weekCount ? (t('Zvyšok týždňa', 'Rest of the week')) : (localizedPhrase('Týždeň je pokojný', 'Week looks calm')),
      sub: lang === 'es' ? `Resto de la semana: ${data.weekCount} · ${totalOpenEs}` : lang === 'de' ? `Bis Ende der Woche: ${data.weekCount} · ${totalOpenDe}` : lang === 'pl' ? `Do końca tygodnia: ${data.weekCount} · ${totalOpenPl}` : lang === 'cs' ? `Do konce týdne: ${data.weekCount} · ${totalOpenCs}` : lang === 'fr' ? `${data.weekCount} plus tard cette semaine · ${totalOpenFr}` : lang === 'en' ? `${data.weekCount} later this week · ${totalOpenEn}` : `${data.weekCount} vo zvyšku týždňa · ${totalOpenSk}`
    };
  }
  if (data.filter === 'all') {
    return {
      title: data.openTasks ? (t('Všetky otvorené úlohy', 'All open tasks')) : (localizedPhrase('Všetko je čisté', 'Everything is clear')),
      sub: lang === 'es' ? `${totalOpenEs} · ${doneEs}` : lang === 'de' ? `${totalOpenDe} · ${doneDe}` : lang === 'pl' ? `${totalOpenPl} · ${donePl}` : lang === 'cs' ? `${totalOpenCs} · ${doneCs}` : lang === 'fr' ? `${totalOpenFr} · ${doneFr}` : lang === 'en' ? `${totalOpenEn} · ${doneEn}` : `${totalOpenSk} · ${doneSk}`
    };
  }
  if (data.filter === 'done') {
    return {
      title: data.completedCount ? (t('Hotové úlohy', 'Completed tasks')) : (localizedPhrase('Zatiaľ nič hotové', 'Nothing completed yet')),
      sub: lang === 'es' ? `Completadas: ${data.completedCount} · ${totalOpenEs}` : lang === 'de' ? `Erledigt: ${data.completedCount} · ${totalOpenDe}` : lang === 'pl' ? `Ukończono: ${data.completedCount} · ${totalOpenPl}` : lang === 'cs' ? `Dokončeno: ${data.completedCount} · ${totalOpenCs}` : lang === 'fr' ? `${data.completedCount} terminé(s) · ${totalOpenFr}` : lang === 'en' ? `${data.completedCount} completed · ${totalOpenEn}` : `${data.completedCount} dokončené · ${totalOpenSk}`
    };
  }
  return {
    title: data.todayCount ? (t('Dnes treba vybaviť', 'Today needs attention')) : (localizedPhrase('Dnes voľno', 'Free day')),
    sub: lang === 'es' ? `Para hoy: ${data.todayCount} · ${totalOpenEs}` : lang === 'de' ? `Für heute: ${data.todayCount} · ${totalOpenDe}` : lang === 'pl' ? `Na dziś: ${data.todayCount} · ${totalOpenPl}` : lang === 'cs' ? `Na dnes: ${data.todayCount} · ${totalOpenCs}` : lang === 'fr' ? `${data.todayCount} aujourd’hui · ${totalOpenFr}` : lang === 'en' ? `${data.todayCount} today · ${totalOpenEn}` : `${data.todayCount} na dnes · ${totalOpenSk}`
  };
}

function renderTaskCard(task) {
  const ci = taskCatInfo(task.category);
  const done = task.completed;
  const prioLabel = task.priority === 'high' ? '🔴' : task.priority === 'medium' ? '🟡' : '🟢';
  const dateLabel = formatTaskDate(task.date);
  const deadline = [dateLabel, task.time].filter(Boolean).join(' · ');
  return `<div class="task-card${done?' done':''} prio-${task.priority}">
    <div class="task-card-body">
      <button type="button" class="tc-check${done ? ' done' : ''}" aria-pressed="${!!done}"
        aria-label="${escAttr((t('Hotovo: ', 'Completed: ')) + task.title)}" onclick="toggleTask('${task.id}')">
        <span class="list-check-mark" aria-hidden="true">${done ? '✓' : ''}</span>
      </button>
      <div class="tc-info" onclick="openTaskSheet('${task.id}')">
        <div class="tc-title">${esc(task.title)}</div>
        <div class="tc-meta">
          <span class="tc-time">${esc(deadline)}</span>
          ${task.note ? `<span><span class="task-symbol" aria-hidden="true">📝</span> ${esc(task.note)}</span>` : ''}
          ${task.repeat !== 'none' ? `<span><span class="task-symbol" aria-hidden="true">🔄</span> ${task.repeat === 'daily' ? (t('denne', 'daily')) : (localizedPhrase('týždenne', 'weekly'))}</span>` : ''}
        </div>
      </div>
      <div class="tc-actions">
        ${task.priority === 'high' ? '<span class="tc-flag">⚑</span>' : ''}
      </div>
    </div>
  </div>`;
}

function taskCatLabel(catId) {
  const map = {
    cooking: localizedPhrase('Varenie', 'Cooking'),
    shopping: localizedPhrase('Nákup', 'Shopping'),
    household: localizedPhrase('Domácnosť', 'Household'),
    kid: localizedPhrase('Dieťa', 'Kids'),
    custom: localizedPhrase('Vlastné', 'Custom')
  };
  return map[catId] || '—';
}

// ===== TASK CRUD =====
function toggleTask(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.completed = !t.completed;
  if (t.completed) {
    t.completedAt = Date.now();
    t.completedDate = localDateKey(new Date(t.completedAt));
  } else {
    t.completedDate = '';
    delete t.completedAt;
  }
  haptic(10);
  saveTasks();
  const inTasks = document.getElementById('tasks-container')?.style.display !== 'none';
  if (inTasks) renderTasks();
  else renderTaskWidget();
}

function deleteTask(id) {
  showConfirmModal(t('Vymazať túto úlohu?', 'Delete this task?'), '🗑️', localizedPhrase('Vymazať', 'Delete'), function() {
    const deletedScope = storeNs + ':' + familyCode;
    const deletedTask = tasks.find(t => t.id === id);
    if (!deletedTask) return;
    const deletedIndex = tasks.findIndex(t => t.id === id);
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    const inTasks = document.getElementById('tasks-container')?.style.display !== 'none';
    if (inTasks) renderTasks();
    else { renderTaskWidget(); if (document.getElementById('dashboard')?.style.display !== 'none') renderDashboard(); }
    showUndoToast('🗑️ ' + (t('Úloha vymazaná', 'Task deleted')), function() {
      if (deletedScope !== storeNs + ':' + familyCode || tasks.some(task => task.id === id)) return;
      tasks.splice(Math.max(0, deletedIndex), 0, deletedTask);
      saveTasks();
      if (inTasks) renderTasks();
      else { renderTaskWidget(); if (document.getElementById('dashboard')?.style.display !== 'none') renderDashboard(); }
      showToast(t('Úloha obnovená', 'Task restored'), 'success', 1200);
    });
  });
}

let taskEditDraft = null;

function openTaskSheet(editId) {
  taskEditDraft = null;
  const sheet = document.getElementById('task-sheet');
  document.getElementById('task-sheet-title').textContent = editId
    ? (localizedPhrase('Upraviť úlohu', 'Edit task'))
    : (localizedPhrase('Pridať úlohu', 'Add task'));
  document.getElementById('task-save-btn').textContent = t('Uložiť', 'Save');

  document.getElementById('task-entry-status').textContent = '';
  document.getElementById('task-extra-fields').open = false;
  document.getElementById('task-extra-toggle').textContent = t('Viac možností', 'More options');
  document.getElementById('task-date-label').textContent = t('Termín', 'Due date');
  document.getElementById('task-time-label').textContent = t('Čas', 'Time');
  if (!editId) {
    document.getElementById('task-date').value = localDateKey(new Date());
    document.getElementById('task-time').value = '';
    document.getElementById('task-priority').value = 'medium';
    document.getElementById('task-repeat').value = 'none';
    document.getElementById('task-note').value = '';
    document.getElementById('task-title').value = '';
    document.getElementById('task-edit-id').value = '';
  }

  // Render category chips
  const chips = document.getElementById('task-cat-chips');
  chips.innerHTML = TASK_CATEGORIES.map(c =>
    `<button class="cat-chip${c.id === 'custom' ? ' active' : ''}" data-cat="${c.id}" onclick="selectTaskCat(this)">${c.icon} ${taskCatLabel(c.id)}</button>`
  ).join('');

  if (editId) {
    const t = tasks.find(x => x.id === editId);
    if (!t) return;
    document.getElementById('task-title').value = t.title;
    document.getElementById('task-date').value = t.date;
    document.getElementById('task-time').value = t.time || '';
    document.getElementById('task-priority').value = t.priority || 'medium';
    document.getElementById('task-repeat').value = t.repeat || 'none';
    document.getElementById('task-note').value = t.note || '';
    document.getElementById('task-edit-id').value = editId;
    const category = t.category || 'custom';
    taskEditDraft = {id:editId, scope:storeNs + ':' + familyCode, fields:{
      title:t.title, category, date:t.date || '', time:t.time || '',
      priority:t.priority || 'medium', repeat:t.repeat || 'none', note:t.note || ''
    }};
    document.querySelectorAll('#task-cat-chips .cat-chip').forEach(b => b.classList.toggle('active', b.dataset.cat === category));
  }

  sheet.classList.add('active');
  document.getElementById('task-title').focus();
}

function selectTaskCat(el) {
  document.querySelectorAll('#task-cat-chips .cat-chip').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
}

function closeTaskSheet() {
  document.getElementById('task-sheet').classList.remove('active');
}

function notifyNewFamilyTask(task) {
  // Do not announce a new task before the family database acknowledges it.
  if (!familyCode || typeof sendPushToFamily !== 'function') return;
  const scope = storeNs + ':' + familyCode;
  const author = authUser ? (authUser.displayName || t('Člen rodiny', 'Family member')) : t('Hosť', 'Guest');
  const title = task.title.length > 80 ? task.title.slice(0, 80) + '…' : task.title;
  void flushFamilyTaskChanges().then(shared => {
    if (shared && scope === storeNs + ':' + familyCode && tasks.some(item => item.id === task.id)) {
      return sendPushToFamily('✅ ' + t('Nová úloha', 'New task'), author + ': ' + title, 'tasks');
    }
  }).catch(() => {});
}

function saveTask() {
  const title = document.getElementById('task-title').value.trim();
  if (!title) {
    document.getElementById('task-title').focus();
    document.getElementById('task-title').style.borderColor = 'var(--danger)';
    setTimeout(() => document.getElementById('task-title').style.borderColor = '', 1500);
    return;
  }
  const editId = document.getElementById('task-edit-id').value;
  const activeChip = document.querySelector('#task-cat-chips .cat-chip.active');
  const category = activeChip ? activeChip.dataset.cat : 'custom';
  const date = document.getElementById('task-date').value;
  const time = document.getElementById('task-time').value;
  const priority = document.getElementById('task-priority').value;
  const repeat = document.getElementById('task-repeat').value;
  const note = document.getElementById('task-note').value.trim();

  let addedTask = null;
  if (editId) {
    const task = tasks.find(x => x.id === editId);
    if (!task || taskEditDraft?.id !== editId || taskEditDraft.scope !== storeNs + ':' + familyCode) {
      const unavailable = {
        sk: 'Úloha už nie je v tomto zozname. Zmeny sa neuložili.',
        en: 'This task is no longer in this list. Changes were not saved.',
        fr: 'Cette tâche ne figure plus dans cette liste. Les modifications n’ont pas été enregistrées.',
        cs: 'Úloha už v tomto seznamu není. Změny se neuložily.',
        pl: 'Tego zadania nie ma już na tej liście. Zmiany nie zostały zapisane.',
        de: 'Diese Aufgabe steht nicht mehr auf dieser Liste. Die Änderungen wurden nicht gespeichert.',
        es: 'Esta tarea ya no está en la lista. No se guardaron los cambios.'
      };
      document.getElementById('task-entry-status').textContent = unavailable[lang] || unavailable.en;
      return;
    }
    const fields = {title, category, date, time, priority, repeat, note};
    for (const [field, value] of Object.entries(fields)) {
      if (value !== taskEditDraft.fields[field]) task[field] = field === 'date' ? value || localDateKey(new Date()) : value;
    }
  } else {
    addedTask = { id:generateTaskId(), title, category, completed:false, date:date || localDateKey(new Date()),
      time, priority, repeat, note, source:'manual', completedDate:'' };
    tasks.push(addedTask);
  }
  if (saveTasks() === false) {
    loadTasks();
    document.getElementById('task-entry-status').textContent = t('Úlohu sa nepodarilo uložiť. Skús to znova.', 'Could not save the task. Try again.');
    return;
  }
  showToast(t('Úloha uložená v zariadení.', 'Task saved on this device.'), 'success');
  if (addedTask) notifyNewFamilyTask(addedTask);
  closeTaskSheet();
  renderTasks();
  renderTaskWidget();
}

