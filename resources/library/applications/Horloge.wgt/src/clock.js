/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Clock widget for OpenBoard.
   Shows the current time (or the time of a chosen time zone) in three faces:
   the Swiss station clock (default), the analogue dial with numbers and the
   digital display (12 or 24 hours), and can chime on the full hour.
   Face, time zone and chime are stored as a widget preference (`clock.state`). */
(function(){
'use strict';

var NS = 'http://www.w3.org/2000/svg';

// ------------------------------------------------------------------ language
var I18N = {
  de: {cl_title: 'Zeiteinstellungen', cl_type: 'Wähle einen Uhrtyp:',
       cl_typeswiss: 'Schweizer Bahnhofsuhr', cl_analog: 'Analog mit Stundenzahlen',
       cl_digital12: 'Digital 12 Stunden', cl_digital24: 'Digital 24 Stunden',
       cl_chime: 'Wähle einen Klang aus:', cl_play: 'Wiedergabe',
       cl_zone: 'Wähle eine Zeitzone aus:', cl_local: 'Ortszeit',
       cl_preview: 'Vorschau:', cl_einst: 'Zeiteinstellungen',
       cl_snd_none: 'Nichts', cl_snd_siren: 'Sirene',
       cl_snd_gong: 'Gong', cl_snd_beep: 'Piep',
       cl_ok: 'OK', cl_cancel: 'Abbrechen'},
  en: {cl_title: 'Clock settings', cl_type: 'Choose a clock type:',
       cl_typeswiss: 'Swiss station clock', cl_analog: 'Analogue with hour numbers',
       cl_digital12: 'Digital 12 hour', cl_digital24: 'Digital 24 hour',
       cl_chime: 'Choose a chime:', cl_play: 'Listen',
       cl_zone: 'Choose a time zone:', cl_local: 'Local time',
       cl_preview: 'Preview:', cl_einst: 'Clock settings',
       cl_snd_none: 'None', cl_snd_siren: 'Siren',
       cl_snd_gong: 'Gong', cl_snd_beep: 'Beep',
       cl_ok: 'OK', cl_cancel: 'Cancel'},
  fr: {cl_title: "Réglages de l'horloge", cl_type: "Choisir un type d'horloge :",
       cl_typeswiss: 'Horloge des gares suisse', cl_analog: 'Analogique avec chiffres des heures',
       cl_digital12: 'Numérique 12 heures', cl_digital24: 'Numérique 24 heures',
       cl_chime: 'Choisir une sonnerie :', cl_play: 'Écouter',
       cl_zone: 'Choisissez un fuseau horaire :', cl_local: 'Heure locale',
       cl_preview: 'Aperçu :', cl_einst: "Réglages de l'horloge",
       cl_snd_none: 'Aucun', cl_snd_siren: 'Sirène',
       cl_snd_gong: 'Gong', cl_snd_beep: 'Bip',
       cl_ok: 'OK', cl_cancel: 'Annuler'},
  es: {cl_title: 'Configuración del reloj', cl_type: 'Seleccionar un tipo de reloj:',
       cl_typeswiss: 'Reloj de estación suizo', cl_analog: 'Análogo con números de las horas',
       cl_digital12: 'Digital 12 horas', cl_digital24: 'Digital 24 horas',
       cl_chime: 'Seleccionar un sonido:', cl_play: 'Escuchar',
       cl_zone: 'Seleccione una zona horaria:', cl_local: 'Hora local',
       cl_preview: 'Vista previa:', cl_einst: 'Configuración del reloj',
       cl_snd_none: 'Ninguno', cl_snd_siren: 'Sirena',
       cl_snd_gong: 'Gong', cl_snd_beep: 'Pitido',
       cl_ok: 'Aceptar', cl_cancel: 'Cancelar'},
  it: {cl_title: 'Impostazioni dell\u2019orologio', cl_type: 'Scegli un tipo di orologio:',
       cl_typeswiss: 'Orologio delle stazioni svizzero',
       cl_analog: 'Analogico con numeri delle ore',
       cl_digital12: 'Digitale 12 ore', cl_digital24: 'Digitale 24 ore',
       cl_chime: 'Scegli un suono:', cl_play: 'Ascolta',
       cl_zone: 'Scegli un fuso orario:', cl_local: 'Ora locale',
       cl_preview: 'Anteprima:', cl_einst: 'Impostazioni dell\u2019orologio',
       cl_snd_none: 'Nessuno', cl_snd_siren: 'Sirena',
       cl_snd_gong: 'Gong', cl_snd_beep: 'Bip',
       cl_ok: 'OK', cl_cancel: 'Annulla'}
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

// ------------------------------------------------------------------ zones
var ZONES = [
  [-720, '(GMT-12:00) Datumsgrenze West', '(GMT-12:00) International Date Line West'],
  [-660, '(GMT-11:00) Midway, Samoa', '(GMT-11:00) Midway Island, Samoa'],
  [-600, '(GMT-10:00) Hawaii', '(GMT-10:00) Hawaii'],
  [-540, '(GMT-9:00) Alaska', '(GMT-9:00) Alaska'],
  [-480, '(GMT-8:00) Pazifikzeit (USA, Kanada)', '(GMT-8:00) Pacific time (US and Canada)'],
  [-420, '(GMT-7:00) Rocky-Mountain-Zeit (USA, Kanada)', '(GMT-7:00) Mountain time (US and Canada)'],
  [-360, '(GMT-6:00) Zentralzeit (USA, Kanada)', '(GMT-6:00) Central time (US and Canada)'],
  [-300, '(GMT-5:00) Ostzeit (USA, Kanada)', '(GMT-5:00) Eastern time (US and Canada)'],
  [-270, '(GMT-4:30) Caracas', '(GMT-4:30) Caracas'],
  [-240, '(GMT-4:00) Georgetown, La Paz, San Juan', '(GMT-4:00) Georgetown, La Paz, San Juan'],
  [-180, '(GMT-3:00) Buenos Aires, Grönland, Brasilia', '(GMT-3:00) Buenos Aires, Greenland, Brasilia'],
  [-120, '(GMT-2:00) Mittelatlantik', '(GMT-2:00) Mid Atlantic'],
  [-60, '(GMT-1:00) Kap Verde, Azoren', '(GMT-1:00) Cape Verde, Azores'],
  [0, '(GMT) Dublin, Edinburgh, Lissabon, London', '(GMT) Dublin, Edinburgh, Lisbon, London'],
  [60, '(GMT+1:00) Amsterdam, Rom, Paris, Berlin, Madrid', '(GMT+1:00) Amsterdam, Rome, Paris, Berlin, Madrid'],
  [120, '(GMT+2:00) Athen, Bukarest, Istanbul, Kairo', '(GMT+2:00) Athens, Bucharest, Istanbul, Cairo'],
  [180, '(GMT+3:00) Bagdad', '(GMT+3:00) Baghdad'],
  [240, '(GMT+4:00) Abu Dhabi, VAE', '(GMT+4:00) Abu Dhabi, UAE'],
  [300, '(GMT+5:00) Islamabad, Karatschi, Taschkent', '(GMT+5:00) Islamabad, Karachi, Tashkent'],
  [330, '(GMT+5:30) Mumbai, New Delhi', '(GMT+5:30) Mumbai, New Delhi'],
  [360, '(GMT+6:00) Astana, Dhaka', '(GMT+6:00) Astana, Dhaka'],
  [390, '(GMT+6:30) Yangon', '(GMT+6:30) Yangon'],
  [420, '(GMT+7:00) Bangkok, Jakarta', '(GMT+7:00) Bangkok, Jakarta'],
  [480, '(GMT+8:00) Kuala Lumpur, Singapur, Perth', '(GMT+8:00) Kuala Lumpur, Singapore, Perth'],
  [540, '(GMT+9:00) Osaka, Tokio, Seoul', '(GMT+9:00) Osaka, Tokyo, Seoul'],
  [570, '(GMT+9:30) Adelaide, Darwin', '(GMT+9:30) Adelaide, Darwin'],
  [600, '(GMT+10:00) Brisbane, Canberra, Melbourne, Sydney', '(GMT+10:00) Brisbane, Canberra, Melbourne, Sydney'],
  [660, '(GMT+11:00) Salomonen', '(GMT+11:00) Solomon Islands'],
  [720, '(GMT+12:00) Auckland, Wellington, Fidschi', '(GMT+12:00) Auckland, Wellington, Fiji']
];

function zoneLabel(z){
  if (z === -1) return T.cl_local;
  var i;
  for (i = 0; i < ZONES.length; i++) {
    if (ZONES[i][0] === z) return LANG === 'de' ? ZONES[i][1] : ZONES[i][2];
  }
  return T.cl_local;
}

// ------------------------------------------------------------------ geometry
var W = 360, H = 431, CX = 180, CY = 215.5;
var R_CASE = 172.5, R_BEZEL = 149.5, R_BEZEL_IN = 142, R_DIAL = 126, R_DARK = 142;
var R_TAST = 137, TAST_LONG = 9.5, TAST_SHORT = 4.5, R_NUMBER = 109;
var STD_LEN = 52, STD_W = 9, MIN_LEN = 101, MIN_W = 7;
var SEK_LEN = 131, SEK_W = 3, HUB = 10.5;
var GEAR = {cx: 333, cy: 133, r: 20};
var LCD = {x: 59.5, y: 168.5, w: 241, h: 82};
var SU = 150;                             // radius unit of the station clock

var TYPES = ['swiss', 'analog', 'digital12', 'digital24'];

function typeLabel(k){
  if (k === 'swiss') return T.cl_typeswiss;
  if (k === 'analog') return T.cl_analog;
  return T['cl_' + k];
}
var CHIMES = ['none', 'siren', 'gong', 'beep'];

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
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function poly(points, scale){
  return points.map(function(p){
    return n2(CX + p[0] * scale) + ',' + n2(CY + p[1] * scale);
  }).join(' ');
}


// ------------------------------------------------------------------ drawing
function buildDefs(){
  function radial(id, cx, cy, r, stops){
    return sv('radialGradient', {id: id, cx: cx, cy: cy, r: r},
      stops.map(function(s){ return sv('stop', {offset: s[0], 'stop-color': s[1]}); }));
  }
  function linear(id, x1, y1, x2, y2, stops){
    return sv('linearGradient', {id: id, x1: x1, y1: y1, x2: x2, y2: y2},
      stops.map(function(s){ return sv('stop', {offset: s[0], 'stop-color': s[1]}); }));
  }
  return sv('defs', null, [
    radial('cl_case', 0.38, 0.22, 0.85, [[0, '#D6E8A6'], [0.32, '#AFD26C'],
      [0.72, '#8CBB46'], [1, '#6E9C2E']]),
    linear('cl_ring', 0.15, 0, 0.85, 1, [[0, '#FFFFFF'], [0.30, '#C6CEDA'],
      [0.70, '#78818F'], [1, '#E8EDF3']]),
    radial('cl_face', 0.5, 0.4, 0.68, [[0, '#FFFFFF'], [0.78, '#FDFAF2'],
      [1, '#EFE8D8']]),
    radial('cl_dark', 0.46, 0.34, 0.72, [[0, '#4A4756'], [0.7, '#3A3744'],
      [1, '#2C2A35']]),
    linear('cl_lcd', 0, 0, 0, 1, [[0, '#EAECF1'], [0.5, '#D6D9E1'], [1, '#C6CAD4']]),
    sv('filter', {id: 'cl_blur', x: '-20%', y: '-20%', width: '140%', height: '140%'},
      sv('feGaussianBlur', {stdDeviation: n2(SU * 0.03)})),
    sv('clipPath', {id: 'cl_dialclip'},
      sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(SU * 1.065)}))
  ]);
}

function buildCase(){
  var g = sv('g', {class: 'cl-case'});
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R_CASE),
    fill: 'url(#cl_case)'}));
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R_CASE - 6),
    fill: 'none', stroke: '#FFFFFF', opacity: '0.22', 'stroke-width': '4'}));
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY),
    r: n2((R_BEZEL + R_BEZEL_IN) / 2), fill: 'none', stroke: 'url(#cl_ring)',
    'stroke-width': n2(R_BEZEL - R_BEZEL_IN)}));
  return g;
}

