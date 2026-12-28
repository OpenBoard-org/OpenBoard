/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */

/* Thousand book widget for OpenBoard.
   Three views of the thousand book: the movable section of the book, the dot
   page and the number page. On the number page a click on a number shows that
   number in Dienes material inside the yellow field. Rings and marker shapes
   are copies when dragged (the original stays), the window of the dot page is
   movable while the numbers below stay at their place on the page.
   Everything is drawn on the reference box 1024 x 616 (page 1024 x 576 plus the
   bar at the bottom), the viewBox scales it. */
(function(){
'use strict';

var NS = 'http://www.w3.org/2000/svg';
var PW = 1024;          // page width
var PH = 576;           // page height
var BH = 40;            // height of the bar below the page

// ------------------------------------------------------------------ language
var I18N = {
  de: {t1: ['Tausenderbuch:', 'verschiebbarer Ausschnitt'],
       t2: ['Tausenderbuch:', 'Punkteseite'],
       t3: ['Tausenderbuch:', 'Zahlenseite mit Dienes-Material'],
       instr: ['Klicke auf eine Zahl. Hier siehst du,',
               'wie viele Hunderter, Zehner und Einer',
               'in der Zahl stecken.'],
       back: 'Zur\u00fcck zur \u00dcbersicht', reset: 'Alles zur\u00fccksetzen',
       one: 'E', tens: 'Zehner', hundreds: 'Hunderter',
       lo_one: 'NE', lo_tens: 'NZ', lo_hund: 'NH',
       hi_one: 'NE', hi_tens: 'NZ', hi_hund: 'NH',
       t_one: 'Nachbareiner', t_tens: 'Nachbarzehner',
       t_hund: 'Nachbarhunderter'},
  en: {t1: ['Thousand book:', 'movable section'],
       t2: ['Thousand book:', 'dot page'],
       t3: ['Thousand book:', 'number page with', 'base ten blocks'],
       instr: ['Click a number. Here you can see',
               'how many hundreds, tens and ones are',
               'in the number.'],
       back: 'Back to overview', reset: 'Reset everything',
       one: 'O', tens: 'Tens', hundreds: 'Hundreds',
       lo_one: 'NB', lo_tens: 'TB', lo_hund: 'HB',
       hi_one: 'NA', hi_tens: 'TA', hi_hund: 'HA',
       t_one: 'number before', t_tens: 'tens before',
       t_hund: 'hundreds before'},
  fr: {t1: ['Livre des mille :', 'section d\u00e9pla\u00e7able'],
       t2: ['Livre des mille :', 'page de points'],
       t3: ['Livre des mille :', 'page des nombres avec',
            'mat\u00e9riel multibase'],
       instr: ['Clique sur un nombre. Ici, tu vois',
               'combien de centaines, de dizaines et',
               'd\u2019unit\u00e9s il y a dans le nombre.'],
       back: 'Retour \u00e0 la vue d\u2019ensemble', reset: 'Tout r\u00e9initialiser',
       one: 'U', tens: 'Dizaines', hundreds: 'Centaines',
       lo_one: 'NP', lo_tens: 'DI', lo_hund: 'CI',
       hi_one: 'NS', hi_tens: 'DS', hi_hund: 'CS',
       t_one: 'nombre pr\u00e9c\u00e9dent', t_tens: 'dizaine inf\u00e9rieure',
       t_hund: 'centaine inf\u00e9rieure'},
  es: {t1: ['Libro de los mil:', 'secci\u00f3n desplazable'],
       t2: ['Libro de los mil:', 'p\u00e1gina de puntos'],
       t3: ['Libro de los mil:', 'p\u00e1gina de n\u00fameros con',
            'bloques multibase'],
       instr: ['Haz clic en un n\u00famero. Aqu\u00ed ves',
               'cu\u00e1ntas centenas, decenas y unidades',
               'tiene el n\u00famero.'],
       back: 'Volver a la vista general', reset: 'Restablecer todo',
       one: 'U', tens: 'Decenas', hundreds: 'Centenas',
       lo_one: 'NA', lo_tens: 'DA', lo_hund: 'CA',
       hi_one: 'NP', hi_tens: 'DP', hi_hund: 'CP',
       t_one: 'n\u00famero anterior', t_tens: 'decena anterior',
       t_hund: 'centena anterior'},
  it: {t1: ['Libro dei mille:', 'sezione spostabile'],
       t2: ['Libro dei mille:', 'pagina dei punti'],
       t3: ['Libro dei mille:', 'pagina dei numeri con',
            'blocchi multibase'],
       instr: ['Fai clic su un numero. Qui vedi',
               'quante centinaia, decine e unit\u00e0',
               'ci sono nel numero.'],
       back: 'Torna alla vista generale', reset: 'Reimposta tutto',
       one: 'U', tens: 'Decine', hundreds: 'Centinaia',
       lo_one: 'NP', lo_tens: 'DI', lo_hund: 'CI',
       hi_one: 'NS', hi_tens: 'DS', hi_hund: 'CS',
       t_one: 'numero precedente', t_tens: 'decina inferiore',
       t_hund: 'centinaia inferiore'}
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

// ------------------------------------------------------------------ helpers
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

// ------------------------------------------------------- the number grids
// Measured on the source pages: a cell of 20.48 units, a hundred field of ten
// by ten cells, five fields in a row; every fifth cell line in red, the other
// lines in grey, one tint per hundred field. The dots of the dot page and the
// numbers of the number page and of the section follow the same grid.
var TINTS = ['#DDDDDD', '#CCFFCC', '#FCD5B4', '#C6D9F1', '#E6B9B8',
             '#FFFF99', '#FFB469', '#EAEAEA', '#D1F5A1', '#FFCA7D'];
var GRID_LINE = '#ACACAC', GRID_RED = '#FF0000';
var DIG_INK = 5.2;            // digit height in a number cell, in units
var DIG_BASE = 13.2;          // baseline below the cell top, in units
var DOT_R = 4.0, DOT_DX = 0.76, DOT_DY = 2.16;

// digits as paths, cap height 14, glyph box 9 wide: the digit forms follow the
// language (de and it 1 with flag and 7 crossed, en plain, fr and es 1 with
// foot); same set as the NumberLine widget
var GLYPH = {
  '0': 'M4.5,1.1C2.4,1.1 1.3,3.5 1.3,7C1.3,10.5 2.4,12.9 4.5,12.9C6.6,12.9 7.7,10.5 7.7,7C7.7,3.5 6.6,1.1 4.5,1.1Z',
  '1': 'M2.5,7.2L6.4,1.3L6.4,12.9',
  '2': 'M1.6,4.4C1.6,2.3 2.9,1.1 4.5,1.1C6.4,1.1 7.5,2.3 7.5,4.2C7.5,6.1 6.1,7.4 4.5,9C3.4,10.1 2.3,11.5 1.7,12.9L7.5,12.9',
  '3': 'M1.7,3.5C2,2 3.1,1.1 4.6,1.1C6.4,1.1 7.4,2.1 7.4,3.7C7.4,5.3 6.2,6.5 4.2,6.6C6.6,6.7 7.7,8 7.7,9.7C7.7,11.7 6.3,12.9 4.3,12.9C2.7,12.9 1.6,12.1 1.3,10.6',
  '4': 'M7.2,1.3L3.6,9.6L9.3,9.6M7.9,6.3L7.9,12.9',
  '5': 'M7.3,1.1L2.5,1.1L2.1,6.2C2.8,5.7 3.7,5.4 4.6,5.4C6.6,5.4 7.7,6.9 7.7,9.2C7.7,11.5 6.4,12.9 4.4,12.9C2.8,12.9 1.7,12.2 1.3,11.1',
  '6': 'M6.6,1.4C4,1.8 1.6,4.4 1.6,8.3C1.6,11.1 3.1,12.9 5,12.9C6.8,12.9 7.7,11.5 7.7,9.5C7.7,7.6 6.6,6.2 5,6.2C3.3,6.2 2.1,7.4 1.7,8.8',
  '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6',
  '8': 'M4.5,1.1C2.8,1.1 1.9,2.1 1.9,3.5C1.9,4.9 3,5.8 4.5,6.2C6,5.8 7.1,4.9 7.1,3.5C7.1,2.1 6.2,1.1 4.5,1.1ZM4.5,6.2C2.8,6.6 1.4,7.6 1.4,9.4C1.4,11.4 2.8,12.9 4.5,12.9C6.2,12.9 7.6,11.4 7.6,9.4C7.6,7.6 6.2,6.6 4.5,6.2Z',
  '9': 'M2.4,12.6C5,12.2 7.4,9.6 7.4,5.7C7.4,2.9 5.9,1.1 4,1.1C2.2,1.1 1.3,2.5 1.3,4.5C1.3,6.4 2.4,7.8 4,7.8C5.7,7.8 6.9,6.6 7.3,5.2'
};
var GLYPH_VAR = {
  de: {'1': 'M2.5,7.2L6.4,1.3L6.4,12.9', '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'},
  en: {'1': 'M4,3.4L5,1.4L5,12.9', '7': 'M1.5,1.1L7.5,1.1L3.9,12.9'},
  fr: {'1': 'M1.4,5.4L4.6,1.3L4.6,12.8M2,12.8L7.2,12.8',
       '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'},
  es: {'1': 'M3.3,3.6L4.7,1.3L4.7,12.8M2.4,12.8L7,12.8',
       '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'},
  it: {'1': 'M2.5,7.2L6.4,1.3L6.4,12.9', '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'}
};

function glyph(ch){
  var v = GLYPH_VAR[LANG];
  return (v[ch] != null) ? v[ch] : GLYPH[ch];
}
// advance of one digit; the gap is 2 so that 1000 still fits into its cell
function glyphAdv(ch){ return (ch === '4' ? 10.6 : 9) + 2; }

// shift and scale a glyph path; the glyph paths only use M, L, C and Z with
// absolute coordinates
function shiftPath(d, ox, oy, s){
  var out = '', re = /([MLCZ])([^MLCZ]*)/g, m, i, j, parts, res, pairs, v;
  while ((m = re.exec(d))){
    out += m[1];
    parts = m[2].trim() ? m[2].trim().split(/[\s,]+/) : [];
    res = [];
    for (i = 0; i < parts.length; i++){
      v = parseFloat(parts[i]);
      res.push(Math.round((v * s + (i % 2 ? oy : ox)) * 100) / 100);
    }
    pairs = [];
    for (j = 0; j + 1 < res.length; j += 2) pairs.push(res[j] + ',' + res[j + 1]);
    if (pairs.length) out += ' ' + pairs.join(' ');
  }
  return out;
}

// a number centred on cx, baseline at baseY, digits ink high
function numberPath(str, cx, baseY, ink){
  var s = ink / 11.8, i, ch, w = 0, x, out = '';
  for (i = 0; i < str.length; i++) w += glyphAdv(str.charAt(i));
  w -= 2;
  x = cx - w * s / 2;
  for (i = 0; i < str.length; i++){
    ch = str.charAt(i);
    out += shiftPath(glyph(ch), x, baseY - 12.9 * s, s);
    x += glyphAdv(ch) * s;
  }
  return out;
}

// lines of a block of cells; every fifth one is red, the others grey
function gridPath(cols, rows, cw, ch, red){
  var d = '', i, step = red ? 5 : 1;
  for (i = 0; i <= cols; i += step){
    if (!red && i % 5 === 0) continue;
    d += 'M' + (i * cw) + ',0V' + (rows * ch);
  }
  for (i = 0; i <= rows; i += step){
    if (!red && i % 5 === 0) continue;
    d += 'M0,' + (i * ch) + 'H' + (cols * cw);
  }
  return d;
}

// one band of fifty columns and ten rows: five hundred fields
function band(cw, ch, y, firstHundred, digits){
  var cols = 50, rows = 10, g = sv('g', {'pointer-events': 'none'}),
      f, r, c, n, d = '', ink, base;
  for (f = 0; f < 5; f++)
    g.appendChild(sv('rect', {x: f * 10 * cw, y: y, width: 10 * cw,
      height: rows * ch, fill: TINTS[firstHundred + f]}));
  g.appendChild(sv('path', {d: gridPath(cols, rows, cw, ch, false),
    transform: 'translate(0 ' + y + ')', fill: 'none', stroke: GRID_LINE,
    'stroke-width': cw * 0.02}));
  g.appendChild(sv('path', {d: gridPath(cols, rows, cw, ch, true),
    transform: 'translate(0 ' + y + ')', fill: 'none', stroke: GRID_RED,
    'stroke-width': cw * 0.06}));
  if (digits){
    ink = DIG_INK * cw / CELL; base = DIG_BASE * ch / CELL;
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++){
      n = (firstHundred + Math.floor(c / 10)) * 100 + r * 10 + (c % 10) + 1;
      d += numberPath(String(n), (c + 0.5) * cw, y + r * ch + base, ink);
    }
    g.appendChild(sv('path', {d: d, fill: 'none', stroke: '#000000',
      'stroke-width': ink * 0.157, 'stroke-linecap': 'round',
      'stroke-linejoin': 'round'}));
  } else {
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++)
      g.appendChild(sv('circle', {cx: (c + 0.5) * cw + DOT_DX,
        cy: y + r * ch + ch / 2 + DOT_DY, r: DOT_R, fill: '#000000'}));
  }
  return g;
}

// the long book of the first page: twenty blocks of five columns, one row of
// ten numbers per block and row, one thousand numbers in all
function bookGrid(){
  var cw = 4983.32 / 100, ch = 502.53 / 10, g = sv('g'),
      r, c, n, d = '', i, ink, base;
  // the whole strip can be grabbed; the drawn grid itself takes no pointer
  g.appendChild(sv('rect', {x: 0, y: 0, width: 100 * cw, height: 10 * ch,
    fill: 'none', 'pointer-events': 'all'}));
  for (i = 0; i < 20; i++)
    g.appendChild(sv('rect', {x: i * 5 * cw, y: 0, width: 5 * cw, height: 10 * ch,
      fill: TINTS[i >> 1]}));
  g.appendChild(sv('path', {d: gridPath(100, 10, cw, ch, false), fill: 'none',
    stroke: GRID_LINE, 'stroke-width': cw * 0.02}));
  g.appendChild(sv('path', {d: gridPath(100, 10, cw, ch, true), fill: 'none',
    stroke: GRID_RED, 'stroke-width': cw * 0.06}));
  ink = DIG_INK * cw / CELL; base = DIG_BASE * ch / CELL;
  for (c = 0; c < 100; c++) for (r = 0; r < 10; r++){
    n = Math.floor(c / 10) * 100 + r * 10 + (c % 10) + 1;
    d += numberPath(String(n), (c + 0.5) * cw, r * ch + base, ink);
  }
  g.appendChild(sv('path', {d: d, fill: 'none', stroke: '#000000',
    'stroke-width': ink * 0.157, 'stroke-linecap': 'round',
    'stroke-linejoin': 'round'}));
  return g;
}

// a label with its box: the box belongs to the object and can be grabbed
function label(x, y, text, color, tip, w, h, fs){
  var g = sv('g', {transform: 'translate(' + x + ' ' + y + ')'});
  if (tip) g.appendChild(sv('title', null, tip));
  if (w) g.appendChild(sv('rect', {x: 0, y: 0, width: w, height: h,
    fill: 'none', 'pointer-events': 'all'}));
  if (text) g.appendChild(sv('text', {x: 5, y: fs === 14 ? 13 : 10,
    'font-family': 'Arial,Helvetica,sans-serif', 'font-size': fs || 10,
    fill: color}, text));
  return g;
}

// one object of a page: position and how it may be dragged
function obj(lock, x, y, kids, extra){
  var g = sv('g', {class: 'tb-obj', 'data-lock': lock, 'data-x': x, 'data-y': y,
    'data-x0': x, 'data-y0': y, transform: 'translate(' + x + ' ' + y + ')'},
    kids);
  if (extra) for (var k in extra) g.setAttribute(k, extra[k]);
  return g;
}

// --------------------------------------------------------------- the objects
// rings and marker shapes: same order as on the source pages
var RINGS_BIG = [      // page 1: gap of the section, bigger rings
  {x: 18.1617, y: 516.0091, dx: 24.2816, dy: 3.6784,
   color: '#8DC045', text: T.lo_hund, tip: T.t_hund, lx: 0, ly: 0},
  {x: 103.6174, y: 516.0458, dx: 22.7796, dy: 3.6784,
   color: '#2AA8E0', text: T.lo_tens, tip: T.t_tens, lx: 0, ly: 0},
  {x: 202.4433, y: 515.4943, dx: 22.9816, dy: 3.6784,
   color: '#E5262A', text: T.lo_one, tip: T.t_one, lx: 0, ly: 0},
  {x: 322.4433, y: 520.0993, dx: 0, dy: 0,
   color: '#F39223', text: '', tip: '', lx: 0, ly: 0},
  {x: 412.2813, y: 516.4209, dx: 0, dy: 3.6784,
   color: '#E5262A', text: T.hi_one, tip: T.t_one, lx: 40.7184, ly: 0},
  {x: 504.9164, y: 516.0091, dx: 0, dy: 3.6784,
   color: '#2AA8E0', text: T.hi_tens, tip: T.t_tens, lx: 40.7184, ly: 0},
  {x: 603.0616, y: 516.0091, dx: 0, dy: 3.6784,
   color: '#8DC045', text: T.hi_hund, tip: T.t_hund, lx: 40.7184, ly: 0}
];
var RINGS = [          // pages 2 and 3
  {x: -3.1599, y: 479.84, dx: 18.52, dy: 3,
   color: '#8DC045', text: T.lo_hund, tip: T.t_hund, lx: 0, ly: 0},
  {x: 58.2801, y: 479.84, dx: 18.52, dy: 3,
   color: '#2AA8E0', text: T.lo_tens, tip: T.t_tens, lx: 0, ly: 0},
  {x: 120.5928, y: 479.84, dx: 17.52, dy: 3,
   color: '#E5262A', text: T.lo_one, tip: T.t_one, lx: 0, ly: 0},
  {x: 199.6073, y: 482.84, dx: 0, dy: 0,
   color: '#F39223', text: '', tip: '', lx: 0, ly: 0},
  {x: 261.0473, y: 479.84, dx: 0, dy: 3,
   color: '#E5262A', text: T.hi_one, tip: T.t_one, lx: 22.48, ly: 0},
  {x: 323.2536, y: 479.84, dx: 0, dy: 3,
   color: '#2AA8E0', text: T.hi_tens, tip: T.t_tens, lx: 22.48, ly: 0},
  {x: 383.9273, y: 479.84, dx: 0, dy: 3,
   color: '#8DC045', text: T.hi_hund, tip: T.t_hund, lx: 22.48, ly: 0}
];
var SHAPES = [
  {x: 286.72, y: 535.04, w: 204.8, h: 204.8, text: T.hundreds},
  {x: 61.44, y: 535.04, w: 204.8, h: 20.48, text: T.tens},
  {x: 20.48, y: 535.04, w: 20.48, h: 20.48, text: T.one}
];

var svg = document.getElementById('tb');
var viewGroups = [];
var dienesLayer = null;

function ring(o, r, box, lw, lh, fs){
  var inner = sv('g', {transform: 'translate(' + o.dx + ' ' + o.dy + ')'});
  // the whole area inside the ring belongs to the object, not only the line
  inner.appendChild(sv('rect', {x: 0, y: 0, width: box, height: box,
    fill: 'none', 'pointer-events': 'all'}));
  inner.appendChild(sv('circle', {cx: r, cy: r, r: r, fill: 'none',
    stroke: o.color, 'stroke-width': 3}));
  var kids = [inner];
  if (o.text) kids.push(label(o.lx, o.ly, o.text, o.color, o.tip, lw, lh, fs));
  return obj('none', o.x, o.y, kids);
}

function shape(x, y, w, h, text, fs){
  return obj('clone', x, y, [
    sv('polygon', {points: w + ',' + h + ' 0,' + h + ' 0,0 ' + w + ',0',
      fill: 'rgba(229,38,42,0.286)', stroke: '#E5262A', 'stroke-width': 1,
      'stroke-linejoin': 'round'}),
    label(0, 0, text, '#E5262A', text, 0, 0, fs || 10)
  ]);
}

// a band of five hundred fields, drawn: numbers or dots
function gridBand(y, firstHundred, digits){
  return obj('lock', 0, y, band(CELL, CELL, 0, firstHundred, digits));
}

// the view onto the numbers behind the dot fields
function xrayWindow(x, y){
  var g = obj('none', x, y, [
    sv('clipPath', {id: 'tbClip', clipPathUnits: 'userSpaceOnUse'},
      sv('rect', {x: 28.5, y: 28.5, width: 43, height: 53})),
    sv('g', {'clip-path': 'url(#tbClip)'},
      sv('g', {class: 'tb-xray', transform: 'translate(' + (-x) + ' ' + (-y) +
        ')'}, [
        band(CELL, CELL, 0, 0, true),
        band(CELL, CELL, 225.28, 5, true)
      ])),
    sv('rect', {x: 23, y: 23, width: 54, height: 64, fill: 'none',
      stroke: '#1F7AC0', 'stroke-width': 11}),
    sv('rect', {x: 23, y: 23, width: 54, height: 64, fill: 'none',
      'pointer-events': 'all'})
  ]);
  return g;
}

// ------------------------------------------------------------------ views
function newView(n){
  var g = sv('g', {class: 'tb-view', 'data-view': n});
  svg.appendChild(g);
  viewGroups.push(g);
  return g;
}

// ---- entry page with the three thumbnails
function buildIndex(){
  var g = newView(0);
  g.appendChild(sv('rect', {x: 0, y: 0, width: PW, height: PH + BH,
    fill: '#FFFFFF'}));
  var titles = [T.t1, T.t2, T.t3];
  var CW = 300, CH = 168.75, GAP = 30, X0 = 32;
  for (var i = 0; i < 3; i++){
    var x = X0 + i * (CW + GAP);
    var tile = sv('g', {class: 'tb-nav', 'data-go': i + 1});
    tile.appendChild(sv('rect', {x: x, y: 180, width: CW, height: 280,
      fill: 'none', 'pointer-events': 'all'}));
    var lines = titles[i], j, ty = 250;
    for (j = 0; j < lines.length; j++){
      tile.appendChild(sv('text', {x: x + CW / 2, y: ty - (lines.length - 1 - j) * 24,
        'font-family': 'Arial,Helvetica,sans-serif', 'font-size': 17,
        fill: '#111111', 'text-anchor': 'middle'}, lines[j]));
    }
    tile.appendChild(sv('image', {x: x, y: 268, width: CW, height: CH,
      href: 'src/img/thumb' + (i + 1) + '.png'}));
    g.appendChild(tile);
  }
}

// ---- page 1: movable section of the book
function buildPage1(){
  var g = newView(1), i, o;
  g.appendChild(sv('rect', {x: 0, y: 0, width: PW, height: PH, fill: '#FFFFFF'}));

  // the long book: only horizontal, always covering the page
  o = obj('lockvertical', -2230.7296, 0.0675, bookGrid(),
    {'data-w': 4983.32, 'data-x0': -2230.7296, 'data-y0': 0.0675});
  g.appendChild(o);

  for (i = 0; i < RINGS_BIG.length; i++)
    g.appendChild(ring(RINGS_BIG[i], 25.17, 50.33, 39.45, 20.1, 14));

  // the two ten strips of the page, hanging over the edge of the book; the
  // lying one covers exactly one row of ten cells (10 x 49.83 wide, 50.25 high)
  g.appendChild(obj('clone', 907.6868, 515.6938, sv('polygon', {
    points: '498.33,50.25 0,50.25 0,0 498.33,0',
    fill: 'rgba(229,38,42,0.310)', stroke: 'rgba(229,38,42,0.451)',
    'stroke-width': 3, 'stroke-linejoin': 'round'})));
  g.appendChild(obj('clone', 809.5117, 515.7832, sv('polygon', {
    points: '49.34,503.13 0,503.13 0,0 49.34,0',
    fill: 'rgba(229,38,42,0.310)', stroke: 'rgba(229,38,42,0.451)',
    'stroke-width': 3, 'stroke-linejoin': 'round'})));
}

// ---- page 2: dot page
function buildPage2(){
  var g = newView(2), i;
  g.appendChild(sv('rect', {x: 0, y: 0, width: PW, height: PH, fill: '#FFFFFF'}));
  g.appendChild(gridBand(0, 0, false));
  g.appendChild(gridBand(225.28, 5, false));
  for (i = 0; i < SHAPES.length; i++)
    g.appendChild(shape(SHAPES[i].x, SHAPES[i].y, SHAPES[i].w, SHAPES[i].h,
      SHAPES[i].text));
  for (i = 0; i < RINGS.length; i++)
    g.appendChild(ring(RINGS[i], 15.36, 30.72, 34.45, 15.5, 10));
  g.appendChild(xrayWindow(513.2, 221.48));
}

// ---- page 3: number page with the Dienes display
var CELL = 20.48;                      // one number on the page
var FIELD = {x: 532.48, y: 450.56, w: 430.08, h: 125.44};

function buildPage3(){
  var g = newView(3), i, k;
  g.appendChild(sv('rect', {x: 0, y: 0, width: PW, height: PH, fill: '#FFFFFF'}));
  g.appendChild(gridBand(0, 0, true));
  g.appendChild(gridBand(225.28, 5, true));

  // 1000 numbers: 10 blocks of ten by ten, five blocks in a row
  var cells = sv('g', {class: 'tb-cells'});
  for (i = 1; i <= 1000; i++){
    var b = Math.floor((i - 1) / 100), r = Math.floor(((i - 1) % 100) / 10),
        c = (i - 1) % 10;
    cells.appendChild(sv('rect', {class: 'tb-num', 'data-n': i,
      x: ((b % 5) * 10 + c) * CELL,
      y: ((b < 5 ? 0 : 11) + r) * CELL,
      width: CELL, height: CELL, fill: 'none', 'pointer-events': 'all'}));
  }
  g.appendChild(cells);

  for (i = 0; i < SHAPES.length; i++)
    g.appendChild(shape(SHAPES[i].x, SHAPES[i].y, SHAPES[i].w, SHAPES[i].h,
      SHAPES[i].text));
  for (i = 0; i < RINGS.length; i++)
    g.appendChild(ring(RINGS[i], 15.36, 30.72, 34.45, 15.5, 10));

  // the field with the instruction
  var instr = obj('lock', FIELD.x, FIELD.y, [
    sv('rect', {x: 0, y: 0, width: FIELD.w, height: FIELD.h, fill: '#FFED86'}),
    sv('rect', {x: 0, y: 0, width: FIELD.w, height: FIELD.h, fill: 'none',
      stroke: '#F39223', 'stroke-width': 6})
  ]);
  for (k = 0; k < T.instr.length; k++)
    instr.appendChild(sv('text', {x: FIELD.w / 2, y: 22 + k * 22.5,
      'font-family': 'Arial,Helvetica,sans-serif', 'font-size': 18,
      fill: '#000000', 'text-anchor': 'middle'}, T.instr[k]));
  g.appendChild(instr);

  // layer with the Dienes material of the clicked number (empty at start)
  dienesLayer = sv('g', {class: 'tb-dienes'});
  g.appendChild(dienesLayer);
}

// ------------------------------------------------------------------ Dienes
// base ten blocks: a plate of ten by ten, a standing rod of ten and a cube of
// one. Oblique view, the depth of one unit goes up to the right.
var U = 3.8;                            // edge of the unit cube
var DK = 1.52;                          // depth offset (1 unit, foreshortened)
var COL = {front: '#BF9E90', top: '#D5B7A6', side: '#A9867A', line: '#5E4746'};

function block(parent, x, y, cols, rows, deep){
  deep = deep || 1;
  var w = cols * U, h = rows * U, d = DK * deep, i;
  // front
  parent.appendChild(sv('rect', {x: x, y: y, width: w, height: h,
    fill: COL.front, stroke: COL.line, 'stroke-width': 0.4}));
  for (i = 1; i < cols; i++)
    parent.appendChild(sv('line', {x1: x + i * U, y1: y, x2: x + i * U, y2: y + h,
      stroke: COL.line, 'stroke-width': 0.3}));
  for (i = 1; i < rows; i++)
    parent.appendChild(sv('line', {x1: x, y1: y + i * U, x2: x + w, y2: y + i * U,
      stroke: COL.line, 'stroke-width': 0.3}));
  // top
  parent.appendChild(sv('polygon', {points: x + ',' + y + ' ' + (x + d) + ',' +
    (y - d) + ' ' + (x + w + d) + ',' + (y - d) + ' ' + (x + w) + ',' + y,
    fill: COL.top, stroke: COL.line, 'stroke-width': 0.4}));
  for (i = 1; i < cols; i++)
    parent.appendChild(sv('line', {x1: x + i * U, y1: y, x2: x + i * U + d,
      y2: y - d, stroke: COL.line, 'stroke-width': 0.3}));
  for (i = 1; i < deep; i++)
    parent.appendChild(sv('line', {x1: x + i * d / deep, y1: y - i * d / deep,
      x2: x + w + i * d / deep, y2: y - i * d / deep,
      stroke: COL.line, 'stroke-width': 0.3}));
  // right
  parent.appendChild(sv('polygon', {points: (x + w) + ',' + y + ' ' + (x + w + d) +
    ',' + (y - d) + ' ' + (x + w + d) + ',' + (y + h - d) + ' ' + (x + w) + ',' +
    (y + h), fill: COL.side, stroke: COL.line, 'stroke-width': 0.4}));
  for (i = 1; i < rows; i++)
    parent.appendChild(sv('line', {x1: x + w, y1: y + i * U, x2: x + w + d,
      y2: y + i * U - d, stroke: COL.line, 'stroke-width': 0.3}));
  for (i = 1; i < deep; i++)
    parent.appendChild(sv('line', {x1: x + w + i * d / deep, y1: y - i * d / deep,
      x2: x + w + i * d / deep, y2: y + h - i * d / deep,
      stroke: COL.line, 'stroke-width': 0.3}));
}

// one row: every group of blocks stands in fives, the groups and the segments
// are told apart by a wider gap. items = [count, count] (hundreds, tens, ones)
function rowPositions(items, box, gap, gap5, gapSeg){
  var parts = [], i, j, x, total = 0;
  for (i = 0; i < items.length; i++){
    var n1 = Math.min(items[i], 5), n2 = Math.max(0, items[i] - 5);
    var w1 = n1 ? n1 * box + (n1 - 1) * gap : 0;
    var w2 = n2 ? n2 * box + (n2 - 1) * gap : 0;
    parts.push({n1: n1, n2: n2, w: w1 + (n2 ? gap5 + w2 : 0)});
  }
  for (i = 0; i < parts.length; i++) total += parts[i].w + (i ? gapSeg : 0);
  x = FIELD.x + FIELD.w / 2 - total / 2;
  var out = [];
  for (i = 0; i < parts.length; i++){
    var list = [];
    for (j = 0; j < parts[i].n1; j++){ list.push(x); x += box + gap; }
    if (parts[i].n2){
      x += gap5 - gap;
      for (j = 0; j < parts[i].n2; j++){ list.push(x); x += box + gap; }
    }
    x += gapSeg - gap;
    out.push(list);
  }
  return out;
}

function showDienes(n){
  var h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10;
  var i, pos, layer = dienesLayer;
  while (layer.firstChild) layer.removeChild(layer.firstChild);

  layer.appendChild(sv('rect', {x: FIELD.x, y: FIELD.y, width: FIELD.w,
    height: FIELD.h, fill: '#FFED86'}));
  layer.appendChild(sv('rect', {x: FIELD.x, y: FIELD.y, width: FIELD.w,
    height: FIELD.h, fill: 'none', stroke: '#F39223', 'stroke-width': 6}));

  // 1000: one cube of ten by ten by ten
  if (n >= 1000){
    var d = DK * 10, bw = 10 * U;
    block(layer, FIELD.x + FIELD.w / 2 - (bw + d) / 2,
          FIELD.y + FIELD.h / 2 - bw / 2 + d / 2, 10, 10, 10);
    layer.parentNode.appendChild(layer);
    return;
  }

  var rowH = 10 * U + DK;
  var gapV = 1.6 * U;
  var top = FIELD.y + 6 + (FIELD.h - 12 - (2 * rowH + gapV)) / 2;
  var yH = top + DK;                    // plates
  var yT = yH + rowH + gapV;            // rods and cubes

  // hundreds: plates of ten by ten
  if (h > 0){
    pos = rowPositions([h], 10 * U + DK, 0.4 * U, 1.5 * U, 0);
    for (i = 0; i < pos[0].length; i++) block(layer, pos[0][i], yH, 10, 10);
  }

  // tens and ones in one row: the cubes stand at the right of the rods
  if (t > 0 || o > 0){
    var items = [];
    if (t > 0) items.push(t);
    if (o > 0) items.push(o);
    pos = rowPositions(items, U + DK, 0.4 * U, 1.5 * U, 2.5 * U);
    var k = 0;
    if (t > 0){
      for (i = 0; i < pos[k].length; i++) block(layer, pos[k][i], yT, 1, 10);
      k++;
    }
    if (o > 0){
      for (i = 0; i < pos[k].length; i++)
        block(layer, pos[k][i], yT + 9 * U, 1, 1);
    }
  }

  // the last clicked number stays on top
  layer.parentNode.appendChild(layer);
}

// ------------------------------------------------------------------ the bar
var barButtons = [];
function buildBar(){
  var g = sv('g', {class: 'tb-bar'});
  g.appendChild(sv('rect', {x: 0, y: PH, width: PW, height: BH, fill: '#000000'}));

  // back to the entry page
  var back = sv('g', {class: 'tb-btn tb-back', 'data-go': 0});
  back.appendChild(sv('title', null, T.back));
  back.appendChild(sv('rect', {x: 10, y: PH + 7, width: 44, height: 26, rx: 4,
    fill: '#111111', stroke: '#666666'}));
  back.appendChild(sv('polygon', {points: '30,' + (PH + 12) + ' 20,' + (PH + 20) +
    ' 30,' + (PH + 28), fill: 'none', stroke: '#EEEEEE', 'stroke-width': 3,
    'stroke-linejoin': 'round'}));
  g.appendChild(back);

  // reset every view at once: a circular arrow, drawn on the bar
  var rst = sv('g', {class: 'tb-btn tb-reset'});
  rst.appendChild(sv('title', null, T.reset));
  (function(){
    var cx = 88, cy = PH + BH / 2, r = 10;
    var a1 = -30 * Math.PI / 180, a2 = a1 + 300 * Math.PI / 180;
    var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    var x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    var tx = -Math.sin(a2), ty = Math.cos(a2), nx = -ty, ny = tx;
    rst.appendChild(sv('path', {d: 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) +
      ' A ' + r + ' ' + r + ' 0 1 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2),
      fill: 'none', stroke: '#EEEEEE', 'stroke-width': 3.4,
      'stroke-linecap': 'round'}));
    rst.appendChild(sv('polygon', {points:
      (x2 + tx * 7.5).toFixed(2) + ',' + (y2 + ty * 7.5).toFixed(2) + ' ' +
      (x2 - tx * 2 + nx * 5).toFixed(2) + ',' + (y2 - ty * 2 + ny * 5).toFixed(2) +
      ' ' + (x2 - tx * 2 - nx * 5).toFixed(2) + ',' +
      (y2 - ty * 2 - ny * 5).toFixed(2), fill: '#EEEEEE'}));
  })();
  // the whole button can be clicked, not only its strokes
  rst.appendChild(sv('rect', {x: 76, y: PH + 8, width: 24, height: 24,
    fill: 'none', 'pointer-events': 'all'}));
  g.appendChild(rst);

  for (var i = 1; i <= 3; i++){
    var b = sv('g', {class: 'tb-btn tb-pagebtn', 'data-go': i});
    b.appendChild(sv('rect', {x: 446 + (i - 1) * 46, y: PH + 8, width: 40,
      height: 24, rx: 4, fill: '#111111', stroke: '#666666'}));
    b.appendChild(sv('text', {x: 466 + (i - 1) * 46, y: PH + 25, fill: '#EEEEEE',
      'font-family': 'Arial,Helvetica,sans-serif', 'font-size': 14,
      'text-anchor': 'middle'}, String(i)));
    g.appendChild(b);
    barButtons.push(b);
  }
  svg.appendChild(g);
}

