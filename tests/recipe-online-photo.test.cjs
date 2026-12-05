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

test('only a recipe title is eligible for online lookup', () => {
  const b = context();
  assert.doesNotMatch(b.onlineRecipePhotoAttributes({ name: 'Sviečková', notes: 'private' }), /private/);
  assert.match(b.onlineRecipePhotoAttributes({ name: 'Sviečková' }, ''), /Sviečková/);
  assert.equal(b.onlineRecipePhotoQuery('Lunch for a@b.test'), '');
  assert.equal(b.onlineRecipePhotoQuery('https://private.example'), '');
});

test('duplicate views share one request and lookups without matches are cached', async () => {
  let count = 0;
  const b = context({
    fetch: async (url, opts) => {
      count++;
      assert.equal(new URL(url).searchParams.get('gsrsearch'), '"Babkina polievka" filetype:bitmap');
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

test('matching description can clarify a foreign filename but still needs a food category', () => {
  const b = context();
  const photo = file('Apfelkompott.jpg', {
    Categories: { value: 'Apple compote|Fruit compotes' }, ImageDescription: { value: 'A bowl of apple compote.' }
  });
  assert.equal(b.onlineRecipePhotoCandidates({ query: { pages: [photo] } }, 'Apple compote').length, 1);
  photo.imageinfo[0].extmetadata.Categories.value = 'Archives|Manuscripts';
  assert.equal(b.onlineRecipePhotoCandidates({ query: { pages: [photo] } }, 'Apple compote').length, 0);
});

test('open recipe is next after the in-flight lookup, and scrolled-past tiles make no request', async () => {
  const ordered = [];
  let release;
  const b = context({
    setTimeout: fn => fn(),
    fetch: async url => {
      const q = new URL(url).searchParams.get('gsrsearch');
      ordered.push(q);
      if (ordered.length === 1) await new Promise(resolve => { release = resolve; });
      return { ok: true, json: async () => ({}) };
    }
  });
  const first = b.lookupOnlineRecipePhoto('First dish');
  const gone = b.lookupOnlineRecipePhoto('Gone dish', { active: () => false });
  const tile = b.lookupOnlineRecipePhoto('Still visible dish');
  const open = b.lookupOnlineRecipePhoto('Opened dish', { priority: true });
  release();
  await Promise.all([first, tile, open]);
  assert.equal(await gone, null);
  assert.deepEqual(ordered, ['"First dish" filetype:bitmap', '"Opened dish" filetype:bitmap', '"Still visible dish" filetype:bitmap']);
});

test('an existing photo prevents lookup, but a failed photo automatically falls back to the internet', () => {
  const b = context();
  let callbacks = 0;
  let removed = false;
  const node = { isConnected: true, dataset: {onlineRecipePhoto: 'Apple compote'},
    querySelector: () => removed ? null : 'image', classList: { contains: () => true } };
  b.requestOnlineRecipePhoto(node);
  assert.equal(node.dataset.onlinePhotoStarted, undefined);
  b.requestOnlineRecipePhoto = (n, priority) => { callbacks++; assert.equal(n,node); assert.equal(priority,true); };
  b.retryMissingRecipePhoto({ parentElement: node, remove: () => { removed=true; } });
  assert.equal(removed,true);
  assert.equal(callbacks,1);
});

test('description must show the dish itself, not just mention a roadside vendor', () => {
  const b=context();
  const photo=file('Egypt photo.jpg', {Categories:{value:'Baked sweet potatoes|Tourism in Egypt'},
    ImageDescription:{value:'A cart was selling baked sweet potatoes at the side of the road.'}});
  assert.equal(b.onlineRecipePhotoCandidates({query:{pages:[photo]}},'Baked sweet potatoes').length,0);
});

test('broader food category is enough only when the file is named exactly for the dish',()=>{
 const b=context();
 const photos=b.onlineRecipePhotoCandidates({query:{pages:[
   file('Chocolate fondant.jpg',{Categories:{value:'Chocolate lava cakes'}}),
   file('Cake with Chocolate fondant sauce.jpg',{Categories:{value:'Chocolate lava cakes'}}),
   file('Chocolate fondant (1).jpg',{Categories:{value:'Films|Film actors'}})
 ]}},'Chocolate fondant');
 assert.equal(photos.length,1);
 assert.equal(photos[0].title,'Chocolate fondant');
});

test('Openverse accepts independent food evidence, rejects ingredient mismatches and artwork', () => {
  const b = context();
  const base = {
    title: 'Apple compote', source: 'flickr', category: 'photograph', license: 'cc0',
    license_url: 'https://creativecommons.org/publicdomain/zero/1.0/',
    thumbnail: 'https://api.openverse.org/v1/images/f47ebc5e-851e-4fc1-91e9-f6c595b0ed81/thumb/',
    foreign_landing_url: 'https://www.flickr.com/photos/source/12345'
  };
  const photos = (tags, other = {}) => ({results:[{...base,...other,tags:tags.map(name=>({name}))}]});
  const mask = b.recipePhotoIngredientMask(['apples', 'sugar', 'water', 'cinnamon']);
  assert.equal(b.openversePhotoCandidates(photos(['food','cream','egg']), 'Apple compote', mask).length, 0);
  assert.equal(b.openversePhotoCandidates(photos(['dessert','painting']), 'Apple compote', mask).length, 0);
  assert.equal(b.openversePhotoCandidates(photos(['food'], {title:'Black pudding with apple compote'}), 'Apple compote', mask).length, 0);
  assert.equal(b.openversePhotoCandidates(photos([]), 'Apple compote', mask).length, 0);
  assert.equal(b.openversePhotoCandidates(photos(['food','apple','cinnamon']), 'Apple compote', mask).length, 1);
});

test('Wikidata must uniquely identify the prepared dish, not a homonym, and link its photograph', () => {
  const b = context();
  const dish = { id: 'Q12344306', label: 'apple compote', description: 'food' };
  const band = { id: 'Q123', label: 'apple compote', description: 'music band' };
  assert.equal(b.wikidataDishEntity({search:[dish]}, 'Apple compote'), dish.id);
  assert.equal(b.wikidataDishEntity({search:[band]}, 'Apple compote'), '');
  assert.equal(b.wikidataDishEntity({search:[band, dish]}, 'Apple compote'), '');
  assert.equal(b.wikidataDishEntity({search:[dish]}, 'Peach compote'), '');
  const claim = (value, rank = 'normal') => ({rank, mainsnak:{datavalue:{value}}});
  const rows = b.wikidataDishFiles({entities:{[dish.id]:{claims:{P18:[
    claim('Apfelkompott.jpg'), claim('old.jpg','deprecated'), claim('a.jpg|b.jpg'), claim('drawing.svg')
  ]}}}}, dish.id);
  assert.equal(rows.join(','), 'File:Apfelkompott.jpg');
  const data = {query:{pages:[
    file('Apfelkompott.jpg', {Categories:{value:'Fruit compotes'}, LicenseUrl:{value:'http://creativecommons.org/licenses/by/4.0/'}}),
    file('Apfelkompott drawing.jpg', {Categories:{value:'Fruit compotes|Drawings'}})
  ]}};
  assert.equal(b.onlineRecipePhotoCandidates(data, 'Apple compote').length, 0);
  const photos = b.onlineRecipePhotoCandidates(data, 'Apple compote', true);
  assert.equal(photos.length, 1);
  assert.equal(photos[0].licenseUrl, 'https://creativecommons.org/licenses/by/4.0/');
});

test('semantic fallback uses only the title, an exact entity ID, and Commons filenames', async () => {
  const urls = [];
  const b = context({fetch: async (url, opts) => {
    const u = new URL(url); urls.push(u);
    assert.equal(opts.credentials, 'omit');
    const bodies = {
      wbsearchentities:{search:[{id:'Q12344306',label:'apple compote',description:'food'}]},
      wbgetentities:{entities:{Q12344306:{claims:{P18:[{mainsnak:{datavalue:{value:'Apfelkompott.jpg'}}}]}}}},
      query:{query:{pages:[file('Apfelkompott.jpg',{Categories:{value:'Fruit compotes'}})]}}
    };
    return {ok:true,json:async()=>bodies[u.searchParams.get('action')]};
  }});
  const found = await b.lookupOnlineRecipePhoto('Apple compote',{provider:'wikidata',ingredientMask:3});
  assert.equal(found.length, 1);
  assert.deepEqual(urls.map(url=>url.hostname), ['www.wikidata.org','www.wikidata.org','commons.wikimedia.org']);
  assert.equal(urls[0].searchParams.get('search'),'Apple compote');
  assert.equal(urls[2].searchParams.get('titles'),'File:Apfelkompott.jpg');
  assert.equal(urls.some(url=>url.href.includes('ingredient')),false);
});
