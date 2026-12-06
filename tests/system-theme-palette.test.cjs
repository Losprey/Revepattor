const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('first paint has one system color and respects Mealnest theme choice', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
  assert.equal((html.match(/<meta name="theme-color"/g) || []).length, 1);
  const script = html.match(/<meta name="theme-color"[^>]+>\s*<script>([\s\S]*?)<\/script>/)[1];
  for (const [mode, systemLight, expected] of [['light',false,true],['dark',true,false],['system',true,true],['system',false,false],['bad storage',false,false]]) {
    let light = null;
    const meta = {};
    vm.runInNewContext(script, {
      localStorage:{ getItem(){return mode === 'bad storage' ? '{' : JSON.stringify({theme:mode});}},
      window:{matchMedia:()=>({matches:systemLight})},
      document:{documentElement:{classList:{toggle:(name,on)=>{assert.equal(name,'light');light=on;}}},querySelector:()=>meta}
    });
    assert.equal(light,expected);
    assert.equal(meta.content,expected ? '#faf5e9' : '#10231a');
  }
  assert.match(fs.readFileSync(require.resolve('../css/refinements.css'),'utf8'), /:root\s*\{\s*background-color: var\(--today-bg\);/);
});
