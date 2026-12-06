const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('js/features.js','utf8');
const section = source.slice(source.indexOf('const reminderDeliveryInProgress'), source.indexOf('// ======================== WEATHER'));

function harness({ notify, worker, permission = 'granted' } = {}) {
  const fired = {};
  const attempts = [];
  let commits = 0;
  const target = new Date(2026, 11, 6, 8, 30, 0);
  class Notification {
    static permission = permission;
    constructor(title, options) {
      attempts.push({ channel:'page', title, options });
      notify?.();
    }
  }
  const context = vm.createContext({
    Notification,
    document: {baseURI:'https://demo.invalid/Revepattor/'},
    navigator: {serviceWorker:worker && {getRegistration: async () => ({
      showNotification: async (title, options) => {
        attempts.push({ channel:'worker', title, options });
        await worker();
      },
    })}},
    URL,
    Date: class { constructor() { return target; } },
    localDateKey: () => '2026-12-06',
    appSettings: {notifications:{shoppingReminder:true}, notifTimes:{shopping:'08:30'}, lang:'en'},
    NOTIF_MESSAGES: {shoppingReminder:{en:['Go shopping','Test note']}},
    notifFiredToday: fired,
    saveNotifFired() {commits++;},
  });
  vm.runInContext(section, context);
  return {run: () => context.checkAndFireNotifications(), fired, attempts, commits: () => commits};
}

test('a failed page notification is not marked fired and a later attempt can succeed', async () => {
  let failure = true;
  const h = harness({notify: () => {if (failure) throw Error('unsupported constructor');}});
  await h.run();
  assert.equal(h.fired.shoppingReminder, undefined);
  assert.equal(h.commits(), 0);
  failure = false;
  await h.run();
  await h.run();
  assert.equal(h.attempts.length, 2);
  assert.equal(h.fired.shoppingReminder, '2026-12-06');
  assert.equal(h.commits(), 1);
});

test('worker delivery uses the app asset path, awaits success, and prevents duplicate in-flight attempts', async () => {
  let complete;
  const h = harness({worker: () => new Promise(resolve => {complete = resolve;})});
  const first = h.run();
  await Promise.resolve();
  await h.run();
  assert.equal(h.attempts.length, 1);
  assert.equal(h.attempts[0].channel, 'worker');
  assert.equal(h.attempts[0].options.icon, 'https://demo.invalid/Revepattor/icon-192.png');
  assert.equal(h.fired.shoppingReminder, undefined);
  complete();
  await first;
  assert.equal(h.commits(), 1);
});

test('denied permission or rejected worker delivery never gets recorded as fired', async () => {
  const denied = harness({permission:'denied'});
  await denied.run();
  assert.equal(denied.attempts.length, 0);
  const rejected = harness({worker: async () => {throw Error('delivery not allowed');}});
  await rejected.run();
  assert.equal(rejected.attempts.length, 1);
  assert.equal(rejected.commits(), 0);
  assert.equal(rejected.fired.shoppingReminder, undefined);
});
