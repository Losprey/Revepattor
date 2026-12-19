// The book is a view of the current recipe collection. No second recipe store.
const cookbookCopy = {
  sk:['Moja kuchárka','Naša rodinná kuchárka','Otvoriť knihu','Uložiť ako PDF','Obsah','Upraviť knihu','Vlastné recepty','Importované recepty','Recepty Mealnestu','Kapitoly','Obálka','Predchádzajúci recept','Ďalší recept','Pridaj vlastný recept alebo vyber ďalšie zdroje.','Obnoviť čítanie','Zdroj','PDF obsahuje tvoje poznámky. Fotky z externých odkazov nahradíme odkazom na zdroj.','PDF sa nepodarilo vytvoriť. Skús menší výber.','Názov knihy','Niektoré fotky sa nepodarilo načítať.'],
  en:['My cookbook','Our family cookbook','Open book','Save as PDF','Contents','Edit book','My recipes','Imported recipes','Mealnest recipes','Chapters','Cover','Previous recipe','Next recipe','Add a recipe or select other sources.','Resume reading','Source','The PDF includes your notes. External photos are replaced with source links.','Could not create the PDF. Try a smaller selection.','Book title','Some photos could not be loaded.'],
  cs:['Moje kuchařka','Naše rodinná kuchařka','Otevřít knihu','Uložit jako PDF','Obsah','Upravit knihu','Vlastní recepty','Importované recepty','Recepty Mealnestu','Kapitoly','Obálka','Předchozí recept','Další recept','Přidej vlastní recept nebo vyber další zdroje.','Pokračovat ve čtení','Zdroj','PDF obsahuje tvé poznámky. Fotky z externích odkazů nahradíme odkazem na zdroj.','PDF se nepodařilo vytvořit. Zkus menší výběr.','Název knihy','Některé fotky se nepodařilo načíst.'],
  fr:['Mon livre de recettes','Nos recettes de famille','Ouvrir le livre','Enregistrer en PDF','Sommaire','Modifier le livre','Mes recettes','Recettes importées','Recettes Mealnest','Chapitres','Couverture','Recette précédente','Recette suivante','Ajoute une recette ou choisis d’autres sources.','Reprendre la lecture','Source','Le PDF inclut tes notes. Les photos externes sont remplacées par un lien vers la source.','Impossible de créer le PDF. Essaie une sélection plus petite.','Titre du livre','Certaines photos n’ont pas pu être chargées.'],
  pl:['Moja książka kucharska','Nasza rodzinna książka kucharska','Otwórz książkę','Zapisz jako PDF','Spis treści','Edytuj książkę','Moje przepisy','Importowane przepisy','Przepisy Mealnest','Rozdziały','Okładka','Poprzedni przepis','Następny przepis','Dodaj przepis lub wybierz inne źródła.','Wznów czytanie','Źródło','PDF zawiera Twoje notatki. Zdjęcia zewnętrzne zastąpimy linkami do źródeł.','Nie udało się utworzyć PDF. Wybierz mniej przepisów.','Tytuł książki','Nie udało się wczytać niektórych zdjęć.'],
  de:['Mein Kochbuch','Unser Familienkochbuch','Buch öffnen','Als PDF speichern','Inhalt','Buch bearbeiten','Eigene Rezepte','Importierte Rezepte','Mealnest-Rezepte','Kapitel','Einband','Vorheriges Rezept','Nächstes Rezept','Füge ein Rezept hinzu oder wähle andere Quellen aus.','Weiterlesen','Quelle','Das PDF enthält deine Notizen. Externe Fotos werden durch Links zur Quelle ersetzt.','PDF konnte nicht erstellt werden. Wähle weniger Rezepte aus.','Buchtitel','Einige Fotos konnten nicht geladen werden.'],
  es:['Mi recetario','Nuestras recetas de familia','Abrir el libro','Guardar como PDF','Índice','Editar libro','Mis recetas','Recetas importadas','Recetas de Mealnest','Capítulos','Portada','Receta anterior','Siguiente receta','Añade una receta o elige otras fuentes.','Seguir leyendo','Fuente','El PDF incluye tus notas. Las fotos externas se sustituyen por enlaces a la fuente.','No se pudo crear el PDF. Prueba con menos recetas.','Título del libro','No se pudieron cargar algunas fotos.']
};

