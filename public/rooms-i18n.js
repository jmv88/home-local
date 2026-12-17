// Common room and radiator names in German, English and Romanian. A name like "Sufragerie" or "tado Birou" is shown
// in the reader's language ("Wohnzimmer", "tado Arbeitszimmer"); names the user made up stay exactly as written.
// Used by the browser (window.roomTr) and by the server (require) for notifications.
(function (g) {
  'use strict';
  // [de, en, ro, ...other spellings that mean the same]
  const GROUPS = [
    ['Heizkörper Wand', 'Radiator (wall)', 'Calorifer perete'],
    ['Heizkörper Fenster', 'Radiator (window)', 'Calorifer geam'],
    ['Kinderzimmer', 'Kids\' room', 'Camera copilului', 'Camera copiilor', 'Children\'s room', 'Kids room'],
    ['Gästezimmer', 'Guest room', 'Camera de oaspeti', 'Camera de oaspeți', 'Gaestezimmer'],
    ['Gäste-WC', 'Guest toilet', 'Toaleta', 'Toaletă', 'Gaeste-WC'],
    ['Esszimmer', 'Dining room', 'Camera de mancat', 'Camera de mâncat'],
    ['Wohnzimmer Fenster', 'Living room (window)', 'Sufragerie geam'],   // the demo house's second radiator
    ['Wohnzimmer', 'Living room', 'Sufragerie', 'Living', 'Camera de zi', 'Lounge'],
    ['Schlafzimmer', 'Bedroom', 'Dormitor'],
    ['Arbeitszimmer', 'Office', 'Birou', 'Büro', 'Buero', 'Study', 'Home office'],
    ['Badezimmer', 'Bathroom', 'Baie', 'Bad'],
    ['Küche', 'Kitchen', 'Bucatarie', 'Bucătărie', 'Kueche'],
    ['Flur', 'Hallway', 'Hol', 'Diele', 'Hall', 'Corridor'],
    ['Keller', 'Basement', 'Subsol', 'Pivnita', 'Pivniță'],
    ['Dachboden', 'Attic', 'Mansarda', 'Mansardă'],
    ['Heizkörper', 'Radiator', 'Calorifer'],
    ['Hof', 'Yard', 'Curte', 'Garten', 'Garden', 'Gradina', 'Grădină'],
  ];
  const IDX = { de: 0, en: 1, ro: 2 };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // every spelling, longest first, so "Heizkörper Wand" wins over "Heizkörper"
  const all = [];
  GROUPS.forEach((gr, i) => gr.forEach(w => all.push([w, i])));
  all.sort((a, b) => b[0].length - a[0].length);
  const map = new Map(all.map(([w, i]) => [w.toLowerCase(), i]));
  // word boundaries that also work for ä/ö/ü/ă/ț...
  const re = new RegExp('(^|[^\\p{L}])(' + all.map(([w]) => esc(w)).join('|') + ')(?=$|[^\\p{L}])', 'giu');
  function roomTr(name, lang) {
    if (typeof name !== 'string' || !name || !(lang in IDX)) return name;
    return name.replace(re, (m, pre, word) => { const i = map.get(word.toLowerCase()); return i == null ? m : pre + GROUPS[i][IDX[lang]]; });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { roomTr, GROUPS };
  else g.roomTr = roomTr;
})(typeof window !== 'undefined' ? window : this);
