/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
(function(){
'use strict';

var svg = document.getElementById('w');
var dev = document.getElementById('device');
var lens = document.getElementById('lensRect');

var W = 650, H = 588, TOP = -6;
var MINX = -17.5, MAXX = W - 82.5, MINY = TOP - 17.5, MAXY = TOP + H - 92.5;

var X = 0, Y = 0, grabX = 0, grabY = 0, drag = false;

function place(x, y){
  X = Math.min(MAXX, Math.max(MINX, x));
  Y = Math.min(MAXY, Math.max(MINY, y));
  dev.setAttribute('transform', 'translate(' + X + ' ' + Y + ')');
  lens.setAttribute('x', X + 28.5);
  lens.setAttribute('y', Y + 28.5);
}

function toUser(e){
  var p = svg.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}

dev.addEventListener('mousedown', function(e){
  var u = toUser(e);
  drag = true; grabX = u.x - X; grabY = u.y - Y;
  dev.classList.add('drag');
  e.preventDefault(); e.stopPropagation();
});
document.addEventListener('mousemove', function(e){
  if(!drag) return;
  var u = toUser(e);
  place(u.x - grabX, u.y - grabY);
  e.preventDefault();
});
document.addEventListener('mouseup', function(){
  if(!drag) return;
  drag = false; dev.classList.remove('drag');
  save();
});

// interface language: German uses the multiplication dot, the others the cross
var lang = ((window.sankore && window.sankore.lang) || navigator.language || 'en').slice(0, 2).toLowerCase();
document.documentElement.lang = lang;
var SIGN = { de: '\u00b7', en: '\u00d7', fr: '\u00d7', es: '\u00d7',
             it: '\u00d7' };
var sign = SIGN[lang] || SIGN.en;

// the result numbers behind the lens are drawn as digit paths, so that the
// digit forms follow the interface language; same glyph set as the NumberLine
// and Thousand book widgets (cap height 14, box 9 wide)
var NS = 'http://www.w3.org/2000/svg';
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
  de: {'1': 'M2.5,7.2L6.4,1.3L6.4,12.9',
       '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'},
  en: {'1': 'M4,3.4L5,1.4L5,12.9', '7': 'M1.5,1.1L7.5,1.1L3.9,12.9'},
  fr: {'1': 'M1.4,5.4L4.6,1.3L4.6,12.8M2,12.8L7.2,12.8',
       '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'},
  es: {'1': 'M3.3,3.6L4.7,1.3L4.7,12.8M2.4,12.8L7,12.8',
       '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'},
  it: {'1': 'M2.5,7.2L6.4,1.3L6.4,12.9',
       '7': 'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'}
};

function glyph(ch){
  var v = GLYPH_VAR[lang];
  return (v && v[ch] != null) ? v[ch] : GLYPH[ch];
}
function glyphAdv(ch){ return (ch === '4' ? 10.6 : 9) + 2; }

// shift and scale a glyph path (M, L, C and Z only, absolute coordinates)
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

// a number centred on cx, cy, digits cap high
function numberD(str, cx, cy, cap){
  var s = cap / 11.8, i, ch, w = 0, x, out = '';
  for (i = 0; i < str.length; i++) w += glyphAdv(str.charAt(i));
  w -= 2;
  x = cx - w * s / 2;
  for (i = 0; i < str.length; i++){
    ch = str.charAt(i);
    out += shiftPath(glyph(ch), x, cy - 7 * s, s);
    x += glyphAdv(ch) * s;
  }
  return out;
}

(function(){
  var texts = document.querySelectorAll('#results text'), i, t, str, cap, p;
  for (i = 0; i < texts.length; i++){
    t = texts[i];
    str = (t.textContent || '').replace(/\s+/g, '');
    if (!/^[0-9]+$/.test(str)) continue;
    cap = parseFloat(t.getAttribute('font-size')) * 0.716;
    p = document.createElementNS(NS, 'path');
    p.setAttribute('d', numberD(str, parseFloat(t.getAttribute('x')),
      parseFloat(t.getAttribute('y')), cap));
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', '#000000');
    p.setAttribute('stroke-width', (cap * 0.157).toFixed(2));
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    t.parentNode.replaceChild(p, t);
  }
})();

// the task labels are drawn as digit paths as well: 16 px bold Arial had its
// text 5 units from the left and its baseline 15 units below the top of the
// label box (measured); digits sit on their box, the sign is centred on the
// height of the digits
var LABEL_CAP = 11.45, LABEL_BASE = 15, LABEL_X = 5;

function r2(v){ return Math.round(v * 100) / 100; }

function labelPath(str){
  var s = LABEL_CAP / 11.8, i, ch, x = LABEL_X, out = '', cx, cy, adv;
  for (i = 0; i < str.length; i++){
    ch = str.charAt(i);
    if (ch === '\u00b7' || ch === '\u00d7'){
      adv = (sign === '\u00b7' ? 6 : 9);
      cx = x + adv * s / 2;
      cy = LABEL_BASE - LABEL_CAP / 2;
      if (sign === '\u00b7'){
        out += ' M ' + r2(cx - 0.35) + ',' + r2(cy) + ' L ' +
          r2(cx + 0.35) + ',' + r2(cy);
      } else {
        out += ' M ' + r2(cx - 2.5) + ',' + r2(cy - 2.5) + ' L ' +
          r2(cx + 2.5) + ',' + r2(cy + 2.5) + ' M ' + r2(cx + 2.5) + ',' +
          r2(cy - 2.5) + ' L ' + r2(cx - 2.5) + ',' + r2(cy + 2.5);
      }
      x += adv * s;
    } else {
      out += shiftPath(glyph(ch), x, LABEL_BASE - LABEL_CAP - 1.1 * s, s);
      x += (ch === '4' ? 10.6 : 9) * s;
    }
  }
  return out;
}

(function(){
  var fos = document.querySelectorAll('#labels foreignObject'), i, fo, str, p;
  for (i = 0; i < fos.length; i++){
    fo = fos[i];
    str = (fo.textContent || '').replace(/\s+/g, '');
    if (!/^[0-9]+\u00b7[0-9]+$/.test(str)) continue;
    p = document.createElementNS(NS, 'path');
    p.setAttribute('d', labelPath(str));
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', '#000000');
    p.setAttribute('stroke-width', (LABEL_CAP * 0.157).toFixed(2));
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    fo.parentNode.appendChild(p);
    fo.parentNode.removeChild(fo);
  }
})();

// x-ray frame position is kept in the document
var KEY = 'times-table.state';

function save(){
  try{
    window.sankore.setPreference(KEY, JSON.stringify({ x: X, y: Y }));
  }catch(e){}
}

function restore(v){
  if(!v) return;
  var st;
  try{ st = JSON.parse(v); }catch(e){ return; }
  if(st && isFinite(st.x) && isFinite(st.y)) place(st.x, st.y);
}

place(565, 233);

try{
  if(window.sankore && window.sankore.preference)
    window.sankore.preference(KEY, '', restore);
  else if(window.sankore && window.sankore.async && window.sankore.async.preference)
    window.sankore.async.preference(KEY, '', restore);
}catch(e){}

})();
