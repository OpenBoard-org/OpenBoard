/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Dice cup widget for OpenBoard.
   A cup holding one to six dice of four kinds: numbers (6 sides), numbers
   (10 sides, drawn as a pentagonal trapezohedron), fractions and mathematical
   symbols. A click on the cup throws all dice, + and - change the count, the
   gear opens the dice settings. Kind, count and values are stored as a widget
   preference (`dice.state`).

   Everything is drawn on the reference box 555 x 500; the viewBox scales it,
   the settings dialog is HTML inside a <foreignObject> and scales with it.
   The five- and six-dice layouts use smaller dice (the cup of the template was
   measured with up to four dice). */
(function(){
'use strict';

var NS = 'http://www.w3.org/2000/svg';

// ------------------------------------------------------------------ language
var I18N = {
  de: {di_title: 'Würfeleinstellungen', di_type: 'Würfeltyp',
       di_numbers6: 'Zahlenwürfel (6 Seiten)', di_numbers10: 'Zahlenwürfel (10 Seiten)',
       di_fractions: 'Brüche Würfel', di_symbols: 'Mathematische Symbole',
       di_mehr: 'Würfel hinzufügen', di_weniger: 'Würfel entfernen',
       di_einst: 'Würfeleinstellungen', di_ok: 'OK', di_cancel: 'Abbrechen'},
  en: {di_title: 'Dice settings', di_type: 'Dice type',
       di_numbers6: 'Number dice (6 sides)', di_numbers10: 'Number dice (10 sides)',
       di_fractions: 'Fraction dice', di_symbols: 'Mathematical symbols',
       di_mehr: 'Add a die', di_weniger: 'Remove a die',
       di_einst: 'Dice settings', di_ok: 'OK', di_cancel: 'Cancel'},
  fr: {di_title: 'Réglages des dés', di_type: 'Type de dé',
       di_numbers6: 'Dés à points (6 faces)', di_numbers10: 'Dés à points (10 faces)',
       di_fractions: 'Dés à fractions', di_symbols: 'Symboles mathématiques',
       di_mehr: 'Ajouter un dé', di_weniger: 'Retirer un dé',
       di_einst: 'Réglages des dés', di_ok: 'OK', di_cancel: 'Annuler'},
  es: {di_title: 'Ajustes de los dados', di_type: 'Tipo de dado',
       di_numbers6: 'Dados de puntos (6 caras)', di_numbers10: 'Dados de puntos (10 caras)',
       di_fractions: 'Dados de fracciones', di_symbols: 'Símbolos matemáticos',
       di_mehr: 'Añadir un dado', di_weniger: 'Quitar un dado',
       di_einst: 'Ajustes de los dados', di_ok: 'Aceptar', di_cancel: 'Cancelar'},
  it: {di_title: 'Impostazioni dei dadi', di_type: 'Tipo di dado',
       di_numbers6: 'Dadi con numeri (6 facce)', di_numbers10: 'Dadi con numeri (10 facce)',
       di_fractions: 'Dadi con frazioni', di_symbols: 'Simboli matematici',
       di_mehr: 'Aggiungi un dado', di_weniger: 'Rimuovi un dado',
       di_einst: 'Impostazioni dei dadi', di_ok: 'OK', di_cancel: 'Annulla'},
  sk: {di_title: 'Nastavenia kociek', di_type: 'Typ kocky',
       di_numbers6: 'Kocky s číslami (6 stien)', di_numbers10: 'Kocky s číslami (10 stien)',
       di_fractions: 'Kocky so zlomkami', di_symbols: 'Matematické symboly',
       di_mehr: 'Pridať kocku', di_weniger: 'Odobrať kocku',
       di_einst: 'Nastavenia kociek', di_ok: 'OK', di_cancel: 'Zrušiť'}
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
var W = 555, H = 500, CX = 272, CY = 250;
var R = 250.0;                          // outer coloured ring
var R_SILVER_OUT = 240.5, R_SILVER_IN = 229.0;
var R_BOWL = 207.0;                     // dark inner field
var EDGE = 122.0;                       // die edge
var PIP_R = 13.0, PIP_A = 24.8, PIP_ROW = 35.0;
var DEPTH = 6.0;                        // thickness of the side edge
var BUTTON_R = 30.0;
var BUTTONS = [[544.0, 318.0, 'plus'], [514.0, 392.0, 'minus'],
               [464.0, 455.0, 'gear']];

var MAX_DICE = 6;
// slots per count (cup centre 272/250); 5 and 6 are laid out with smaller dice
var SLOTS = {
  1: [[300, 300]],
  2: [[330, 148], [143, 274]],
  3: [[159, 199], [375, 183], [299, 356]],
  4: [[150, 190], [318, 190], [178, 348], [358, 352]],
  5: [[172, 170], [272, 170], [372, 170], [222, 330], [322, 330]],
  6: [[172, 170], [272, 170], [372, 170], [172, 330], [272, 330], [372, 330]]
};
var SPIN = [17.0, 26.0, 37.0, 12.0, -8.0, 14.0];
var MANY_FROM = 5;                      // from this count on the dice are smaller
var SMALL = 0.68;

var TYPES = ['numbers6', 'fractions', 'symbols', 'numbers10'];
// order of the rows in the dialog (not the order of the type index)
var DIALOG = ['numbers6', 'numbers10', 'fractions', 'symbols'];

var COLORS = {
  numbers6:  ['#E4F0B4', '#B2D055', '#7FAE33'],
  fractions: ['#9CCEFA', '#3C90F0', '#1F63B8'],
  symbols:   ['#C4AEEF', '#9B7AE0', '#6B47B5'],
  numbers10: ['#F5A57F', '#E2593A', '#B93A20']
};
var EDGE_COLORS = {
  numbers6:  ['#7FAE33', '#5A8624'],
  fractions: ['#2A6FC0', '#1B4F8C'],
  symbols:   ['#6B47B5', '#4A2E85'],
  numbers10: ['#C64A20', '#8C3A18']
};
var RING = {
  numbers6:  ['#DCEBB4', '#BCD77A', '#98B93C'],
  fractions: ['#DCE9F9', '#A6C7EA', '#5E8CBE'],
  symbols:   ['#E1D8F7', '#B49CE8', '#7C59C4'],
  numbers10: ['#FCDCC7', '#EFA87F', '#CB6E36']
};
var WALL = {
  numbers6:  ['#CFDC6A', '#8D9938', '#53582F', '#3A3E28'],
  fractions: ['#9BC3E9', '#4A6E9E', '#33415A', '#2A3242'],
  symbols:   ['#BCA6EA', '#6A4FA0', '#42355C', '#312A44'],
  numbers10: ['#F2B183', '#A85F35', '#5E3A2A', '#3E2A22']
};
var SPAN = {numbers6: 6, numbers10: 10, fractions: 6, symbols: 4};
// operators per language (index = stored value 0..3)
var SIGNS = {
  de: ['\u2212', '\u00b7', ':', '+'],
  en: ['\u2212', '\u00d7', '\u00f7', '+'],
  fr: ['\u2212', '\u00d7', ':', '+'],
  es: ['\u2212', '\u00d7', ':', '+'],
  it: ['\u2212', '\u00d7', ':', '+'],
  sk: ['\u2212', '\u00b7', ':', '+']
};
// pip positions per value; the six has a wider row spacing
var PIPS = {
  1: [[0, 0]],
  2: [[-PIP_A, -PIP_A], [PIP_A, PIP_A]],
  3: [[-PIP_A, -PIP_A], [0, 0], [PIP_A, PIP_A]],
  4: [[-PIP_A, -PIP_A], [PIP_A, -PIP_A], [-PIP_A, PIP_A], [PIP_A, PIP_A]],
  5: [[-PIP_A, -PIP_A], [PIP_A, -PIP_A], [0, 0], [-PIP_A, PIP_A], [PIP_A, PIP_A]],
  6: [[-PIP_A, -PIP_ROW], [PIP_A, -PIP_ROW], [-PIP_A, 0], [PIP_A, 0],
      [-PIP_A, PIP_ROW], [PIP_A, PIP_ROW]]
};

// digits as stroke paths on a 100 x 100 grid -- no font, so the 7 carries its
// crossbar in the German area and nothing depends on the installed fonts
var DIGITS = {
  '0': 'M50,12 C29,12 23,33 23,50 C23,67 29,88 50,88 C71,88 77,67 77,50 C77,33 71,12 50,12 Z',
  '1': 'M42,28 L58,13 L58,88',
  '2': 'M24,30 C24,8 76,8 76,30 C76,47 49,61 24,88 L78,88',
  '3': 'M24,24 C24,6 76,6 76,26 C76,43 58,49 52,50 C70,52 78,59 78,72 C78,92 24,92 24,70',
  '4': 'M62,10 L22,62 L80,62 M62,14 L62,90',
  '5': 'M74,10 L34,10 L30,46 C44,40 78,44 78,68 C78,92 30,92 24,72',
  '6': 'M70,10 C40,14 24,40 24,66 C24,88 76,88 76,66 C76,44 44,42 26,62',
  '7': 'M22,10 L78,10 L44,90',
  '8': 'M50,50 C30,50 26,10 50,10 C74,10 70,50 50,50 C28,50 24,90 50,90 C76,90 72,50 50,50',
  '9': 'M30,90 C60,86 76,60 76,34 C76,12 24,12 24,34 C24,56 56,58 74,38'
};
var DIGIT_BAR = 'M31,52 L67,52';        // crossbar of the German 7
var DIGIT_FOOT = 'M30,88 L74,88';       // foot stroke of the Slovak 1
var DIGIT_PLAIN = 'M58,13 L58,88';      // plain 1 without the flag (English)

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

function valueOf(type, raw){
  if (type === 'numbers6' || type === 'fractions') {
    return Math.max(1, Math.min(6, raw || 1));
  }
  if (type === 'numbers10') return ((raw % 10) + 10) % 10;
  return ((raw % 4) + 4) % 4;
}

function randomValue(type){
  var m = SPAN[type] || 6;
  return (type === 'numbers10' || type === 'symbols')
    ? Math.floor(Math.random() * m)
    : 1 + Math.floor(Math.random() * m);
}


// ------------------------------------------------------------------ defs
function buildDefs(){
  var kids = [], i, t, c, e, r, wg;
  function radial(id, cx, cy, r0, stops, user){
    var g = sv('radialGradient', {id: id, cx: cx, cy: cy, r: r0});
    if (user) g.setAttribute('gradientUnits', 'userSpaceOnUse');
    stops.forEach(function(s){
      g.appendChild(sv('stop', {offset: s[0], 'stop-color': s[1]}));
    });
    return g;
  }
  for (i = 0; i < TYPES.length; i++) {
    t = TYPES[i];
    c = COLORS[t];
    kids.push(radial('dc_body_' + t, 0.32, 0.24, 0.92,
      [[0, c[0]], [0.62, c[1]], [1, c[2]]]));
    e = EDGE_COLORS[t];
    kids.push(sv('linearGradient', {id: 'dc_edge_' + t, x1: 0, y1: 0, x2: 0.4, y2: 1},
      [sv('stop', {offset: 0, 'stop-color': e[0]}),
       sv('stop', {offset: 1, 'stop-color': e[1]})]));
    r = RING[t];
    kids.push(radial('dc_ring_' + t, 0.36, 0.18, 0.95,
      [[0, r[0]], [0.5, r[1]], [1, r[2]]]));
    wg = WALL[t];
    kids.push(radial('dc_wall_' + t, CX, CY, 229,
      [[0.912, wg[3]], [0.938, wg[2]], [0.965, wg[1]], [0.982, wg[0]],
       [1, wg[0]]], true));
  }
  kids.push(sv('linearGradient', {id: 'dc_silver', x1: 0.1, y1: 0, x2: 0.9, y2: 1},
    [sv('stop', {offset: 0, 'stop-color': '#DDE3EC'}),
     sv('stop', {offset: 0.4, 'stop-color': '#B2BAC9'}),
     sv('stop', {offset: 0.75, 'stop-color': '#CDD4E0'}),
     sv('stop', {offset: 1, 'stop-color': '#E6EBF3'})]));
  kids.push(radial('dc_bowl', 0.44, 0.34, 0.9,
    [[0, '#312E39'], [0.7, '#2D2A34'], [1, '#26242C']]));
  kids.push(sv('clipPath', {id: 'dc_clip'},
    sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R_BOWL)})));
  return sv('defs', null, kids);
}