// ------------------------------------------------------------------ views
var current = 0;
function show(n){
  current = Math.max(0, Math.min(viewGroups.length - 1, n));
  for (var i = 0; i < viewGroups.length; i++)
    viewGroups[i].style.display = (i === current ? '' : 'none');
  var bar = svg.querySelector('.tb-bar');
  if (bar) bar.style.display = (current === 0 ? 'none' : '');
  for (i = 0; i < barButtons.length; i++){
    var b = barButtons[i], on = (+b.dataset.go === current);
    b.querySelector('rect').setAttribute('fill', on ? '#3A3A3A' : '#111111');
  }
}

// ------------------------------------------------------------------ dragging
// same rules as on the source pages: lock is fixed, clone makes a copy when
// dragged (the original stays), none moves, lockvertical only moves sideways
var drag = null;
var cloneSeq = 0;

function toUser(ev){
  var m = svg.getScreenCTM();
  return {x: (ev.clientX - m.e) / m.a, y: (ev.clientY - m.f) / m.d};
}

function topObj(el){
  var g = el && el.closest ? el.closest('g.tb-obj') : null;
  if (!g) return null;
  while (g.parentNode && g.parentNode.classList &&
         g.parentNode.classList.contains('tb-obj')) g = g.parentNode;
  return (g.parentNode && g.parentNode.classList &&
          g.parentNode.classList.contains('tb-view')) ? g : null;
}