function buildSwiss(){
  var g = sv('g', {class: 'cl-swiss'}), i, a, s, long, pts;
  // soft shadow outside, then the white body, then the shadow the frame casts
  // onto the dial (top left), clipped to the dial
  g.appendChild(sv('circle', {cx: n2(CX + SU * 0.03), cy: n2(CY + SU * 0.03),
    r: n2(SU * 1.1), fill: 'none', stroke: '#000000', 'stroke-opacity': '0.35',
    'stroke-width': n2(SU * 0.07), filter: 'url(#cl_blur)'}));
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(SU * 1.1),
    fill: '#FFFFFF', stroke: '#000000', 'stroke-width': n2(SU * 0.07)}));
  g.appendChild(sv('g', {'clip-path': 'url(#cl_dialclip)'},
    sv('circle', {cx: n2(CX + SU * 0.03), cy: n2(CY + SU * 0.03),
      r: n2(SU * 1.1), fill: 'none', stroke: '#000000', 'stroke-opacity': '0.5',
      'stroke-width': n2(SU * 0.07), filter: 'url(#cl_blur)'})));
  for (i = 0; i < 60; i++) {
    long = (i % 5 === 0);
    a = i * 6 * Math.PI / 180;
    g.appendChild(sv('line', {
      x1: n2(CX + SU * Math.sin(a)), y1: n2(CY - SU * Math.cos(a)),
      x2: n2(CX + SU * (long ? 0.75 : 0.92) * Math.sin(a)),
      y2: n2(CY - SU * (long ? 0.75 : 0.92) * Math.cos(a)),
      stroke: '#3C3C3C', 'stroke-width': n2(SU * (long ? 0.07 : 0.026)),
      'stroke-linecap': 'butt'}));
  }
  g.appendChild(sv('g', {class: 'cl-s-hour'}, sv('polygon', {
    points: poly([[-0.05, -0.6], [0.05, -0.6], [0.05, 0.15], [-0.05, 0.15]], SU),
    fill: '#000000'})));
  g.appendChild(sv('g', {class: 'cl-s-min'}, sv('polygon', {
    points: poly([[-0.035, -0.93], [0.035, -0.93], [0.05, 0.25], [-0.05, 0.25]], SU),
    fill: '#000000'})));
  g.appendChild(sv('g', {class: 'cl-s-sek'}, [
    sv('polygon', {points: poly([[0, -0.9], [0.011, -0.889], [0.01875, -0.6],
      [-0.01875, -0.6], [-0.011, -0.889]], SU), fill: '#DC0000'}),
    sv('polygon', {points: poly([[0.02, -0.4], [0.025, 0.22], [-0.025, 0.22],
      [-0.02, -0.4]], SU), fill: '#C80000'}),
    sv('circle', {cx: n2(CX), cy: n2(CY - SU * 0.5), r: n2(SU * 0.083),
      fill: 'none', stroke: '#C80000', 'stroke-width': n2(SU * 0.066)})
  ]));
  g.appendChild(sv('circle', {class: 'cl-s-boss', cx: n2(CX), cy: n2(CY),
    r: n2(SU * 0.06), fill: '#DC0000'}));
  return g;
}

