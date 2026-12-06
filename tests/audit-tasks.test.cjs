const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
process.env.TZ = 'Europe/Bratislava';

const source = name => fs.readFileSync(path.join(__dirname, '../js', name), 'utf8');
function appAt(instant, fixtures) {
  let now = Date.parse(instant);
  class Clock extends Date {
    constructor(...args) { args.length ? super(...args) : super(now); }
    static now() { return now; }
  }
  let saved = JSON.stringify(fixtures);
  const c = vm.createContext({
    Date: Clock, lang:'en', localizedPhrase: (_, en) => en, haptic: () => {},
    document: { getElementById: () => ({style:{display:'none'}}) },
    localStorage: {getItem: () => saved, setItem: (_, value) => saved = value}
  });
  const calendar = source('data.js').split('function getWeekKey(date)')[1].split('function getWeekLabel(date)')[0];
  vm.runInContext('function getWeekKey(date)' + calendar + source('tasks.js') + '\nloadTasks();', c);
  const run = script => JSON.parse(vm.runInContext('JSON.stringify(' + script + ')', c));
  vm.runInContext('renderTaskWidget = () => {};', c);
  return {run, setTime: value => now = Date.parse(value), saved: () => JSON.parse(saved)};
}
const task = (id, date, detail={}) => ({id, date, completed:false, repeat:'none', ...detail});

test('today and current week follow the local planner across Sunday and midnight', () => {
  const app = appAt('2026-12-06T00:15:00+01:00', [
    task('prev-mon','2026-11-30'), task('sun','2026-12-06'), task('next-mon','2026-12-07')
  ]);
  assert.deepEqual(app.run('getTodayTasks().map(t => t.id)'), ['sun']);
  assert.deepEqual(app.run('getWeekTasks().map(t => t.id)'), ['prev-mon','sun']);
  app.setTime('2026-12-07T00:15:00+01:00');
  assert.deepEqual(app.run('getTodayTasks().map(t => t.id)'), ['next-mon']);
  assert.deepEqual(app.run('getWeekTasks().map(t => t.id)'), ['next-mon']);
});

test('completion records exact time and daily recurrence catches up to today', () => {
  const app = appAt('2026-12-06T23:58:00+01:00',[task('daily','2026-12-06',{repeat:'daily'})]);
  app.run("(toggleTask('daily'), true)");
  assert.equal(app.saved()[0].completedDate,'2026-12-06');
  assert.equal(app.saved()[0].completedAt,Date.parse('2026-12-06T23:58:00+01:00'));
  app.setTime('2026-12-09T00:15:00+01:00');
  assert.deepEqual(app.run('getTodayTasks().map(t => t.id)'), ['daily']);
  assert.equal(app.saved()[0].date, '2026-12-09');
  assert.equal(app.saved()[0].completed, false);
});

test('weekly recurrence preserves the scheduled weekday through early/late completion and DST', () => {
  const app = appAt('2026-03-29T00:15:00+01:00', [
    task('early','2026-03-22',{repeat:'weekly',completed:true,completedDate:'2026-03-21'}),
    task('late','2026-03-22',{repeat:'weekly',completed:true,completedDate:'2026-03-24'}),
    task('future','2026-04-05',{repeat:'weekly',completed:true,completedDate:'2026-03-28'})
  ]);
  assert.deepEqual(app.run('getTodayTasks().map(t => t.id)'), ['early','late']);
  assert.equal(app.saved()[2].completed, true);
  assert.equal(app.run("formatTaskDate('2026-03-30')"), 'Tomorrow');
  app.setTime('2026-03-30T00:15:00+02:00');
  assert.equal(app.run("formatTaskDate('2026-03-30')"), 'Today');
  assert.equal(app.run("formatTaskDate('2026-03-31')"), 'Tomorrow');
});