// ------------------------------------------------------------------ pieces
function buildButton(x, y, kind, label, title){
  var r = BUTTON_R, icon;
  if (kind === 'plus') {
    icon = sv('path', {d: 'M-11,0 L11,0 M0,-11 L0,11', stroke: '#E8EAF0',
      'stroke-width': '5', 'stroke-linecap': 'round', fill: 'none'});
  } else if (kind === 'minus') {
    icon = sv('path', {d: 'M-12,0 L12,0', stroke: '#B9BFC9',
      'stroke-width': '6', 'stroke-linecap': 'round', fill: 'none'});
  } else {
    // gear silhouette: saw-tooth ring, hole via evenodd
    var pts = [], i, a, rr, d;
    for (i = 0; i < 16; i++) {
      a = i * 360.0 / 16 * Math.PI / 180;
      rr = (i % 2 === 0) ? r * 0.74 : r * 0.74 * 0.78;
      pts.push(n2(rr * Math.sin(a)) + ',' + n2(-rr * Math.cos(a)));
    }
    d = 'M' + pts.join(' L') + ' Z';
    icon = sv('g', null, [
      sv('path', {d: d, fill: '#C9CFD8', 'fill-rule': 'evenodd'}),
      sv('circle', {r: n2(r * 0.26), fill: '#2E2C36'})
    ]);
  }
  return sv('g', {class: 'dc-btn', 'data-dc-cmd': kind, role: 'button',
    transform: 'translate(' + n2(x) + ' ' + n2(y) + ')'}, [
    sv('title', null, title || label),
    sv('circle', {r: n2(r), fill: '#2E2C36', stroke: '#8F96A2', 'stroke-width': '1.4'}),
    sv('circle', {r: n2(r - 3.5), fill: 'none', stroke: '#000000',
      'stroke-opacity': '0.35', 'stroke-width': '1.6'}),
    icon
  ]);
}

