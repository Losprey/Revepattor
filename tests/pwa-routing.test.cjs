const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('installed app shortcuts resolve their actual tab without breaking deep links or last tab', () => {
  const source = fs.readFileSync(require.resolve('../js/init.js'), 'utf8');
  const box = vm.createContext({ URLSearchParams });
  vm.runInContext(source.slice(source.indexOf('function resolveInitialTab('), source.indexOf('const initialTab =')), box);
  const manifest = JSON.parse(fs.readFileSync(require.resolve('../manifest.json'), 'utf8'));
  assert.deepEqual(manifest.shortcuts.map(item => {
    const url = new URL(item.url, 'https://example.test');
    return box.resolveInitialTab(url.hash, url.search, 'home');
  }), ['planner', 'shopping', 'tasks']);
  assert.equal(box.resolveInitialTab('#tab-board', '?tab=tasks', 'home'), 'board');
  assert.equal(box.resolveInitialTab('#tasks', '', 'home'), 'tasks');
  assert.equal(box.resolveInitialTab('#not-a-tab', '?tab=unknown', 'shopping'), 'shopping');
  assert.equal(box.resolveInitialTab('', '', null), 'dashboard');
});

function harness(windows = []) {
  const handlers = {}, notifications = [], opened = [], prefs = new Map();
  const scope = 'https://example.test/Revepattor/';
  const box = vm.createContext({Response, URL,
    caches:{async open() { return { match:async key => prefs.get(key), put:async (key,v) => prefs.set(key,v) }; }},
    self:{ addEventListener(name, fn) { handlers[name]=fn; },
      registration:{ scope, async showNotification(title, opts) { notifications.push({title, opts}); } } },
    clients:{ async matchAll(){ return windows; }, async openWindow(url){ opened.push(url); } }
  });
  vm.runInContext(fs.readFileSync(require.resolve('../sw.js'),'utf8'),box);
  async function fire(name, event) {
    let promise;
    handlers[name]({...event, waitUntil:p => { promise=p; }});
    return promise;
  }
  return {scope, notifications, opened, fire};
}

test('notification launch and icons stay inside the app, even with no open app tab', async () => {
  const h=harness([{url:'https://example.test/unrelated/',focus(){assert.fail('wrong tab focused');}}]);
  await h.fire('message',{data:{type:'SAVE_DISPLAY_LOCALE',code:'fr'}});
  await h.fire('push',{data:{text:()=>JSON.stringify({tab:'tasks',title:'New task',body:'Pavol: Dairy',url:'https://elsewhere.test/'})}});
  const [{title,opts}]=h.notifications;
  assert.equal(title,'✅ Nouvelle tâche');
  assert.equal(opts.body,'Pavol: Dairy');
  assert.equal(opts.icon,h.scope+'icon-192.png');
  assert.equal(opts.badge,h.scope+'icon-48.png');
  assert.equal(opts.data.url,h.scope+'#tab-tasks');
  await h.fire('notificationclick',{notification:{close(){},data:{url:'/',tab:'tasks'}}});
  assert.deepEqual(h.opened,[h.scope+'#tab-tasks']);
});

test('open Mealnest tab is focused and routed; invalid payload opens Dnes', async () => {
  const calls=[];
  const h=harness([{url:'https://example.test/Revepattor-other/',focus(){assert.fail('wrong tab focused');}},
    {url:'https://example.test/Revepattor/',postMessage(m){calls.push(m.tab);},focus(){calls.push('focus');}}]);
  await h.fire('notificationclick',{notification:{close(){},data:{tab:'board'}}});
  await h.fire('notificationclick',{notification:{close(){},data:{tab:'not-a-tab'}}});
  assert.deepEqual(calls,['board','focus','dashboard','focus']);
  assert.deepEqual(h.opened,[]);
});
