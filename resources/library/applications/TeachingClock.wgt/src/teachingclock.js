/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Teaching clock widget for OpenBoard.
   Twelve coloured number discs, a minute dial that can be shown or hidden and
   two hands the user can drag; from the first drag on the hands are coupled
   like on a real clock (the hour hand follows the minute hand twelve times
   with it). The hand angles and the minute dial are stored as a widget
   preference (`teachingclock.state`), so the clock comes back as it was left.

   Everything is drawn on the reference box 564 x 461; the SVG viewBox scales
   the whole drawing, the hand angle is measured in screen space via the CTM. */
(function(){
'use strict';

var NS = 'http://www.w3.org/2000/svg';

// ------------------------------------------------------------------ language
var I18N = {
  de: {lm_zeigen: 'Minutenblatt zeigen', lm_verbergen: 'Minutenblatt verbergen'},
  en: {lm_zeigen: 'Show minutes dial', lm_verbergen: 'Hide minutes dial'},
  fr: {lm_zeigen: 'Afficher le cadran des minutes',
       lm_verbergen: 'Masquer le cadran des minutes'},
  es: {lm_zeigen: 'Mostrar la esfera de minutos',
       lm_verbergen: 'Ocultar la esfera de minutos'},
  it: {lm_zeigen: 'Mostra il quadrante dei minuti',
       lm_verbergen: 'Nascondi il quadrante dei minuti'}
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
var W = 564, H = 461, CX = 282, CY = 230.5;
var R = 226.5, R_INNER = 213;
var R_NUMBER = 160.8, R_DISC = 28.5;
var R_MIN_CIRCLE = 117.8, R_MIN_NUMBER = 85.6;
// the minute hand stops short of the hour digits (band starts at 160.8 - 12.7)
var MIN_LEN = 146, MIN_W = 24, HOUR_LEN = 88, HOUR_W = 18;
var MIN_HEAD = 23, HOUR_HEAD = 15, HUB = 9.4;
var BTN = {cx: 444, cy: 408, w: 88, h: 54, tilt: -36};

// disc colours [light, medium, dark, border]
var COLORS = {
  red:   ['#F4694F', '#DC3B22', '#B42A12', '#A82A10'],
  blue:  ['#86CFEC', '#4AA6DC', '#2E86BC', '#2E7FB0'],
  green: ['#AAD468', '#7FB63A', '#5E9426', '#4F8222']
};
// colour of each hour disc
// blue, green, red repeating: the quarters (3, 6, 9, 12) are red
var DISC = {1: 'blue', 2: 'green', 3: 'red', 4: 'blue', 5: 'green', 6: 'red',
            7: 'blue', 8: 'green', 9: 'red', 10: 'blue', 11: 'green', 12: 'red'};

// digits as stroke paths on a 100 x 100 grid (y downwards) -- no font, no
// font metrics, so the clock looks the same on every machine
var DIGIT_PATHS = {
  '0': 'M50,12 C29,12 23,33 23,50 C23,67 29,88 50,88 C71,88 77,67 77,50 ' +
       'C77,33 71,12 50,12 Z',
  '1': 'M35,32 L56,12 L56,88',
  '2': 'M24,30 C24,8 76,8 76,30 C76,47 49,61 24,88 L78,88',
  '3': 'M24,24 C24,6 76,6 76,26 C76,43 58,49 52,50 C70,52 78,59 78,72 ' +
       'C78,92 24,92 24,70',
  '4': 'M62,10 L22,62 L80,62 M62,14 L62,90',
  '5': 'M74,10 L34,10 L30,46 C44,40 78,44 78,68 C78,92 30,92 24,72',
  '6': 'M70,10 C40,14 24,40 24,66 C24,88 76,88 76,66 C76,44 44,42 26,62',
  '7': 'M22,10 L78,10 L44,90',
  '8': 'M50,50 C30,50 26,10 50,10 C74,10 70,50 50,50 C28,50 24,90 50,90 ' +
       'C76,90 72,50 50,50',
  '9': 'M30,90 C60,86 76,60 76,34 C76,12 24,12 24,34 C24,56 56,58 74,38'
};
var DIGIT_STROKE = 17.0;
var DIGIT_ADVANCE = 58.0;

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

// a sequence of digits as stroke paths, centred around (0, 0)
function numberSvg(text, height, fill, border, borderWidth, thickness){
  var s = height / 78.0;
  var d = (thickness == null) ? DIGIT_STROKE : thickness;
  var n = Math.max(1, text.length);
  var g = sv('g', {'fill': 'none', 'stroke-linecap': 'round',
                   'stroke-linejoin': 'round'});
  var i, ch, path, dx, gg;
  for (i = 0; i < n; i++) {
    ch = text.charAt(i);
    path = DIGIT_PATHS[ch];
    if (!path) continue;
    dx = (i - (n - 1) / 2.0) * DIGIT_ADVANCE * s - 50 * s;
    gg = sv('g', {transform: 'translate(' + n2(dx) + ' ' + n2(-50 * s) + ') ' +
                  'scale(' + s.toFixed(4) + ')'});
    if (border) {
      gg.appendChild(sv('path', {d: path, stroke: border,
        'stroke-width': n2(d + 2 * borderWidth / s)}));
    }
    gg.appendChild(sv('path', {d: path, stroke: fill,
      'stroke-width': n2(d)}));
    g.appendChild(gg);
  }
  return g;
}


// ------------------------------------------------------------------ drawing
function buildDefs(){
  function radial(id, cx, cy, r, stops){
    var g = sv('radialGradient', {id: id, cx: cx, cy: cy, r: r});
    stops.forEach(function(s){
      g.appendChild(sv('stop', {offset: s[0], 'stop-color': s[1]}));
    });
    return g;
  }
  function linear(id, stops){
    var g = sv('linearGradient', {id: id, x1: 0, y1: 0, x2: 0, y2: 1});
    stops.forEach(function(s){
      g.appendChild(sv('stop', {offset: s[0], 'stop-color': s[1]}));
    });
    return g;
  }
  var kids = [
    radial('lm_body', 0.36, 0.24, 0.9, [[0, '#FFF58C'], [0.55, '#F8E860'],
      [1, '#EFD64B']])
  ];
  Object.keys(COLORS).forEach(function(name){
    var c = COLORS[name];
    kids.push(radial('lm_' + name, 0.36, 0.26, 0.86,
      [[0, c[0]], [0.55, c[1]], [1, c[2]]]));
  });
  kids.push(linear('lm_min', [[0, '#F6B25A'], [1, '#E27C28']]));
  kids.push(linear('lm_hour', [[0, '#C4552F'], [1, '#A32C18']]));
  return sv('defs', null, kids);
}

function buildButton(){
  var r = BTN.w / 2.0;

  function arrow(visible, mirrored){
    var rr = 13.0, s = 5.4, a1 = 290 * Math.PI / 180;
    var x0 = 0, y0 = -rr;
    var x1 = rr * Math.sin(a1), y1 = -rr * Math.cos(a1);
    var tx = Math.cos(a1), ty = Math.sin(a1);       // tangent (clockwise)
    var nx = Math.sin(a1), ny = -Math.cos(a1);      // radially outwards
    var head = 'M' + n2(x1 + tx * s) + ',' + n2(y1 + ty * s) +
      ' L' + n2(x1 - tx * s * 0.2 + nx * s) + ',' + n2(y1 - ty * s * 0.2 + ny * s) +
      ' L' + n2(x1 - tx * s * 0.2 - nx * s) + ',' + n2(y1 - ty * s * 0.2 - ny * s) + ' Z';
    return sv('g', {class: visible ? 'lm-ic-an' : 'lm-ic-aus',
      transform: mirrored ? 'scale(-1 1)' : 'translate(0 0)', fill: 'none'},
      [
        sv('path', {d: 'M' + n2(x0) + ',' + n2(y0) + ' A' + n2(rr) + ',' + n2(rr) +
          ' 0 1 1 ' + n2(x1) + ',' + n2(y1), stroke: '#C2701C',
          'stroke-width': '5.8', 'stroke-linecap': 'round'}),
        sv('path', {d: head, fill: '#C2701C', stroke: 'none'})
      ]);
  }

  return sv('g', {class: 'lm-knopf', 'data-lm-cmd': 'dial', role: 'button',
    transform: 'translate(' + n2(BTN.cx) + ' ' + n2(BTN.cy) + ') rotate(' +
               n2(BTN.tilt) + ')'},
    [
      sv('title', null, T.lm_zeigen),
      sv('rect', {x: n2(-r), y: n2(-BTN.h / 2), width: n2(BTN.w),
        height: n2(BTN.h), rx: n2(BTN.h / 2), fill: 'url(#lm_body)',
        stroke: '#E0B23C', 'stroke-width': '3'}),
      arrow(true, false),
      arrow(false, true)
    ]);
}

function build(){
  var parts = [], i, hour, a, x, y, color, c, g;

  parts.push(buildDefs());

  // soft shadow and case
  parts.push(sv('circle', {cx: n2(CX), cy: n2(CY + 6), r: n2(R),
    fill: '#000000', opacity: '0.06'}));
  parts.push(sv('circle', {class: 'lm-case', cx: n2(CX), cy: n2(CY), r: n2(R),
    fill: 'url(#lm_body)', stroke: '#E0B23C', 'stroke-width': '3.5'}));
  parts.push(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R - 10), fill: 'none',
    stroke: '#EDCE58', 'stroke-width': '19', opacity: '0.75'}));
  parts.push(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R_INNER), fill: 'none',
    stroke: '#F6E075', 'stroke-width': '3', opacity: '0.5'}));

  // twelve number discs; the coloured disc lies behind the hands, the digit
  // is added later in front of them
  var digits = [];
  for (i = 1; i <= 12; i++) {
    hour = i;
    a = hour * 30 * Math.PI / 180;
    x = CX + R_NUMBER * Math.sin(a);
    y = CY - R_NUMBER * Math.cos(a);
    color = DISC[hour];
    c = COLORS[color];
    parts.push(sv('circle', {class: 'lm-disc', cx: n2(x), cy: n2(y),
      r: n2(R_DISC), fill: 'url(#lm_' + color + ')', stroke: c[2],
      'stroke-width': '1.5'}));
    digits.push(sv('g', {transform: 'translate(' + n2(x) + ' ' + n2(y) + ')'},
      numberSvg(String(hour), 20.4, '#FFFFFF', c[3], 3.0)));
  }

  // minute dial: sixty dots (pathLength normalises the dash pattern to exactly
  // one dot per minute) and the numbers 5..60
  g = sv('g', {class: 'lm-dial'});
  g.appendChild(sv('circle', {class: 'lm-dots', cx: n2(CX), cy: n2(CY),
    r: n2(R_MIN_CIRCLE), fill: 'none', stroke: '#FFFFFF',
    'stroke-width': '5.4', 'stroke-linecap': 'round', pathLength: '60',
    'stroke-dasharray': '0.01 0.99'}));
  for (i = 1; i <= 12; i++) {
    a = i * 30 * Math.PI / 180;
    x = CX + R_MIN_NUMBER * Math.sin(a);
    y = CY - R_MIN_NUMBER * Math.cos(a);
    g.appendChild(sv('g', {class: 'lm-minnum',
      transform: 'translate(' + n2(x) + ' ' + n2(y) + ')'},
      numberSvg(String(i * 5), 13.0, '#8C2250', null, 0, 12.5)));
  }
  parts.push(g);

  // hour hand (dark red, short)
  g = sv('g', {class: 'lm-hour', 'data-lm-hand': 'hour'});
  g.appendChild(sv('rect', {x: n2(CX - HOUR_W / 2), y: n2(CY - HOUR_LEN),
    width: n2(HOUR_W), height: n2(HOUR_LEN + 22), rx: n2(HOUR_W / 2),
    fill: 'url(#lm_hour)'}));
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY - HOUR_LEN + 20),
    r: n2(HOUR_HEAD), fill: 'url(#lm_hour)'}));
  g.appendChild(sv('line', {x1: n2(CX), y1: n2(CY + 10), x2: n2(CX),
    y2: n2(CY - HOUR_LEN - 6), stroke: '#000000', 'stroke-opacity': '0',
    'stroke-width': '34', 'pointer-events': 'stroke'}));
  parts.push(g);

  // minute hand (orange, long), above the hour hand
  g = sv('g', {class: 'lm-min', 'data-lm-hand': 'min'});
  g.appendChild(sv('rect', {x: n2(CX - MIN_W / 2), y: n2(CY - MIN_LEN),
    width: n2(MIN_W), height: n2(MIN_LEN + 24), rx: n2(MIN_W / 2),
    fill: 'url(#lm_min)'}));
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY - MIN_LEN + 36),
    r: n2(MIN_HEAD), fill: 'url(#lm_min)'}));
  g.appendChild(sv('line', {x1: n2(CX), y1: n2(CY + 12), x2: n2(CX),
    y2: n2(CY - MIN_LEN - 4), stroke: '#000000', 'stroke-opacity': '0',
    'stroke-width': '34', 'pointer-events': 'stroke'}));
  g.appendChild(sv('circle', {class: 'lm-hub', cx: n2(CX), cy: n2(CY),
    r: n2(HUB), fill: '#FBFBF7', stroke: '#D9CFA2', 'stroke-width': '1.2'}));
  parts.push(g);

  // digits of the discs, in front of the hands
  digits.forEach(function(d){ parts.push(d); });

  parts.push(buildButton());

  return sv('g', {class: 'lm'}, parts);
}


