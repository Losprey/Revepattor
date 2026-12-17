const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const core = read('js/core.js');
const pull = core.slice(core.indexOf('function autoPullFromFirebase()'), core.indexOf('// ======================== BACK BUTTON'));
const wording = core.slice(core.indexOf('function familyWriteStatus()'), core.indexOf('function updateFamilyWriteStatus()'));

test('family startup without a reference never touches the debug banner or stored data', () => {
  let updates = 0;
  const box = vm.createContext({ familyCode: '', familyDbRef: null, firebaseReady: true, familyPullFailed: false,
    _isOnline: true, updateFamilyWriteStatus: () => updates++, t: (_, en) => en, familyWrites: new Map() });
  vm.runInContext(pull + wording, box);
  box.autoPullFromFirebase();
  assert.equal(updates, 0);
  box.familyCode = 'test';
  box.autoPullFromFirebase();
  assert.equal(updates, 1);
  assert.match(box.familyWriteStatus(), /local data remains/);
});

test('API read errors expose status for the current family, not a stale one', () => {
  let fail, pass, updates = 0;
  const ref = { once: (_, success, reject) => { fail = reject; pass = success; } };
  const box = vm.createContext({ familyCode: 'test', familyDbRef: ref, familyPullFailed: false,
    updateFamilyWriteStatus: () => updates++, console: { warn() {} } });
  vm.runInContext(pull, box);
  box.autoPullFromFirebase();
  fail({ code: 'PERMISSION_DENIED' });
  assert.equal(box.familyPullFailed, true);
  pass({ val: () => null });
  assert.equal(box.familyPullFailed, false);
  box.familyDbRef = {};
  fail({});
  assert.equal(box.familyPullFailed, false);
  assert.equal(updates, 2);
});

test('weekly grid names wrap rather than being clipped after two lines', () => {
  const block = read('css/refinements.css').match(/\.weekly-slot > span\s*\{([^}]+)\}/)[1];
  assert.match(block, /white-space:\s*normal/);
  assert.match(block, /overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(block, /line-clamp|overflow:\s*hidden/);
});

test('cooking steps keep an explicit, high contrast foreground in both themes', () => {
  const layout = read('css/components.css');
  const step = layout.match(/^\.cooking-step-text\s*\{([^}]+)\}/m)[1];
  assert.match(step, /color:\s*var\(--cooking-text\)/);
  assert.match(layout, /\.cooking-step-indicator\s*\{[^}]*color:\s*#C4BFB9/i);
  assert.doesNotMatch(read('css/sections.css'), /\.cooking-step-text\s*\{[^}]*\bcolor\s*:/);
  const palette = read('css/base.css');
  const overlay = read('css/forest-recipes.css');
  assert.match(overlay, /#cooking-mode #cooking-step-text\s*\{[^}]*color:\s*var\(--cooking-text\)/);
  assert.match(overlay, /#cooking-mode\s*\{[^}]*background:\s*var\(--cooking-bg\)/);
  assert.match(palette, /--cooking-bg:\s*var\(--bg\);\s*--cooking-text:\s*var\(--text\)/);
  function luminance(hex) {
    return hex.match(/../g).reduce((sum, channel, i) => {
      const c = parseInt(channel, 16) / 255;
      const linear = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
      return sum + linear * [.2126, .7152, .0722][i];
    }, 0);
  }
  for (const theme of [':root', 'html.light']) {
    const tokens = palette.split(theme + ' {')[1].split('}')[0];
    const bg = luminance(tokens.match(/--bg: #([a-f0-9]{6});/i)[1]);
    const fg = luminance(tokens.match(/--text: #([a-f0-9]{6});/i)[1]);
    assert.ok((Math.max(bg,fg) + .05) / (Math.min(bg,fg) + .05) >= 7, theme);
  }
});