// Editions are filters over the enabled sources. Only preferences are saved.
const bookEditions=['all','favorites','quick','sweet','kids','christmas'];
const editionCopy={
  sk:['Moje vydania','Celá kuchárka','Obľúbené','Večere do 30 minút','Sladké pokušenia','Detská kuchárka','Vianočné recepty','Venovanie','Pre koho','Osobný odkaz','Rukopis','Pridať fotku','Fotka zostane v tomto zariadení. Nie je súčasťou zálohy.','Priložiť rukopisy k PDF','Odstrániť fotku?','Nepodarilo sa uložiť zmenu. Skontroluj súbor a voľné miesto.','Rodinná fotografia','Zmeniť fotku','Bez receptov v tomto výbere.','Od koho'],
  en:['My editions','Full cookbook','Favorites','Dinners in 30 minutes','Sweet treats','Kids’ cookbook','Christmas recipes','Dedication','For','Personal message','Handwritten recipe','Add photo','This photo stays on this device. It is not backed up.','Include handwritten recipes in the PDF','Remove photo?','Could not save changes. Check the file and available storage.','Family photo','Replace photo','No recipes in this selection.','From'],
  cs:['Moje vydání','Celá kuchařka','Oblíbené','Večeře do 30 minut','Sladké pokušení','Dětská kuchařka','Vánoční recepty','Věnování','Pro koho','Osobní vzkaz','Rukopis','Přidat fotku','Fotka zůstane v tomto zařízení. Není součástí zálohy.','Přiložit rukopisy k PDF','Odstranit fotku?','Změnu se nepodařilo uložit. Zkontroluj soubor a volné místo.','Rodinná fotografie','Změnit fotku','V tomto výběru nejsou žádné recepty.','Od koho'],
  fr:['Mes éditions','Livre complet','Favoris','Dîners en 30 minutes','Douceurs','Recettes pour enfants','Recettes de Noël','Dédicace','Pour','Message personnel','Recette manuscrite','Ajouter une photo','Cette photo reste sur cet appareil et ne figure pas dans la sauvegarde.','Inclure les manuscrits dans le PDF','Supprimer la photo ?','Enregistrement impossible. Vérifie le fichier et l’espace disponible.','Photo de famille','Changer la photo','Aucune recette dans cette sélection.','De la part de'],
  de:['Meine Ausgaben','Ganzes Kochbuch','Favoriten','Abendessen in 30 Minuten','Süße Versuchungen','Kinderkochbuch','Weihnachtsrezepte','Widmung','Für','Persönliche Nachricht','Handgeschriebenes Rezept','Foto hinzufügen','Das Foto bleibt auf diesem Gerät und ist nicht im Backup enthalten.','Handgeschriebene Rezepte ins PDF aufnehmen','Foto entfernen?','Speichern fehlgeschlagen. Prüfe Datei und Speicherplatz.','Familienfoto','Foto ändern','Keine Rezepte in dieser Auswahl.','Von'],
  es:['Mis ediciones','Recetario completo','Favoritos','Cenas en 30 minutos','Dulces tentaciones','Recetario infantil','Recetas de Navidad','Dedicatoria','Para','Mensaje personal','Receta manuscrita','Añadir foto','La foto se guarda en este dispositivo y no se incluye en la copia de seguridad.','Incluir manuscritos en el PDF','¿Eliminar la foto?','No se pudo guardar. Revisa el archivo y el espacio disponible.','Foto familiar','Cambiar foto','Esta selección no contiene recetas.','De'],
  pl:['Moje wydania','Cała książka','Ulubione','Kolacje w 30 minut','Słodkie pokusy','Książka dla dzieci','Przepisy na Boże Narodzenie','Dedykacja','Dla kogo','Osobista wiadomość','Odręczny przepis','Dodaj zdjęcie','Zdjęcie pozostaje na tym urządzeniu i nie jest objęte kopią zapasową.','Dołącz odręczne przepisy do PDF','Usunąć zdjęcie?','Nie udało się zapisać. Sprawdź plik i wolne miejsce.','Zdjęcie rodzinne','Zmień zdjęcie','Brak przepisów w tym wyborze.','Od kogo']
};

function matchesEdition(r,edition) {
  if(!edition || edition==='all') return true;
  if(edition==='favorites') return !!r.favorite;
  const category=canonicalRecipeCategory(r.category);
  if(edition==='quick') return category==='Hlavné jedlá' && Number(r.time)>0 && Number(r.time)<=30;
  if(edition==='sweet') return category==='Dezerty';
  if(edition==='kids') return category==='Detské';
  if(edition!=='christmas') return false;
  const labels=[r.name,r.nameEn,...(Array.isArray(r.tags)?r.tags:[]),...(Array.isArray(r.tagsEn)?r.tagsEn:[])];
  return labels.some(label=>/(^|[^\p{L}])(vianoc\p{L}*|vanoc\p{L}*|christmas|noel|weihnacht\p{L}*|navidad|naviden\p{L}*|boze narodzenie|bozonarodzeniow\p{L}*)(?!\p{L})/u.test(normalizeRecipeCategory(label)));
}

function manuscriptKey(owner,id) {
  return 'book-original:'+JSON.stringify([owner,String(id)]);
}

// Decode locally and re-encode so location metadata and the original file
// never enter recipe records, sync, or the PDF.
async function bookPhoto(file) {
  if(!file || !/^image\/(png|jpeg|webp)$/i.test(file.type) || file.size>24*1024*1024) throw Error('image');
  const img=new Image(),url=URL.createObjectURL(file);
  try {
    img.src=url;
    await img.decode();
    const scale=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.fillStyle='white';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/jpeg',.91);
    if(!data.startsWith('data:image/jpeg;base64,')) throw Error('image');
    return data;
  } finally {URL.revokeObjectURL(url);}
}

function bookSource(r) {
  if (r.source) return 'imports';
  return Number.isInteger(+r.id) && +r.id>=1 && +r.id<=102 ? 'catalog' : 'own';
}

function bookUrl(value) {
  try {
    const url = new URL(value);
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return url.href;
  } catch {}
  return '';
}