// ------------------------------------------------------------------ state
var PREF = 'teachingclock.state';
var svg = document.getElementById('lm');
var st = {min: 0, hour: 0, dial: true, drag: null};

function save(){
  var s = JSON.stringify({min: Math.round(st.min * 100) / 100,
                          hour: Math.round(st.hour * 100) / 100,
                          dial: st.dial ? 1 : 0});
  try {
    if (window.sankore && window.sankore.setPreference) {
      window.sankore.setPreference(PREF, s);
    }
  } catch (e) {}
}

function apply(value){
  var o = null;
  if (!value) return false;
  try { o = (typeof value === 'string') ? JSON.parse(value) : value; } catch (e) {}
  if (!o || typeof o !== 'object') return false;
  var mn = Number(o.min), hr = Number(o.hour);
  if (!isFinite(mn) || !isFinite(hr)) return false;
  st.min = ((mn % 360) + 360) % 360;
  st.hour = ((hr % 360) + 360) % 360;
  st.dial = !(o.dial === 0 || o.dial === '0' || o.dial === false);
  return true;
}

function load(){
  var ok = false;
  try {
    if (window.sankore && window.sankore.preference) {
      window.sankore.preference(PREF, '', function(v){ apply(v); draw(); });
      ok = true;
    } else if (window.sankore && window.sankore.async &&
               window.sankore.async.preference) {
      window.sankore.async.preference(PREF, '').then(function(v){
        apply(v); draw();
      });
      ok = true;
    }
  } catch (e) {}
  return ok;
}


