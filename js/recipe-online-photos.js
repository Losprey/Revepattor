// Look up a recipe title on Wikimedia Commons, without changing saved recipes.
const onlineRecipePhotoCache = new Map();
const onlineRecipePhotoPending = new Map();
const onlineRecipePhotoCacheKey = 'mealnest-online-recipe-photo-v2';
let onlineRecipePhotoCacheLoaded = false;
let onlineRecipePhotoQueue = Promise.resolve();
let onlineRecipePhotoBackoff = 0;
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
function hasRecipePhotoCategory(value, match) {
  const tokens = match.split(' ').filter(token => token.length > 1);
  return String(value || '').split('|').some(raw => {
    const category = raw.trim();
    const label = onlineRecipePhotoWords(category);
    if (!label || /\b(bands?|concerts?|songs?|music|musicians?|singers?|television|films?|actors?|albums?|logos?|posters?|buildings?|packaging|perfumes?)\b/.test(label)) return false;
    // Commons separates the band "Hot Chocolate" from the drink "Hot chocolate".
    if (category === 'Hot Chocolate') return false;
    if (label === match) return true;
    const foodContext = /\b(food|foods|dish|dishes|cuisine|drink|drinks|beverage|beverages|cooking|desserts?|soups?|pasta|spaghetti|noodles|dumplings|salads?|breads?|cakes?|chocolate|halusky)\b/.test(label);
    return foodContext && tokens.length >= 2 && tokens.every(token => (' ' + label + ' ').includes(' ' + token + ' '));
  });
}

function onlineRecipePhotoCandidates(body, query) {
  const match = onlineRecipePhotoWords(query);
  if (!match) return [];
  const candidates = [...(body.query?.pages || [])].sort((a, b) => (a.index || 0) - (b.index || 0)).flatMap(page => {
    const file = (page.title || '').replace(/^File:/i, '');
    if (!/\.(jpe?g|png|webp)$/i.test(file)) return [];
    const words = onlineRecipePhotoWords(file.replace(/\.[^.]+$/, ''));
    if (!(' ' + words + ' ').includes(' ' + match + ' ')) return [];
    if (/\b(flag|logo|icon|label|map|menu|packaging|restaurant|sign|vector|diagram)\b/.test(words)) return [];
    const info = page.imageinfo?.[0];
    const meta = info?.extmetadata || {};
    if (!hasRecipePhotoCategory(meta.Categories?.value, match)) return [];
    const license = meta.LicenseShortName?.value || '';
    if (!/^(CC(?: BY(?:-SA)? \d\.\d|0(?: 1\.0)?)|Public domain)$/i.test(license) || meta.Restrictions?.value) return [];
    const url = onlineRecipeThumbnail(info?.thumburl);
    const pageUrl = onlineRecipePhotoUrl(info?.descriptionurl, 'commons.wikimedia.org');
    const licenseUrl = onlineRecipePhotoUrl(meta.LicenseUrl?.value, 'creativecommons.org');
    const rawAuthor = meta.Attribution?.value || meta.Artist?.value || '';
    // Read text only; never inject Commons-supplied markup into the page.
    const template = document.createElement('template');
    template.innerHTML = rawAuthor;
    const author = (template.content.textContent || '').trim().replace(/\s+/g, ' ');
    if (!url || !pageUrl || (/^CC BY/i.test(license) && (!author || !licenseUrl))) return [];
    const title = file.replace(/\.[^.]+$/, '');
    const score = onlineRecipePhotoWords(title.replace(/\s*\(\d+\)$/, '')) === match ? 0 : 1;
    return [{ url, pageUrl, licenseUrl, license, author, title, score }];
  });
  return candidates.sort((a, b) => a.score - b.score);
}

function loadOnlineRecipePhotoCache() {
  if (onlineRecipePhotoCacheLoaded) return;
  onlineRecipePhotoCacheLoaded = true;
  try {
    localStorage.removeItem('mealnest-online-recipe-photo-v1');
    for (const [key, value] of JSON.parse(localStorage.getItem(onlineRecipePhotoCacheKey) || '[]')) {
      if (value.expiry > Date.now()) onlineRecipePhotoCache.set(key, value);
    }
  } catch (_) {}
}