function bookEntry(r) {
  function field(key) {
    return usesRecipeCatalog(lang) ? localizedRecipeField(r,key) :
      lang==='en' && r[key+'En'] ? r[key+'En'] : r[key];
  }
  const lines = key => {
    const values = field(key);
    if (!Array.isArray(values)) return [];
    return values.map(value => typeof displayRecipeMeasures === 'function' ? displayRecipeMeasures(String(value)) : String(value));
  };
  const photo = catalogPhoto(r);
  const raw = typeof r.imageData === 'string' && r.imageData ||
    (typeof r.image === 'string' && !r.image.includes('placehold.co') && r.image) || photo?.url || '';
  const local = /^data:image\/(?:png|webp|jpe?g|gif);base64,/i.test(raw) || (photo?.url===raw && /^images\/recipes\//.test(raw));
  const image = local ? raw : bookUrl(raw);
  const credit = image && photo?.url===image ? photo : null;
  const source = bookUrl(r.source);
  const link = bookUrl(credit?.source) || (!local && (source || image));
  const servings = recipeServingCount(r);
  return {
    id:r.id, name:String(field('name')||r.name||''), category:catLabel(r.category)||t('Ostatné','Other'),
    meta:[Number(r.time)>0 ? r.time+' min' : '',servings+' '+portionLabel(servings)].filter(Boolean).join('   ·   '),
    ingredients:lines('ingredients'), steps:lines('steps'), note:String(field('notes')||''),
    allergens:Array.isArray(r.allergens)?r.allergens.join(', '):'', image,local,source,link,
    attribution:credit ? renderRecipeImageCredit(r,image) : '',
    credit:credit?.generated ? t('Vygenerované AI','AI-generated') :
      [credit?.author,credit?.license,credit?.licenseUrl,credit?.resized?t('zmenšená fotka','photo resized'):''].filter(Boolean).join(' · ')
  };
}

function collectBook(rows, settings) {
  const chapters = new Map();
  for (const r of rows) {
    if (!settings[bookSource(r)] || !recipeLocaleReady(r) || !matchesEdition(r,settings.edition)) continue;
    const entry = bookEntry(r);
    if (!chapters.has(entry.category)) chapters.set(entry.category,[]);
    chapters.get(entry.category).push(entry);
  }
  const collator = new Intl.Collator(lang,{numeric:true});
  for (const group of chapters.values()) group.sort((a,b)=>collator.compare(a.name,b.name));
  return {chapters,entries:[...chapters.values()].flat()};
}

const bookThemes = [
  ['#103829','#fff8e6','#e5bf74'],['#1b1b20','#fffaed','#e5bf74'],
  ['#fffdf4','#23392e','#8f522b'],['#762d20','#fff3cd','#fbd79d'],
  ['#692f37','#fffaed','#e5bf74'],['#264558','#fffaf0','#fbd79d'],['#435632','#fffaed','#fbd79d']
];
const bookSprig = `<svg viewBox="0 0 120 50" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
  <path d="M8 29Q54 41 110 12M29 32Q22 15 9 15Q14 29 29 32M51 31Q43 10 29 9Q32 26 51 31M75 25Q71 9 58 5Q57 19 75 25M88 21Q97 5 113 8Q104 19 88 21M39 32Q29 44 14 43Q24 34 39 32M62 29Q53 47 39 46Q44 34 62 29M83 23Q91 37 108 32Q99 22 83 23"/></svg>`;

// The screen and PDF use the same chapters, translations and source selection.
(function setupCookbook(){
  const launch = document.getElementById('book-launch');
  if (!launch) return;
  const dialog = document.createElement('dialog');
  dialog.id='cookbook';
  document.body.append(dialog);
  const label = ()=>launch.querySelector('span').textContent=(cookbookCopy[lang]||cookbookCopy.en)[0];
  label();
  new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  let words, extra, settings, book, position, screen, origin, job, touch;
  const key='familyCookbook.v1';
  function save() {
    const {edition,to,message,from,portrait,last,title,theme,volumes,...shared}=settings;
    const updated={...volumes,[edition]:{to,message,from,portrait,last,title,theme}};
    try {
      localStorage.setItem(key,JSON.stringify({...shared,edition,volumes:updated}));
      settings.volumes=updated;
      return true;
    } catch {return false;}
  }
  const hasGift=()=>!!(settings.to||settings.message||settings.from||settings.portrait);
  const defaultTitle = ()=>settings.edition==='all'?words[1]:extra[1+bookEditions.indexOf(settings.edition)];
  const title = ()=>settings.title||defaultTitle();
  const action = (id,text,options='')=>`<button type="button" data-book="${id}" ${options}>${text}</button>`;
  const image = entry=>entry?.image?`<img alt="" referrerpolicy="no-referrer" src="${escAttr(entry.image)}" onerror="this.remove()">`:'';
  const coverPhoto = ()=>book.entries.find(e=>e.local && !e.credit && e.image) || book.entries.find(e=>e.local) || book.entries.find(e=>e.image);
  const credit = e=> e?.attribution || (e?.link ? `<a href="${escAttr(e.link)}" target="_blank" rel="noopener noreferrer">${words[15]}</a>`:'');
  function shelf() {
    const rows=recipes.filter(r=>settings[bookSource(r)] && recipeLocaleReady(r));
    return `<div class="bk-panel bk-shelf">${bookEditions.map((id,i)=>{
      const matches=rows.filter(r=>matchesEdition(r,id));
      const hero=matches.find(r=>typeof r.imageData==='string' && /^data:image\/(?:png|jpeg|webp);base64,/i.test(r.imageData))?.imageData;
      const [color,,gold]=bookThemes[settings.volumes[id].theme];
      return action('edition',`<span class="bk-volume" style="--volume:${color};color:${gold}">${hero?image({image:hero}):bookSprig}</span>
        <span>${esc(settings.volumes[id].title||extra[i+1])}<small>${t('navRecipes')} · ${matches.length}</small></span><b>${id===settings.edition?'✓':'›'}</b>`,
        `data-id="${id}" aria-pressed="${id===settings.edition}" ${matches.length||i===0?'':'disabled'}`);
    }).join('')}${action('edit',words[5],'class="bk-edit"')}</div>`;
  }
  function dedication() {
    return `<div class="bk-note"><div>${bookSprig}<h2>${esc(settings.to)}</h2>
      <div id="bk-portrait"></div><p>${esc(settings.message)}</p>
      <strong>${esc(settings.from)}</strong></div>
      ${action('start',words[2],'class="bk-main"')}</div>`;
  }
  function giftEditor() {
    return `<form id="bk-gift" class="bk-panel">
      <label>${extra[8]}<input name="to" maxlength="60" value="${escAttr(settings.to)}"></label>
      <label>${extra[9]}<textarea name="message" rows="4" maxlength="400">${esc(settings.message)}</textarea></label>
      <label>${extra[19]}<input name="from" maxlength="60" value="${escAttr(settings.from)}"></label>
      <label>${extra[16]}<input type="file" accept="image/jpeg,image/png,image/webp" name="portrait" id="bk-gift-file"></label>
      <small>${extra[12]}</small><div id="bk-portrait"></div>
      ${settings.portrait?`<label class="bk-source"><input type="checkbox" name="remove">${extra[14]}</label>`:''}
      <p role="status"></p><button class="bk-main" type="submit">${t('save')}</button></form>`;
  }
  const portraitKey=()=>manuscriptKey(storeNs,'gift-'+settings.edition);
  async function showPortrait() {
    const target=dialog.querySelector('#bk-portrait');
    const data=await dbGet(portraitKey());
    if(!target?.isConnected || !settings.portrait) return;
    if(data) target.innerHTML=image({image:data});
    else target.textContent=words[19];
  }
  async function updateGift(form,data) {
    const button=form.querySelector('button'), owner=storeNs, id=portraitKey();
    button.disabled=true;
    try {
      const file=data.get('portrait');
      const portrait=file?.size?await bookPhoto(file):null;
      if(!form.isConnected || owner!==storeNs) return;
      const previous=settings;
      const old=await dbGet(id);
      if(!form.isConnected || owner!==storeNs) return;
      const remove=data.has('remove')&&!portrait;
      if(portrait && !await dbSet(id,portrait)) throw Error('storage');
      if(remove && !await dbDelete(id)) throw Error('storage');
      if(!form.isConnected || owner!==storeNs) return;
      settings={...settings,portrait:!!portrait||(!remove&&settings.portrait),
        to:data.get('to').trim(),from:data.get('from').trim(),message:data.get('message').trim()};
      if(!save()) {
        settings=previous;
        if(portrait||remove) await (old?dbSet(id,old):dbDelete(id));
        throw Error('storage');
      }
      render(hasGift()?'gift':'cover');
    } catch {form.querySelector('[role=status]').textContent=extra[15];}
    finally {button.disabled=false;}
  }
  function original() {
    return `<div class="bk-panel bk-original"><h2>${esc(book.entries[position].name)}</h2>
      <div id="bk-scan"></div><p>${extra[12]}</p>
      <label class="bk-file"><span>${extra[11]}</span><input id="bk-file" type="file" accept="image/jpeg,image/png,image/webp"></label>
      <div role="status"></div></div>`;
  }
  async function loadOriginal() {
    const target=dialog.querySelector('#bk-scan');
    const data=await dbGet(manuscriptKey(storeNs,book.entries[position].id));
    if(!target.isConnected || !data) return;
    target.innerHTML=`${action('zoom',image({image:data}),`aria-label="${extra[10]}" aria-pressed="false"`)}
      ${action('remove',t('Odstrániť','Remove'))}`;
    dialog.querySelector('.bk-file span').textContent=extra[17];
  }
  async function changeOriginal(input,remove=false) {
    const target=dialog.querySelector('.bk-original'),owner=storeNs;
    const id=manuscriptKey(owner,book.entries[position].id);
    const controls=target.querySelectorAll('input,button');
    controls.forEach(el=>el.disabled=true);
    try {
      const photo=remove?null:await bookPhoto(input.files[0]);
      if(!target.isConnected || owner!==storeNs) return;
      if(!await (remove?dbDelete(id):dbSet(id,photo))) throw Error('storage');
      if(target.isConnected) render('original');
    } catch {
      controls.forEach(el=>el.disabled=false);
      if(!remove) input.value='';
      target.querySelector('[role=status]').textContent=extra[15];
    }
  }
  function selectEdition(id) {
    if(!bookEditions.includes(id)) return;
    settings.edition=id;
    Object.assign(settings,editionDefaults(),settings.volumes[id]);
    save();
    refreshBook();
  }
  function editionDefaults() {
    return {last:null,to:'',from:'',message:'',portrait:false};
  }
  function cover() {
    const hero=coverPhoto();
    const length=book.entries.length;
    const current=settings.edition==='all'?'':title();
    return `<div class="bk-front">
      <div class="bk-cover">${bookSprig}<h2>${esc(title())}</h2>
        <div class="bk-arch">${bookSprig}${image(hero)}</div><span>Mealnest</span></div>
      <div class="bk-summary"><div class="bk-credit">${credit(hero)}</div>
      ${action('shelf',extra[0]+'　›','class="bk-library"')}
      ${length?`<p>${t('navRecipes')} · ${length}　 ${words[9]} · ${book.chapters.size}</p>
        ${action('read',settings.last===book.entries[position].id?words[14]:words[2],'class="bk-main"')}
        <div class="bk-choices">${action('contents',words[4])}${action('pdf','↓ '+words[3])}</div>`:`<p>${current?extra[18]:words[13]}</p>`}
      <div class="bk-actions">${action('personal',extra[7],'class="bk-edit"')}
      ${action('edit',words[5],length?'class="bk-edit"':'class="bk-main"')}</div></div></div>`;
  }
  function editor() {
    const sources=['own','imports','catalog'];
    return `<form class="bk-panel" id="bk-form"><label>${words[18]}
      <input name="title" maxlength="60" placeholder="${defaultTitle()}" value="${escAttr(settings.title||'')}"></label>
      <fieldset><legend>${words[10]}</legend>${bookThemes.map(([bg],i)=>`<label class="bk-swatch" style="--cloth:${bg}"><input type="radio" name="theme" aria-label="${words[10]} ${i+1}" value="${i}" ${settings.theme===i?'checked':''}></label>`).join('')}</fieldset>
      ${sources.map((key,i)=>`<label class="bk-source"><input type="checkbox" name="${key}" ${settings[key]?'checked':''}>${words[6+i]} · ${recipes.filter(r=>bookSource(r)===key).length}</label>`).join('')}
      <button class="bk-main" type="submit">${t('save')}</button></form>`;
  }
  function contents() {
    let n=0;
    return '<div class="bk-panel bk-index">'+Array.from(book.chapters,([name,items])=>
      `<h2>${esc(name)}</h2>`+items.map(e=>action('jump',`<span>${esc(e.name)}</span><small>${n+1}</small>`,`data-n="${n++}"`)).join('')).join('')+'</div>';
  }
  function reader() {
    const e=book.entries[position];
    const list=arr=>arr.map(x=>`<li>${esc(x)}</li>`).join('');
    const source=e.source ? `<a href="${escAttr(e.source)}" target="_blank" rel="noopener noreferrer">${words[15]} · ${esc(new URL(e.source).hostname)}</a>`:'';
    return `<article class="bk-spread">
      <div class="bk-picture">${bookSprig}${image(e)}</div>
      <section class="bk-paper"><div class="bk-category">${esc(e.category)}</div>
      <h2>${esc(e.name)}</h2><p class="bk-meta">${esc(e.meta)}</p>
      <div class="bk-columns"><div><h3>${t('Suroviny','Ingredients')}</h3><ul>${list(e.ingredients)}</ul></div>
      <div><h3>${t('Postup','Steps')}</h3><ol>${list(e.steps)}</ol></div></div>
      ${e.allergens?`<p>⚠ ${esc(e.allergens)}</p>`:''}
      ${e.note?`<aside>${bookSprig}<span>${esc(e.note)}</span></aside>`:''}
      ${action('original',extra[10]+'　›','class="bk-hand"')}
      <div class="bk-credit">${[source,e.link===e.source?'':credit(e)].filter(Boolean).join(' · ')}</div>
      </section></article>`;
  }
  function footer() {
    return `<footer>${action('prev','‹',`aria-label="${words[11]}" ${position?'':'disabled'}`)}
      <progress max="${book.entries.length}" value="${position+1}"></progress>
      <span aria-live="polite">${position+1} / ${book.entries.length}</span>
      ${action('next','›',`aria-label="${words[12]}" ${position===book.entries.length-1?'disabled':''}`)}</footer>`;
  }
  function render(page) {
    screen=page;
    const heading={shelf:extra[0],personal:extra[7],gift:extra[7],original:extra[10],cover:words[0],edit:words[5],read:title(),contents:words[4],pdf:words[3]}[page];
    const [bg,ink,gold]=bookThemes[settings.theme];
    dialog.style.cssText=`--cloth:${bg};--ink:${ink};--gold:${gold}`;
    dialog.setAttribute('aria-label',heading);
    const back=page==='cover'?t('close'):page==='original'||page==='contents'&&origin==='read'?title():words[0];
    dialog.innerHTML=`<header>${action('back','←',`aria-label="${back}"`)}<h1>${esc(heading)}</h1>
      ${page==='read'?action('contents',words[4]):''}</header>
      <div class="bk-scroll" tabindex="0">${page==='shelf'?shelf():page==='personal'?giftEditor():page==='gift'?dedication():page==='original'?original():page==='cover'?cover():page==='edit'?editor():page==='contents'?contents():page==='read'?reader():
        `<div class="bk-panel"><p>${words[16]}</p>
        <label class="bk-source"><input id="bk-insert" type="checkbox">${extra[13]}</label>
        ${hasGift()?`<label class="bk-source"><input id="bk-with-gift" type="checkbox" checked>${extra[7]}</label>`:''}<div class="bk-choices">${action('a4','A4','class="bk-main"')}${action('a5','A5','class="bk-main"')}</div><p role="status"></p></div>`}</div>
      ${page==='read'?footer():''}`;
    if(page==='original') loadOriginal();
    if((page==='gift'||page==='personal')&&settings.portrait) showPortrait();
    dialog.querySelector('.bk-scroll').focus({preventScroll:true});
  }
  function refreshBook() {
    book=collectBook(recipes,settings);
    position=Math.max(0,book.entries.findIndex(e=>e.id===settings.last));
    render('cover');
  }
  function read(i) {
    if (i<0 || i>=book.entries.length) return;
    const flip=screen==='read'&&position!==i&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    const old=flip?dialog.querySelector('.bk-scroll'):null;
    const direction=i>position?'forward':'backward';
    const offset=old?.scrollTop;
    position=i;
    settings.last=book.entries[i].id;
    save();
    render('read');
    if(old) {
      const current=dialog.querySelector('.bk-scroll');
      old.inert=true;
      old.setAttribute('aria-hidden','true');
      old.classList.add('bk-leaf',direction);
      current.append(old);
      old.scrollTop=offset;
      old.onanimationend=e=>{if(e.target===old)old.remove();};
      setTimeout(()=>old.remove(),550);
    }
  }
  function back() {
    job=null;
    if (screen==='original'||screen==='contents' && origin==='read') render('read');
    else if (screen!=='cover') render('cover');
    else dialog.close();
  }
  launch.onclick=()=>{
    words=cookbookCopy[lang]||cookbookCopy.en;
    extra=editionCopy[lang]||editionCopy.en;
    let stored;
    try {stored=JSON.parse(localStorage.getItem(key));} catch {}
    settings={own:stored?.own!==false,imports:!!stored?.imports,catalog:!!stored?.catalog,
      theme:Number.isInteger(stored?.theme)&&bookThemes[stored.theme]?stored.theme:0,
      last:stored?.last,title:typeof stored?.title==='string'?stored.title.slice(0,60):''};
    settings.edition=bookEditions.includes(stored?.edition)?stored.edition:'all';
    settings.volumes={};
    for(const id of bookEditions) {
      const value=stored?.volumes?.[id];
      const clean=editionDefaults();
      const savedTheme=value?.theme??(id==='all'?stored?.theme:null);
      const savedTitle=value?.title??(id==='all'?stored?.title:null);
      clean.theme=Number.isInteger(savedTheme)&&bookThemes[savedTheme]?savedTheme:[0,4,5,3,6,3][bookEditions.indexOf(id)];
      clean.title=typeof savedTitle==='string'?savedTitle.slice(0,60):'';
      clean.last=value?.last??(id==='all'?stored?.last:null);
      clean.portrait=!!value?.portrait;
      for(const field of ['to','from','message']) {
        if(typeof value?.[field]==='string') clean[field]=value[field].slice(0,field==='message'?400:60);
      }
      settings.volumes[id]=clean;
    }
    Object.assign(settings,settings.volumes[settings.edition]);
    origin='cover';
    refreshBook();
    dialog.showModal();
    history.pushState({cookbook:true,tab:'home'},'',location.href);
  };
  dialog.oncancel=e=>{e.preventDefault();back();};
  dialog.onclose=()=>{
    job=null;
    book=null;
    dialog.replaceChildren();
    if (history.state?.cookbook) history.back();
    launch.focus({preventScroll:true});
  };
  window.addEventListener('popstate',e=>{
    if (!dialog.open) return;
    e.stopImmediatePropagation();
    back();
    if (dialog.open) history.pushState({cookbook:true,tab:'home'},'',location.href);
  },true);
  dialog.onchange=e=>{
    if(e.target.id==='bk-file'&&e.target.files.length) changeOriginal(e.target);
    if(e.target.id==='bk-gift-file' && e.target.files.length) {
      const target=dialog.querySelector('#bk-portrait');
      const file=e.target.files[0];
      bookPhoto(file).then(data=>{if(target.isConnected) target.innerHTML=image({image:data});})
        .catch(()=>{target.textContent=extra[15];});
    }
  };
  dialog.onsubmit=e=>{
    e.preventDefault();
    const data=new FormData(e.target);
    if(e.target.id==='bk-gift') return updateGift(e.target,data);
    Object.assign(settings,{title:data.get('title').trim(),theme:Number(data.get('theme')),own:data.has('own'),imports:data.has('imports'),catalog:data.has('catalog')});
    save();
    refreshBook();
  };
  dialog.onclick=e=>{
    const button=e.target.closest('button[data-book]');
    if (!button) return;
    const act=button.dataset.book;
    if (act==='back') back();
    if (act==='read') hasGift()&&settings.last!==book.entries[position].id?render('gift'):read(position);
    if (act==='start') read(position);
    if (act==='edition') selectEdition(button.dataset.id);
    if (['shelf','personal','original'].includes(act)) render(act);
    if (act==='zoom') button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
    if (act==='remove' && window.confirm(extra[14])) changeOriginal(button,true);
    if (act==='contents') {origin=screen;render('contents');}
    if (act==='edit'||act==='pdf') render(act);
    if (act==='jump') read(Number(button.dataset.n));
    if (act==='prev'||act==='next') read(position+(act==='next'?1:-1));
    if (act==='a4'||act==='a5') exportPdf(act);
  };
  dialog.onkeydown=e=>{
    if (screen!=='read') return;
    if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
      e.preventDefault();
      read(position+(e.key==='ArrowRight'?1:-1));
    }
  };
  dialog.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null;};
  dialog.ontouchend=e=>{
    if (!touch || screen!=='read') return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    if (Math.abs(dx)>65 && Math.abs(e.changedTouches[0].clientY-touch.clientY)<Math.abs(dx)*.5) read(position+(dx<0?1:-1));
    touch=null;
  };
  async function exportPdf(format) {
    if (job) return;
    const token=job={}, owner=storeNs, status=dialog.querySelector('[role=status]');
    const includeGift=dialog.querySelector('#bk-with-gift')?.checked;
    const includeScans=dialog.querySelector('#bk-insert').checked;
    const active=()=>dialog.open && job===token && storeNs===owner;
    dialog.querySelectorAll('.bk-choices button,input').forEach(b=>b.disabled=true);
    try {
      const file=await cookbookPdf(book,settings,title(),words,format,coverPhoto(),active,
        text=>{if(active()) status.textContent=text;},{
          gift:includeGift?{to:settings.to,from:settings.from,message:settings.message,
            portrait:settings.portrait?await dbGet(portraitKey()):null}:null,
          original:includeScans?id=>dbGet(manuscriptKey(owner,id)):null,
          label:extra[10]
        });
      if (!active()) return;
      const link=document.createElement('a');
      link.download='Mealnest-'+format.toUpperCase()+'.pdf';
      link.href=URL.createObjectURL(file.blob);
      link.textContent=words[3]+' · '+format.toUpperCase();
      status.textContent=file.missing?words[19]+' ':'';
      status.append(link);
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),300000);
    } catch { if(active()) status.textContent=words[17]; }
    finally {
      if (active()) {
        job=null;
        dialog.querySelectorAll('.bk-choices button,input').forEach(b=>b.disabled=false);
      }
    }
  }
})();

