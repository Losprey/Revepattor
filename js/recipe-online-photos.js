// Look up a recipe title on Wikimedia Commons, without changing saved recipes.
const onlineRecipePhotoCache = new Map();
const onlineRecipePhotoPending = new Map();
const onlineRecipePhotoCacheKey = 'mealnest-online-recipe-photo-v4';
let onlineRecipePhotoCacheLoaded = false;
const onlineRecipePhotoQueue = [];
let onlineRecipePhotoRunning = false;
let onlineRecipePhotoBackoff = 0;
let openverseRecipePhotoBackoff = 0;
let wikidataRecipePhotoBackoff = 0;
let onlineRecipePhotoNext = 0;
let onlineRecipePhotoObserver;

function onlineRecipePhotoQuery(name) {
  if (typeof name !== 'string' || name.length > 100 || /[@<>]|https?:|www\.|\d[\d ()+-]{6,}\d/i.test(name)) return '';
  const query = name.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s-]+/gu, ' ').trim().replace(/\s+/g, ' ');
  return query.length >= 3 && /\p{L}/u.test(query) ? query : '';
}

function onlineRecipePhotoWords(text) {
  return String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9\p{L}]+/gu, ' ').trim();
}

function onlineRecipePhotoUrl(value, host) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === host && !url.username && !url.password ? url.href : '';
  } catch (_) { return ''; }
}

function onlineRecipeThumbnail(value) {
  const allowed = onlineRecipePhotoUrl(value, 'thumb.wikimedia.org') || onlineRecipePhotoUrl(value, 'upload.wikimedia.org');
  if (!allowed) return '';
  const url = new URL(allowed);
  for (const key of [...url.searchParams.keys()]) if (key.startsWith('utm_')) url.searchParams.delete(key);
  return url.href;
}

// A filename alone can name a band, a person, a film, or a place.
const foodPhotoCategory = /\b(food|foods|dish|dishes|cuisine|drink|drinks|beverage|beverages|cooking|desserts?|soups?|pasta|spaghetti|noodles|dumplings|salads?|breads?|cakes?|chocolate|halusky|tea|compotes?|biscuits?|stews?|porridge|meals?|potatoes|eggs|risottos?|pizzas?|puree|purees)\b/;
const nonFoodPhotoCategory = /\b(bands?|concerts?|songs?|music|musicians?|singers?|television|films?|actors?|albums?|logos?|posters?|buildings?|packaging|perfumes?)\b/;
const singularPhotoWords = value => value.replace(/\b([a-z]{3,})s\b/g, '$1');

function hasRecipePhotoCategory(value, match, exactTitle = false) {
  const tokens = match.split(' ').filter(token => token.length > 1);
  return String(value || '').split('|').some(raw => {
    const category = raw.trim();
    const label = onlineRecipePhotoWords(category);
    if (!label || nonFoodPhotoCategory.test(label)) return false;
    // Commons separates the band "Hot Chocolate" from the drink "Hot chocolate".
    if (category === 'Hot Chocolate') return false;
    if (singularPhotoWords(label) === singularPhotoWords(match)) return true;
    const foodContext = foodPhotoCategory.test(label);
    // Exact dish filenames can use broader culinary metadata, never a partial title.
    if (exactTitle && foodContext) return true;
    const words = ' ' + singularPhotoWords(label) + ' ';
    return foodContext && tokens.length >= 2 && tokens.every(token => words.includes(' ' + singularPhotoWords(token) + ' '));
  });
}

function onlineRecipePhotoPlainText(raw) {
  const template = document.createElement('template');
  template.innerHTML = raw || '';
  return (template.content.textContent || '').trim().replace(/\s+/g, ' ');
}