// one die: shadow, side edge, body, and the contents of all four kinds; the
// visible content is switched by setContent()
function buildDie(nr){
  var k = EDGE / 2.0, i, pips = [];
  for (i = 0; i < 6; i++) {
    pips.push(sv('circle', {class: 'dc-pip', cx: 0, cy: 0, r: n2(PIP_R),
      fill: '#FFFFFF', style: 'display:none'}));
  }
  return sv('g', {class: 'dc-die', 'data-nr': nr,
    transform: 'translate(0 0) rotate(0) scale(1)', style: 'display:none'}, [
    sv('ellipse', {cx: 3, cy: 8, rx: n2(k * 0.92), ry: n2(k * 0.92),
      fill: '#000000', opacity: '0.10'}),
    sv('rect', {class: 'dc-side', x: n2(-k + DEPTH), y: n2(-k + DEPTH + 3),
      width: n2(EDGE), height: n2(EDGE), rx: 17, fill: 'url(#dc_edge_numbers6)'}),
    sv('rect', {class: 'dc-body', x: n2(-k), y: n2(-k), width: n2(EDGE),
      height: n2(EDGE), rx: 17, fill: 'url(#dc_body_numbers6)', stroke: '#4A4A56',
      'stroke-opacity': '0.25', 'stroke-width': '1'}),
    sv('g', {class: 'dc-poly', style: 'display:none'}),
    sv('g', {class: 'dc-pips'}, pips),
    sv('g', {class: 'dc-frac', style: 'display:none'}, [
      sv('g', {class: 'dc-frac-z'}),
      sv('rect', {x: -22, y: -2.5, width: 44, height: 5, rx: 2.5, fill: '#FFFFFF'}),
      sv('g', {class: 'dc-frac-n'})
    ]),
    sv('g', {class: 'dc-sym', style: 'display:none'}, [
      sv('text', {class: 'dc-symt', x: 0, y: 0, 'text-anchor': 'middle',
        'dominant-baseline': 'central', 'font-family': 'Arial,Helvetica,sans-serif',
        'font-size': '72', 'font-weight': '700', fill: '#FFFFFF'}, '+'),
      sv('circle', {class: 'dc-dot', 'data-pk': '1', cx: 0, cy: 0, r: 12,
        fill: '#FFFFFF', style: 'display:none'}),
      sv('circle', {class: 'dc-dot', 'data-pk': '2', cx: 0, cy: 15, r: 12,
        fill: '#FFFFFF', style: 'display:none'})
    ])
  ]);
}

