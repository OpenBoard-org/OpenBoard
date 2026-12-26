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
var SIGN = { de: '\u00b7', en: '\u00d7', fr: '\u00d7', es: '\u00d7' };
var sign = SIGN[lang] || SIGN.en;

// the sign sits on the optical middle of the digits, not on the font's own axis
function glyphShift(){
  try{
    var c = document.createElement('canvas').getContext('2d');
    c.font = 'bold 16px Arial';
    var d = c.measureText('0'), s = c.measureText(sign);
    if(d.actualBoundingBoxAscent === undefined) return 0;
    var cd = (d.actualBoundingBoxAscent - d.actualBoundingBoxDescent) / 2;
    var cs = (s.actualBoundingBoxAscent - s.actualBoundingBoxDescent) / 2;
    return Math.round((cs - cd) * 100) / 100;
  }catch(e){ return 0; }
}

var labels = document.querySelectorAll('#labels span');
var dy = glyphShift();
for(var i = 0; i < labels.length; i++){
  var sp = labels[i], t = sp.textContent;
  if(t.indexOf('\u00b7') < 0) continue;
  var parts = t.split('\u00b7');
  sp.textContent = '';
  for(var k = 0; k < parts.length; k++){
    if(k){
      var m = document.createElement('span');
      m.textContent = sign;
      m.style.position = 'relative';
      m.style.top = dy + 'px';
      sp.appendChild(m);
    }
    sp.appendChild(document.createTextNode(parts[k]));
  }
  if(sign !== '\u00b7'){
    var fo = sp.parentNode.parentNode.parentNode.parentNode;
    if(fo && fo.tagName === 'foreignObject')
      fo.setAttribute('width', parseFloat(fo.getAttribute('width')) + 6);
  }
}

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