function onlineRecipePhotoCandidates(body, query, linkedDishPhoto = false) {
  const match = onlineRecipePhotoWords(query);
  if (!match) return [];
  const candidates = [...(body.query?.pages || [])].sort((a, b) => (a.index || 0) - (b.index || 0)).flatMap(page => {
    const file = (page.title || '').replace(/^File:/i, '');
    if (!/\.(jpe?g|png|webp)$/i.test(file)) return [];
    const title = file.replace(/\.[^.]+$/, '');
    const exactTitle = onlineRecipePhotoWords(title.replace(/\s*\(\d+\)$/, '')) === match;
    const words = onlineRecipePhotoWords(title);
    const titleMatches = (' ' + words + ' ').includes(' ' + match + ' ');
    if (/\b(flag|logo|icon|label|map|menu|packaging|restaurant|sign|vector|diagram)\b/.test(words)) return [];
    const info = page.imageinfo?.[0];
    const meta = info?.extmetadata || {};
    const categories = meta.Categories?.value;
    if (/\b(illustrat\w*|drawings?|paintings?|engravings?|watercolou?rs?|clipart|ai generated)\b/.test(words + ' ' + onlineRecipePhotoWords(categories || ''))) return [];
    if (!hasRecipePhotoCategory(categories, match, exactTitle || linkedDishPhoto)) return [];
    // A description can establish the same dish when the file is named in another language.
    const description = titleMatches ? '' : onlineRecipePhotoWords(onlineRecipePhotoPlainText(meta.ImageDescription?.value))
      .replace(/^(?:an? |the )?(?:(?:bowl|cup|glass|plate|serving|dish) of )?/, '');
    // A passing mention (e.g. a street vendor selling a dish) is not a photograph of the dish.
    if (!linkedDishPhoto && !titleMatches && description !== match && !description.startsWith(match + ' ')) return [];
    const license = meta.LicenseShortName?.value || '';
    if (!/^(CC(?: BY(?:-SA)? \d\.\d|0(?: 1\.0)?)|Public domain)$/i.test(license) || meta.Restrictions?.value) return [];
    const url = onlineRecipeThumbnail(info?.thumburl);
    const pageUrl = onlineRecipePhotoUrl(info?.descriptionurl, 'commons.wikimedia.org');
    // Historical Commons templates still return HTTP for some valid CC licenses.
    const licenseUrl = onlineRecipePhotoUrl(String(meta.LicenseUrl?.value || '')
      .replace(/^http:\/\/creativecommons\.org\//i, 'https://creativecommons.org/'), 'creativecommons.org');
    const rawAuthor = meta.Attribution?.value || meta.Artist?.value || '';
    // Read text only; never inject Commons-supplied markup into the page.
    const author = onlineRecipePhotoPlainText(rawAuthor);
    if (!url || !pageUrl || (/^CC BY/i.test(license) && (!author || !licenseUrl))) return [];
    const score = exactTitle ? 0 : titleMatches ? 1 : 2;
    return [{ url, pageUrl, licenseUrl, license, author, title, score }];
  });
  return candidates.sort((a, b) => a.score - b.score);
}

// Openverse supplements Commons, but titles alone are not visual evidence.
const recipePhotoIngredientGroups = [
  /\b(cream|whippedcream|whippingcream|dairy|milk|cheese|yogou?rt|smotan\w*|mliek\w*|syrom|syr|jogurt\w*)\b/,
  /\b(eggs?|eggwhite|eggyolk|vajc\w*|zlt\w*|bielk\w*)\b/,
  /\b(beef|steak|hovadz\w*)\b/,
  /\b(pork|bacon|ham|bravcov\w*|slanin\w*|sunk\w*)\b/,
  /\b(chicken|poultry|kurac\w*|kurc\w*)\b/,
  /\b(fish|salmon|tuna|shrimp|seafood|ryb\w*|losos\w*|tuniak\w*|krevety)\b/
];

function recipePhotoIngredientMask(items) {
  const words = onlineRecipePhotoWords(Array.isArray(items) ? items.join(' ') : items || '');
  return recipePhotoIngredientGroups.reduce((mask, group, index) => group.test(words) ? mask | 1 << index : mask, 0);
}

function openverseThumb(value) {
  const valid = onlineRecipePhotoUrl(value, 'api.openverse.org');
  return valid && /^\/v1\/images\/[0-9a-f-]{36}\/thumb\/$/i.test(new URL(valid).pathname) ? valid : '';
}

function openversePhotoCandidates(body, query, ingredientMask) {
  const match = onlineRecipePhotoWords(query);
  if (!match) return [];
  const tokens = match.split(' ').filter(token => token.length > 2);
  return (body.results || []).flatMap(photo => {
    if (photo.source !== 'flickr' || photo.category !== 'photograph' || photo.mature || (Array.isArray(photo.unstable__sensitivity) && photo.unstable__sensitivity.some(Boolean))) return [];
    const title = String(photo.title || '').trim();
    const label = onlineRecipePhotoWords(title.replace(/\s*\(\d+\)$/, ''));
    if (label !== match) return [];
    const tags = Array.isArray(photo.tags) ? photo.tags.map(tag => onlineRecipePhotoWords(tag.name || '')).filter(Boolean) : [];
    if (!tags.length || tags.some(tag => /\b(art|painting|illustration|concert|band|logo|people|customers|streetphotography|advertising|signage)\b/.test(tag))) return [];
    const tagWords = ' ' + tags.join(' ') + ' ';
    const culinary = tags.some(tag => /\b(food|preparedfood|recipe|cuisine|meal|dish|drinks?|beverages?|soup|salad|dessert|vegetable)\b/.test(tag));
    if (!culinary && (!tokens.length || !tokens.every(token => tagWords.includes(' ' + token + ' ')))) return [];
    if ((recipePhotoIngredientMask(tags) & ~ingredientMask) !== 0) return [];
    const licenses = { by: 'CC BY', 'by-sa': 'CC BY-SA', cc0: 'CC0' };
    const licenseName = licenses[photo.license];
    const licenseUrl = onlineRecipePhotoUrl(photo.license_url, 'creativecommons.org');
    const pageUrl = onlineRecipePhotoUrl(photo.foreign_landing_url, 'www.flickr.com');
    const url = openverseThumb(photo.thumbnail);
    const author = String(photo.creator || '').trim();
    if (!licenseName || !licenseUrl || !pageUrl || !new URL(pageUrl).pathname.startsWith('/photos/') || !url || (photo.license !== 'cc0' && !author)) return [];
    const version = /^\d\.\d$/.test(photo.license_version || '') ? ' ' + photo.license_version : '';
    return [{ provider: 'openverse', url, pageUrl, licenseUrl, license: licenseName + version, author, title }];
  }).slice(0, 3);
}

function loadOnlineRecipePhotoCache() {
  if (onlineRecipePhotoCacheLoaded) return;
  onlineRecipePhotoCacheLoaded = true;
  try {
    localStorage.removeItem('mealnest-online-recipe-photo-v1');
    localStorage.removeItem('mealnest-online-recipe-photo-v2');
    localStorage.removeItem('mealnest-online-recipe-photo-v3');
    for (const [key, value] of JSON.parse(localStorage.getItem(onlineRecipePhotoCacheKey) || '[]')) {
      if (value.expiry > Date.now()) onlineRecipePhotoCache.set(key, value);
    }
  } catch (_) {}
}

function storeOnlineRecipePhoto(key, photos) {
  onlineRecipePhotoCache.delete(key);
  onlineRecipePhotoCache.set(key, { photos: photos.slice(0, 3), expiry: Date.now() + (photos.length ? 14 : 1) * 86400000 });
  while (onlineRecipePhotoCache.size > 180) onlineRecipePhotoCache.delete(onlineRecipePhotoCache.keys().next().value);
  try { localStorage.setItem(onlineRecipePhotoCacheKey, JSON.stringify([...onlineRecipePhotoCache])); } catch (_) {}
}

function cachedOnlineRecipePhoto(name) {
  loadOnlineRecipePhotoCache();
  const entry = onlineRecipePhotoCache.get(name.toLowerCase());
  return entry?.expiry > Date.now() ? entry.photos : null;
}

function wikidataDishEntity(body, query) {
  const match = onlineRecipePhotoWords(query);
  if (!match) return '';
  const options = (body.search || []).filter(entry => onlineRecipePhotoWords(entry.label || '') === match);
  if (options.length !== 1) return '';
  const { id, description } = options[0];
  const type = onlineRecipePhotoWords(description || '');
  return /^Q[1-9]\d+$/.test(id) && foodPhotoCategory.test(type) && !nonFoodPhotoCategory.test(type) ? id : '';
}

function wikidataDishFiles(body, id) {
  return (body.entities?.[id]?.claims?.P18 || []).filter(claim => claim.rank !== 'deprecated')
    .map(claim => claim.mainsnak?.datavalue?.value)
    .filter(value => typeof value === 'string' && !/[|:#<>]/.test(value) && /\.(jpe?g|png|webp)$/i.test(value))
    .slice(0, 3).map(file => 'File:' + file);
}

async function fetchWikidataRecipePhoto(job) {
  const options = {
    credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Api-User-Agent': 'Mealnest/1.1 (https://github.com/Losprey/Revepattor)' }
  };
  const signal = AbortSignal.timeout(6000);
  const api = async (host, params) => {
    const url = 'https://' + host + '/w/api.php?' + new URLSearchParams({ format: 'json', origin: '*', ...params });
    const res = await fetch(url, { ...options, signal });
    if (res.status === 429 || res.status === 503) wikidataRecipePhotoBackoff = Date.now() + 60000;
    if (!res.ok) return null;
    const body = await res.json();
    if (body.error?.code === 'ratelimited' || body.error?.code === 'maxlag') wikidataRecipePhotoBackoff = Date.now() + 60000;
    return body.error ? null : body;
  };
  const search = await api('www.wikidata.org', { action: 'wbsearchentities', search: job.query,
    language: 'en', strictlanguage: '1', limit: '6' });
  if (!search) return null;
  const id = wikidataDishEntity(search, job.query);
  if (!id) return [];
  const entity = await api('www.wikidata.org', { action: 'wbgetentities', ids: id, props: 'claims' });
  if (!entity) return null;
  const files = wikidataDishFiles(entity, id);
  if (!files.length) return [];
  const body = await api('commons.wikimedia.org', { action: 'query', prop: 'imageinfo',
    titles: files.join('|'), iiprop: 'url|extmetadata', iiurlwidth: '640', formatversion: '2',
    iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl|Restrictions|Categories|ImageDescription' });
  return body ? onlineRecipePhotoCandidates(body, job.query, true).slice(0, 3) : null;
}

async function fetchOnlineRecipePhoto(job) {
  if (job.provider === 'wikidata') {
    const photos = await fetchWikidataRecipePhoto(job);
    if (photos) storeOnlineRecipePhoto(job.key, photos);
    return photos;
  }
  if (job.provider === 'openverse') {
    const params = new URLSearchParams({ q: '"' + job.query + '"', category: 'photograph', source: 'flickr',
      license: 'by,by-sa,cc0', page_size: '20' });
    const response = await fetch('https://api.openverse.org/v1/images/?' + params, {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(4500)
    });
    if (response.status === 429 || response.status === 503) {
      const after = Number(response.headers.get('retry-after')) || 60;
      openverseRecipePhotoBackoff = Date.now() + Math.max(60, after) * 1000;
    }
    if (!response.ok) return null;
    const photos = openversePhotoCandidates(await response.json(), job.query, job.ingredientMask);
    storeOnlineRecipePhoto(job.key, photos);
    return photos;
  }
  const params = new URLSearchParams({
    action: 'query', generator: 'search', gsrsearch: '"' + job.query + '" filetype:bitmap',
    gsrnamespace: '6', gsrlimit: '12', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '640',
    iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl|Restrictions|Categories|ImageDescription',
    format: 'json', formatversion: '2', origin: '*'
  });
  const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params, {
    credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Api-User-Agent': 'Mealnest/1.1 (https://github.com/Losprey/Revepattor)' },
    signal: AbortSignal.timeout(6000)
  });
  if (response.status === 429 || response.status === 503) onlineRecipePhotoBackoff = Date.now() + 60000;
  if (!response.ok) return null;
  const body = await response.json();
  if (body.error?.code === 'ratelimited' || body.error?.code === 'maxlag') onlineRecipePhotoBackoff = Date.now() + 60000;
  if (body.error) return null;
  const photos = onlineRecipePhotoCandidates(body, job.query).slice(0, 3);
  storeOnlineRecipePhoto(job.key, photos);
  return photos;
}

async function drainOnlineRecipePhotos() {
  if (onlineRecipePhotoRunning) return;
  onlineRecipePhotoRunning = true;
  try {
    while (onlineRecipePhotoQueue.length) {
      // Keep requests serial but select the open recipe before list tiles.
      if (Date.now() < onlineRecipePhotoNext) await new Promise(resolve => setTimeout(resolve, onlineRecipePhotoNext - Date.now()));
      const urgent = onlineRecipePhotoQueue.findIndex(job => job.priority);
      const job = onlineRecipePhotoQueue.splice(urgent < 0 ? 0 : urgent, 1)[0];
      let photos = null;
      if (job.watchers.some(wanted => wanted()) && Date.now() >= ({openverse: openverseRecipePhotoBackoff, wikidata: wikidataRecipePhotoBackoff}[job.provider] || onlineRecipePhotoBackoff)) {
        onlineRecipePhotoNext = Date.now() + 500;
        try { photos = await fetchOnlineRecipePhoto(job); } catch (_) {}
      }
      onlineRecipePhotoPending.delete(job.key);
      job.resolve(photos);
    }
  } finally { onlineRecipePhotoRunning = false; }
}

function lookupOnlineRecipePhoto(name, { priority = false, active = () => true, provider = 'commons', ingredientMask = 0 } = {}) {
  const query = onlineRecipePhotoQuery(name);
  if (!query) return Promise.resolve([]);
  const key = provider === 'openverse' ? 'ov:' + ingredientMask + ':' + query.toLowerCase() : (provider === 'wikidata' ? 'wd:' : '') + query.toLowerCase();
  const existing = cachedOnlineRecipePhoto(key);
  if (existing !== null) return Promise.resolve(existing);
  const pending = onlineRecipePhotoPending.get(key);
  if (pending) {
    pending.priority ||= priority;
    pending.watchers.push(active);
    return pending.result;
  }
  const job = { query, key, priority, provider, ingredientMask, watchers: [active] };
  job.result = new Promise(resolve => { job.resolve = resolve; });
  onlineRecipePhotoPending.set(key, job);
  onlineRecipePhotoQueue.push(job);
  drainOnlineRecipePhotos();
  return job.result;
}

function appendOnlineRecipePhoto(node, photos) {
  if (!node.isConnected || !photos.length || node.querySelector('img')) return;
  const [photo, ...rest] = photos;
  const secondary = photo.provider === 'openverse';
  const url = secondary ? openverseThumb(photo.url) : onlineRecipeThumbnail(photo.url);
  const pageUrl = onlineRecipePhotoUrl(photo.pageUrl, secondary ? 'www.flickr.com' : 'commons.wikimedia.org');
  if (!url || !pageUrl) { appendOnlineRecipePhoto(node, rest); return; }
  const image = document.createElement('img');
  image.alt = '';
  image.decoding = 'async';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => { image.remove(); appendOnlineRecipePhoto(node, rest); }, { once: true });
  image.addEventListener('load', () => {
    image.classList.add('loaded');
    const credit = document.createElement('span');
    credit.className = 'online-recipe-photo-credit';
    const wiki = document.createElement('a');
    wiki.href = pageUrl;
    wiki.target = '_blank';
    wiki.rel = 'noopener noreferrer';
    wiki.textContent = photo.author ? photo.title + ' · ' + photo.author : photo.title;
    credit.append(wiki, ' · ');
    const licenseUrl = onlineRecipePhotoUrl(photo.licenseUrl, 'creativecommons.org');
    if (licenseUrl) {
      const licenseLink = document.createElement('a');
      licenseLink.href = licenseUrl;
      licenseLink.target = '_blank';
      licenseLink.rel = 'noopener noreferrer';
      licenseLink.textContent = photo.license;
      credit.append(licenseLink);
    } else credit.append(photo.license);
    credit.addEventListener('click', event => event.stopPropagation());
    node.append(credit);
  }, { once: true });
  node.append(image);
  image.src = url;
}

function requestOnlineRecipePhoto(node, priority = false) {
  if (!node.isConnected || node.dataset.onlinePhotoStarted || node.querySelector('img')) return;
  node.dataset.onlinePhotoStarted = '1';
  const names = [node.dataset.onlineRecipePhoto, node.dataset.onlineRecipePhotoAlt]
    .map(onlineRecipePhotoQuery).filter(Boolean).filter((name, i, all) =>
      all.findIndex(other => other.toLowerCase() === name.toLowerCase()) === i);
  const active = () => {
    if (!node.isConnected) return false;
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && (priority || (rect.bottom >= -140 && rect.top <= window.innerHeight + 140));
  };
  (async () => {
    const cached = names.map(cachedOnlineRecipePhoto).find(photos => photos?.length);
    if (cached) { appendOnlineRecipePhoto(node, cached); return; }
    const ovName = onlineRecipePhotoQuery(node.dataset.onlineRecipePhotoEnglish) || names[0];
    const ingredientMask = Number(node.dataset.onlinePhotoIngredientMask) || 0;
    const savedFallback = ovName && cachedOnlineRecipePhoto('ov:' + ingredientMask + ':' + ovName);
    const savedSemantic = ovName && cachedOnlineRecipePhoto('wd:' + ovName);
    if (savedFallback?.length) { appendOnlineRecipePhoto(node, savedFallback); return; }
    if (savedSemantic?.length) { appendOnlineRecipePhoto(node, savedSemantic); return; }
    for (const name of names) {
      if (!active()) return;
      const photos = await lookupOnlineRecipePhoto(name, { priority, active });
      if (photos?.length) { if (active()) appendOnlineRecipePhoto(node, photos); return; }
    }
    if (ovName && active()) {
      const photos = await lookupOnlineRecipePhoto(ovName, { priority, active, provider: 'openverse', ingredientMask });
      if (photos?.length) { if (active()) appendOnlineRecipePhoto(node, photos); return; }
    }
    // Reserve the extra semantic requests for open recipes rather than all tiles at once.
    if (priority && node.dataset.onlineRecipePhotoEnglish && ovName && active()) {
      const photos = await lookupOnlineRecipePhoto(ovName, { priority, active, provider: 'wikidata' });
      if (photos?.length && active()) appendOnlineRecipePhoto(node, photos);
    }
  })().catch(() => {}).finally(() => { delete node.dataset.onlinePhotoStarted; });
}

function observeOnlineRecipePhotos(scope, immediate = false) {
  if (!immediate && onlineRecipePhotoObserver) onlineRecipePhotoObserver.disconnect();
  const nodes = scope.querySelectorAll('[data-online-recipe-photo]');
  if (!nodes.length) return;
  if (immediate || typeof IntersectionObserver !== 'function') {
    for (const node of (immediate ? nodes : Array.from(nodes).slice(0, 4))) requestOnlineRecipePhoto(node, immediate);
    return;
  }
  if (!onlineRecipePhotoObserver) onlineRecipePhotoObserver = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) requestOnlineRecipePhoto(entry.target);
  }, { rootMargin: '120px 0px' });
  for (const node of nodes) onlineRecipePhotoObserver.observe(node);
}

function retryMissingRecipePhoto(img) {
  const node = img.parentElement;
  img.remove();
  if (node?.dataset.onlineRecipePhoto) requestOnlineRecipePhoto(node, node.classList.contains('recipe-detail-hero') || node.classList.contains('cooking-img'));
}

function onlineRecipePhotoAttributes(recipe) {
  const englishFirst = typeof lang !== 'undefined' && lang === 'en';
  const name = onlineRecipePhotoQuery(englishFirst ? recipe.nameEn : recipe.name);
  const alt = onlineRecipePhotoQuery(englishFirst ? recipe.name : recipe.nameEn);
  const mask = recipePhotoIngredientMask(recipe.ingredients) | recipePhotoIngredientMask(recipe.ingredientsEn);
  const english = onlineRecipePhotoQuery(recipe.nameEn);
  return name || alt ? ` data-online-recipe-photo="${escAttr(name || alt)}" data-online-recipe-photo-alt="${escAttr(alt)}" data-online-recipe-photo-english="${escAttr(english)}" data-online-photo-ingredient-mask="${mask}"` : '';
}
