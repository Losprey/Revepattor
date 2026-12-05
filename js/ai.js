// Mealnest — recipe photos and attribution

// Match both catalog ID and dish name so an edited or imported recipe cannot inherit an unrelated photo.
const DEFAULT_RECIPE_PHOTOS = {
  1: {"source": "https://commons.wikimedia.org/wiki/File:Spaghetti_aglio_e_olio_KB.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Bairuilong", "url": "images/recipes/1.webp", "name": "Špagety aglio e olio", "nameEn": "Spaghetti aglio e olio", "resized": true},
  2: {"source": "https://commons.wikimedia.org/wiki/File:Cream_of_Carrot_Soup_%284129540261%29_cropped.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Vegan Feast Catering", "url": "images/recipes/2.webp", "name": "Mrkvová polievka", "nameEn": "Creamy carrot soup", "resized": true},
  3: {"source": "https://commons.wikimedia.org/wiki/File:Chocolate_Fondant.jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "FotoosVanRobin from Netherlands", "url": "images/recipes/3.webp", "name": "Čokoládový fondant", "nameEn": "Chocolate fondant", "resized": true},
  4: {"source": "https://commons.wikimedia.org/wiki/File:Caesar_salad_(2).jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Geoff Peters from Vancouver, BC, Canada", "url": "images/recipes/4.webp", "name": "Cézar šalát", "nameEn": "Caesar salad", "resized": true},
  5: {"name": "Lievance s jahodami", "nameEn": "Pancakes with strawberries", "url": "https://images.pexels.com/photos/53483/strawberries-crepe-dessert-sweet-53483.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  6: {"source": "https://commons.wikimedia.org/wiki/File:Bryndzov%C3%A9_halu%C5%A1ky.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Matus Kacmar", "url": "images/recipes/6.webp", "name": "Bryndzové halušky", "nameEn": "Bryndza potato dumplings", "resized": true},
  8: {"source": "https://commons.wikimedia.org/wiki/File:Vegetable_risotto.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Lara604", "url": "images/recipes/8.webp", "name": "Zeleninové rizoto", "nameEn": "Vegetable risotto", "resized": true},
  9: {"source": "https://commons.wikimedia.org/wiki/File:020260320_Sauerkraut_soup.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Auctor quaerendae", "url": "images/recipes/9.webp", "name": "Kapustnica", "nameEn": "Sauerkraut soup", "resized": true},
  13: {"name": "Vyprážaný syr", "nameEn": "Fried cheese", "url": "images/recipes/13.jpg", "source": "https://commons.wikimedia.org/wiki/File:SMAZENY_SYR_2020.jpg", "author": "GALAXY 2018 A7", "license": "CC0 1.0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"},
  14: {"name": "Šalát Caprese", "nameEn": "Caprese salad", "url": "https://images.pexels.com/photos/34307857/pexels-photo-34307857.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  16: {"source": "https://commons.wikimedia.org/wiki/File:Hungarian_Honey_Cake_(M%C3%A9zes_kr%C3%A9mes).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "octopusHat", "url": "images/recipes/16.webp", "name": "Medovník", "nameEn": "Honey cake", "resized": true},
  17: {"source": "https://commons.wikimedia.org/wiki/File:Chocolate_Brownies.JPG", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "author": "Haffa Bexi", "url": "images/recipes/17.webp", "name": "Brownies", "nameEn": "Brownies", "resized": true},
  18: {"name": "Domáci chlieb", "nameEn": "Homemade bread", "url": "https://images.pexels.com/photos/30895291/pexels-photo-30895291.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  19: {"source": "https://commons.wikimedia.org/wiki/File:Pizza_Margherita_%E3%83%94%E3%82%B6%E3%83%BB%E3%83%9E%E3%83%AB%E3%82%B2%E3%83%AA%E3%83%BC%E3%82%BF.jpg", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0", "author": "ノボホショコロトソ", "url": "images/recipes/19.webp", "name": "Pizza Margherita", "nameEn": "Pizza Margherita", "resized": true},
  20: {"source": "https://commons.wikimedia.org/wiki/File:Senate_bean_soup,_United_States_Capitol_Visitor_Center,_April_2019.jpg", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "author": "Thomson200", "url": "images/recipes/20.webp", "name": "Fazuľová polievka", "nameEn": "Bean soup", "resized": true},
  21: {"source": "https://commons.wikimedia.org/wiki/File:Avocado_toast.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Pequeño mar", "url": "images/recipes/21.webp", "name": "Avokádový toast", "nameEn": "Avocado toast", "resized": true},
  23: {"source": "https://commons.wikimedia.org/wiki/File:Hot_chocolate_(3485595907).jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Dennis Wong from Hong Kong, Hong Kong", "url": "images/recipes/23.webp", "name": "Horúca čokoláda", "nameEn": "Hot chocolate", "resized": true},
  25: {"name": "Pečené zemiaky s rozmarínom", "nameEn": "Roasted rosemary potatoes", "url": "https://images.pexels.com/photos/273825/pexels-photo-273825.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  29: {"source": "https://commons.wikimedia.org/wiki/File:Spaghetti_Bolognese.jpg", "license": "Public domain", "licenseUrl": "", "author": "No machine-readable author provided. Chingon assumed (based on copyright claims).", "url": "images/recipes/29.webp", "name": "Špagety bolognese", "nameEn": "Spaghetti bolognese", "resized": true},
  30: {"source": "https://commons.wikimedia.org/wiki/File:Chicken_paprikash.jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "stu_spivack", "url": "images/recipes/30.webp", "name": "Kurací paprikáš", "nameEn": "Chicken paprikash", "resized": true},
  31: {"source": "https://www.flickr.com/photos/184594136@N08/52288070215", "author": "Alabama Extension", "license": "CC0 1.0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/", "url": "images/recipes/31.webp", "name": "Plnené papriky", "nameEn": "Stuffed bell peppers", "resized": true},
  32: {"name": "Lasagne", "nameEn": "Lasagna", "url": "https://images.pexels.com/photos/6046493/pexels-photo-6046493.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  36: {"source": "https://commons.wikimedia.org/wiki/File:Homemade_Lentil_Soup_-_Lavash_2025-02-10.jpg", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "author": "Andy Li", "url": "images/recipes/36.webp", "name": "Šošovicová polievka", "nameEn": "Lentil soup", "resized": true},
  37: {"name": "Tekvicová polievka", "nameEn": "Pumpkin soup", "url": "https://images.pexels.com/photos/1277483/pexels-photo-1277483.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  38: {"source": "https://commons.wikimedia.org/wiki/File:Broccoli_Soup.JPG", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "author": "ParentingPatch", "url": "images/recipes/38.webp", "name": "Brokolicová polievka", "nameEn": "Broccoli soup", "resized": true},
  39: {"source": "https://commons.wikimedia.org/wiki/File:Zucchini_soup.JPG", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Sb2s3", "url": "images/recipes/39.webp", "name": "Cuketová polievka", "nameEn": "Zucchini soup", "resized": true},
  40: {"name": "Gazpacho", "nameEn": "Gazpacho", "url": "https://images.pexels.com/photos/3832348/pexels-photo-3832348.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  41: {"source": "https://commons.wikimedia.org/wiki/File:Greek_Salad_Choriatiki.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "https://www.flickr.com/photos/zone41/", "url": "images/recipes/41.webp", "name": "Grécky šalát", "nameEn": "Greek salad", "resized": true},
  44: {"name": "Hummus", "nameEn": "Hummus", "url": "https://images.pexels.com/photos/17749740/pexels-photo-17749740.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  45: {"source": "https://commons.wikimedia.org/wiki/File:Veggie%2BTuna_salad.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Ansh014", "url": "images/recipes/45.webp", "name": "Tuniakový šalát", "nameEn": "Tuna salad", "resized": true},
  48: {"name": "Domáci burger", "nameEn": "Homemade burger", "url": "https://images.pexels.com/photos/7715715/pexels-photo-7715715.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  50: {"source": "https://commons.wikimedia.org/wiki/File:Mushroom_Risotto_(4789415965).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "Katrin Gilger", "url": "images/recipes/50.webp", "name": "Hubové rizoto", "nameEn": "Mushroom risotto", "resized": true},
  52: {"source": "https://commons.wikimedia.org/wiki/File:Camembert_gratin%C3%A9.jpg", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "author": "Ludovic Péron", "url": "images/recipes/52.webp", "name": "Grilovaný hermelín", "nameEn": "Grilled hermelín cheese", "resized": true},
  53: {"source": "https://commons.wikimedia.org/wiki/File:Pork_steaks_(2751719889).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "Dave Herholz from St. Louis, USA", "url": "images/recipes/53.webp", "name": "Bravčové riadky", "nameEn": "Pork steaks", "resized": true},
  55: {"name": "Jablkový závin", "nameEn": "Apple strudel", "url": "https://images.pexels.com/photos/8520760/pexels-photo-8520760.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  56: {"source": "https://commons.wikimedia.org/wiki/File:Cinnamon_rolls_fully_baked.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "WhatamIdoing", "url": "images/recipes/56.webp", "name": "Škoricové rožteky", "nameEn": "Cinnamon rolls", "resized": true},
  60: {"source": "https://commons.wikimedia.org/wiki/File:Apfelkompott.jpg", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "author": "MarkusHagenlocher", "url": "images/recipes/60.webp", "name": "Jablkový kompót", "nameEn": "Apple compote", "resized": true},
  64: {"name": "Domáce hranolky", "nameEn": "Homemade fries", "url": "https://images.pexels.com/photos/3926126/pexels-photo-3926126.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  65: {"source": "https://commons.wikimedia.org/wiki/File:Chocolate_mousse_dessert.jpg", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "author": "Misaochan", "url": "images/recipes/65.webp", "name": "Čokoládová pena", "nameEn": "Chocolate mousse", "resized": true},
  70: {"source": "https://commons.wikimedia.org/wiki/File:Mashed_banana_in_a_bowl_%2815279725312%29.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Personal Creations", "url": "images/recipes/70.webp", "name": "Banánové pyré", "nameEn": "Banana puree", "resized": true},
  84: {"source": "https://commons.wikimedia.org/wiki/File:Mini_Pizza.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Hiba Umair", "url": "images/recipes/84.webp", "name": "Mini pizza", "nameEn": "Mini pizza", "resized": true},
  88: {"name": "Jogurt s ovocím", "nameEn": "Yogurt with fruit", "url": "https://images.pexels.com/photos/4397236/pexels-photo-4397236.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"},
  89: {"source": "https://www.flickr.com/photos/36749444@N06/52617988966", "author": "Kanesue", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0/", "url": "images/recipes/89.webp", "name": "Zelené smoothie", "nameEn": "Green smoothie", "resized": true},
  93: {"name": "Slivkové pyré", "nameEn": "Plum puree", "url": "images/recipes/93.jpg", "source": "https://commons.wikimedia.org/wiki/File:%D0%A1%D0%BB%D0%B8%D0%B2%D0%BE%D0%B2%D0%BE%D0%B5_%D0%BF%D1%8E%D1%80%D0%B5_01.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Anastasiya Lvova"},
  95: {"name": "Hokkaido tekvicové pyré", "nameEn": "Hokkaido pumpkin puree", "url": "images/recipes/95.jpg", "source": "https://commons.wikimedia.org/wiki/File:Pumpkin_Puree_Drained_(4107746280).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "Veganbaking.net"},
};

function normalizeDishPhotoName(name) {
  return typeof name === 'string'
    ? name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
    : '';
}

const CATALOG_PHOTOS_BY_NAME = new Map();
for (const photo of Object.values(DEFAULT_RECIPE_PHOTOS)) {
  for (const name of [photo.name, photo.nameEn]) {
    const key = normalizeDishPhotoName(name);
    if (!key) continue;
    if (!CATALOG_PHOTOS_BY_NAME.has(key)) CATALOG_PHOTOS_BY_NAME.set(key, photo);
    else if (CATALOG_PHOTOS_BY_NAME.get(key) !== photo) CATALOG_PHOTOS_BY_NAME.set(key, null);
  }
}

function catalogPhoto(recipe) {
  const photo = DEFAULT_RECIPE_PHOTOS[recipe.id];
  if (photo?.name === recipe.name) return photo;
  // Bundled and imported recipes retain their existing photo rules.
  if (recipe.source || !(Number(recipe.id) > 102)) return null;
  return CATALOG_PHOTOS_BY_NAME.get(normalizeDishPhotoName(recipe.name)) || null;
}

function getRecipeImageSource(recipe) {
  if (recipe.imageData) return recipe.imageData;
  if (recipe.image && !recipe.image.includes('placehold.co')) return recipe.image;
  return catalogPhoto(recipe)?.url || '';
}

function renderRecipeImageCredit(recipe, image) {
  const photo = catalogPhoto(recipe);
  if (!photo || photo.url !== image) return '';
  if (!photo.source) {
    const id = photo.url.match(/\/photos\/(\d+)\//)[1];
    return `<a href="https://www.pexels.com/photo/${id}/" target="_blank" rel="noopener noreferrer">Pexels</a>`;
  }
  const source = photo.source.startsWith('https://www.flickr.com/') ? 'Flickr' : 'Wikimedia Commons';
  const credit = photo.author ? photo.author + ' · ' + source : source;
  const license = photo.licenseUrl
    ? `<a href="${escAttr(photo.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(photo.license)}</a>`
    : esc(photo.license);
  const resized = photo.resized ? ' · ' + t('zmenšená fotka', 'photo resized') : '';
  return `<a href="${escAttr(photo.source)}" target="_blank" rel="noopener noreferrer">${esc(credit)}</a> · ${license}${resized}`;
}

function refreshRecipeImages() {
  render();
  renderDashboard();
  showTipOfDay();
  showToast(t('Obrázky boli obnovené', 'Images refreshed'), 'success');
}
