// Device preference. Only format display text, never the editable recipe or sync payload.
const measureLabels = {
  sk: ['Jazyk a miery', 'Miery v receptoch', 'Pôvodné', 'Metrické', 'Americké', 'Prepočty sú zaokrúhlené. Pôvodný recept zostane nezmenený.'],
  en: ['Language and units', 'Recipe units', 'Original', 'Metric', 'US', 'Conversions are rounded. The original recipe stays unchanged.'],
  fr: ['Langue et unités', 'Unités des recettes', 'D’origine', 'Métriques', 'États-Unis', 'Les conversions sont arrondies. La recette d’origine reste intacte.'],
  cs: ['Jazyk a míry', 'Míry v receptech', 'Původní', 'Metrické', 'Americké', 'Převody jsou zaokrouhlené. Původní recept zůstane beze změny.'],
  pl: ['Język i miary', 'Miary w przepisach', 'Oryginalne', 'Metryczne', 'USA', 'Przeliczone wartości są zaokrąglone. Oryginalny przepis się nie zmieni.'],
  de: ['Sprache und Einheiten', 'Maßeinheiten in Rezepten', 'Original', 'Metrisch', 'US-Maße', 'Die Werte werden gerundet. Das Originalrezept bleibt unverändert.'],
  es: ['Idioma y medidas', 'Medidas de las recetas', 'Originales', 'Métricas', 'De EE. UU.', 'Las conversiones se redondean. La receta original no cambia.']
};
const recipeSystems = ['original', 'metric', 'us'];

function measureCopy() {
  return measureLabels[lang] || measureLabels.en;
}

function measurePicker() {
  const [, title, original, metric, us, help] = measureCopy();
  const options = [[original, '↺'], [metric, 'g · ml · °C'], [us, 'oz · cup · °F']];
  const current = recipeSystems.includes(appSettings.recipeUnits) ? appSettings.recipeUnits : 'original';
  return `<div class="measure-picker">
    <strong>${title}</strong>
    <div role="group" aria-label="${title}">${recipeSystems.map((key,i) =>
      `<button type="button" data-measure="${key}" aria-pressed="${current === key}" onclick="chooseRecipeUnits(this)">
        ${options[i][0]}<small aria-hidden="true">${options[i][1]}</small>
      </button>`).join('')}</div>
    <p>${help}</p>
  </div>`;
}