function htmlBox(attrs, html){
  var fo = sv('foreignObject', attrs);
  var host = document.createElement('div');
  host.className = 'dc-fo';
  host.innerHTML = html;
  fo.appendChild(host);
  return fo;
}

function buildDialog(){
  var rows = DIALOG.map(function(t){
    return '<label class="dc-row"><span>' + T['di_' + t] + '</span>' +
      '<input type="radio" name="dc_type" data-dc-type="' + t + '"></label>';
  }).join('');
  var html =
    '<div class="dc-dlg">' +
      '<div class="dc-title">' + T.di_title + '</div>' +
      '<div class="dc-body">' +
        '<div class="dc-left">' +
          '<div class="dc-hint">' + T.di_type + '</div>' + rows +
        '</div>' +
        '<div class="dc-right">' +
          '<div class="dc-pv" data-type="numbers6"><div class="dc-pv-die">' +
            '<i class="dc-pv-pip"></i><span class="dc-pv-num">1</span>' +
            '<span class="dc-pv-frac"><b>1</b><i></i><em>1</em></span>' +
            '<span class="dc-pv-sym">+</span>' +
          '</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="dc-foot">' +
        '<button type="button" class="dc-btn2 dc-ok" data-dc-cmd="ok">' + T.di_ok + '</button>' +
        '<button type="button" class="dc-btn2" data-dc-cmd="cancel">' + T.di_cancel + '</button>' +
      '</div>' +
    '</div>';
  return htmlBox({class: 'dc-dlgwrap', x: '42', y: '112', width: '470',
    height: '276', style: 'display:none'}, html);
}


