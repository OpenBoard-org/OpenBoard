/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Random generator widget for OpenBoard.
   One to eight columns, each showing one item; "Roll" picks a random item of
   that column, "Roll all columns" rolls them together. "Set up" lets the user
   type the items and change the number of columns and positions, "No
   repetition" draws without putting an item back until the column is
   exhausted.
   Columns and shown positions are stored as a widget preference
   (`random.state`).

   The drawing sits on the reference box 888 x 216; the SVG viewBox scales it,
   the set-up inputs are HTML inside a <foreignObject> and scale with it.
   The "menu" view offers our own small lessons (nonsense sentences and random
   numbers of one to six digits); the content libraries of the original are
   not shipped. */
(function(){
'use strict';

var NS = 'http://www.w3.org/2000/svg';

// ------------------------------------------------------------------ language
var I18N = {
  de: {zf_drehen: 'Drehen', zf_alle: 'Alle Spalten drehen', zf_einr: 'Einrichten',
       zf_menu: 'Menü', zf_keinew: 'Keine Wiederholung', zf_spalten: 'Spalten',
       zf_positionen: 'Einträge', zf_ok: 'OK', zf_abbr: 'Abbrechen',
       zf_neu: 'Neu erstellen'},
  en: {zf_drehen: 'Roll', zf_alle: 'Roll all columns', zf_einr: 'Set up',
       zf_menu: 'Menu', zf_keinew: 'No repetition', zf_spalten: 'Columns',
       zf_positionen: 'Items', zf_ok: 'OK', zf_abbr: 'Cancel',
       zf_neu: 'Create new'},
  fr: {zf_drehen: 'Tourner', zf_alle: 'Tourner toutes les colonnes',
       zf_einr: 'Configurer', zf_menu: 'Menu', zf_keinew: 'Sans répétition',
       zf_spalten: 'Colonnes', zf_positionen: 'Éléments', zf_ok: 'OK',
       zf_abbr: 'Annuler', zf_neu: 'Créer'},
  es: {zf_drehen: 'Girar', zf_alle: 'Girar todas las columnas',
       zf_einr: 'Configurar', zf_menu: 'Menú', zf_keinew: 'Sin repetición',
       zf_spalten: 'Columnas', zf_positionen: 'Elementos', zf_ok: 'OK',
       zf_abbr: 'Cancelar', zf_neu: 'Crear'},
  it: {zf_drehen: 'Gira', zf_alle: 'Gira tutte le colonne',
       zf_einr: 'Imposta', zf_menu: 'Menu', zf_keinew: 'Nessuna ripetizione',
       zf_spalten: 'Colonne', zf_positionen: 'Elementi', zf_ok: 'OK',
       zf_abbr: 'Annulla', zf_neu: 'Crea nuovo'}
};
var LANG = (function(){
  var l = '';
  try { l = (window.sankore && window.sankore.lang) || ''; } catch (e) {}
  if (!l) l = navigator.language || 'en';
  l = String(l).toLowerCase().split(/[-_]/)[0];
  return I18N[l] ? l : 'en';
})();
document.documentElement.lang = LANG;
var T = I18N[LANG];

// ------------------------------------------------------------------ geometry
var W = 888, H = 216, BORDER = 11;
var FIELD_TOP = 11, FIELD_H = 106, BAND_H = 49, FOOT_TOP = 167;
var MAX_COLS = 8, MAX_POS = 99, START_POS = 5;
var FOOT_COLOR = '#1A1A2E';
var COLOR = {area: '#C4601C', light: '#DD8A44', edge: '#8A3C0C',
             button: '#DC8B45', buttonEdge: '#9A4712', fieldEdge: '#C9BDB2'};
var FONT = 'Arial,Helvetica,sans-serif';
var MID_Y = FOOT_TOP + (H - FOOT_TOP) / 2;      // centre of the footer band

// ------------------------------------------------------------------ helpers
function n2(v){ return (Math.round(v * 100) / 100).toString(); }

function sv(tag, attrs, kids){
  var n = document.createElementNS(NS, tag), k, i, list;
  for (k in (attrs || {})) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
  if (kids != null) {
    list = Array.isArray(kids) ? kids : [kids];
    for (i = 0; i < list.length; i++) {
      if (list[i] == null) continue;
      n.appendChild(typeof list[i] === 'string'
        ? document.createTextNode(list[i]) : list[i]);
    }
  }
  return n;
}

function esc(s){
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}



// ------------------------------------------------------------------ lessons
// Our own small lessons: the content libraries of the original are not
// shipped. The number lessons are generated (a column from 1 up to 999999
// values is only computed while it is shown), the nonsense sentences have
// three columns per language: who, does what, where.
var SENTENCES = {
  de: [['Der Hund', 'Die Katze', 'Der Lehrer', 'Meine Oma', 'Der Elefant',
        'Das Baby', 'Der Frosch', 'Die Maus'],
       ['tanzt', 'kichert', 'fliegt', 'schimpft', 'schl\u00e4ft', 'singt',
        'h\u00fcpft', 'z\u00e4hlt'],
       ['im K\u00fchlschrank', 'auf dem Dach', 'unter dem Tisch',
        'in der Badewanne', 'im Klassenzimmer', 'auf dem Mond', 'im Garten',
        'in der Schultasche']],
  en: [['The dog', 'The cat', 'The teacher', 'My grandma', 'The elephant',
        'The baby', 'The frog', 'The mouse'],
       ['dances', 'giggles', 'flies', 'grumbles', 'sleeps', 'sings', 'hops',
        'counts'],
       ['in the fridge', 'on the roof', 'under the table', 'in the bathtub',
        'in the classroom', 'on the moon', 'in the garden',
        'in the school bag']],
  fr: [['Le chien', 'Le chat', 'Le ma\u00eetre', 'Ma grand-m\u00e8re',
        "L'\u00e9l\u00e9phant", 'Le b\u00e9b\u00e9', 'La grenouille',
        'La souris'],
       ['danse', 'rit', 'vole', 'r\u00e2le', 'dort', 'chante', 'saute',
        'compte'],
       ['dans le frigo', 'sur le toit', 'sous la table',
        'dans la baignoire', 'dans la classe', 'sur la lune',
        'dans le jardin', 'dans le cartable']],
  es: [['El perro', 'El gato', 'El maestro', 'Mi abuela', 'El elefante',
        'El beb\u00e9', 'La rana', 'El rat\u00f3n'],
       ['baila', 'se r\u00ede', 'vuela', 'refunfu\u00f1a', 'duerme', 'canta',
        'salta', 'cuenta'],
       ['en la nevera', 'en el tejado', 'debajo de la mesa', 'en la ba\u00f1era',
        'en el aula', 'en la luna', 'en el jard\u00edn', 'en la mochila']],
  it: [['Il cane', 'Il gatto', 'La maestra', 'Mia nonna',
        'L\u2019elefante', 'Il bambino', 'La rana', 'Il topo'],
       ['balla', 'ridacchia', 'vola', 'brontola', 'dorme', 'canta', 'salta',
        'conta'],
       ['nel frigorifero', 'sul tetto', 'sotto il tavolo',
        'nella vasca da bagno', 'nell\u2019aula', 'sulla luna', 'in giardino',
        'nello zaino']]
};

var LESSONS = (function(){
  var out = [], lvl = [
    [1, 9, {de: 'Zufallszahl einstellig', en: 'Random number, 1 digit',
            fr: 'Nombre al\u00e9atoire, 1 chiffre', es: 'N\u00famero aleatorio, 1 cifra',
            it: 'Numero casuale, 1 cifra'}],
    [10, 99, {de: 'Zufallszahl zweistellig', en: 'Random number, 2 digits',
              fr: 'Nombre al\u00e9atoire, 2 chiffres', es: 'N\u00famero aleatorio, 2 cifras',
              it: 'Numero casuale, 2 cifre'}],
    [100, 999, {de: 'Zufallszahl dreistellig', en: 'Random number, 3 digits',
                fr: 'Nombre al\u00e9atoire, 3 chiffres', es: 'N\u00famero aleatorio, 3 cifras',
                it: 'Numero casuale, 3 cifre'}],
    [1000, 9999, {de: 'Zufallszahl vierstellig', en: 'Random number, 4 digits',
                  fr: 'Nombre al\u00e9atoire, 4 chiffres', es: 'N\u00famero aleatorio, 4 cifras',
                  it: 'Numero casuale, 4 cifre'}],
    [10000, 99999, {de: 'Zufallszahl f\u00fcnfstellig', en: 'Random number, 5 digits',
                    fr: 'Nombre al\u00e9atoire, 5 chiffres', es: 'N\u00famero aleatorio, 5 cifras',
                    it: 'Numero casuale, 5 cifre'}],
    [100000, 999999, {de: 'Zufallszahl sechsstellig', en: 'Random number, 6 digits',
                      fr: 'Nombre al\u00e9atoire, 6 chiffres', es: 'N\u00famero aleatorio, 6 cifras',
                      it: 'Numero casuale, 6 cifre'}]
  ];
  // the sentences come first, so it is visible right away that the generator is
  // not only about numbers
  out.push({kind: 'text', sentences: true,
            name: {de: 'Quatschs\u00e4tze', en: 'Nonsense sentences',
                   fr: 'Phrases absurdes', es: 'Frases sin sentido',
                   it: 'Frasi assurde'}});
  lvl.forEach(function(x){
    out.push({kind: 'number', name: x[2], gen: {from: x[0], to: x[1]}});
  });
  return out;
})();

function lessonName(l){ return l.name[LANG] || l.name.en; }

// a column is either a list of texts or a generator {from, to}
function isGen(c){
  return c != null && Object.prototype.toString.call(c) !== '[object Array]';
}
function colLen(c){ return isGen(c) ? (c.to - c.from + 1) : (c ? c.length : 0); }

function lessonColumns(l){
  if (l.sentences) {
    var set = SENTENCES[LANG] || SENTENCES.en;
    return set.map(function(col){ return col.slice(); });
  }
  return [{from: l.gen.from, to: l.gen.to}];
}

function loadLesson(nr){
  var l = LESSONS[nr];
  if (!l) return;
  st.columns = lessonColumns(l);
  st.idx = st.columns.map(function(){ return 0; });
  st.used = [];
  st.page = 0;
  st.mode = 'normal';
  fixShape();
  save();
  render();
}


// ------------------------------------------------------------------ state
var PREF = 'random.state';
var svg = document.getElementById('zf');
var st = {columns: [['', '', '', '', '']], idx: [0], mode: 'normal',
          noRepeat: false, used: [], backup: null, rolls: {}, page: 0};

function posCount(){
  var n = 0, i;
  for (i = 0; i < st.columns.length; i++) n = Math.max(n, colLen(st.columns[i]));
  return n || START_POS;
}
function colCount(){ return Math.max(1, Math.min(MAX_COLS, st.columns.length)); }

function fixShape(){
  var k = colCount(), n = posCount(), i, j;
  while (st.columns.length < k) {
    var col = [];
    for (j = 0; j < n; j++) col.push('');
    st.columns.push(col);
  }
  for (i = 0; i < st.columns.length; i++) {
    if (isGen(st.columns[i])) continue;
    while (st.columns[i].length < n) st.columns[i].push('');
    if (st.columns[i].length > n) st.columns[i].length = n;
    if (typeof st.idx[i] !== 'number' || isNaN(st.idx[i])) st.idx[i] = 0;
    st.idx[i] = Math.max(0, Math.min(n - 1, Math.round(st.idx[i])));
  }
  st.idx.length = st.columns.length;
}

function save(){
  var s = JSON.stringify({columns: st.columns, idx: st.idx});
  try {
    if (window.sankore && window.sankore.setPreference) {
      window.sankore.setPreference(PREF, s);
    }
  } catch (e) {}
}

function apply(v){
  var o = null, i, j, n = 0;
  if (!v) return false;
  try { o = (typeof v === 'string') ? JSON.parse(v) : v; } catch (e) {}
  if (!o || Object.prototype.toString.call(o.columns) !== '[object Array]') return false;
  if (!o.columns.length) return false;
  var cols = [];
  for (i = 0; i < Math.min(MAX_COLS, o.columns.length); i++) {
    var src = o.columns[i], col = [];
    if (src && Object.prototype.toString.call(src) !== '[object Array]') {
      var gf = Math.round(Number(src.from)), gt = Math.round(Number(src.to));
      if (isFinite(gf) && isFinite(gt) && gt >= gf) {
        cols.push({from: gf, to: gt});
        n = Math.max(n, gt - gf + 1);
        continue;
      }
    }
    if (Object.prototype.toString.call(src) === '[object Array]') {
      for (j = 0; j < Math.min(MAX_POS, src.length); j++) {
        col.push(src[j] == null ? '' : String(src[j]));
      }
    }
    if (col.length > n) n = col.length;
    cols.push(col);
  }
  if (!cols.length || n < 1) return false;
  cols.forEach(function(c){ while (!isGen(c) && c.length < n) c.push(''); });
  st.columns = cols;
  st.idx = [];
  for (i = 0; i < cols.length; i++) {
    var x = (o.idx && o.idx[i] != null) ? Number(o.idx[i]) : 0;
    st.idx.push(isFinite(x) ? Math.max(0, Math.min(n - 1, Math.round(x))) : 0);
  }
  st.used = [];
  return true;
}

function load(){
  try {
    if (window.sankore && window.sankore.preference) {
      window.sankore.preference(PREF, '', function(v){
        apply(v); fixShape(); render();
      });
    } else if (window.sankore && window.sankore.async &&
               window.sankore.async.preference) {
      window.sankore.async.preference(PREF, '').then(function(v){
        apply(v); fixShape(); render();
      });
    }
  } catch (e) {}
}


// ------------------------------------------------------------------ drawing
function fieldSvg(x, width){
  return [
    sv('rect', {class: 'zf-field', x: n2(x), y: FIELD_TOP, width: n2(width),
      height: FIELD_H, rx: 2, fill: '#FFFFFF', stroke: COLOR.fieldEdge,
      'stroke-width': '1.4'}),
    sv('rect', {x: n2(x + 1.4), y: n2(FIELD_TOP + 1.4), width: n2(width - 2.8),
      height: n2(FIELD_H * 0.34), rx: 2, fill: '#000000', opacity: '0.035'})
  ];
}

function buildNormal(){
  var k = colCount(), width = (W - 2 * BORDER - (k - 1) * BORDER) / k;
  var out = [], clips = [], i, x, cx, g, btnTop, cy;
  cy = FIELD_TOP + FIELD_H / 2;
  // one clip window per column: the rolling values run through the field only
  for (i = 0; i < k; i++) {
    x = BORDER + i * (width + BORDER);
    clips.push(sv('clipPath', {id: 'zf_c' + i}, sv('rect', {x: n2(x),
      y: FIELD_TOP, width: n2(width), height: FIELD_H})));
  }
  out.push(sv('defs', null, clips));
  for (i = 0; i < k; i++) {
    x = BORDER + i * (width + BORDER);
    cx = x + width / 2;
    btnTop = FIELD_TOP + FIELD_H + (BAND_H - 26) / 2;
    g = sv('g', {'data-zf-col': i});
    fieldSvg(x, width).forEach(function(n){ g.appendChild(n); });
    g.appendChild(sv('text', {class: 'zf-word', x: n2(cx),
      y: n2(cy), 'text-anchor': 'middle',
      'dominant-baseline': 'middle', 'font-family': FONT, fill: '#1B1B1B',
      'font-size': n2(FIELD_H * 0.62)}, textOf(i, st.idx[i])));
    // rolling window: two texts that travel upwards through the field
    g.appendChild(sv('g', {class: 'zf-rollwin', 'clip-path': 'url(#zf_c' + i + ')',
      style: 'display:none'}, [
      sv('text', {class: 'zf-roll-a', x: n2(cx), y: n2(cy), 'text-anchor': 'middle',
        'dominant-baseline': 'middle', 'font-family': FONT, fill: '#1B1B1B',
        'font-size': n2(FIELD_H * 0.62)}, ''),
      sv('text', {class: 'zf-roll-b', x: n2(cx), y: n2(cy + FIELD_H),
        'text-anchor': 'middle', 'dominant-baseline': 'middle',
        'font-family': FONT, fill: '#1B1B1B',
        'font-size': n2(FIELD_H * 0.62)}, '')
    ]));
    g.appendChild(sv('g', {class: 'zf-roll', 'data-zf-roll': i, role: 'button'}, [
      sv('rect', {x: n2(cx - 48), y: n2(btnTop), width: 96, height: 26, rx: 4,
        fill: COLOR.button, stroke: COLOR.buttonEdge, 'stroke-width': '1'}),
      sv('text', {x: n2(cx), y: n2(btnTop + 14), 'text-anchor': 'middle',
        'dominant-baseline': 'middle', 'font-family': FONT, 'font-size': '13',
        fill: '#FFFFFF'}, T.zf_drehen)
    ]));
    out.push(g);
  }
  return out;
}

function buildSetup(){
  var k = colCount(), width = (W - 2 * BORDER - (k - 1) * BORDER) / k;
  var out = [], i, x, cx, ay, g, fo, host, inp;
  ay = FIELD_TOP + FIELD_H + (BAND_H - 24) / 2;
  for (i = 0; i < k; i++) {
    x = BORDER + i * (width + BORDER);
    cx = x + width / 2;
    g = sv('g', {'data-zf-col': i});
    fieldSvg(x, width).forEach(function(n){ g.appendChild(n); });
    // down arrow (previous position)
    g.appendChild(sv('g', {class: 'zf-arrow', 'data-zf-pos': i + ':-1',
      role: 'button'}, [
      sv('rect', {x: n2(cx - 26), y: n2(ay), width: 24, height: 24, rx: 3,
        fill: '#FFFFFF', 'fill-opacity': '0.16', stroke: '#FFFFFF',
        'stroke-opacity': '0.5'}),
      sv('path', {d: 'M' + n2(cx - 19) + ',' + n2(ay + 15) + ' l5,-7 l5,7 z',
        fill: '#FFFFFF'})
    ]));
    // up arrow (next position)
    g.appendChild(sv('g', {class: 'zf-arrow', 'data-zf-pos': i + ':1',
      role: 'button'}, [
      sv('rect', {x: n2(cx + 2), y: n2(ay), width: 24, height: 24, rx: 3,
        fill: '#FFFFFF', 'fill-opacity': '0.16', stroke: '#FFFFFF',
        'stroke-opacity': '0.5'}),
      sv('path', {d: 'M' + n2(cx + 9) + ',' + n2(ay + 9) + ' l5,7 l5,-7 z',
        fill: '#FFFFFF'})
    ]));
    g.appendChild(sv('text', {class: 'zf-poslbl', x: n2(cx - 34), y: n2(ay + 13),
      'text-anchor': 'end', 'font-family': FONT, 'font-size': '11',
      fill: '#FFFFFF', opacity: '0.9'}, (st.idx[i] + 1) + '/' + posCount()));
    out.push(g);

    // the item itself is typed into a field lying over the white box
    fo = sv('foreignObject', {class: 'zf-editfo', x: n2(x + 3),
      y: n2(FIELD_TOP + 3), width: n2(width - 6), height: n2(FIELD_H - 6)});
    host = document.createElement('div');
    host.className = 'zf-editbox';
    host.innerHTML = '<input class="zf-inp" data-zf-inp="' + i + '" value="' +
      esc(textOf(i, st.idx[i])) + '"' +
      (isGen(st.columns[i]) ? ' readonly' : '') + '>';
    fo.appendChild(host);
    out.push(fo);
  }
  return out;
}

// one paging bar at the left or right edge of the field area
function pageBar(dir){
  var g = sv('g', {class: 'zf-page', 'data-zf-page': dir, role: 'button'});
  g.appendChild(sv('rect', {x: dir < 0 ? 0 : W - 14, y: FIELD_TOP, width: 14,
    height: FIELD_H, fill: '#2E2A26', opacity: '0.75'}));
  g.appendChild(sv('path', {d: dir < 0
    ? 'M10,' + n2(FIELD_TOP + FIELD_H / 2) + ' l-5,6 l0,-12 z'
    : 'M' + (W - 10) + ',' + n2(FIELD_TOP + FIELD_H / 2) + ' l5,6 l0,-12 z',
    fill: '#FFFFFF'}));
  return g;
}

function buildMenu(){
  var out = [], perPage = 4, gap = 10, pages, page, n, i, x, cx, tile, l, color, sign;
  var b = (W - 2 * BORDER - (perPage - 1) * gap) / perPage;
  pages = Math.max(1, Math.ceil(LESSONS.length / perPage));
  page = Math.max(0, Math.min(pages - 1, st.page || 0));
  st.page = page;
  out.push(sv('rect', {x: BORDER, y: FIELD_TOP, width: W - 2 * BORDER,
    height: FIELD_H, rx: 2, fill: '#EFEDEA', stroke: COLOR.fieldEdge,
    'stroke-width': '1.4'}));
  for (n = 0; n < perPage; n++) {
    i = page * perPage + n;
    if (i >= LESSONS.length) break;
    l = LESSONS[i];
    x = BORDER + n * (b + gap);
    cx = x + b / 2;
    color = (l.kind === 'number') ? '#1A56A8' : '#C4601C';
    sign = (l.kind === 'number') ? '1 2 3' : 'abc';
    tile = sv('g', {class: 'zf-tile', 'data-zf-lesson': i, role: 'button'});
    tile.appendChild(sv('rect', {x: n2(x), y: n2(FIELD_TOP + 6), width: n2(b),
      height: n2(FIELD_H - 12), rx: 3, fill: '#FFFFFF', stroke: '#B9AFA4',
      'stroke-width': '1.2'}));
    tile.appendChild(sv('circle', {cx: n2(cx), cy: n2(FIELD_TOP + 34), r: 17,
      fill: color}));
    tile.appendChild(sv('text', {x: n2(cx), y: n2(FIELD_TOP + 38),
      'text-anchor': 'middle', 'font-family': FONT, 'font-size': '11',
      fill: '#FFFFFF'}, sign));
    tile.appendChild(sv('text', {class: 'zf-tilelabel', x: n2(cx),
      y: n2(FIELD_TOP + FIELD_H - 18), 'text-anchor': 'middle',
      'font-family': FONT, 'font-size': '13', fill: '#2E2A26'},
      lessonName(l)));
    out.push(tile);
  }
  if (page > 0) out.push(pageBar(-1));
  if (page < pages - 1) out.push(pageBar(1));
  return out;
}

// one button of the footer: box + optional icon + label
function footButton(cmd, x, width, label, icon, strong){
  var by = FOOT_TOP + 4, bh = H - FOOT_TOP - 8;
  var g = sv('g', {class: 'zf-btn', 'data-zf-cmd': cmd, role: 'button'});
  g.appendChild(sv('rect', {class: 'zf-box', x: n2(x), y: n2(by),
    width: n2(width), height: n2(bh), rx: n2(strong ? 4 : 5), fill: '#FFFFFF',
    'fill-opacity': strong ? '0.10' : '0'}));
  if (icon) g.appendChild(icon);
  g.appendChild(sv('text', {class: 'zf-label', x: n2(x + 8), y: n2(MID_Y),
    'text-anchor': 'start', 'dominant-baseline': 'middle',
    'font-family': FONT, 'font-size': '14', fill: '#EDEDF2'}, label));
  return g;
}

function gearIcon(){
  var r = 6.0, tooth = 2.4, count = 8, r0 = 2.4, step = 2 * Math.PI / count;
  var pts = [], i, j, a, w, d;
  var prof = [[-0.26, r], [-0.13, r + tooth], [0.13, r + tooth], [0.26, r]];
  for (i = 0; i < count; i++) {
    a = i * step;
    for (j = 0; j < prof.length; j++) {
      w = a + prof[j][0] * step;
      d = prof[j][1];
      pts.push(n2(d * Math.cos(w)) + ',' + n2(d * Math.sin(w)));
    }
  }
  return sv('g', {class: 'zf-ico', 'data-ico': 'right'}, [
    sv('path', {d: 'M' + pts.join(' L') + ' Z', fill: '#EDEDF2',
      stroke: '#EDEDF2', 'stroke-width': '1.1', 'stroke-linejoin': 'round'}),
    sv('circle', {cx: 0, cy: 0, r: r0, fill: FOOT_COLOR})
  ]);
}

function rollIcon(){
  return sv('g', {class: 'zf-ico'}, [
    sv('path', {d: 'M-6,0 a6,6 0 1 1 1.8,4.3', fill: 'none', stroke: '#EDEDF2',
      'stroke-width': '1.7', 'stroke-linecap': 'round'}),
    sv('path', {d: 'M-7.2,-4.6 l1.6,4.4 l4.4,-0.9', fill: 'none',
      stroke: '#EDEDF2', 'stroke-width': '1.7', 'stroke-linecap': 'round'})
  ]);
}

function buildFoot(){
  var out = [], i;
  // the dark band with rounded bottom corners
  out.push(sv('path', {class: 'zf-foot', d: 'M0,' + FOOT_TOP + ' H' + W + ' V' +
    (H - 6) + ' A6,6 0 0 1 ' + (W - 6) + ',' + H + ' H6 A6,6 0 0 1 0,' +
    (H - 6) + ' Z', fill: FOOT_COLOR}));

  if (st.mode === 'menu') {
    out.push(footButton('ok', 560, 72, T.zf_ok, null, true));
    out.push(footButton('neu', 640, 200, T.zf_neu, null, true));
    return out;
  }

  if (st.mode === 'setup') {
    out.push(sv('text', {x: 20, y: n2(MID_Y), 'dominant-baseline': 'middle',
      'font-family': FONT, 'font-size': '14', fill: '#EDEDF2'}, T.zf_spalten));
    out.push(footButton('col-', 104, 30, '\u2212', null, true));
    out.push(sv('text', {x: 150, y: n2(MID_Y), 'text-anchor': 'middle',
      'dominant-baseline': 'middle', 'font-family': FONT, 'font-size': '14',
      fill: '#EDEDF2'}, String(colCount())));
    out.push(footButton('col+', 172, 30, '+', null, true));
    out.push(sv('text', {x: 230, y: n2(MID_Y), 'dominant-baseline': 'middle',
      'font-family': FONT, 'font-size': '14', fill: '#EDEDF2'}, T.zf_positionen));
    out.push(footButton('pos-', 338, 30, '\u2212', null, true));
    out.push(sv('text', {x: 384, y: n2(MID_Y), 'text-anchor': 'middle',
      'dominant-baseline': 'middle', 'font-family': FONT, 'font-size': '14',
      fill: '#EDEDF2'}, String(posCount())));
    out.push(footButton('pos+', 406, 30, '+', null, true));
    out.push(footButton('ok', 600, 72, T.zf_ok, null, true));
    out.push(footButton('abbr', 682, 160, T.zf_abbr, null, true));
    return out;
  }

  // normal view
  out.push(footButton('alle', 14, 176, T.zf_alle, rollIcon()));
  out.push(footButton('einst', 198, 132, T.zf_einr, gearIcon()));
  out.push(footButton('menu', 338, 62, T.zf_menu));
  out.push(sv('path', {d: 'M412,' + (FOOT_TOP + 10) + ' v' + (H - FOOT_TOP - 20),
    stroke: '#EDEDF2', 'stroke-width': '1', opacity: '0.5'}));
  var tick = sv('g', {class: 'zf-btn', 'data-zf-cmd': 'wieder', role: 'button'}, [
    sv('rect', {class: 'zf-check', x: 424, y: n2(MID_Y - 6), width: 12, height: 12,
      rx: 2, fill: '#FFFFFF', stroke: '#9A9AA8', 'stroke-width': '1'}),
    sv('path', {class: 'zf-tick', d: 'M426.5,' + n2(MID_Y) + ' l3,3.5 l6,-7',
      fill: 'none', stroke: FOOT_COLOR, 'stroke-width': '2',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      style: st.noRepeat ? '' : 'display:none'}),
    sv('text', {class: 'zf-label', x: 444, y: n2(MID_Y), 'text-anchor': 'start',
      'dominant-baseline': 'middle', 'font-family': FONT, 'font-size': '14',
      fill: '#EDEDF2'}, T.zf_keinew)
  ]);
  out.push(tick);
  return out;
}

// refresh values and position labels of the standing set-up fields
function refreshSetup(){
  var i;
  for (i = 0; i < setupInputs.length; i++) {
    var v = textOf(i, st.idx[i]);
    if (setupInputs[i].value !== v) setupInputs[i].value = v;
  }
  for (i = 0; i < setupLabels.length; i++) {
    setupLabels[i].textContent = (st.idx[i] + 1) + '/' + posCount();
  }
}

// shrink a field text until it fits into its box
function fitText(el, maxWidth, baseSize){
  var fs = baseSize || parseFloat(el.getAttribute('font-size')) || 60, n = 0;
  el.setAttribute('font-size', n2(fs));
  el.removeAttribute('textLength');
  while (el.getComputedTextLength && el.getComputedTextLength() > maxWidth &&
         fs > 7 && n < 60) {
    fs *= 0.93;
    el.setAttribute('font-size', fs.toFixed(1));
    n++;
  }
}

// usable width of a field text (all columns the same width)
function fieldMaxWidth(){
  var k = colCount();
  return (W - 2 * BORDER - (k - 1) * BORDER) / k - 12;
}

// place icon and label centred as one block inside the button box
function layoutButtons(){
  var btns = svg.querySelectorAll('.zf-btn'), i, btn, box, label, ico, bx, bw, tl,
      iw = 14, gap, total, x0;
  for (i = 0; i < btns.length; i++) {
    btn = btns[i];
    box = btn.querySelector('.zf-box');
    label = btn.querySelector('.zf-label');
    if (!box || !label) continue;
    bx = +box.getAttribute('x');
    bw = +box.getAttribute('width');
    ico = btn.querySelector('.zf-ico');
    if (!ico) {
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('x', n2(bx + bw / 2));
      continue;
    }
    tl = label.getComputedTextLength ? label.getComputedTextLength() : 0;
    gap = (ico.getAttribute('data-ico') === 'right') ? 9 : 6;
    total = iw + gap + tl;
    x0 = bx + (bw - total) / 2;
    label.setAttribute('text-anchor', 'start');
    if (ico.getAttribute('data-ico') === 'right') {
      label.setAttribute('x', n2(x0));
      ico.setAttribute('transform', 'translate(' + n2(x0 + tl + gap + iw / 2) +
        ',' + n2(MID_Y) + ')');
    } else {
      ico.setAttribute('transform', 'translate(' + n2(x0 + iw / 2) + ',' +
        n2(MID_Y) + ')');
      label.setAttribute('x', n2(x0 + iw + gap));
    }
  }
}

var layerFields = null, layerFoot = null;
// the inputs of the set-up view are built once and then only updated: they must
// not be replaced while the user types (OpenBoard would drop out of the widget
// interaction mode when the field under the focus of the web view disappears)
var setupInputs = null, setupLabels = null, setupCount = 0;

function render(){
  var k, nodes, i, width, act;
  stopAllRolls();
  fixShape();
  if (!layerFields) {
    svg.appendChild(sv('defs', null, sv('linearGradient',
      {id: 'zf_bg', x1: '0', y1: '0', x2: '0', y2: '1'}, [
        sv('stop', {offset: '0', 'stop-color': COLOR.light}),
        sv('stop', {offset: '1', 'stop-color': COLOR.area})])));
    svg.appendChild(sv('rect', {class: 'zf-area', x: 0, y: 0, width: W,
      height: H, rx: 7, fill: 'url(#zf_bg)', stroke: COLOR.edge,
      'stroke-width': '1.6'}));
    layerFields = sv('g', {'data-zf-fields': '1'});
    layerFoot = sv('g', {'data-zf-foot': '1'});
    svg.appendChild(layerFields);
    svg.appendChild(layerFoot);
  }
  while (layerFoot.firstChild) layerFoot.removeChild(layerFoot.firstChild);

  if (st.mode === 'setup' && setupInputs && setupCount === colCount()) {
    // same number of columns: keep the fields standing and only refresh them
    refreshSetup();
  } else {
    // let a focused input go before the nodes under it are replaced
    act = document.activeElement;
    if (act && act !== document.body && act.blur) { try { act.blur(); } catch (e) {} }
    while (layerFields.firstChild) layerFields.removeChild(layerFields.firstChild);
    if (st.mode === 'setup') nodes = buildSetup();
    else if (st.mode === 'menu') nodes = buildMenu();
    else nodes = buildNormal();
    for (i = 0; i < nodes.length; i++) layerFields.appendChild(nodes[i]);
    if (st.mode === 'setup') {
      setupInputs = layerFields.querySelectorAll('[data-zf-inp]');
      setupLabels = layerFields.querySelectorAll('.zf-poslbl');
      setupCount = colCount();
    } else {
      setupInputs = setupLabels = null;
      setupCount = 0;
    }
  }
  nodes = buildFoot();
  for (i = 0; i < nodes.length; i++) layerFoot.appendChild(nodes[i]);

  layoutButtons();
  // the item texts must not run over their fields
  if (st.mode === 'menu') {
    var labels = svg.querySelectorAll('.zf-tilelabel');
    var bw = (W - 2 * BORDER - 3 * 10) / 4;
    for (i = 0; i < labels.length; i++) fitText(labels[i], bw - 10);
  } else if (st.mode !== 'setup') {
    var words = svg.querySelectorAll('.zf-word');
    k = colCount();
    width = (W - 2 * BORDER - (k - 1) * BORDER) / k;
    for (i = 0; i < words.length; i++) fitText(words[i], width - 12, FIELD_H * 0.62);
  }
}


// ------------------------------------------------------------------ rolling
function textOf(col, pos){
  var c = st.columns[col], v;
  if (c == null) return '';
  if (isGen(c)) {
    v = c.from + pos;
    return v <= c.to ? String(v) : '';
  }
  v = c[pos];
  return (v == null) ? '' : v;
}

function stopRoll(col){
  var r = st.rolls[col], wins, words;
  if (r && r.id) { try { clearInterval(r.id); } catch (e) {} }
  delete st.rolls[col];
  wins = svg.querySelectorAll('.zf-rollwin');
  if (wins[col]) wins[col].style.display = 'none';
  words = svg.querySelectorAll('.zf-word');
  if (words[col]) words[col].style.visibility = '';
}

function stopAllRolls(){
  Object.keys(st.rolls).forEach(function(c){ stopRoll(+c); });
}

// the result is fixed at once; the field shows the items of the column running
// upwards through the window (like a drum) and ends on the result
function roll(col, target){
  var n = Math.max(1, posCount());
  var from = st.idx[col] || 0;
  st.idx[col] = target;
  save();
  var wins = svg.querySelectorAll('.zf-rollwin');
  var words = svg.querySelectorAll('.zf-word');
  var win = wins[col], base = words[col];
  if (!win || !base) { render(); return; }
  stopRoll(col);
  var a = win.querySelector('.zf-roll-a'), b = win.querySelector('.zf-roll-b');
  var cy = FIELD_TOP + FIELD_H / 2;
  var steps = 6, stepMs = 70, s, seq = [from], total;
  for (s = 1; s < steps; s++) seq.push((from + s) % n);
  seq.push(target);
  total = (seq.length - 1) * stepMs;
  win.style.display = '';
  base.textContent = textOf(col, target);       // the result, shown when the drum stops
  fitText(base, fieldMaxWidth(), FIELD_H * 0.62);
  base.style.visibility = 'hidden';
  // a plain interval instead of requestAnimationFrame: it also runs when the
  // web view does not get frame callbacks (kept the window open before)
  var t0 = Date.now(), state = {id: 0};
  function frame(){
    var el = Date.now() - t0;
    var p = total > 0 ? Math.min(1, el / total) * (seq.length - 1) : seq.length - 1;
    var i0 = Math.floor(p), i1 = Math.min(seq.length - 1, i0 + 1), frac = p - i0;
    var dy = frac * FIELD_H;
    if (a.textContent !== textOf(col, seq[i0])) {
      a.textContent = textOf(col, seq[i0]);
      fitText(a, fieldMaxWidth(), FIELD_H * 0.62);
    }
    if (b.textContent !== textOf(col, seq[i1])) {
      b.textContent = textOf(col, seq[i1]);
      fitText(b, fieldMaxWidth(), FIELD_H * 0.62);
    }
    a.setAttribute('y', n2(cy - dy));
    b.setAttribute('y', n2(cy + FIELD_H - dy));
    if (el >= total) {
      clearInterval(state.id);
      delete st.rolls[col];
      win.style.display = 'none';
      base.style.visibility = '';
    }
  }
  st.rolls[col] = state;
  state.id = setInterval(frame, 16);
}

function spin(col){
  var n = Math.max(1, posCount()), i, guard;
  if (st.noRepeat) {
    var used = st.used[col] || (st.used[col] = []);
    var free = [];
    for (i = 0; i < n; i++) {
      if (used.indexOf(i) < 0 && textOf(col, i) !== '') free.push(i);
    }
    if (!free.length) {
      st.used[col] = [];
      for (i = 0; i < n; i++) if (textOf(col, i) !== '') free.push(i);
    }
    if (!free.length) { render(); return; }
    var pick = free[Math.floor(Math.random() * free.length)];
    st.used[col].push(pick);
    roll(col, pick);
    return;
  }
  i = Math.floor(Math.random() * n);
  if (textOf(col, i) === '' && n > 1) {          // never land on an empty slot
    guard = 0;
    while (textOf(col, i) === '' && guard < n) { i = (i + 1) % n; guard++; }
  }
  roll(col, i);
}

function spinAll(){
  var k = colCount(), i;
  for (i = 0; i < k; i++) spin(i);
}

// ------------------------------------------------------------------ modes
function setMode(m){
  if (m === 'setup' && st.mode !== 'setup') {
    st.backup = JSON.stringify(st.columns);
  }
  st.mode = m;
  render();
}

function setColumns(delta){
  var k = Math.max(1, Math.min(MAX_COLS, colCount() + delta)), n = posCount(), i, j, col;
  while (st.columns.length < k) {
    col = [];
    for (j = 0; j < n; j++) col.push('');
    st.columns.push(col);
    st.idx.push(0);
  }
  while (st.columns.length > k) { st.columns.pop(); st.idx.pop(); }
  render();
}

function setPositions(delta){
  var n = Math.max(1, Math.min(MAX_POS, posCount() + delta)), i;
  for (i = 0; i < st.columns.length; i++) {
    if (isGen(st.columns[i])) continue;
    while (st.columns[i].length < n) st.columns[i].push('');
    if (st.columns[i].length > n) st.columns[i].length = n;
  }
  for (i = 0; i < st.idx.length; i++) {
    st.idx[i] = Math.max(0, Math.min(n - 1, st.idx[i] || 0));
  }
  render();
}

function createNew(){
  st.columns = [['', '', '', '', '']];
  st.idx = [0];
  st.used = [];
  st.backup = JSON.stringify(st.columns);
  st.mode = 'setup';
  render();
}

function cancelSetup(){
  if (st.backup) {
    try { st.columns = JSON.parse(st.backup); } catch (e) {}
  }
  st.idx = st.columns.map(function(){ return 0; });
  st.mode = 'normal';
  render();
}

function positionStep(col, dir){
  var i = (st.idx[col] || 0) + dir;
  i = Math.max(0, Math.min(posCount() - 1, i));
  st.idx[col] = i;
  render();
}


// ------------------------------------------------------------------ build
fixShape();
render();
load();

svg.addEventListener('click', function(ev){
  var el = ev.target, cmd = null, rollCol = null, pos = null, lesson = null,
      pageDir = null, i;
  for (i = 0; i < 6 && el && el !== svg; i++) {
    if (el.getAttribute) {
      if (el.getAttribute('data-zf-cmd')) { cmd = el.getAttribute('data-zf-cmd'); break; }
      if (el.getAttribute('data-zf-lesson') != null) {
        lesson = el.getAttribute('data-zf-lesson'); break;
      }
      if (el.getAttribute('data-zf-page') != null) {
        pageDir = el.getAttribute('data-zf-page'); break;
      }
      if (el.getAttribute('data-zf-roll') != null) {
        rollCol = el.getAttribute('data-zf-roll'); break;
      }
      if (el.getAttribute('data-zf-pos')) { pos = el.getAttribute('data-zf-pos'); break; }
    }
    el = el.parentNode;
  }
  if (lesson !== null && lesson !== undefined) {
    ev.stopPropagation();
    loadLesson(+lesson);
    return;
  }
  if (pageDir !== null && pageDir !== undefined) {
    ev.stopPropagation();
    st.page = (st.page || 0) + (+pageDir);
    render();
    return;
  }
  if (rollCol !== null && rollCol !== undefined) {
    ev.stopPropagation();
    spin(+rollCol);
    return;
  }
  if (pos) {
    ev.stopPropagation();
    var parts = pos.split(':');
    positionStep(+parts[0], +parts[1]);
    return;
  }
  if (!cmd) return;
  ev.stopPropagation();
  if (cmd === 'alle') spinAll();
  else if (cmd === 'einst') setMode('setup');
  else if (cmd === 'menu') setMode('menu');
  else if (cmd === 'wieder') {
    st.noRepeat = !st.noRepeat;
    st.used = [];
    render();
  }
  else if (cmd === 'ok') {
    st.mode = 'normal';
    st.used = [];
    save();
    render();
  }
  else if (cmd === 'abbr') cancelSetup();
  else if (cmd === 'neu') createNew();
  else if (cmd === 'col-') setColumns(-1);
  else if (cmd === 'col+') setColumns(1);
  else if (cmd === 'pos-') setPositions(-1);
  else if (cmd === 'pos+') setPositions(1);
});

svg.addEventListener('input', function(ev){
  var el = ev.target, idx;
  if (!el.getAttribute) return;
  idx = el.getAttribute('data-zf-inp');
  if (idx === null) return;
  var col = +idx;
  if (st.columns[col] && !isGen(st.columns[col])) st.columns[col][st.idx[col]] = el.value;
});

// The text is taken over on every keystroke, and the input keeps standing:
// rebuilding it on Enter or on leaving the field (or on any other redraw)
// destroys the field under the focus of the web view -- in OpenBoard the widget
// then drops out of the interaction mode and typing stops. Enter only leaves
// the field, nothing is redrawn here.
function keyInput(ev){
  var el = ev.target;
  if (!el || !el.getAttribute || el.getAttribute('data-zf-inp') === null) return;
  if (ev.key === 'Enter') ev.preventDefault();
}

svg.addEventListener('keydown', keyInput);

})();