// analogue dial with numbers
function buildAnalog(){
  var g = sv('g', {class: 'cl-analog'}), i, a, long, r1, px, py;
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R_DIAL),
    fill: 'url(#cl_face)', stroke: '#8A9099', 'stroke-width': '1.2'}));
  for (i = 0; i < 60; i++) {
    long = (i % 5 === 0);
    r1 = R_TAST - (long ? TAST_LONG : TAST_SHORT);
    g.appendChild(sv('line', {
      transform: 'rotate(' + n2(i * 6) + ' ' + n2(CX) + ' ' + n2(CY) + ')',
      x1: n2(CX), y1: n2(CY - R_TAST), x2: n2(CX), y2: n2(CY - r1),
      stroke: long ? '#3D3D3D' : '#808080',
      'stroke-width': long ? 2.4 : 1.6, 'stroke-linecap': 'butt'}));
  }
  for (i = 1; i <= 12; i++) {
    a = i * 30 * Math.PI / 180;
    px = CX + R_NUMBER * Math.sin(a);
    py = CY - R_NUMBER * Math.cos(a);
    g.appendChild(sv('text', {class: 'cl-num', x: n2(px), y: n2(py),
      'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-family': 'Arial,Helvetica,sans-serif', 'font-size': '31',
      'font-weight': '700', fill: '#3A3A3A'}, String(i)));
  }
  g.appendChild(sv('g', {class: 'cl-hour'}, sv('line', {
    x1: n2(CX), y1: n2(CY + 12), x2: n2(CX), y2: n2(CY - STD_LEN),
    stroke: '#2B2B2B', 'stroke-width': n2(STD_W), 'stroke-linecap': 'round'})));
  g.appendChild(sv('g', {class: 'cl-min'}, sv('line', {
    x1: n2(CX), y1: n2(CY + 12), x2: n2(CX), y2: n2(CY - MIN_LEN),
    stroke: '#2B2B2B', 'stroke-width': n2(MIN_W), 'stroke-linecap': 'round'})));
  g.appendChild(sv('g', {class: 'cl-sek'}, [
    sv('line', {x1: n2(CX), y1: n2(CY + 16), x2: n2(CX), y2: n2(CY - SEK_LEN),
      stroke: '#C0502F', 'stroke-width': n2(SEK_W), 'stroke-linecap': 'round'}),
    sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(HUB), fill: '#C0502F'}),
    sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(HUB - 3), fill: '#E07A4E'})
  ]));
  return g;
}

