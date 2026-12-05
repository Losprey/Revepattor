/* Inventory literal phrases and nonliteral calls before approving a locale. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const acorn = require('acorn');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const parts = [...read('build.sh').matchAll(/^\s*(js\/[^\s]+\.js|board\.js)\s*$/gm)].map(x => x[1]);
const {LANG, maps} = vm.runInNewContext(read('js/i18n.js') +
  '; ({LANG, maps:{cs:czechPhrases,fr:frenchPhrases,pl:polishPhrases,de:germanPhrases,es:spanishPhrases}})');
const target = process.argv[2] || 'cs';
if (!Object.hasOwn(LANG, target)) throw new Error('Unknown locale: ' + target);
const uncovered = new Map(), nonliteral = [], missingKeys = [];
const literal = n => !n ? undefined : n.type === 'Literal' && typeof n.value === 'string' ? n.value :
  n.type === 'TemplateLiteral' && n.expressions.length === 0 ? n.quasis[0].value.cooked : undefined;
function visit(node, file) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'CallExpression' && node.callee.type === 'Identifier' &&
      ['t', 'localizedPhrase'].includes(node.callee.name)) {
    const location = file + ':' + node.loc.start.line;
    const source = literal(node.arguments[0]), english = literal(node.arguments[1]);
    if (node.arguments.length === 2 && english !== undefined && english.trim()) {
      if (!maps[target]?.has(english)) {
        const row = uncovered.get(english) || {english, source, occurrences: []};
        row.occurrences.push(location);
        uncovered.set(english, row);
      }
    } else if (node.arguments.length === 1 && source !== undefined) {
      if (!Object.hasOwn(LANG[target], source)) missingKeys.push({location, key:source});
    } else {
      nonliteral.push({location, expression: node.arguments.map(n => n.type).join(', ')});
    }
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === 'loc') continue;
    if (Array.isArray(value)) value.forEach(child => visit(child, file));
    else if (value && typeof value === 'object' && value.type) visit(value, file);
  }
}
for (const file of parts) visit(acorn.parse(read(file), {ecmaVersion:'latest', locations:true}), file);
const shell = read('index.html');
for (const match of shell.matchAll(/\bdata-lang(?:-[\w-]+)?="([^"]+)"/g)) {
  if (!Object.hasOwn(LANG[target], match[1])) missingKeys.push({location:'index.html', key:match[1]});
}
const others = Object.keys(LANG.en).filter(key => !LANG[target][key]);
for (const key of others) missingKeys.push({location:'js/i18n.js',key});
const report = {target, files: parts.length, missingKeys, untranslated: [...uncovered.values()], nonliteral};
if (process.argv.includes('--report')) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`${target}: ${missingKeys.length} missing keyed labels, ${uncovered.size} untranslated literal phrases, ${nonliteral.length} calls requiring manual review`);
  if (missingKeys.length || uncovered.size) process.exitCode = 1;
}
