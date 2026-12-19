const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function cookbook() {
  const c = vm.createContext({
    document:{getElementById:()=>null}, URL, Blob, TextEncoder,
    lang:'sk', usesRecipeCatalog:()=>false, catLabel:s=>s, recipeLocaleReady:()=>true,
    catalogPhoto:()=>null, recipeServingCount:()=>4, portionLabel:()=>'porcie', t:s=>s
  });
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../js/cookbook.js'),'utf8'),c);
  return c;
}
const own={id:12345, name:'Môj chlieb',category:'Pečivo',ingredients:['1 kg múky'],steps:['Peč.'],notes:'Rodinná poznámka'};

test('cookbook refreshes from the current collection without mutating recipes or including optional sources by default',()=>{
  const c=cookbook();
  const rows=[own,{...own,id:7,name:'Catalog'},{...own,id:999,source:'https://example.com/recipe'}];
  const snapshot=structuredClone(rows);
  const first=c.collectBook(rows,{own:true});
  assert.equal(first.entries.length,1);
  assert.equal(first.entries[0].note,own.notes);
  assert.equal(first.entries[0].ingredients[0],'1 kg múky');
  assert.equal(c.collectBook(rows,{own:true,imports:true,catalog:true}).entries.length,3);
  assert.deepEqual(rows,snapshot);
  rows[0]={...own,name:'Updated',category:'New'};
  assert.equal(c.collectBook(rows,{own:true}).chapters.get('New')[0].name,'Updated');
  assert.equal(c.collectBook(rows.slice(1),{own:true}).entries.length,0);
});

test('book distinguishes local photos, external references and catalog attribution',()=>{
  const c=cookbook();
  for(const image of ['javascript:evil()','data:text/html,test','https://user:pass@example.org/']) {
    assert.equal(c.bookEntry({...own,image}).image,'');
  }
  const link='https://example.org/recipe';
  const imported=c.bookEntry({...own,image:'https://example.org/photo.jpg',source:link});
  assert.equal(imported.local,false);
  assert.equal(imported.link,link);
  c.catalogPhoto=()=>({url:'images/recipes/6.webp',author:'Example',source:link,license:'CC BY 2.0'});
  c.renderRecipeImageCredit=()=>'photo attribution';
  assert.match(c.bookEntry(own).credit,/Example · CC BY 2.0/);
  const uploaded=c.bookEntry({...own,imageData:'data:image/jpeg;base64,abc'});
  assert.equal(uploaded.local,true);
  assert.equal(uploaded.credit,'');
});

test('all seven languages have complete cookbook labels and catalog entries use localized fields',()=>{
  const c=cookbook();
  for (const code of ['sk','en','fr','pl','cs','de','es']) {
    const words=vm.runInContext('cookbookCopy.'+code,c);
    assert.equal(words.length,20);
    assert.ok(words.every(v=>v.trim().length));
  }
  c.usesRecipeCatalog=()=>true;
  c.localizedRecipeField=(r,key)=>key==='steps'?['Cuire.']:r[key];
  assert.equal(c.bookEntry(own).steps[0],'Cuire.');
});

test('PDF offsets remain valid with binary JPEG data, multiple pages and both paper sizes',async()=>{
  const c=cookbook();
  for (const format of ['a4','a5']) {
    const photo=new Blob([new Uint8Array([255,216,1,2,255,217])]);
    const file=c.boundBookPdf([photo,photo],1200,1696,format);
    const raw=Buffer.from(await file.arrayBuffer()).toString('latin1');
    assert.match(raw,/\/Count 2 /);
    assert.ok(raw.includes(format==='a4'?'595.28 841.89':'419.53 595.28'));
    const offset=Number(raw.match(/startxref\n(\d+)/)[1]);
    assert.equal(raw.slice(offset,offset+4),'xref');
    const entries=[...raw.slice(offset).matchAll(/(\d{10}) 00000 n/g)];
    assert.equal(entries.length,8);
    entries.forEach((m,i)=>assert.ok(raw.slice(Number(m[1])).startsWith((i+1)+' 0 obj')));
  }
});

test('editions respect source choices, exact categories, known durations and multilingual holiday tags',()=>{
  const c=cookbook();
  c.canonicalRecipeCategory=value=>value;
  c.normalizeRecipeCategory=value=>String(value||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const dinner={...own,time:30,category:'Hlavné jedlá'};
  assert.equal(c.matchesEdition(dinner,'quick'),true);
  for(const time of [0,null,'',31,-1]) assert.equal(c.matchesEdition({...dinner,time},'quick'),false);
  assert.equal(c.matchesEdition({...own,category:'Dezerty'},'sweet'),true);
  assert.equal(c.matchesEdition({...own,category:'Detské'},'kids'),true);
  assert.equal(c.matchesEdition({...own,favorite:true},'favorites'),true);
  for(const tag of ['Vianoce','Vánoční','Christmas','Noël','Weihnachten','Boże Narodzenie','Navidad']) {
    assert.equal(c.matchesEdition({...own,tags:[tag]},'christmas'),true,tag);
  }
  assert.equal(c.matchesEdition({...own,tags:['zima']},'christmas'),false);
  const items=[dinner,{...dinner,id:7},{...dinner,id:1001,source:'https://example.com/'}];
  assert.equal(c.collectBook(items,{own:true,edition:'quick'}).entries.length,1);
  assert.equal(c.collectBook(items,{own:true,catalog:true,imports:true,edition:'quick'}).entries.length,3);
  assert.equal(c.collectBook(items,{own:true,edition:'favorites'}).entries.length,0);
});

test('photo storage separates users, recipes and gift editions and every language covers their controls',()=>{
  const c=cookbook();
  const keys=['user_a','user_b'].flatMap(ns=>[1,2,'gift-all','gift-quick'].map(id=>c.manuscriptKey(ns,id)));
  assert.equal(new Set(keys).size,keys.length);
  for (const code of ['sk','en','fr','pl','cs','de','es']) {
    const words=vm.runInContext('editionCopy.'+code,c);
    assert.equal(words.length,20);
    assert.ok(words.every(v=>v.trim().length));
  }
});