function sevenSeg(x, y, w, h){
  var mitte = y + h / 2, st = Math.max(3.0, Math.min(w, h) * 0.22);
  var seg = {
    a: [x + 2, y + 2, x + w - 2, y + 2],
    f: [x + 1, y + 4, x + 1, mitte - 1],
    b: [x + w - 1, y + 4, x + w - 1, mitte - 1],
    g: [x + 2, mitte, x + w - 2, mitte],
    e: [x + 1, mitte + 1, x + 1, y + h - 4],
    c: [x + w - 1, mitte + 1, x + w - 1, y + h - 4],
    d: [x + 2, y + h - 2, x + w - 2, y + h - 2]
  };
  var g = sv('g', {class: 'cl-seg', fill: 'none', stroke: '#26263a',
    'stroke-width': n2(st), 'stroke-linecap': 'round'});
  'abcdefg'.split('').forEach(function(k){
    var s = seg[k];
    g.appendChild(sv('line', {class: 'cl-segl', 'data-seg': k, x1: n2(s[0]),
      y1: n2(s[1]), x2: n2(s[2]), y2: n2(s[3])}));
  });
  return g;
}

function buildDigital(){
  var x = LCD.x, y = LCD.y, w = LCD.w, h = LCD.h, i;
  var g = sv('g', {class: 'cl-digital'});
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R_DARK),
    fill: 'url(#cl_dark)', stroke: '#5A5560', 'stroke-width': '1.2'}));
  g.appendChild(sv('rect', {x: n2(x), y: n2(y), width: n2(w), height: n2(h),
    rx: '7', fill: 'url(#cl_lcd)', stroke: '#8E93A2', 'stroke-width': '1.4'}));
  g.appendChild(sv('rect', {x: n2(x + 4), y: n2(y + 4), width: n2(w - 8),
    height: n2(h - 8), rx: '5', fill: 'none', stroke: '#B9BEC9',
    'stroke-width': '0.9'}));
  var zw = 29, zh = 45, gap = 5, dgap = 13;
  var total = 6 * zw + 4 * gap + 2 * dgap;
  var x0 = x + (w - total) / 2, y0 = y + (h - zh) / 2 - 1, xm = x0, k, j;
  for (k = 0; k < 3; k++) {
    for (j = 0; j < 2; j++) {
      g.appendChild(sevenSeg(xm, y0, zw, zh));
      xm += zw + (j === 0 ? gap : 0);
    }
    if (k < 2) {
      xm += dgap;
      g.appendChild(sv('circle', {class: 'cl-colon', cx: n2(xm - dgap / 2),
        cy: n2(y0 + zh * 0.30), r: '4', fill: '#26263a'}));
      g.appendChild(sv('circle', {class: 'cl-colon', cx: n2(xm - dgap / 2),
        cy: n2(y0 + zh * 0.70), r: '4', fill: '#26263a'}));
    }
  }
  g.appendChild(sv('text', {class: 'cl-ampm', x: n2(x0 + total),
    y: n2(y0 + zh + 11), 'text-anchor': 'end',
    'font-family': 'Arial,Helvetica,sans-serif', 'font-size': '9.5',
    'font-weight': '700', fill: '#3A3A48'}, 'AM'));
  return g;
}