// ------------------------------------------------------------------ build
function buildCup(){
  var parts = [], i, a1, a2, rm, width, px1, py1, px2, py2;

  parts.push(buildDefs());

  // silver plate on the ring on which the three buttons sit (thick arc)
  rm = (240.0 + 322.0) / 2.0;
  width = 322.0 - 240.0;
  a1 = 4.0 * Math.PI / 180;
  a2 = 58.0 * Math.PI / 180;
  px1 = CX + rm * Math.cos(a1); py1 = CY + rm * Math.sin(a1);
  px2 = CX + rm * Math.cos(a2); py2 = CY + rm * Math.sin(a2);
  parts.push(sv('path', {class: 'dc-plate',
    d: 'M' + n2(px1) + ',' + n2(py1) + ' A' + n2(rm) + ',' + n2(rm) + ' 0 0 1 ' +
       n2(px2) + ',' + n2(py2), fill: 'none', stroke: 'url(#dc_silver)',
    'stroke-width': n2(width), 'stroke-linecap': 'round'}));

  // cup: shadow, coloured ring, silver band, inner wall, dark bowl
  parts.push(sv('circle', {cx: n2(CX), cy: n2(CY + 7), r: n2(R),
    fill: '#000000', opacity: '0.07'}));
  parts.push(sv('circle', {class: 'dc-ring', cx: n2(CX), cy: n2(CY), r: n2(R),
    fill: 'url(#dc_ring_numbers6)', stroke: '#6E7A6A', 'stroke-width': '2'}));
  parts.push(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2((R_SILVER_OUT + R_SILVER_IN) / 2.0),
    fill: 'none', stroke: 'url(#dc_silver)',
    'stroke-width': n2(R_SILVER_OUT - R_SILVER_IN)}));
  parts.push(sv('circle', {class: 'dc-wall', cx: n2(CX), cy: n2(CY),
    r: n2(R_SILVER_IN), fill: 'url(#dc_wall_numbers6)'}));
  parts.push(sv('circle', {class: 'dc-bowl', cx: n2(CX), cy: n2(CY), r: n2(R_BOWL),
    fill: 'url(#dc_bowl)', stroke: '#59566A', 'stroke-width': '1.6'}));

  // the dice, clipped to the inner field so none lies on the ring
  var dice = sv('g', {class: 'dc-field', 'clip-path': 'url(#dc_clip)'});
  for (i = 1; i <= MAX_DICE; i++) dice.appendChild(buildDie(i));
  parts.push(dice);

  parts.push(buildButton(BUTTONS[0][0], BUTTONS[0][1], 'plus', null, T.di_mehr));
  parts.push(buildButton(BUTTONS[1][0], BUTTONS[1][1], 'minus', null, T.di_weniger));
  parts.push(buildButton(BUTTONS[2][0], BUTTONS[2][1], 'gear', null, T.di_einst));
  parts.push(buildDialog());
  return parts;
}


// ------------------------------------------------------------------ state
var PREF = 'dice.state';
var svg = document.getElementById('dc');
var st = {type: 'numbers6', n: 2, values: [1, 1, 1, 1, 1, 1], busy: false};

function save(){
  var s = JSON.stringify({type: st.type, n: st.n, values: st.values.slice()});
  try {
    if (window.sankore && window.sankore.setPreference) {
      window.sankore.setPreference(PREF, s);
    }
  } catch (e) {}
}

function apply(v){
  var o = null, i;
  if (!v) return false;
  try { o = (typeof v === 'string') ? JSON.parse(v) : v; } catch (e) {}
  if (!o || typeof o !== 'object') return false;
  if (TYPES.indexOf(o.type) >= 0) st.type = o.type;
  var n = Number(o.n);
  if (isFinite(n)) st.n = Math.max(1, Math.min(MAX_DICE, Math.round(n)));
  if (Object.prototype.toString.call(o.values) === '[object Array]') {
    for (i = 0; i < MAX_DICE; i++) {
      var w = Number(o.values[i]);
      if (isFinite(w)) st.values[i] = w;
    }
  }
  return true;
}

function load(){
  try {
    if (window.sankore && window.sankore.preference) {
      window.sankore.preference(PREF, '', function(v){
        apply(v); layoutDice(); draw();
      });
    } else if (window.sankore && window.sankore.async &&
               window.sankore.async.preference) {
      window.sankore.async.preference(PREF, '').then(function(v){
        apply(v); layoutDice(); draw();
      });
    }
  } catch (e) {}
}


// ------------------------------------------------------------------ dice face
// The ten-sider: pentagonal trapezohedron, ten kite faces (five above, five
// below), the front face carries the rolled value, opposite faces add up to 9.
function drawDigit(box, digit, cx, cy, height, angle){
  var s = height / 78.0;
  var g = sv('g', {transform: 'translate(' + cx.toFixed(2) + ' ' + cy.toFixed(2) +
    ') rotate(' + (angle || 0).toFixed(1) + ') scale(' + s.toFixed(4) +
    ') translate(-50,-50)'});
  g.appendChild(sv('path', {d: (String(digit) === '1' && LANG === 'en')
    ? DIGIT_PLAIN : (DIGITS[String(digit)] || ''), fill: 'none',
    stroke: '#FFFFFF', 'stroke-width': 15, 'stroke-linecap': 'round',
    'stroke-linejoin': 'round'}));
  if (String(digit) === '7' && (LANG === 'de' || LANG === 'it' || LANG === 'sk')) {
    g.appendChild(sv('path', {d: DIGIT_BAR, fill: 'none', stroke: '#FFFFFF',
      'stroke-width': 15, 'stroke-linecap': 'round'}));
  }
  if (String(digit) === '1' && (LANG === 'sk' || LANG === 'fr' || LANG === 'es')) {
    g.appendChild(sv('path', {d: DIGIT_FOOT, fill: 'none', stroke: '#FFFFFF',
      'stroke-width': 15, 'stroke-linecap': 'round'}));
  }
  box.appendChild(g);
}