function place(g, x, y){
  g.setAttribute('data-x', x);
  g.setAttribute('data-y', y);
  g.setAttribute('transform', 'translate(' + x.toFixed(3) + ' ' + y.toFixed(3) +
    ')');
  var inner = g.querySelector('.tb-xray');
  if (inner) inner.setAttribute('transform', 'translate(' + (-x).toFixed(3) + ' ' +
    (-y).toFixed(3) + ')');
}

function cloneObj(g){
  var c = g.cloneNode(true);
  c.setAttribute('data-lock', 'none');
  c.setAttribute('data-clone', '1');
  var cp = c.querySelector('clipPath');
  if (cp){
    cp.setAttribute('id', 'tbClip' + (++cloneSeq));
    var use = c.querySelector('[clip-path]');
    if (use) use.setAttribute('clip-path', 'url(#tbClip' + cloneSeq + ')');
  }
  g.parentNode.appendChild(c);
  return c;
}

svg.addEventListener('mousedown', function(ev){
  var g = topObj(ev.target);
  if (!g) return;
  var lock = g.getAttribute('data-lock');
  if (lock !== 'none' && lock !== 'clone' && lock !== 'lockvertical') return;
  ev.preventDefault();
  ev.stopPropagation();
  var p = toUser(ev);
  drag = {g: g, lock: lock, x0: p.x, y0: p.y, moved: false,
          bx: parseFloat(g.getAttribute('data-x')),
          by: parseFloat(g.getAttribute('data-y'))};
  document.addEventListener('mousemove', bewegung, false);
  document.addEventListener('mouseup', loslassen, false);
});