function buildGear(){
  var r = GEAR.r, r1 = r * 0.80, r2 = r * 0.62, pts = [], i, a, rr, d;
  for (i = 0; i < 16; i++) {
    a = i * 22.5 * Math.PI / 180;
    rr = (i % 2 === 0) ? r1 : r2;
    pts.push(n2(rr * Math.sin(a)) + ',' + n2(-rr * Math.cos(a)));
  }
  d = 'M' + pts.join(' L') + ' Z';
  return sv('g', {class: 'cl-gearwrap'}, [
    sv('g', {transform: 'rotate(-24 ' + GEAR.cx + ' ' + GEAR.cy + ')'},
      sv('circle', {cx: GEAR.cx, cy: GEAR.cy, r: r + 11, fill: '#C7D0DB',
        stroke: '#98A2B0', 'stroke-width': '1'})),
    sv('g', {class: 'cl-gear', 'data-cl-cmd': 'settings', role: 'button',
      transform: 'translate(' + GEAR.cx + ' ' + GEAR.cy + ')'}, [
      sv('circle', {r: r, fill: '#2E2C36', stroke: '#8F96A2', 'stroke-width': '1.3'}),
      sv('path', {d: d, fill: '#C9CFD8', 'fill-rule': 'evenodd'}),
      sv('circle', {r: n2(r * 0.30), fill: '#2E2C36'})
    ])
  ]);
}

function ddlHtml(key, opts){
  return '<div class="cl-dd" data-cl-dd="' + key + '">' +
    '<button type="button" class="cl-ddb" data-cl-cmd="dd" data-cl-dd="' + key + '">' +
    '<span class="cl-lbl" data-cl-lbl="' + key + '">' + esc(opts[0][1]) + '</span>' +
    '<span class="cl-arrow">&#9662;</span></button>' +
    '<div class="cl-ddl" data-cl-ddl="' + key + '" hidden>' +
    opts.map(function(o){
      return '<button type="button" class="cl-ddi" data-cl-cmd="ddi" data-cl-key="' + key +
        '" data-cl-val="' + o[0] + '">' + esc(o[1]) + '</button>';
    }).join('') +
    '</div></div>';
}

function buildDialog(){
  var typeOpts = TYPES.map(function(k){ return [k, typeLabel(k)]; });
  var chimeOpts = CHIMES.map(function(k){ return [k, T['cl_snd_' + k]]; });
  var zoneOpts = [['-1', T.cl_local]].concat(ZONES.map(function(z){
    return [String(z[0]), LANG === 'de' ? z[1] : z[2]];
  }));
  var html =
    '<div class="cl-dlg">' +
      '<div class="cl-title">' + esc(T.cl_title) + '</div>' +
      '<div class="cl-body">' +
        '<div class="cl-hint">' + esc(T.cl_type) + '</div>' +
        ddlHtml('type', typeOpts) +
        '<div class="cl-hint">' + esc(T.cl_chime) + '</div>' +
        '<div class="cl-row">' + ddlHtml('chime', chimeOpts) +
          '<button type="button" class="cl-btn" data-cl-cmd="play">' +
          esc(T.cl_play) + '</button></div>' +
        '<div class="cl-hint">' + esc(T.cl_zone) + '</div>' +
        ddlHtml('zone', zoneOpts) +
        '<div class="cl-pvrow"><span class="cl-hint">' + esc(T.cl_preview) + '</span>' +
          '<div class="cl-pvbox"></div></div>' +
      '</div>' +
      '<div class="cl-foot">' +
        '<button type="button" class="cl-btn cl-ok" data-cl-cmd="ok">' + esc(T.cl_ok) + '</button>' +
        '<button type="button" class="cl-btn" data-cl-cmd="cancel">' + esc(T.cl_cancel) + '</button>' +
      '</div>' +
    '</div>';
  var fo = sv('foreignObject', {class: 'cl-dlgwrap', x: 8, y: 36, width: 344,
    height: 350, style: 'display:none'});
  var host = document.createElement('div');
  host.className = 'cl-fo';
  host.innerHTML = html;
  fo.appendChild(host);
  return fo;
}