function storeOnlineRecipePhoto(key, photos) {
  onlineRecipePhotoCache.set(key, { photos, expiry: Date.now() + (photos.length ? 7 : 1) * 86400000 });
  while (onlineRecipePhotoCache.size > 120) onlineRecipePhotoCache.delete(onlineRecipePhotoCache.keys().next().value);
  try { localStorage.setItem(onlineRecipePhotoCacheKey, JSON.stringify([...onlineRecipePhotoCache])); } catch (_) {}
}

function lookupOnlineRecipePhoto(name) {
  const query = onlineRecipePhotoQuery(name);
  if (!query) return Promise.resolve([]);
  loadOnlineRecipePhotoCache();
  const key = query.toLowerCase();
  const existing = onlineRecipePhotoCache.get(key);
  if (existing?.expiry > Date.now()) return Promise.resolve(existing.photos);
  if (onlineRecipePhotoPending.has(key)) return onlineRecipePhotoPending.get(key);
  const next = onlineRecipePhotoQueue.then(async () => {
    if (Date.now() < onlineRecipePhotoBackoff) return [];
    if (Date.now() < onlineRecipePhotoNext) await new Promise(resolve => setTimeout(resolve, onlineRecipePhotoNext - Date.now()));
    onlineRecipePhotoNext = Date.now() + 500;
    const params = new URLSearchParams({
      action: 'query', generator: 'search', gsrsearch: '"' + query + '"', gsrnamespace: '6', gsrlimit: '12',
      prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '640',
      iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl|Restrictions|Categories',
      format: 'json', formatversion: '2', origin: '*'
    });
    try {
      const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params, {
        credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { 'Api-User-Agent': 'Mealnest/1.0 (https://github.com/Losprey/Revepattor)' },
        signal: AbortSignal.timeout(7000)
      });
      if (response.status === 429 || response.status === 503) onlineRecipePhotoBackoff = Date.now() + 60000;
      if (!response.ok) return [];
      const body = await response.json();
      if (body.error) return [];
      const photos = onlineRecipePhotoCandidates(body, query);
      storeOnlineRecipePhoto(key, photos);
      return photos;
    } catch (_) { return []; }
  });
  const result = next.finally(() => onlineRecipePhotoPending.delete(key));
  onlineRecipePhotoQueue = result.catch(() => []);
  onlineRecipePhotoPending.set(key, result);
  return result;
}

function appendOnlineRecipePhoto(node, photos) {
  if (!node.isConnected || !photos.length || node.querySelector('img')) return;
  const [photo, ...rest] = photos;
  const url = onlineRecipeThumbnail(photo.url);
  const pageUrl = onlineRecipePhotoUrl(photo.pageUrl, 'commons.wikimedia.org');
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

function requestOnlineRecipePhoto(node) {
  if (!node.isConnected || node.dataset.onlinePhotoStarted) return;
  node.dataset.onlinePhotoStarted = '1';
  const names = [node.dataset.onlineRecipePhoto, node.dataset.onlineRecipePhotoAlt]
    .map(onlineRecipePhotoQuery).filter(Boolean);
  if (!names.length) return;
  lookupOnlineRecipePhoto(names[0]).then(async photos => {
    if (!photos.length && node.isConnected && names[1] && names[1].toLowerCase() !== names[0].toLowerCase()) {
      photos = await lookupOnlineRecipePhoto(names[1]);
    }
    appendOnlineRecipePhoto(node, photos);
  }).catch(() => {});
}

function observeOnlineRecipePhotos(scope, immediate = false) {
  if (!immediate && onlineRecipePhotoObserver) onlineRecipePhotoObserver.disconnect();
  const nodes = scope.querySelectorAll('[data-online-recipe-photo]');
  if (!nodes.length) return;
  if (immediate || typeof IntersectionObserver !== 'function') {
    for (const node of (immediate ? nodes : Array.from(nodes).slice(0, 4))) requestOnlineRecipePhoto(node);
    return;
  }
  if (!onlineRecipePhotoObserver) onlineRecipePhotoObserver = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      onlineRecipePhotoObserver.unobserve(entry.target);
      requestOnlineRecipePhoto(entry.target);
    }
  });
  for (const node of nodes) onlineRecipePhotoObserver.observe(node);
}

function onlineRecipePhotoAttributes(recipe, image) {
  if (image) return '';
  const name = onlineRecipePhotoQuery(recipe.name);
  const alt = onlineRecipePhotoQuery(recipe.nameEn);
  return name || alt ? ` data-online-recipe-photo="${escAttr(name || alt)}" data-online-recipe-photo-alt="${escAttr(alt)}"` : '';
}
