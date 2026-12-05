const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('Family push gets the recipient Czech title, preserving user content', async () => {
  const handlers = {};
  const prefs = new Map();
  let notification;
  const box = vm.createContext({
    Response, URL, caches: {async open(){return {
      async match(k){return prefs.get(k);},
      async put(k,v){prefs.set(k,v);}
    };}},
    self: {addEventListener(key,fn){handlers[key]=fn;}, registration:{
      scope:'https://example.test/Mealnest/',
      async showNotification(title, opts){notification={title, body:opts.body};}
    }}
  });
  vm.runInContext(fs.readFileSync(require.resolve('../sw.js'),'utf8'),box);
  function event(type, data) {
    return new Promise(resolve => handlers[type]({data, waitUntil:p=>resolve(p)}));
  }
  await event('message',{type:'SAVE_DISPLAY_LOCALE', code:'cs'});
  await event('push',{text:()=>JSON.stringify({tab:'tasks',title:'✅ New task',body:'Pavol: Zavolať na poštu'})});
  assert.deepEqual(notification,{title:'✅ Nový úkol',body:'Pavol: Zavolať na poštu'});
  await event('message',{type:'SAVE_DISPLAY_LOCALE',code:'en'});
  await event('push',{text:()=>JSON.stringify({tab:'tasks',title:'✅ New task',body:'Hello'})});
  assert.deepEqual(notification,{title:'✅ New task',body:'Hello'});
});