// ------------------------------------------------------------------ tones
var WAV = {}, BUFS = {}, AC = null;

// siren 11025 Hz 0.9 s; gong: deep, long decay; beep: two short digital beeps
function waveSpec(kind){
  if (kind === 'gong') return {sr: 22050, dur: 2.8};
  if (kind === 'beep') return {sr: 22050, dur: 0.34};
  return {sr: 11025, dur: 0.9};
}

function makeWave(kind){
  var spec = waveSpec(kind), sr = spec.sr, dur = spec.dur;
  var n = Math.round(sr * dur), buf = new Float32Array(n);
  var i, i2, t, s, h, f, phase = 0.0, rnd = 7331, white;
  var parts = [[1.0, 1.0], [2.0, 0.42], [2.4, 0.30], [3.0, 0.22], [4.2, 0.14],
               [5.4, 0.09], [6.8, 0.06]];
  for (i = 0; i < n; i++) {
    t = i / sr;
    rnd = (rnd * 1103515245 + 12345) & 0x7FFFFFFF;
    white = (rnd / 0x7FFFFFFF) * 2.0 - 1.0;
    s = 0.0;
    if (kind === 'beep') {
      // digital clock: two short beeps around 2 kHz
      for (var b = 0; b < 2; b++) {
        var a = 0.012 + b * 0.16;
        if (t >= a && t < a + 0.085) {
          var env = Math.min(1.0, (t - a) / 0.004, (a + 0.085 - t) / 0.010);
          s = 0.38 * env * (Math.sin(2 * Math.PI * 2048 * (t - a)) +
                            0.30 * Math.sin(2 * Math.PI * 6144 * (t - a)));
        }
      }
    } else if (kind === 'gong') {
      // soft strike, then a deep tone with inharmonic partials dying away
      var attack = Math.min(1.0, t / 0.012);
      for (i2 = 0; i2 < parts.length; i2++) {
        var ratio = parts[i2][0], amp = parts[i2][1];
        var tau = 0.95 / (1 + 0.42 * i2);
        s += amp * Math.exp(-t / tau) * Math.sin(2 * Math.PI * 220 * ratio * t);
      }
      s *= 0.42 * attack;
      if (t < 0.06) s += 0.10 * (1 - t / 0.06) * white;   // the mallet
    } else {
      f = 760.0 + 380.0 * Math.sin(2 * Math.PI * t / 0.9);
      phase += 2 * Math.PI * f / sr;
      h = Math.min(1.0, t / 0.05, (dur - t) / 0.05);
      s = h * 0.45 * Math.sin(phase);
    }
    buf[i] = Math.max(-1.0, Math.min(1.0, s));
  }
  return buf;
}

function audioCtx(){
  if (!AC) {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AC = new C(); } catch (e) { return null; }
  }
  if (AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }
  return AC;
}

function bufferFor(c, kind){
  if (!WAV[kind]) WAV[kind] = makeWave(kind);
  if (!BUFS[kind]) {
    var b = c.createBuffer(1, WAV[kind].length, waveSpec(kind).sr);
    if (b.copyToChannel) b.copyToChannel(WAV[kind], 0);
    else b.getChannelData(0).set(WAV[kind]);
    BUFS[kind] = b;
  }
  return BUFS[kind];
}

function chime(kind){
  if (!kind || kind === 'none') return;
  var c = audioCtx();
  if (!c) return;
  try {
    var src = c.createBufferSource(), g = c.createGain();
    src.buffer = bufferFor(c, kind);
    src.loop = false;                 // the hour chime plays once
    g.gain.value = 0.9;
    src.connect(g); g.connect(c.destination);
    src.start();
  } catch (e) {}
}


// ------------------------------------------------------------------ state
var PREF = 'clock.state';
var svg = document.getElementById('cl');
var st = {type: 'swiss', zone: -1, chime: 'none', lastChime: '', tmp: null};
var mainCase, mainSwiss, mainAnalog, mainDigital, pvSvg = null, pvType = null;

function save(){
  var s = JSON.stringify({type: st.type, zone: st.zone, chime: st.chime});
  try {
    if (window.sankore && window.sankore.setPreference) {
      window.sankore.setPreference(PREF, s);
    }
  } catch (e) {}
}

function apply(v){
  var o = null;
  if (!v) return false;
  try { o = (typeof v === 'string') ? JSON.parse(v) : v; } catch (e) {}
  if (!o || typeof o !== 'object') return false;
  if (TYPES.indexOf(o.type) >= 0) st.type = o.type;
  if (CHIMES.indexOf(o.chime) >= 0) st.chime = o.chime;
  var z = Number(o.zone);
  if (isFinite(z) && (z === -1 || zoneLabel(Math.round(z)) !== T.cl_local)) {
    st.zone = Math.round(z);
  } else if (isFinite(z)) {
    st.zone = Math.round(z);
  }
  return true;
}

