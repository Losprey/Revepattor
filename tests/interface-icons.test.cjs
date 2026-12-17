const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('local interface icons are included in the shell, bundled CSS and offline cache', () => {
  const asset = 'assets/mealnest-icons.woff2';
  assert.equal(read(asset).slice(0,4), 'wOF2');
  assert.ok(read('index.html').includes('href="' + asset + '"'));
  assert.ok(read('dist/styles.min.css').includes('../' + asset));
  assert.ok(read('sw.js').includes("'" + asset + "'"));
  assert.match(read('assets/Lucide-LICENSE.txt'), /Lucide Icons/);
});

test('each navigation button keeps a translated label beside its decorative vector', () => {
  const tabs = read('index.html').match(/<button class="nav-item[^]*?<\/button>/g);
  assert.equal(tabs.length,5);
  for (const tab of tabs) {
    assert.match(tab, /class="nav-icon" aria-hidden="true"><svg/);
    assert.match(tab, /class="nav-label" data-lang="ui\w+"/);
  }
});
