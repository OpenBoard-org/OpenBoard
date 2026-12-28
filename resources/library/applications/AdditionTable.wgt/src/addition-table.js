/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
(function(){
'use strict';

var svg = document.getElementById('w');
var dev = document.getElementById('device');
var lens = document.getElementById('lensRect');

var W = 940, H = 570, TOP = -6;
var MINX = -17.5, MAXX = W - 103.5, MINY = TOP - 17.5, MAXY = 475;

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

// ---------------------------------------------- digits (own glyphs, no font)
// cap height 14, glyph box 9 wide, path box inset 1.1 so the round caps end
// exactly on the box edge. 1, 4 and 7 differ between the school traditions.
var G = {
  '0':'M4.5,1.1C2.4,1.1 1.3,3.5 1.3,7C1.3,10.5 2.4,12.9 4.5,12.9C6.6,12.9 7.7,10.5 7.7,7C7.7,3.5 6.6,1.1 4.5,1.1Z',
  '2':'M1.6,4.4C1.6,2.3 2.9,1.1 4.5,1.1C6.4,1.1 7.5,2.3 7.5,4.2C7.5,6.1 6.1,7.4 4.5,9C3.4,10.1 2.3,11.5 1.7,12.9L7.5,12.9',
  '3':'M1.7,3.5C2,2 3.1,1.1 4.6,1.1C6.4,1.1 7.4,2.1 7.4,3.7C7.4,5.3 6.2,6.5 4.2,6.6C6.6,6.7 7.7,8 7.7,9.7C7.7,11.7 6.3,12.9 4.3,12.9C2.7,12.9 1.6,12.1 1.3,10.6',
  '5':'M7.3,1.1L2.5,1.1L2.1,6.2C2.8,5.7 3.7,5.4 4.6,5.4C6.6,5.4 7.7,6.9 7.7,9.2C7.7,11.5 6.4,12.9 4.4,12.9C2.8,12.9 1.7,12.2 1.3,11.1',
  '6':'M6.6,1.4C4,1.8 1.6,4.4 1.6,8.3C1.6,11.1 3.1,12.9 5,12.9C6.8,12.9 7.7,11.5 7.7,9.5C7.7,7.6 6.6,6.2 5,6.2C3.3,6.2 2.1,7.4 1.7,8.8',
  '8':'M4.5,1.1C2.8,1.1 1.9,2.1 1.9,3.5C1.9,4.9 3,5.8 4.5,6.2C6,5.8 7.1,4.9 7.1,3.5C7.1,2.1 6.2,1.1 4.5,1.1ZM4.5,6.2C2.8,6.6 1.4,7.6 1.4,9.4C1.4,11.4 2.8,12.9 4.5,12.9C6.2,12.9 7.6,11.4 7.6,9.4C7.6,7.6 6.2,6.6 4.5,6.2Z',
  '9':'M2.4,12.6C5,12.2 7.4,9.6 7.4,5.7C7.4,2.9 5.9,1.1 4,1.1C2.2,1.1 1.3,2.5 1.3,4.5C1.3,6.4 2.4,7.8 4,7.8C5.7,7.8 6.9,6.6 7.3,5.2',
  '+':'M1.5,7L7.5,7M4.5,4L4.5,10',
  '1':'M2.9,3.9L5,1.3L5,12.9',
  '4':'M7.2,1.3L3.6,9.6L9.3,9.6M7.9,6.3L7.9,12.9',
  '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'
};

// language variants: 1 and 7 differ
var VAR = {
  de: { '1':'M2.5,7.2L6.4,1.3L6.4,12.9', '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6' },
  en: { '1':'M4,3.4L5,1.4L5,12.9',   '7':'M1.5,1.1L7.5,1.1L3.9,12.9' },
  fr: { '1':'M1.4,5.4L4.6,1.3L4.6,12.8M2,12.8L7.2,12.8', '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6' },
  es: { '1':'M3.3,3.6L4.7,1.3L4.7,12.8M2.4,12.8L7,12.8', '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6' },
  it: { '1':'M2.5,7.2L6.4,1.3L6.4,12.9', '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6' }
};

var lang = ((window.sankore && window.sankore.lang) || navigator.language || 'en').slice(0, 2).toLowerCase();
document.documentElement.lang = lang;
var glyph = function(ch){
  var v = VAR[lang] || VAR.en;
  return v[ch] || G[ch];
};

var N = 11, PX = 76.935, PY = 50.685, GW = 9, GAP = 3, GH = 14, STROKE = 2.2;
// the 4 is a little wider than the other digits
var GWID = { '4': 10.6 };
var NS = 'http://www.w3.org/2000/svg';

function draw(parent, text, cx, cy){
  var n = text.length, i, w = 0;
  for(i = 0; i < n; i++) w += GWID[text.charAt(i)] || GW;
  var x = cx - (w + (n - 1) * GAP) / 2;
  var y = cy - GH / 2;
  for(i = 0; i < n; i++){
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', glyph(text.charAt(i)));
    p.setAttribute('transform', 'translate(' + x.toFixed(2) + ',' + y + ')');
    x += (GWID[text.charAt(i)] || GW) + GAP;
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', '#000000');
    p.setAttribute('stroke-width', STROKE);
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    parent.appendChild(p);
  }
}

var labels = document.getElementById('labels');
var results = document.getElementById('results');
for(var r = 0; r < N; r++){
  for(var c = 0; c < N; c++){
    var cx = (c + 0.5) * PX, cy = (r + 0.5) * PY;
    draw(labels, r + '+' + c, cx, cy);
    draw(results, String(r + c), cx, cy);
  }
}

// x-ray frame position is kept in the document
var KEY = 'addition-table.state';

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

place(832.6, MAXY);

try{
  if(window.sankore && window.sankore.preference)
    window.sankore.preference(KEY, '', restore);
  else if(window.sankore && window.sankore.async && window.sankore.async.preference)
    window.sankore.async.preference(KEY, '', restore);
}catch(e){}

})();
