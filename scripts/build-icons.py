"""Optional local icon asset regeneration. Requires fonttools and brotli."""
from fontTools.ttLib import TTFont
from fontTools import subset
import json, pathlib, shutil, sys

# From repository root, pass the extracted lucide-static@1.94.0 folder.
root = pathlib.Path(sys.argv[1])
assert json.loads((root / 'package.json').read_text())['version'] == '1.94.0'
code = json.loads((root / 'font/codepoints.json').read_text())
names = """
✅circle-check ❌circle-x 🛒shopping-cart 🍽utensils 🗑trash-2 📌pin ✏pencil 🌐globe
📋clipboard-list ⏱timer 🔥flame ✨sparkles 📅calendar-days ✕x 🔄refresh-cw ⚙settings
👤user-round 📜history 💪biceps-flexed 👶baby 📖book-open 🍚wheat 🧈droplets
📝notebook-pen 🔗link 📵wifi-off ➕plus 🟢circle-check 🌙moon 💾save 🔴circle-alert
🌅sunrise ❄snowflake 💧droplet 🥕carrot 🟡circle ⭐star 🔍search 🌸flower-2 🌞sun
🎉party-popper 📥download ⚠triangle-alert 🍂leaf ✓check 📦package 🍳cooking-pot
✍pen-line ❤heart 🎤mic 🔔bell ☁cloud 🔒lock 🌤cloud-sun ☀sun 🥣soup 🌿leaf 🧹brush 🏷tag
📂folder-open ⚪users-round 📊chart-column ☑square-check ☐square 🥗salad 🍰cake-slice
🍎apple 🍪cookie 📱smartphone 🎨palette ❓circle-question-mark ✉mail 🎲dice-5 🌟sparkles
📆calendar-range 🌧cloud-rain 🌡thermometer 🤍heart 😕circle-question-mark 🧘armchair
☰menu 🍲soup 🍹martini ⚡zap 🥩beef 🥛milk 🥦carrot 🍞wheat 🥫package-open 🧂amphora
🥤cup-soda 🧴spray-can 🗓calendar 🚪log-out 🔑key-round 🕘clock 🧰briefcase-business
📍map-pin 🖼image 🛡shield-check 📄file-text 🏪store 🥘cooking-pot 🕐clock ⚑flag
⛅cloud-sun 🌫cloud-fog 🌦cloud-drizzle 🌨cloud-snow ⛈cloud-lightning 📓notebook
💬message-circle ⏳hourglass ✎pencil 🕒clock 📭inbox ⏰alarm-clock 👋hand 💡lightbulb
🔮calculator 🖨printer 📤upload ℹinfo ↩undo-2 ＋plus 👥users-round
"""
aliases = {i[0]: i[1:] for i in names.split()}

# Drop shaping tables: each UI symbol is a single glyph.
font = TTFont(root / 'font/lucide.ttf')
for tag in ('GSUB', 'GPOS', 'GDEF'):
    if tag in font:
        del font[tag]
mapping = {ord(k): font.getBestCmap()[code[v]] for k, v in aliases.items()}
sub = subset.Subsetter()
sub.populate(glyphs=set(mapping.values()))
sub.subset(font)
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
font['cmap'].tables = []
for fmt, enc in [(4, 1), (12, 10)]:
    table = CmapSubtable.newSubtable(fmt)
    table.platformID = 3
    table.platEncID = enc
    table.language = 0
    table.cmap = {k: v for k, v in mapping.items() if fmt == 12 or k < 65536}
    font['cmap'].tables.append(table)

# Honor explicit text/emoji selectors used by legacy UI strings.
variation = CmapSubtable.newSubtable(14)
variation.platformID, variation.platEncID, variation.language = (0, 5, 0)
variation.cmap = {}
variation.uvsDict = {selector: list(mapping.items()) for selector in (65038, 65039)}
font['cmap'].tables.append(variation)
font.flavor = 'woff2'
font.save('assets/mealnest-icons.woff2')
shutil.copy(root / 'LICENSE', 'assets/Lucide-LICENSE.txt')
print(len(mapping))