function chooseRecipeUnits(button) {
  const system = button.dataset.measure;
  if (!recipeSystems.includes(system)) return;
  appSettings.recipeUnits = system;
  saveSettings();
  for (const option of button.parentElement.querySelectorAll('[data-measure]')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  if (document.body.dataset.tab === 'shopping') renderShoppingList();
}

// Mass and volume are deliberately separate. A US customary cup is 8 US fluid ounces.
const US_OZ = 28.349523125;
const US_CUP = 236.5882365;
const recipeMeasures = [
  ['mass', 1, 'g|grams?|grammes?|gramos?|gramm'],
  ['mass', 1000, 'kg|kilograms?|kilogrammes?|kilogramos?|kilogramm'],
  ['volume', 1, 'ml|millilit(?:er|re)s?|mililitros?'],
  ['volume', 10, 'cl'],
  ['volume', 100, 'dl'],
  ['volume', 1000, 'l|lit(?:er|re)s?|litros?'],
  ['length', 1, 'cm'],
  ['celsius', 1, '°\\s*c|℃'],
  ['usMass', US_OZ, 'oz|ounces?|onzas?|Unzen?'],
  ['usMass', US_OZ * 16, 'lbs?|pounds?|libras?'],
  ['usVolume', US_CUP / 8, 'fl\\.?\\s*oz|fluid ounces?'],
  ['usVolume', US_CUP, '(?:US\\s+)?cups?'],
  ['usVolume', US_CUP * 2, '(?:US\\s+)pints?'],
  ['usVolume', US_CUP * 4, '(?:US\\s+)quarts?'],
  ['usLength', 2.54, 'inch(?:es)?|pulgadas?|Zoll|pouces?'],
  ['fahrenheit', 1, '°\\s*f|℉'],
  ['spoon', US_CUP / 16, 'tbsp|tablespoons?|PL|lyžic[ae]|lyžíc|lžíce|lžic|EL|łyżk[ai]|łyżek|cuillères? à soupe|cucharadas?'],
  ['spoon', US_CUP / 48, 'tsp|teaspoons?|ČL|lyžičk[ay]|lyžičiek|lžičk[ay]|lžiček|TL|łyżeczk[ai]|łyżeczek|cuillères? à café|cucharaditas?']
];
// Capture an entire quantity (including ranges) or leave it alone. Do not convert
// the last digit of a fraction, grouped number or a different unit such as "lime".
const measureAmount = /[+−-]?(?:(?:\d+\s+)?\d+\s*[\/⁄]\s*\d+|(?:\d+\s*)?[½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\d+(?:[.,]\d+)?|[.,]\d+)/.source;
const measurePattern = new RegExp(
  '(?<![\\p{L}\\p{N}.,/⁄+−-])(' + measureAmount + ')(?:\\s*(?:[-–—]|až|to|bis|à|a|do)\\s*(' +
  measureAmount + '))?\\s*(' + recipeMeasures.map(row => '(' + row[2] + ')').join('|') + ')(?![\\p{L}\\p{N}])', 'giu');

function recipeMeasureValue(token, calculated) {
  const unsigned = token.replace(/^[+−-]/,'').replace(/^[.,]/,'0.');
  // A thousands separator and a decimal point can look identical in imports.
  if (!calculated && /^[1-9]\d{0,2}[.,]\d{3}$/.test(unsigned)) return NaN;
  const amount = readIngredientAmount(unsigned);
  return amount?.length === unsigned.length ? amount.value * (/^[−-]/.test(token) ? -1 : 1) : NaN;
}

function displayRecipeMeasures(text, system = appSettings.recipeUnits, language = lang, calculated = false) {
  if ((system !== 'us' && system !== 'metric') || typeof text !== 'string') return text;
  const us = system === 'us';
  // Keep a source's own paired equivalents together (e.g. 1 cup (240 ml)).
  const pairs = new Set();
  if (text.includes('(')) {
    let previous;
    for (const match of text.matchAll(measurePattern)) {
      if (previous && /^\s*\(\s*$/.test(text.slice(previous.index + previous[0].length, match.index)) &&
          /^\s*\)/.test(text.slice(match.index + match[0].length))) {
        pairs.add(previous.index);
        pairs.add(match.index);
      }
      previous = match;
    }
  }
  return text.replace(measurePattern, (raw, a, b, unit, ...groups) => {
    const offset = groups[recipeMeasures.length];
    if (pairs.has(offset) || /\d[ \u00a0\u202f]+$/.test(text.slice(0,offset))) return raw;
    const [kind, factor] = recipeMeasures[groups.findIndex(Boolean)];
    const values = (b ? [a,b] : [a]).map(token=>recipeMeasureValue(token,calculated && offset===0));
    if (!values.every(Number.isFinite)) return raw;
    const size = Math.max(...values) * factor;
    function out(symbol, transform) {
      const converted = values.map(transform);
      const formatted = converted.map(value => {
        const digits = symbol.startsWith('°') ? 0 : Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2;
        return value.toLocaleString(language, {useGrouping:false, maximumFractionDigits:digits});
      });
      if (converted.some((v,i) => v && /^-?0$/.test(formatted[i])) ||
          (b && values[0] !== values[1] && formatted[0] === formatted[1])) return raw;
      return formatted.join('–') + ' ' + symbol;
    }
    const scale = (symbol, divisor = 1) => out(symbol, value => value * factor / divisor);
    if (us && kind === 'celsius') return out('°F', value => value * 9 / 5 + 32);
    if (!us && kind === 'fahrenheit') return out('°C', value => (value - 32) * 5 / 9);
    if (values.some(value => value < 0)) return raw;
    if (us) {
      if (kind === 'mass') return size >= US_OZ * 16 ? scale('lb', US_OZ * 16) : scale('oz', US_OZ);
      if (kind === 'length') return scale(size > 2.54 ? 'inches' : 'inch', 2.54);
      if (kind === 'spoon') {
        if (/^(?:tbsp|tsp|tablespoons?|teaspoons?)$/i.test(unit)) return raw;
        return scale(factor === US_CUP / 16 ? 'tbsp' : 'tsp', factor);
      }
      if (kind === 'volume') {
        if (size < 10) return scale('tsp', US_CUP / 48);
        if (size < 60) return scale('tbsp', US_CUP / 16);
        return scale(size > US_CUP ? 'cups' : 'cup', US_CUP);
      }
    } else {
      if (kind === 'usMass') return size >= 1000 ? scale('kg', 1000) : scale('g');
      if (kind === 'usLength') return scale('cm');
      if (kind === 'usVolume' || kind === 'spoon') return size >= 1000 ? scale('l', 1000) : scale('ml');
    }
    return raw;
  });
}
