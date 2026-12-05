const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../js/recipe-online-photos.js'), 'utf8');

function context(overrides = {}) {
  const block = vm.createContext({
    URL, URLSearchParams, AbortSignal, setTimeout, escAttr: String,
    document: { createElement: () => ({ get content() { return { textContent: this.innerHTML.replace(/<[^>]+>/g, '') }; } }) },
    ...overrides
  });
  vm.runInContext(source, block);
  return block;
}
const file = (title, overrides = {}) => ({
  title: 'File:' + title, imageinfo: [{
    thumburl: 'https://thumb.wikimedia.org/example.jpg?utm_source=commons.wikimedia.org',
    descriptionurl: 'https://commons.wikimedia.org/wiki/File:Example.jpg',
    extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' }, Artist: { value: '<b>Photographer</b>' }, Categories: { value: 'Self-published work|Bryndzové halušky' }, ...overrides }
  }]
});

test('filter unrelated, unsafe and unlicensed internet images and preserve credits', () => {
  const b = context();
  const badHost = file('Bryndzové halušky bad.jpg');
  badHost.imageinfo[0].thumburl = 'https://upload.wikimedia.org.example.net/bad.jpg';
  const data = { query: { pages: [
    file('Halušky logo.jpg'), file('Bryndzove halusky logo.jpg'),
    file('Bryndzové halušky restricted.jpg', { LicenseShortName: { value: 'Unknown' } }),
    badHost, file('Bryndzové halušky.jpg')
  ] } };
  const photos = b.onlineRecipePhotoCandidates(data, 'Bryndzové halušky');
  assert.equal(photos.length, 1);
  assert.equal(photos[0].url, 'https://thumb.wikimedia.org/example.jpg');
  assert.equal(photos[0].author, 'Photographer');
  assert.equal(photos[0].license, 'CC BY 4.0');
  assert.equal(b.onlineRecipePhotoCandidates(data, 'Babkina polievka').length, 0);
});

test('only send a title and never replace an existing recipe image', () => {
  const b = context();
  assert.equal(b.onlineRecipePhotoAttributes({ name: 'Sviečková', notes: 'private' }, '/mine.jpg'), '');
  assert.match(b.onlineRecipePhotoAttributes({ name: 'Sviečková' }, ''), /Sviečková/);
  assert.equal(b.onlineRecipePhotoQuery('Lunch for a@b.test'), '');
  assert.equal(b.onlineRecipePhotoQuery('https://private.example'), '');
});

test('duplicate views share one request and lookups without matches are cached', async () => {
  let count = 0;
  const b = context({
    fetch: async (url, opts) => {
      count++;
      assert.equal(new URL(url).searchParams.get('gsrsearch'), '"Babkina polievka"');
      assert.equal(opts.credentials, 'omit');
      return { ok: true, json: async () => ({}) };
    }
  });
  await Promise.all([b.lookupOnlineRecipePhoto('Babkina polievka'), b.lookupOnlineRecipePhoto('BABKINA POLIEVKA')]);
  await b.lookupOnlineRecipePhoto('Babkina polievka');
  assert.equal(count, 1);
});

test('reject the Hot Chocolate band and prefer the drink even when the concert ranks first', () => {
  const b = context();
  const data = { query: { pages: [
    { ...file('1998 hot chocolate cologne.jpg', { Categories: { value: 'Errol Brown|1998 in Cologne|Hot Chocolate' } }), index: 1 },
    { ...file('Hot Chocolate.JPG', { Categories: { value: 'Hot Chocolate' } }), index: 2 },
    { ...file('Hot chocolate in Montsalvat.jpg', { Categories: { value: 'Hot chocolate' } }), index: 3 },
    { ...file('Hot chocolate (1).jpg', { Categories: { value: 'Hot chocolate|Hot drinks' } }), index: 4 }
  ] } };
  const photos = b.onlineRecipePhotoCandidates(data, 'Hot chocolate');
  assert.equal(photos.length, 2);
  assert.equal(photos[0].title, 'Hot chocolate (1)');
  assert.equal(b.onlineRecipePhotoCandidates({ query: { pages: [file('Hot chocolate.jpg', { Categories: undefined })] } }, 'Hot chocolate').length, 0);
});