function load(){
  try {
    if (window.sankore && window.sankore.preference) {
      window.sankore.preference(PREF, '', function(v){ apply(v); draw(); });
    } else if (window.sankore && window.sankore.async &&
               window.sankore.async.preference) {
      window.sankore.async.preference(PREF, '').then(function(v){
        apply(v); draw();
      });
    }
  } catch (e) {}
}


// ------------------------------------------------------------------ time
function nowAt(zone){
  var now = new Date();
  if (zone === -1 || zone == null || isNaN(zone)) {
    return {h: now.getHours(), m: now.getMinutes(), s: now.getSeconds()};
  }
  var t = new Date(now.getTime() + zone * 60000);
  return {h: t.getUTCHours(), m: t.getUTCMinutes(), s: t.getUTCSeconds()};
}

var SEGMAP = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc',
              5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd'};

function drawDigits(z, twelve, root){
  root = root || svg;
  var zs = root.querySelectorAll('.cl-seg'), i, j, on, txt, hh;
  hh = twelve ? String(z.h % 12 || 12) : ('0' + z.h).slice(-2);
  if (twelve) hh = (hh.length < 2 ? ' ' : '') + hh;
  txt = hh + ('0' + z.m).slice(-2) + ('0' + z.s).slice(-2);
  for (i = 0; i < zs.length; i++) {
    on = SEGMAP[parseInt(txt.charAt(i), 10)] || '';
    var segs = zs[i].querySelectorAll('.cl-segl');
    for (j = 0; j < segs.length; j++) {
      segs[j].style.opacity = on.indexOf(segs[j].getAttribute('data-seg')) >= 0 ? 1 : 0;
    }
  }
  var apm = root.querySelector('.cl-ampm');
  if (apm) {
    apm.textContent = twelve ? (z.h < 12 ? 'AM' : 'PM') : '';
    apm.style.display = twelve ? '' : 'none';
  }
}

function rotate(sel, deg, root){
  var e = (root || svg).querySelector(sel);
  if (e) e.setAttribute('transform', 'rotate(' + deg.toFixed(3) + ' ' + CX + ' ' + CY + ')');
}

function show(el, on){
  if (el) el.style.display = on ? '' : 'none';
}

function draw(){
  var z = nowAt(st.zone), face = st.type;
  var dig = (face === 'digital12' || face === 'digital24');
  var swiss = (face === 'swiss');
  show(mainCase, !swiss);
  show(mainSwiss, swiss);
  show(mainAnalog, face === 'analog');
  show(mainDigital, dig);
  if (dig) { drawDigits(z, face === 'digital12', mainDigital); return; }
  var hdeg = (z.h % 12) * 30 + z.m * 0.5;
  var sdeg = z.s * 6;
  if (swiss) {
    rotate('.cl-s-hour', hdeg, mainSwiss);
    rotate('.cl-s-min', z.m * 6, mainSwiss);        // whole minutes only
    rotate('.cl-s-sek', sdeg, mainSwiss);
  } else {
    rotate('.cl-hour', hdeg, mainAnalog);
    rotate('.cl-min', z.m * 6 + z.s * 0.1, mainAnalog);
    rotate('.cl-sek', sdeg, mainAnalog);
  }
}


// ------------------------------------------------------------------ dialog
function dlg(){ return svg.querySelector('.cl-dlgwrap'); }

function dlgOpen(){
  pvSvg = null;
  pvType = null;
  st.tmp = {type: st.type, zone: st.zone, chime: st.chime};
  var box = dlg();
  box.style.display = '';
  dlgLabels();
  dlgCloseLists();
  dlgPreview();
}

function dlgCloseLists(){
  var l = svg.querySelectorAll('[data-cl-ddl]'), i;
  for (i = 0; i < l.length; i++) l[i].hidden = true;
}

function dlgLabel(key, value){
  var lbl = svg.querySelector('[data-cl-lbl="' + key + '"]');
  if (!lbl) return;
  if (key === 'zone') lbl.textContent = zoneLabel(value);
  else if (key === 'type') lbl.textContent = typeLabel(value);
  else lbl.textContent = T['cl_snd_' + value] || value;
}

function dlgLabels(){
  if (!st.tmp) return;
  dlgLabel('type', st.tmp.type);
  dlgLabel('chime', st.tmp.chime);
  dlgLabel('zone', st.tmp.zone);
}

// the preview is the real clock in a small window: same drawing functions
function buildPreview(face){
  var box = svg.querySelector('.cl-pvbox');
  if (!box) return;
  box.innerHTML = '';
  var el = document.createElementNS(NS, 'svg');
  el.setAttribute('viewBox', '-6 34 380 364');
  el.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  el.setAttribute('class', 'cl-pvsvg');
  if (face === 'swiss') el.appendChild(buildSwiss());
  else if (face === 'analog') { el.appendChild(buildCase()); el.appendChild(buildAnalog()); }
  else { el.appendChild(buildCase()); el.appendChild(buildDigital()); }
  box.appendChild(el);
  pvSvg = el;
  pvType = face;
}