// ------------------------------------------------------------------ drawing
function draw(){
  var minHand = svg.querySelector('.lm-min');
  var hourHand = svg.querySelector('.lm-hour');
  var dial = svg.querySelector('.lm-dial');
  var title = svg.querySelector('.lm-knopf title');
  var i, list;
  if (minHand) minHand.setAttribute('transform',
    'rotate(' + st.min.toFixed(2) + ' ' + CX + ' ' + CY + ')');
  if (hourHand) hourHand.setAttribute('transform',
    'rotate(' + st.hour.toFixed(2) + ' ' + CX + ' ' + CY + ')');
  if (dial) dial.style.display = st.dial ? '' : 'none';
  list = svg.querySelectorAll('.lm-ic-an');
  for (i = 0; i < list.length; i++) list[i].style.display = st.dial ? '' : 'none';
  list = svg.querySelectorAll('.lm-ic-aus');
  for (i = 0; i < list.length; i++) list[i].style.display = st.dial ? 'none' : '';
  if (title) title.textContent = st.dial ? T.lm_verbergen : T.lm_zeigen;
}

// angle of the pointer about the case centre: 0 = 12 o'clock, clockwise.
// Measured in screen space (the CTM includes the box scaling and centring).
function angleAt(ev){
  var ctm = svg.getScreenCTM();
  var sx = CX * ctm.a + ctm.e, sy = CY * ctm.d + ctm.f;
  return Math.atan2(ev.clientX - sx, sy - ev.clientY) * 180 / Math.PI;
}