// A small image-only PDF writer. JPEG data stays in Blobs, with byte offsets
// counted after encoding. Only one page at a time occupies a full-size canvas.
function boundBookPdf(images, width, height, format) {
  const size=format==='a4'?'595.28 841.89':'419.53 595.28';
  const parts=[],offsets=[0];
  let length=0;
  function append(value) {
    const bytes=typeof value==='string'?new TextEncoder().encode(value):value;
    parts.push(bytes);
    length+=bytes.size??bytes.byteLength;
  }
  function object(id,body,stream) {
    offsets[id]=length;
    append(`${id} 0 obj\n<< ${body} ${stream?'/Length '+stream.size:''} >>\n`);
    if(stream) {append('stream\n');append(stream);append('\nendstream\n');}
    append('endobj\n');
  }
  append('%PDF-1.4\n%âãÏÓ\n');
  object(1,'/Type /Catalog /Pages 2 0 R');
  object(2,`/Type /Pages /Count ${images.length} /Kids [${images.map((_,i)=>(3+3*i)+' 0 R').join(' ')}]`);
  images.forEach((image,i)=>{
    const id=3+3*i;
    object(id,`/Type /Page /Parent 2 0 R /MediaBox [0 0 ${size}] /Resources << /XObject << /Im ${id+1} 0 R >> >> /Contents ${id+2} 0 R`);
    object(id+1,`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,image);
    const [w,h]=size.split(' ');
    object(id+2,'',new Blob([`q ${w} 0 0 ${h} 0 0 cm /Im Do Q`]));
  });
  const start=length;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f\r\n`);
  for(const offset of offsets.slice(1)) append(String(offset).padStart(10,'0')+' 00000 n\r\n');
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts,{type:'application/pdf'});
}

async function cookbookPdf(book,settings,title,words,format,hero,active,report,extras={}) {
  const canvas=document.createElement('canvas');
  const scale=format==='a4'?3:2;
  canvas.width=600*scale;
  canvas.height=848*scale;
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.scale(scale,scale);
  const paper='#fcf6e8', green='#163728', ochre='#9c7435';
  const [cloth,ink,gold]=bookThemes[settings.theme];
  const serif='"Source Serif 4 Variable", Georgia, serif';
  const body='"DM Sans Variable", sans-serif';
  await Promise.all([serif,body].map(font=>document.fonts.load('600 20px '+font,title).catch(()=>{})));
  const pages=[];
  let missing=false;
  function check() {if(!active()) throw Error('cancelled');}
  async function finish() {
    check();
    const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.91));
    if(!jpeg || jpeg.type!=='image/jpeg') throw Error('image encoding failed');
    pages.push(jpeg);
  }
  function paint(color) {
    ctx.fillStyle=color;
    ctx.fillRect(0,0,600,848);
  }
  function text(value,x,y,font,color=green,align='left') {
    ctx.font=font;
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.fillText(value,x,y);
  }
  function rule(y) {
    ctx.fillStyle=ochre;
    ctx.fillRect(48,y,504,1);
  }
  function lines(value,font,width) {
    ctx.font=font;
    const out=[];
    for (const paragraph of value.split('\n')) {
      let line='';
      for(const token of paragraph.trim().split(/\s+/)) {
        const joined=line?line+' '+token:token;
        if(ctx.measureText(joined).width<=width) {line=joined;continue;}
        if(line) out.push(line);
        line='';
        for(const letter of token) {
          if(ctx.measureText(line+letter).width>width) {out.push(line);line='';}
          line+=letter;
        }
      }
      out.push(line);
    }
    return out;
  }
  async function photo(entry,x,y,w,h,arch=false) {
    if(!entry?.local) return false;
    const img=new Image();
    img.src=entry.image;
    try {await img.decode();} catch { missing=true;return false; }
    check();
    const factor=(arch?Math.max:Math.min)(w/img.naturalWidth,h/img.naturalHeight);
    const iw=img.naturalWidth*factor,ih=img.naturalHeight*factor;
    ctx.save();
    if(arch) {
      ctx.beginPath();
      ctx.arc(x+w/2,y+w/2,w/2,Math.PI,2*Math.PI);
      ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();
      ctx.clip();
    }
    ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
    ctx.restore();
    return true;
  }
  // Paginate the contents first so the printed page references are exact.
  const toc=[[]],refs=new Map();
  let y=134;
  function contentsLine(value,entry) {
    const font=entry?'500 17px '+body:'italic 650 23px '+serif;
    const wrapped=lines(value,font,entry?434:490);
    if(!entry) y+=12;
    if(y+Math.min(600,wrapped.length*24)+(entry?0:30)>786) {toc.push([]);y=134;}
    for(const [index,line] of wrapped.entries()) {
      if(y>780) {toc.push([]);y=134;}
      toc.at(-1).push({line,y,font,entry:index===0?entry:null});
      y+=entry?24:30;
    }
  }
  for(const [category,group] of book.chapters) {
    contentsLine(category);
    for(const entry of group) contentsLine(entry.name,entry);
  }
  paint(cloth);
  let fontSize=46;
  while(fontSize>24 && lines(title,'600 '+fontSize+'px '+serif,492).length>4) fontSize-=2;
  const heading='600 '+fontSize+'px '+serif;
  const names=lines(title,heading,492);
  const front=hero?.local?hero:book.entries.find(e=>e.local);
  const center=front?164:392;
  const sprig=new Image();
  sprig.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(bookSprig
    .replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="360" height="150" ')
    .replace('currentColor',gold));
  await sprig.decode();
  ctx.drawImage(sprig,230,center-75-names.length*21,140,58);
  names.forEach((line,i)=>text(line,300,center+44+i*52-names.length*26,heading,ink,'center'));
  if(front) {
    const top=Math.max(284,center+names.length*26+60);
    // Keep credited catalog photos uncropped, with a reference to their full credit.
    if(front.credit) {
      if(await photo(front,62,top,476,712-top)) {
        text(words[15]+'  ·  '+front.name.slice(0,40),300,735,'500 14px '+body,gold,'center');
      }
    } else await photo(front,108,top,384,Math.min(435,744-top),true);
  }
  text('M e a l n e s t',300,786,'600 23px '+serif,gold,'center');
  await finish();
  const number=n=>text(String(n),300,813,'500 16px '+body,green,'center');
  if(extras.gift) {
    const {to,from,message,portrait}=extras.gift;
    paint(paper);
    number(2);
    const textHeight=(to?lines(to,'600 32px '+serif,478).length*37+20:0)
      +(message?lines(message,'italic 500 21px '+serif,478).length*29+20:0)
      +(from?lines(from,'600 18px '+serif,478).length*25+20:0)+(portrait?250:0);
    let cursor=Math.max(155,Math.round((848-textHeight)/2)+55);
    ctx.drawImage(sprig,230,cursor-108,140,58);
    async function giftBlock(value,font,lineHeight) {
      if(!value) return;
      for(const line of lines(value,font,478)) {
        if(cursor>762) {
          await finish();
          paint(paper);
          number(pages.length+1);
          cursor=90;
        }
        text(line,300,cursor,font,green,'center');
        cursor+=lineHeight;
      }
      cursor+=20;
    }
    await giftBlock(to,'600 32px '+serif,37);
    if(portrait && await photo({local:true,image:portrait},70,cursor-10,460,220)) cursor+=250;
    await giftBlock(message,'italic 500 21px '+serif,29);
    await giftBlock(from,'600 18px '+serif,25);
    await finish();
  }
  const startsAt=pages.length;
  const coverReference=front?.credit ? front : null;
  for(const [i,e] of book.entries.entries()) {
    check();
    report((i+1)+' / '+book.entries.length);
    refs.set(e,pages.length+toc.length+1);
    function newPage() {
      paint(paper);
      number(pages.length+toc.length+1);
      rule(52);
      y=83;
    }
    newPage();
    async function paragraph(value,font,step,gap,centered=false,keep=0) {
      const wrapped=lines(value,font,500);
      if(y+keep>779 && y>85) {await finish();newPage();}
      for(const line of wrapped) {
        if(y>779) {await finish();newPage();}
        text(line,centered?300:50,y,font,green,centered?'center':'left');
        y+=step;
      }
      y+=gap;
    }
    await paragraph(e.category.toUpperCase(),'650 14px '+body,20,19,true);
    await paragraph(e.name,'640 34px '+serif,38,0,true);
    await paragraph(e.meta,'600 16px '+body,21,10,true);
    const blocks=[];
    for(const [heading,items,ordered] of [[t('Suroviny','Ingredients'),e.ingredients,false],[t('Postup','Steps'),e.steps,true]]) {
      if(!items.length) continue;
      blocks.push([heading,'italic 650 25px '+serif,32,0,false,60]);
      for(const [n,line] of items.entries()) blocks.push([(ordered?(n+1)+'.  ':'•  ')+line,'500 17px '+serif,22,n===items.length-1?15:3]);
    }
    if(e.allergens) blocks.push(['⚠ '+e.allergens,'600 16px '+body,21,12]);
    if(e.note) blocks.push([e.note,'italic 500 18px '+serif,24,12]);
    const sources=[...new Set([e.source,e.link,e.credit].filter(Boolean))];
    if(e===coverReference) sources.unshift(words[10]+' · '+words[15]);
    for(const src of sources) blocks.push([src,'500 13px '+body,17,4]);
    if(e.local) {
      // If just the credits would spill onto a new sheet, shorten the photo
      // while keeping the original aspect ratio and full text size.
      const content=blocks.reduce((h,[value,font,step,gap])=>h+lines(value,font,500).length*step+gap,0);
      const available=779-y-content-30;
      const height=available>=100?Math.min(186,available):186;
      if(y+height+30>779) {await finish();newPage();}
      if(await photo(e,50,y-10,500,height)) y+=height+30;
    }
    for(const block of blocks) await paragraph(...block);
    await finish();
    if(extras.original) {
      check();
      const original=await extras.original(e.id);
      if(original) {
        newPage();
        text(extras.label,300,88,'italic 600 21px '+serif,green,'center');
        if(await photo({local:true,image:original},40,110,520,662)) await finish();
      }
    }
  }
  const end=pages.length;
  for(const [i,page] of toc.entries()) {
    paint(paper);
    number(startsAt+i+1);
    text(words[4],48,70,'600 37px '+serif);
    rule(92);
    for(const row of page) {
      text(row.line,50,row.y,row.font);
      if(row.entry) text(String(refs.get(row.entry)),548,row.y,row.font,green,'right');
    }
    await finish();
  }
  check();
  const ordered=[...pages.slice(0,startsAt),...pages.slice(end),...pages.slice(startsAt,end)];
  const blob=boundBookPdf(ordered,canvas.width,canvas.height,format);
  canvas.width=canvas.height=1;
  return {blob,missing};
}