function polyArea(pts){
  var a = 0, i, q;
  for (i = 0; i < pts.length; i++) {
    q = pts[(i + 1) % pts.length];
    a += pts[i][0] * q[1] - q[0] * pts[i][1];
  }
  return Math.abs(a) / 2;
}

function drawPoly(box, value){
  if (!box) return;
  while (box.firstChild) box.removeChild(box.firstChild);
  var Rr = 66, D = 0.26, Hh = 0.88, TILT = 20 * Math.PI / 180;
  var equator = [], i, k, a, top, bottom, cs, sn, faces, geoms, face, pts, p3;
  for (k = 0; k < 10; k++) {
    a = (-90 + k * 36) * Math.PI / 180;
    equator.push([Math.cos(a), (k % 2 === 0 ? D : -D), Math.sin(a)]);
  }
  top = [0, Hh, 0]; bottom = [0, -Hh, 0];
  cs = Math.cos(TILT); sn = Math.sin(TILT);
  function project(p){
    var y = p[1] * cs - p[2] * sn, z = p[1] * sn + p[2] * cs;
    return [p[0] * Rr, -y * Rr, z];
  }
  function turn(p){
    var y = p[1] * cs - p[2] * sn, z = p[1] * sn + p[2] * cs;
    return [p[0], y, z];
  }
  faces = [];
  for (i = 0; i < 5; i++) {
    faces.push({key: 'o' + i, pts: [top, equator[(2 * i) % 10],
      equator[(2 * i + 1) % 10], equator[(2 * i + 2) % 10]]});
    faces.push({key: 'u' + i, pts: [bottom, equator[(2 * i + 1) % 10],
      equator[(2 * i + 2) % 10], equator[(2 * i + 3) % 10]]});
  }
  geoms = faces.map(function(f){
    pts = f.pts.map(project);
    p3 = f.pts.map(turn);
    var u = [p3[1][0] - p3[0][0], p3[1][1] - p3[0][1], p3[1][2] - p3[0][2]];
    var w = [p3[2][0] - p3[0][0], p3[2][1] - p3[0][1], p3[2][2] - p3[0][2]];
    var nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2],
               u[0] * w[1] - u[1] * w[0]];
    var len = Math.sqrt(nrm[0] * nrm[0] + nrm[1] * nrm[1] + nrm[2] * nrm[2]) || 1;
    var z = 0;
    pts.forEach(function(p){ z += p[2] / pts.length; });
    return {key: f.key, pts: pts, tip: pts[0], nz: Math.abs(nrm[2] / len), z: z};
  });
  var front = geoms[0];
  geoms.forEach(function(gm){ if (gm.z > front.z) front = gm; });
  var idx = (front.key.charAt(0) === 'o')
    ? +front.key.slice(1) : ((+front.key.slice(1) - 2 + 5) % 5);
  var numbers = {}, topKey = 'o' + idx, bottomKey = 'u' + ((idx + 2) % 5);
  if (front.key === topKey) {
    numbers[topKey] = value;
    numbers[bottomKey] = (9 - value + 10) % 10;
  } else {
    numbers[bottomKey] = value;
    numbers[topKey] = (9 - value + 10) % 10;
  }
  var pairs = [[0, 9], [1, 8], [2, 7], [3, 6], [4, 5]], free = [], fi = 0, val;
  pairs.forEach(function(p){ if (p.indexOf(value) < 0) free.push(p[0]); });
  for (i = 0; i < 5; i++) {
    if (i === idx) continue;
    val = free[fi++];
    numbers['o' + i] = val;
    numbers['u' + ((i + 2) % 5)] = (9 - val) % 10;
  }
  // a front face in the lower half stands on its head: rotate the whole body
  if (front.key.charAt(0) === 'u') box.setAttribute('transform', 'rotate(180)');
  else box.removeAttribute('transform');
  geoms.sort(function(x, y){ return x.z - y.z; });
  geoms.forEach(function(gm){
    var t = gm.nz;
    var color = (t > 0.85) ? '#F9AE79' : ((t > 0.62) ? '#EE8850' :
                ((t > 0.40) ? '#D96A38' : '#B4451B'));
    box.appendChild(sv('path', {
      d: 'M' + gm.pts.map(function(p){
        return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L') + ' Z',
      fill: color, stroke: '#8C3A18', 'stroke-width': 0.7,
      'stroke-opacity': 0.5}));
  });
  geoms.forEach(function(gm){
    if (gm.z < 0.15) return;
    var area = polyArea(gm.pts);
    if (area < 350) return;
    var cx = 0, cy = 0;
    gm.pts.forEach(function(p){ cx += p[0] / gm.pts.length; cy += p[1] / gm.pts.length; });
    var ux = gm.tip[0] - cx, uy = gm.tip[1] - cy;
    var angle = Math.atan2(ux, -uy) * 180 / Math.PI;
    var isFront = (gm === geoms[geoms.length - 1]);
    var height = isFront ? Math.min(40, 0.8 * Math.sqrt(area))
                         : Math.min(20, 0.45 * Math.sqrt(area));
    drawDigit(box, numbers[gm.key], cx, cy, height, angle);
  });
}

function setPips(el, value){
  var pips = el.querySelectorAll('.dc-pip');
  var pos = PIPS[Math.max(1, Math.min(6, value))] || [[0, 0]], i, p;
  for (i = 0; i < pips.length; i++) {
    p = pos[i];
    if (p) {
      pips[i].style.display = '';
      pips[i].setAttribute('cx', p[0]);
      pips[i].setAttribute('cy', p[1]);
    } else {
      pips[i].style.display = 'none';
    }
  }
}

function setSymbol(grp, ch){
  var txt = grp.querySelector('.dc-symt');
  var p1 = grp.querySelector('[data-pk="1"]');
  var p2 = grp.querySelector('[data-pk="2"]');
  var isDot = (ch === '\u00b7' || ch === ':');
  if (txt) txt.textContent = isDot ? '' : ch;
  if (p1) {
    p1.style.display = isDot ? '' : 'none';
    p1.setAttribute('cy', ch === ':' ? -15 : 0);
  }
  if (p2) p2.style.display = (ch === ':') ? '' : 'none';
}

// fraction digits are stroke paths too, so the 1 follows the language
function zeichneBruch(box, digit, y){
  if (!box) return;
  while (box.firstChild) box.removeChild(box.firstChild);
  drawDigit(box, digit, 0, y, 30, 0);
}

// content of one die (value, colours, visibility of the kind); the position
// (transform) is not touched here
function setContent(el, type, value){
  el.setAttribute('data-value', value);
  var poly = (type === 'numbers10');
  var body = el.querySelector('.dc-body'), side = el.querySelector('.dc-side');
  body.setAttribute('fill', 'url(#dc_body_' + type + ')');
  side.setAttribute('fill', 'url(#dc_edge_' + type + ')');
  // the ten-sider is the polyhedron alone: the square body and its edge are hidden
  body.style.display = poly ? 'none' : '';
  side.style.display = poly ? 'none' : '';
  el.querySelector('.dc-poly').style.display = poly ? '' : 'none';
  var blocks = el.querySelectorAll('.dc-pips,.dc-frac,.dc-sym'), i;
  for (i = 0; i < blocks.length; i++) blocks[i].style.display = 'none';
  if (type === 'numbers6') {
    el.querySelector('.dc-pips').style.display = '';
    setPips(el, value);
  } else if (type === 'numbers10') {
    drawPoly(el.querySelector('.dc-poly'), value);
  } else if (type === 'fractions') {
    var f = el.querySelector('.dc-frac');
    f.style.display = '';
    zeichneBruch(f.querySelector('.dc-frac-z'), '1', -24);
    zeichneBruch(f.querySelector('.dc-frac-n'), String(value), 25);
  } else {
    var s = el.querySelector('.dc-sym');
    s.style.display = '';
    var set = SIGNS[LANG] || SIGNS.en;
    setSymbol(s, set[value] || '');
  }
}

// position of a die: slot, rotation and (for five and six dice) the scale
function place(el, x, y, angle, scale){
  el.setAttribute('data-x0', x);
  el.setAttribute('data-y0', y);
  el.setAttribute('data-rot', angle);
  el.setAttribute('transform', 'translate(' + n2(x) + ' ' + n2(y) + ') rotate(' +
    n2(angle) + ')' + (scale && scale !== 1 ? ' scale(' + scale + ')' : ''));
}

function scaleOf(count){ return count >= MANY_FROM ? SMALL : 1; }

// lay all dice on the slots of the current count (no throw)
function layoutDice(){
  var list = svg.querySelectorAll('.dc-die'), i, el, slot, k = scaleOf(st.n);
  var slots = SLOTS[st.n] || SLOTS[1];
  for (i = 0; i < list.length; i++) {
    el = list[i];
    slot = slots[i];
    if (!slot) continue;
    place(el, slot[0], slot[1], SPIN[i], k);
  }
}

function draw(){
  var list = svg.querySelectorAll('.dc-die'), i, el;
  var ring = svg.querySelector('.dc-ring'), wall = svg.querySelector('.dc-wall');
  if (ring) ring.setAttribute('fill', 'url(#dc_ring_' + st.type + ')');
  if (wall) wall.setAttribute('fill', 'url(#dc_wall_' + st.type + ')');
  for (i = 0; i < list.length; i++) {
    el = list[i];
    if (i < st.n) {
      el.style.display = '';
      setContent(el, st.type, valueOf(st.type, st.values[i]));
    } else {
      el.style.display = 'none';
    }
  }
}

// one throw: the result and the final positions are fixed at once; the eight
// steps after that only show the way there (wobbling values and positions)
function throwDice(){
  if (st.busy) return;
  var slots = SLOTS[st.n] || SLOTS[1], k = scaleOf(st.n);
  var many = (st.n >= MANY_FROM);
  var jitter = many ? 6 : 12;
  var targets = [], places = [], i, p, d;
  for (i = 0; i < MAX_DICE; i++) {
    targets.push(randomValue(st.type));
    p = slots[i] || [CX, CY];
    places.push([p[0] + (Math.random() * 2 - 1) * jitter,
                 p[1] + (Math.random() * 2 - 1) * jitter,
                 SPIN[i] * (many ? 0.3 : 1) + (Math.random() * 2 - 1) * (many ? 6 : 40)]);
  }
  st.values = targets.slice();
  applyPlaces(places, k);
  draw();
  st.busy = true;
  var step = 0, steps = 8, list = svg.querySelectorAll('.dc-die');
  function tick(){
    step++;
    if (step >= steps) {
      applyPlaces(places, k);
      draw();
      st.busy = false;
      save();
      return;
    }
    for (d = 0; d < list.length; d++) {
      if (d >= st.n) continue;
      var x0 = +list[d].getAttribute('data-x0') || 0;
      var y0 = +list[d].getAttribute('data-y0') || 0;
      place(list[d], x0 + (Math.random() * 2 - 1) * 26,
            y0 + (Math.random() * 2 - 1) * 20,
            (Math.random() * 2 - 1) * (many ? 10 : 70), k);
      setContent(list[d], st.type, randomValue(st.type));
    }
    setTimeout(tick, 60);
  }
  setTimeout(tick, 20);
}

function applyPlaces(places, k){
  var list = svg.querySelectorAll('.dc-die'), i;
  for (i = 0; i < list.length; i++) {
    if (places[i]) place(list[i], places[i][0], places[i][1], places[i][2], k);
  }
}

// + and -: change the count; a new die shows the value that is stored
function setCount(delta){
  var old = st.n;
  st.n = Math.max(1, Math.min(MAX_DICE, st.n + delta));
  if (st.n === old) return;
  layoutDice();
  draw();
  save();
}


// ------------------------------------------------------------------ dialog
function dlgBox(){ return svg.querySelector('.dc-dlgwrap'); }

function dlgShow(show){
  var box = dlgBox();
  if (!box) return;
  if (show) {
    var radios = box.querySelectorAll('[data-dc-type]'), i;
    for (i = 0; i < radios.length; i++) {
      radios[i].checked = (radios[i].getAttribute('data-dc-type') === st.type);
    }
    var pv = box.querySelector('.dc-pv');
    if (pv) pv.setAttribute('data-type', st.type);
  }
  box.style.display = show ? '' : 'none';
}

function dlgOk(){
  var box = dlgBox();
  var r = box.querySelector('[data-dc-type]:checked');
  if (r) {
    var t = r.getAttribute('data-dc-type');
    if (TYPES.indexOf(t) >= 0) st.type = t;
  }
  dlgShow(false);
  draw();
  save();
}


// ------------------------------------------------------------------ build
var parts = buildCup(), i;
for (i = 0; i < parts.length; i++) svg.appendChild(parts[i]);
layoutDice();
draw();
load();

svg.addEventListener('change', function(ev){
  var el = ev.target, box = dlgBox();
  if (!el.getAttribute || !el.getAttribute('data-dc-type') || !box) return;
  var pv = box.querySelector('.dc-pv');
  if (pv) pv.setAttribute('data-type', el.getAttribute('data-dc-type'));
});

svg.addEventListener('click', function(ev){
  var el = ev.target, cmd = null;
  for (i = 0; i < 5 && el && el !== svg; i++) {
    if (el.getAttribute && el.getAttribute('data-dc-cmd')) {
      cmd = el.getAttribute('data-dc-cmd');
      break;
    }
    el = el.parentNode;
  }
  if (cmd) {
    ev.stopPropagation();
    if (cmd === 'plus') setCount(1);
    else if (cmd === 'minus') setCount(-1);
    else if (cmd === 'gear') dlgShow(true);
    else if (cmd === 'cancel') dlgShow(false);
    else if (cmd === 'ok') dlgOk();
    return;
  }
  // a click on the cup throws all dice
  throwDice();
});

})();