function bewegung(ev){
  if (!drag) return;
  ev.preventDefault();
  var p = toUser(ev);
  if (!drag.moved){
    if (Math.abs(p.x - drag.x0) < 4 && Math.abs(p.y - drag.y0) < 4) return;
    drag.moved = true;
    if (drag.lock === 'clone') drag.g = cloneObj(drag.g);
    drag.g.style.cursor = 'grabbing';
  }
  var x = drag.bx + (p.x - drag.x0), y = drag.by + (p.y - drag.y0);
  if (drag.lock === 'lockvertical'){
    // the book may only slide as far as it still covers the page
    var w = parseFloat(drag.g.getAttribute('data-w'));
    var min = PW - w, max = 0;
    x = Math.max(min, Math.min(max, x));
    y = drag.by;
  }
  place(drag.g, x, y);
}

function loslassen(){
  if (!drag) return;
  if (drag.moved) drag.g.style.cursor = '';
  drag = null;
  document.removeEventListener('mousemove', bewegung, false);
  document.removeEventListener('mouseup', loslassen, false);
}

// ------------------------------------------------------------------ clicks
function reset(){
  var v, i, g;
  for (v = 0; v < viewGroups.length; v++){
    // copies away
    var clones = viewGroups[v].querySelectorAll('g.tb-obj[data-clone]');
    for (i = 0; i < clones.length; i++) clones[i].remove();
    // everything that was moved back to its start position
    var objs = viewGroups[v].querySelectorAll('g.tb-obj[data-x0]');
    for (i = 0; i < objs.length; i++){
      g = objs[i];
      place(g, parseFloat(g.getAttribute('data-x0')),
               parseFloat(g.getAttribute('data-y0')));
    }
  }
  while (dienesLayer && dienesLayer.firstChild)
    dienesLayer.removeChild(dienesLayer.firstChild);
}

svg.addEventListener('click', function(ev){
  var t = ev.target, n;
  if (!t.closest) return;
  if (t.closest('.tb-reset')) { reset(); return; }
  n = t.closest('.tb-nav, .tb-btn');
  if (n && n.getAttribute('data-go') !== null) {
    show(+n.getAttribute('data-go')); return;
  }
  n = t.closest('.tb-num');
  if (n) showDienes(+n.getAttribute('data-n'));
});

// ------------------------------------------------------------------ start
buildIndex();
buildPage1();
buildPage2();
buildPage3();
buildBar();
show(0);

})();