// t = position on the 12-hour clock in minutes
function setHands(t){
  var m = ((t % 60) + 60) % 60;
  var h = ((t % 720) + 720) % 720;
  st.min = (m * 6) % 360;
  st.hour = (h * 0.5) % 360;
  draw();
}

function onMove(ev){
  var z = st.drag;
  if (!z) return;
  ev.preventDefault();
  var a = angleAt(ev), step = a - z.last;
  while (step > 180) step -= 360;
  while (step < -180) step += 360;
  z.last = a;
  z.t += step * (z.hand === 'min' ? 60 / 360 : 720 / 360);
  setHands(z.t);
}

function onUp(){
  if (!st.drag) return;
  st.drag = null;
  document.removeEventListener('mousemove', onMove, false);
  document.removeEventListener('mouseup', onUp, false);
  document.body.classList.remove('lm-dragging');
  save();
}

function onDown(ev){
  var el = ev.target, hand = null, i;
  for (i = 0; i < 4 && el && el !== svg; i++) {
    if (el.getAttribute && el.getAttribute('data-lm-hand')) {
      hand = el.getAttribute('data-lm-hand');
      break;
    }
    el = el.parentNode;
  }
  if (!hand) return;
  ev.preventDefault();
  ev.stopPropagation();
  // start value from what stands on the dial: the hour from the hour hand,
  // the minutes from the minute hand
  var t = (hand === 'min')
    ? 60 * Math.floor(((st.hour % 360) + 1e-6) / 30) + (st.min % 360) / 6
    : 2 * (st.hour % 360);
  st.drag = {hand: hand, last: angleAt(ev), t: t};
  document.body.classList.add('lm-dragging');
  document.addEventListener('mousemove', onMove, false);
  document.addEventListener('mouseup', onUp, false);
}

// ------------------------------------------------------------------ build
svg.appendChild(build());
draw();
load();

svg.addEventListener('mousedown', onDown, false);
svg.addEventListener('click', function(ev){
  var el = ev.target, i;
  for (i = 0; i < 4 && el && el !== svg; i++) {
    if (el.getAttribute && el.getAttribute('data-lm-cmd') === 'dial') {
      ev.stopPropagation();
      st.dial = !st.dial;
      draw();
      save();
      return;
    }
    el = el.parentNode;
  }
}, false);

})();