function dlgPreview(){
  var t = st.tmp;
  if (!t) return;
  if (!pvSvg || pvType !== t.type) buildPreview(t.type);
  if (!pvSvg) return;
  var z = nowAt(t.zone);
  var dig = (t.type === 'digital12' || t.type === 'digital24');
  if (dig) { drawDigits(z, t.type === 'digital12', pvSvg); return; }
  var hdeg = (z.h % 12) * 30 + z.m * 0.5, sdeg = z.s * 6;
  if (t.type === 'swiss') {
    rotate('.cl-s-hour', hdeg, pvSvg);
    rotate('.cl-s-min', z.m * 6, pvSvg);
    rotate('.cl-s-sek', sdeg, pvSvg);
  } else {
    rotate('.cl-hour', hdeg, pvSvg);
    rotate('.cl-min', z.m * 6 + z.s * 0.1, pvSvg);
    rotate('.cl-sek', sdeg, pvSvg);
  }
}

function dlgOk(){
  if (!st.tmp) { dlgCancel(); return; }
  st.type = st.tmp.type;
  st.zone = st.tmp.zone;
  st.chime = st.tmp.chime;
  st.tmp = null;
  dlg().style.display = 'none';
  save();
  draw();
}

function dlgCancel(){
  st.tmp = null;
  dlg().style.display = 'none';
  dlgCloseLists();
}


// ------------------------------------------------------------------ build
svg.appendChild(buildDefs());
mainSwiss = buildSwiss();
mainCase = buildCase();
mainAnalog = buildAnalog();
mainDigital = buildDigital();
svg.appendChild(mainSwiss);
svg.appendChild(mainCase);
svg.appendChild(mainAnalog);
svg.appendChild(mainDigital);
svg.appendChild(buildGear());
svg.appendChild(buildDialog());
draw();
load();

svg.addEventListener('click', function(ev){
  var el = ev.target, i, cmd = null;
  for (i = 0; i < 6 && el && el !== svg; i++) {
    if (el.getAttribute && el.getAttribute('data-cl-cmd')) {
      cmd = el.getAttribute('data-cl-cmd');
      break;
    }
    el = el.parentNode;
  }
  if (!cmd) { dlgCloseLists(); return; }
  if (cmd === 'settings') { dlgOpen(); return; }
  if (cmd === 'cancel') { dlgCancel(); return; }
  if (cmd === 'ok') { dlgOk(); return; }
  if (cmd === 'play') {
    chime(st.tmp ? st.tmp.chime : st.chime);
    return;
  }
  if (cmd === 'dd') {
    var key = el.getAttribute('data-cl-dd');
    var list = svg.querySelector('[data-cl-ddl="' + key + '"]');
    if (!list) return;
    var wasOpen = !list.hidden;
    dlgCloseLists();
    list.hidden = wasOpen;
    return;
  }
  if (cmd === 'ddi') {
    var k = el.getAttribute('data-cl-key'), v = el.getAttribute('data-cl-val');
    if (st.tmp) {
      if (k === 'zone') st.tmp.zone = parseInt(v, 10);
      else st.tmp[k] = v;
      if (k === 'zone' && isNaN(st.tmp.zone)) st.tmp.zone = -1;
    }
    dlgLabel(k, k === 'zone' ? parseInt(v, 10) : v);
    dlgCloseLists();
    dlgPreview();
    return;
  }
});

// the gear shows while the pointer moves over the clock and fades out shortly
// after it rests or leaves (leave events do not arrive in QtWebEngine)
var gearTimer = null;
function gearShow(){
  var g = svg.querySelector('.cl-gearwrap');
  if (!g) return;
  g.classList.add('on');
  clearTimeout(gearTimer);
  gearTimer = setTimeout(gearHide, 1500);
}
function gearHide(){
  var g = svg.querySelector('.cl-gearwrap');
  clearTimeout(gearTimer);
  if (g) g.classList.remove('on');
}
document.addEventListener('mousemove', function(ev){
  var out = ev.clientX < 0 || ev.clientY < 0 ||
            ev.clientX > window.innerWidth || ev.clientY > window.innerHeight;
  if (out) gearHide();
  else gearShow();
});
document.addEventListener('mouseleave', gearHide);
document.addEventListener('mouseout', function(ev){
  if (!ev.relatedTarget) gearHide();
});

// tick: hands, digits, preview in the dialog and the hour chime
setInterval(function(){
  draw();
  if (st.tmp && dlg() && dlg().style.display !== 'none') dlgPreview();
  var z = nowAt(st.zone);
  if (st.chime !== 'none' && z.m === 0 && z.s === 0) {
    var key = new Date().toDateString() + '|' + z.h + '|' + st.zone;
    if (st.lastChime !== key) { st.lastChime = key; chime(st.chime); }
  }
}, 200);

})();
