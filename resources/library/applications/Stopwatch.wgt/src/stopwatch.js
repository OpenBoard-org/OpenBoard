/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Stopwatch widget for OpenBoard.
   Stopwatch and timer in one device: analogue or digital dial, count up
   (stopwatch) or down (timer), alarm with tone and message window.

   One device, two faces (analog / digital) and two directions:
     count up   - classic stopwatch, 0 upwards; with "stop at" it halts there
     count down - timer, second hand runs backwards, stops at 0
   In both cases: tone + message window, both stay until "close".
   Settings and the displayed value are kept as a widget preference
   (`stopwatch.state`), see the state section below.

   Everything is drawn on the reference box 312 x 357; the SVG viewBox scales
   the whole thing, the dialogs are HTML inside <foreignObject> and scale
   with it. */
(function(){
'use strict';

var NS = 'http://www.w3.org/2000/svg';

// ------------------------------------------------------------------ language
var I18N = {
  de: {
    su_title: 'Zeiteinstellungen', su_choose: 'Wähle unten einen Uhrentyp',
    su_analog: 'Analog', su_digital: 'Digital',
    su_up: 'Hochzählen', su_down: 'Herunterzählen',
    su_stopat: 'Stoppuhr stoppen um:', su_min: 'Minuten', su_sek: 'Sekunden',
    su_lcdmin: 'MIN', su_lcdsek: 'SEK',
    su_sound: 'Wähle einen Alarmton',
    su_note: 'Trage unten eine Mitteilung ein.',
    su_listen: 'Wiedergabe', su_msgdef: 'Zeit ist abgelaufen!',
    su_ok: 'OK', su_cancel: 'Abbrechen', su_close: 'Schließen',
    su_start: 'Start/Stopp', su_reset: 'Zurücksetzen', su_einst: 'Zeiteinstellungen',
    su_snd_none: 'Nichts', su_snd_gong: 'Gong', su_snd_beep: 'Piep',
    su_snd_siren: 'Sirene'
  },
  en: {
    su_title: 'Timer Settings', su_choose: 'Choose a clock type below',
    su_analog: 'Analogue', su_digital: 'Digital',
    su_up: 'Count Up', su_down: 'Count Down',
    su_stopat: 'Stop timer at:', su_min: 'Minutes', su_sek: 'Seconds',
    su_lcdmin: 'MIN', su_lcdsek: 'SEC',
    su_sound: 'Choose an alarm sound',
    su_note: 'Type an alert message below',
    su_listen: 'Listen', su_msgdef: "Time's up!",
    su_ok: 'OK', su_cancel: 'Cancel', su_close: 'Close',
    su_start: 'Start/Stop', su_reset: 'Reset', su_einst: 'Timer settings',
    su_snd_none: 'None', su_snd_gong: 'Gong', su_snd_beep: 'Beep',
    su_snd_siren: 'Siren'
  },
  fr: {
    su_title: 'Réglages du compteur', su_choose: 'Choisir une horloge ci-dessous',
    su_analog: 'Analogique', su_digital: 'Numérique',
    su_up: 'Compte', su_down: 'Compte à rebours',
    su_stopat: 'Arrêter le chronomètre à :', su_min: 'Minutes', su_sek: 'Secondes',
    su_lcdmin: 'MIN', su_lcdsek: 'SEC',
    su_sound: "Choisir le son de l'alarme",
    su_note: "Entrer un message d'alerte ci-dessous",
    su_listen: 'Écouter', su_msgdef: "C'est l'heure !",
    su_ok: 'OK', su_cancel: 'Annuler', su_close: 'Fermer',
    su_start: 'Démarrer/Arrêter', su_reset: 'Réinitialiser',
    su_einst: 'Réglages du compteur',
    su_snd_none: 'Aucun', su_snd_gong: 'Gong', su_snd_beep: 'Bip',
    su_snd_siren: 'Sirène'
  },
  es: {
    su_title: 'Configuración del temporizador',
    su_choose: 'Elija el tipo de reloj',
    su_analog: 'Análogo', su_digital: 'Digital',
    su_up: 'Cuenta hacia delante', su_down: 'Cuenta atrás',
    su_stopat: 'Parar el cronómetro en:', su_min: 'Minutos', su_sek: 'Segundos',
    su_lcdmin: 'MIN', su_lcdsek: 'SEG',
    su_sound: 'Elija un sonido de alarma',
    su_note: 'Escriba a continuación un mensaje de alerta',
    su_listen: 'Escuchar', su_msgdef: '¡Se acabó el tiempo!',
    su_ok: 'Aceptar', su_cancel: 'Cancelar', su_close: 'Cerrar',
    su_start: 'Iniciar/Detener', su_reset: 'Reiniciar',
    su_einst: 'Configuración del temporizador',
    su_snd_none: 'Ninguno', su_snd_gong: 'Gong', su_snd_beep: 'Pitido',
    su_snd_siren: 'Sirena'
  },
  it: {
    su_title: 'Impostazioni del timer', su_choose: 'Scegli un tipo di orologio',
    su_analog: 'Analogico', su_digital: 'Digitale',
    su_up: 'Conta in avanti', su_down: 'Conto alla rovescia',
    su_stopat: 'Ferma il cronometro a:', su_min: 'Minuti', su_sek: 'Secondi',
    su_lcdmin: 'MIN', su_lcdsek: 'SEC',
    su_sound: 'Scegli un suono di allarme',
    su_note: 'Scrivi qui sotto un messaggio di avviso.',
    su_listen: 'Ascolta', su_msgdef: 'Tempo scaduto!',
    su_ok: 'OK', su_cancel: 'Annulla', su_close: 'Chiudi',
    su_start: 'Avvia/Ferma', su_reset: 'Reimposta',
    su_einst: 'Impostazioni del timer',
    su_snd_none: 'Nessuno', su_snd_gong: 'Gong', su_snd_beep: 'Bip',
    su_snd_siren: 'Sirena'
  }
};
var SPRACHE = (function(){
  var l = '';
  try { l = (window.sankore && window.sankore.lang) || ''; } catch (e) {}
  if (!l) l = navigator.language || 'en';
  l = String(l).toLowerCase().split(/[-_]/)[0];
  return I18N[l] ? l : 'en';
})();
document.documentElement.lang = SPRACHE;
var T = I18N[SPRACHE];
var TONARTEN = ['none', 'siren', 'gong', 'beep'];

// ------------------------------------------------------------------ geometry
var W = 312, H = 357;
var CX = 156, CY = 211;              // centre of the case
var R_CASE = 142, R_BEZEL = 123, R_DIAL = 115, R_TAST = 111, R_NUMBER = 89;
var MIN_CY = 199, MIN_R_RING = 48, MIN_R_NUMBER = 36;
var SEK_LEN = 107, SEK_W = 3.2, MIN_LEN = 38, MIN_W = 2.6, HUB = 5.2;
var KRONE = {x: 117, y: 13, w: 78, h: 28, nx: 138, ny: 40, nw: 36, nh: 32};
var RESET = {cx: 238, cy: 62, w: 34, h: 64, dreh: 33};
var ZRAD = {cx: 277, cy: 130, r: 20};
var LCD = {x: 74, y: 163, w: 167, h: 82};

// ------------------------------------------------------------------ SVG helpers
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


// ------------------------------------------------------------------ drawing
function bauDefs(){
  function lin(id, x1, y1, x2, y2, stops){
    var g = sv('linearGradient', {id: id, x1: x1, y1: y1, x2: x2, y2: y2});
    stops.forEach(function(s){
      g.appendChild(sv('stop', {offset: s[0], 'stop-color': s[1]}));
    });
    return g;
  }
  function rad(id, cx, cy, r, stops, fx, fy){
    var g = sv('radialGradient', {id: id, cx: cx, cy: cy, r: r});
    if (fx != null) { g.setAttribute('fx', fx); g.setAttribute('fy', fy); }
    stops.forEach(function(s){
      g.appendChild(sv('stop', {offset: s[0], 'stop-color': s[1]}));
    });
    return g;
  }
  return sv('defs', null, [
    rad('su_case', 0.42, 0.28, 0.78, [[0, '#F8E6D0'], [0.30, '#EDA973'],
      [0.62, '#D2601F'], [0.86, '#B0440F'], [1, '#8E3208']]),
    lin('su_chrom_v', 0, 0, 0, 1, [[0, '#F2F5F8'], [0.35, '#C3CAD4'],
      [0.7, '#9BA4B1'], [1, '#D6DCE4']]),
    lin('su_chrom_v2', 0, 0, 0, 1, [[0, '#FFFFFF'], [0.45, '#D6DCE5'],
      [1, '#A9B2BF']]),
    lin('su_chrom_h', 0, 0, 1, 0, [[0, '#8F98A5'], [0.3, '#DCE2E9'],
      [0.75, '#A6AFBB'], [1, '#7C8592']]),
    lin('su_ring', 0.15, 0, 0.85, 1, [[0, '#FBFCFD'], [0.45, '#C9D0D8'],
      [0.75, '#7E8794'], [1, '#E7EBF0']]),
    rad('su_face', 0.5, 0.42, 0.62, [[0, '#FFFFFF'], [0.75, '#FDFBF7'],
      [1, '#EFE7DC']]),
    rad('su_dark', 0.45, 0.35, 0.7, [[0, '#4A4653'], [0.7, '#3A3742'],
      [1, '#2B2933']]),
    lin('su_lcd', 0, 0, 0, 1, [[0, '#E7E9EE'], [0.5, '#D3D6DE'],
      [1, '#C3C7D1']])
  ]);
}

function bauGehaeuse(){
  var g = sv('g', {class: 'su-gehaeuse-ring'});
  g.appendChild(sv('circle', {class: 'su-gehaeuse', cx: n2(CX), cy: n2(CY),
    r: n2(R_CASE), fill: 'url(#su_case)'}));
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R_CASE - 5),
    fill: 'none', stroke: '#FFFFFF', opacity: '0.30', 'stroke-width': '3'}));
  g.appendChild(sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(R_BEZEL),
    fill: 'url(#su_ring)', stroke: '#6F7682', 'stroke-width': '0.8'}));
  // Both dials are in the DOM; `suGesicht` toggles which one is visible.
  g.appendChild(sv('circle', {class: 'su-hell', cx: n2(CX), cy: n2(CY),
    r: n2(R_DIAL), fill: 'url(#su_face)', stroke: '#8A9099',
    'stroke-width': '1.2'}));
  g.appendChild(sv('circle', {class: 'su-dunkel', cx: n2(CX), cy: n2(CY),
    r: n2(R_DIAL), fill: 'url(#su_dark)', stroke: '#5A5560',
    'stroke-width': '1.2', style: 'display:none'}));
  return g;
}

function bauZiffernblatt(){
  var g = sv('g', {class: 'su-analog'}), i, a, px, py, gross, r1, t;
  for (i = 0; i < 60; i++) {
    gross = (i % 5 === 0);
    r1 = R_TAST - (gross ? 9 : 6);
    g.appendChild(sv('line', {
      transform: 'rotate(' + n2(i * 6) + ' ' + n2(CX) + ' ' + n2(CY) + ')',
      x1: n2(CX), y1: n2(CY - R_TAST), x2: n2(CX), y2: n2(CY - r1),
      stroke: gross ? '#3A3A3A' : '#8C8C8C',
      'stroke-width': n2(gross ? 2.1 : 0.9), 'stroke-linecap': 'butt'}));
  }
  // second numbers 5..60, upright on the circle (60 at the top)
  for (i = 0; i < 12; i++) {
    var wert = (i + 1) * 5;
    a = wert * 6 * Math.PI / 180;
    px = CX + R_NUMBER * Math.sin(a);
    py = CY - R_NUMBER * Math.cos(a);
    t = sv('text', {class: 'su-zahl', x: n2(px), y: n2(py),
      'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-family': 'Arial,Helvetica,sans-serif', 'font-size': '19',
      'font-weight': '700', fill: '#2B2B2B',
      textLength: wert > 9 ? 27 : 14, lengthAdjust: 'spacingAndGlyphs'},
      wert === 60 ? '60' : String(wert));
    g.appendChild(t);
  }
  // minute dial 0..30 min (30 on top)
  var m = sv('g', {class: 'su-minblatt'});
  for (i = 0; i < 60; i++) {
    gross = (i % 5 === 0);
    m.appendChild(sv('circle', {cx: n2(CX), cy: n2(MIN_CY - MIN_R_RING),
      r: n2(gross ? 1.35 : 0.9), fill: gross ? '#6E6A64' : '#B4AEA6',
      transform: 'rotate(' + n2(i * 6) + ' ' + n2(CX) + ' ' + n2(MIN_CY) + ')'}));
  }
  for (i = 0; i < 6; i++) {
    var mw = (i + 1) * 5;
    a = mw * 12 * Math.PI / 180;
    px = CX + MIN_R_NUMBER * Math.sin(a);
    py = MIN_CY - MIN_R_NUMBER * Math.cos(a);
    m.appendChild(sv('text', {x: n2(px), y: n2(py), 'text-anchor': 'middle',
      'dominant-baseline': 'central', 'font-family': 'Arial,Helvetica,sans-serif',
      'font-size': '11.5', 'font-weight': '700', fill: '#3A3A3A'}, String(mw)));
  }
  m.appendChild(sv('g', {class: 'su-min'}, [
    sv('line', {x1: n2(CX), y1: n2(MIN_CY), x2: n2(CX),
      y2: n2(MIN_CY - MIN_LEN), stroke: '#2B2B2B',
      'stroke-width': n2(MIN_W), 'stroke-linecap': 'round'}),
    sv('circle', {cx: n2(CX), cy: n2(MIN_CY), r: '3.4', fill: '#2B2B2B'})
  ]));
  g.appendChild(m);
  // second hand, on top of everything
  g.appendChild(sv('g', {class: 'su-sek'}, [
    sv('line', {x1: n2(CX), y1: n2(CY + 8), x2: n2(CX),
      y2: n2(CY - SEK_LEN), stroke: '#B23F27',
      'stroke-width': n2(SEK_W + 1.0), 'stroke-linecap': 'round'}),
    sv('line', {x1: n2(CX), y1: n2(CY + 8), x2: n2(CX),
      y2: n2(CY - SEK_LEN), stroke: '#D0522F',
      'stroke-width': n2(SEK_W - 0.9), 'stroke-linecap': 'round'}),
    sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(HUB), fill: '#B23F27'}),
    sv('circle', {cx: n2(CX), cy: n2(CY), r: n2(HUB - 1.6), fill: '#D9775B'})
  ]));
  return g;
}

function bauZiffer(x, y, w, h){
  var by = y, bw = w, bh = h, mitte = bh / 2;
  var seg = {
    a: [x + 2, by + 2, x + bw - 2, by + 2],
    f: [x + 1, by + 4, x + 1, by + mitte - 1],
    b: [x + bw - 1, by + 4, x + bw - 1, by + mitte - 1],
    g: [x + 2, by + mitte, x + bw - 2, by + mitte],
    e: [x + 1, by + mitte + 1, x + 1, by + bh - 4],
    c: [x + bw - 1, by + mitte + 1, x + bw - 1, by + bh - 4],
    d: [x + 2, by + bh - 2, x + bw - 2, by + bh - 2]
  };
  var st = Math.max(3.0, Math.min(w, h) * 0.22);
  var g = sv('g', {class: 'su-ziff', fill: 'none', stroke: '#26263a',
    'stroke-width': n2(st), 'stroke-linecap': 'round'});
  'abcdefg'.split('').forEach(function(k){
    var s = seg[k];
    g.appendChild(sv('line', {class: 'su-seg', 'data-seg': k,
      x1: n2(s[0]), y1: n2(s[1]), x2: n2(s[2]), y2: n2(s[3])}));
  });
  return g;
}

function bauDigital(){
  var x = LCD.x, y = LCD.y, w = LCD.w, h = LCD.h, i;
  var g = sv('g', {class: 'su-digital', style: 'display:none'});
  g.appendChild(sv('rect', {x: n2(x), y: n2(y), width: n2(w), height: n2(h),
    rx: '6', fill: 'url(#su_lcd)', stroke: '#8E93A2', 'stroke-width': '1.1'}));
  g.appendChild(sv('rect', {x: n2(x + 3), y: n2(y + 3), width: n2(w - 6),
    height: n2(h - 6), rx: '4.5', fill: 'none', stroke: '#B9BEC9',
    'stroke-width': '0.8'}));
  // MM.SS: the gap inside a pair is tight, the one between the pairs wide,
  // otherwise wide digits touch the separator dot
  var zw = 29.0, zh = 45.0, gap = 5.0, tgap = 16.0;
  var gesamt = 4 * zw + 2 * gap + tgap + 8.0;
  var xm = x + (w - gesamt) / 2.0 + 1.0, y0 = y + 10.0;
  for (i = 0; i < 2; i++) { g.appendChild(bauZiffer(xm, y0, zw, zh)); xm += zw + gap; }
  xm += tgap;
  g.appendChild(sv('circle', {class: 'su-trenner', cx: n2(xm - tgap / 2),
    cy: n2(y0 + zh - 1.5), r: '2.9', fill: '#26263a'}));
  for (i = 0; i < 2; i++) { g.appendChild(bauZiffer(xm, y0, zw, zh)); xm += zw + gap; }
  g.appendChild(sv('text', {class: 'su-lcdlbl', x: n2(Math.round(x + w * 0.20)),
    y: n2(y + h - 8), 'text-anchor': 'middle',
    'font-family': 'Arial,Helvetica,sans-serif', 'font-size': '8',
    'font-weight': '700', fill: '#3A3A48'}, T.su_lcdmin));
  g.appendChild(sv('text', {class: 'su-lcdlbl', x: n2(Math.round(x + w * 0.72)),
    y: n2(y + h - 8), 'text-anchor': 'middle',
    'font-family': 'Arial,Helvetica,sans-serif', 'font-size': '8',
    'font-weight': '700', fill: '#3A3A48'}, T.su_lcdsek));
  g.appendChild(sv('line', {x1: n2(x + w * 0.10), y1: n2(y + h - 17),
    x2: n2(x + w * 0.90), y2: n2(y + h - 17), stroke: '#8E93A2',
    'stroke-width': '0.7'}));
  return g;
}

function bauStartTaste(){
  var k = KRONE;
  return sv('g', {class: 'su-taste su-start', 'data-su-cmd': 'start',
    role: 'button'}, [
    sv('title', null, T.su_start),
    // neck
    sv('rect', {x: n2(k.nx), y: n2(k.ny), width: n2(k.nw), height: n2(k.nh),
      rx: '3', fill: 'url(#su_chrom_h)'}),
    // crown: cylinder below, round cap on top
    sv('rect', {x: n2(k.x + 6), y: n2(k.y + k.h * 0.55),
      width: n2(k.w - 12), height: n2(k.h * 0.8), rx: '4',
      fill: 'url(#su_chrom_v)', stroke: '#8C95A2', 'stroke-width': '0.8'}),
    sv('rect', {x: n2(k.x), y: n2(k.y), width: n2(k.w),
      height: n2(k.h * 1.15), rx: n2(k.h * 0.45), fill: 'url(#su_chrom_v2)',
      stroke: '#8C95A2', 'stroke-width': '0.9'}),
    sv('rect', {x: n2(k.x + 5), y: n2(k.y + 2.5), width: n2(k.w - 10),
      height: n2(k.h * 0.42), rx: n2(k.h * 0.20), fill: '#FFFFFF',
      opacity: '0.55'})
  ]);
}

function bauResetTaste(){
  var r = RESET;
  var cy2 = r.cy + r.h / 2;
  return sv('g', {class: 'su-taste su-reset', 'data-su-cmd': 'reset',
    role: 'button',
    transform: 'rotate(' + n2(r.dreh) + ' ' + n2(r.cx) + ' ' + n2(cy2) + ')'},
    [
      sv('title', null, T.su_reset),
      sv('rect', {x: n2(r.cx - r.w / 2), y: n2(r.cy - r.h / 2),
        width: n2(r.w), height: n2(r.h), rx: n2(r.w / 2),
        fill: 'url(#su_chrom_v)', stroke: '#8C95A2', 'stroke-width': '0.9'}),
      sv('ellipse', {cx: n2(r.cx), cy: n2(r.cy - r.h / 2 + r.w / 2),
        rx: n2(r.w / 2 - 1), ry: n2(r.w / 2 - 2), fill: 'url(#su_chrom_v2)',
        stroke: '#8C95A2', 'stroke-width': '0.8'}),
      sv('rect', {x: n2(r.cx - r.w / 2 + 4), y: n2(r.cy - r.h / 2 + r.w / 2),
        width: '4', height: n2(r.h - r.w), rx: '2', fill: '#FFFFFF',
        opacity: '0.45'})
    ]);
}

function bauZahnrad(){
  var r1 = ZRAD.r * 0.78, r2 = ZRAD.r * 0.60, i, a, r, pts = [], d;
  for (i = 0; i < 16; i++) {
    a = i * 22.5 * Math.PI / 180;
    r = (i % 2 === 0) ? r1 : r2;
    pts.push(n2(r * Math.sin(a)) + ',' + n2(-r * Math.cos(a)));
  }
  d = 'M' + pts.join(' L') + ' Z';
  return sv('g', {class: 'su-gearwrap'}, [
    sv('g', {class: 'su-taste su-gear', 'data-su-cmd': 'settings',
      role: 'button', transform: 'translate(' + n2(ZRAD.cx) + ' ' + n2(ZRAD.cy) + ')'},
      [
        sv('title', null, T.su_einst),
        sv('circle', {r: n2(ZRAD.r), fill: '#2E2C36', stroke: '#8F96A2',
          'stroke-width': '1.3'}),
        sv('path', {d: d, fill: '#C9CFD8', 'fill-rule': 'evenodd'}),
        sv('circle', {r: n2(ZRAD.r * 0.30), fill: '#2E2C36'})
      ])
  ]);
}


// ------------------------------------------------------------------ dialogs
function htmlBox(attrs, html){
  var fo = sv('foreignObject', attrs);
  var host = document.createElement('div');
  host.className = 'su-fo';
  host.innerHTML = html;
  fo.appendChild(host);
  return fo;
}

function ddlHtml(key, opts){
  return '<div class="su-dd">' +
    '<button type="button" class="su-ddb" data-su-cmd="dd" data-su-dd="' + key + '">' +
      '<span class="su-ddlbl" data-su-ddl="' + key + '">' + opts[0][1] + '</span>' +
      '<span class="su-pfeil">&#9662;</span></button>' +
    '<div class="su-ddl" data-su-ddlb="' + key + '" hidden>' +
      opts.map(function(o){
        return '<button type="button" class="su-ddi" data-su-cmd="ddi" ' +
          'data-su-ddi="' + key + '" data-su-val="' + o[0] + '">' + o[1] + '</button>';
      }).join('') +
    '</div></div>';
}

function zahlenHtml(key, label){
  var max = (key === 'min') ? 3 : 2;
  return '<div class="su-sp"><span>' + label + '</span>' +
    '<div class="su-num">' +
    '<button type="button" class="su-step" data-su-cmd="step" data-su-step="' + key +
      '" data-su-d="-1">&#8722;</button>' +
    '<input type="text" inputmode="numeric" maxlength="' + max +
      '" class="su-zahlfeld" data-su-feld="' + key + '" value="0">' +
    '<button type="button" class="su-step" data-su-cmd="step" data-su-step="' + key +
      '" data-su-d="1">+</button>' +
    '</div></div>';
}

function bauDialog(){
  var optTyp = [['analog', T.su_analog], ['digital', T.su_digital]];
  var optTon = TONARTEN.map(function(k){ return [k, T['su_snd_' + k]]; });
  var html =
    '<div class="su-dlg">' +
      '<div class="su-dlgtitel">' + T.su_title + '</div>' +
      '<div class="su-dlgbody">' +
        '<div class="su-hinweis">' + T.su_choose + '</div>' +
        ddlHtml('typ', optTyp) +
        '<div class="su-radios">' +
          '<label><input type="radio" name="su_dir" value="up" data-su-feld="dir">' +
            '<span>' + T.su_up + '</span></label>' +
          '<label><input type="radio" name="su_dir" value="down" data-su-feld="dir">' +
            '<span>' + T.su_down + '</span></label>' +
        '</div>' +
        '<label class="su-haken"><input type="checkbox" data-su-feld="alarm">' +
          '<span>' + T.su_stopat + '</span></label>' +
        '<div class="su-zeit">' + zahlenHtml('min', T.su_min) +
          zahlenHtml('sek', T.su_sek) + '</div>' +
        '<div class="su-hinweis su-klein">' + T.su_sound + '</div>' +
        '<div class="su-ton">' + ddlHtml('sound', optTon) +
          '<button type="button" class="su-knopf" data-su-cmd="play">' +
            T.su_listen + '</button></div>' +
        '<div class="su-hinweis su-klein">' + T.su_note + '</div>' +
        '<input type="text" class="su-text" data-su-feld="msg">' +
        '<div class="su-fuss">' +
          '<button type="button" class="su-knopf su-ok" data-su-cmd="ok">' +
            T.su_ok + '</button>' +
          '<button type="button" class="su-knopf" data-su-cmd="cancel">' +
            T.su_cancel + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  return htmlBox({class: 'su-dlgwrap', x: '8', y: '8', width: '284',
    height: '340', style: 'display:none'}, html);
}

function bauMeldung(){
  var html =
    '<div class="su-meld">' +
      '<div class="su-meldtext" data-su-msg></div>' +
      '<button type="button" class="su-knopf" data-su-cmd="close">' +
        T.su_close + '</button>' +
    '</div>';
  return htmlBox({class: 'su-meldwrap', x: '30', y: '112', width: '252',
    height: '118', style: 'display:none'}, html);
}


// ------------------------------------------------------------------ tones
// The three alarm sounds are synthesised here: siren 11025 Hz, 0.9 s; gong a
// deep tone with inharmonic partials, 22050 Hz, 2.8 s; beep two short digital
// beeps, 22050 Hz, 0.34 s. Siren and beep are silent at the loop point.
var WAV = {}, BUFS = {}, AC = null, TONSRC = null;

function suSpec(art){
  if (art === 'gong') return {sr: 22050, dur: 2.8};
  if (art === 'beep') return {sr: 22050, dur: 0.34};
  return {sr: 11025, dur: 0.9};                   // 'siren'
}

function suWav(art){
  var sp = suSpec(art), sr = sp.sr, dur = sp.dur;
  var n = Math.round(sr * dur), buf = new Float32Array(n);
  var rnd = 7331, phase = 0.0, i, i2, t, s, h, f, a, b, env, weiss;
  var teile = [[1.0, 1.0], [2.0, 0.42], [2.4, 0.30], [3.0, 0.22], [4.2, 0.14],
               [5.4, 0.09], [6.8, 0.06]];
  for (i = 0; i < n; i++) {
    t = i / sr;
    rnd = (rnd * 1103515245 + 12345) & 0x7FFFFFFF;
    weiss = (rnd / 0x7FFFFFFF) * 2.0 - 1.0;
    s = 0.0;
    if (art === 'beep') {
      // digital clock: two short beeps around 2 kHz
      for (b = 0; b < 2; b++) {
        a = 0.012 + b * 0.16;
        if (t >= a && t < a + 0.085) {
          env = Math.min(1.0, (t - a) / 0.004, (a + 0.085 - t) / 0.010);
          s = 0.38 * env * (Math.sin(2 * Math.PI * 2048 * (t - a)) +
                            0.30 * Math.sin(2 * Math.PI * 6144 * (t - a)));
        }
      }
    } else if (art === 'gong') {
      // soft strike, then a deep tone whose partials die away
      var anschlag = Math.min(1.0, t / 0.012);
      for (i2 = 0; i2 < teile.length; i2++) {
        s += teile[i2][1] * Math.exp(-t / (0.95 / (1 + 0.42 * i2))) *
             Math.sin(2 * Math.PI * 220 * teile[i2][0] * t);
      }
      s *= 0.42 * anschlag;
      if (t < 0.06) s += 0.10 * (1 - t / 0.06) * weiss;    // the mallet
    } else {                                        // 'siren'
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

function tonPuffer(c, art){
  if (!WAV[art]) WAV[art] = suWav(art);
  if (!BUFS[art]) {
    var b = c.createBuffer(1, WAV[art].length, suSpec(art).sr);
    if (b.copyToChannel) b.copyToChannel(WAV[art], 0);
    else b.getChannelData(0).set(WAV[art]);
    BUFS[art] = b;
  }
  return BUFS[art];
}

function tonAus(){
  if (TONSRC) { try { TONSRC.stop(); } catch (e) {} TONSRC = null; }
}

function tonAn(art){
  tonAus();
  if (!art || art === 'none') return;
  var c = audioCtx();
  if (!c) return;
  var src = c.createBufferSource(), g = c.createGain();
  try {
    src.buffer = tonPuffer(c, art);
    src.loop = true;
    g.gain.value = 0.9;
    src.connect(g); g.connect(c.destination);
    src.start();
    TONSRC = src;
  } catch (e) { TONSRC = null; }
}


// ------------------------------------------------------------------ behaviour
var SEG = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc',
           5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd'};

var svg = document.getElementById('su');
var zustand = null;                 // see below

function suWert(){
  var d = zustand;
  return d.laeuft
    ? (d.runter ? d.basis - (performance.now() - d.t0)
                : d.basis + (performance.now() - d.t0))
    : d.wert;
}

function suZiffern(ms){
  var zs = svg.querySelectorAll('.su-ziff'), i, j, z, an;
  if (!zs.length) return;
  var sek = Math.floor(Math.max(0, ms) / 1000);
  var mm = Math.floor(sek / 60), ss = sek % 60;
  if (mm > 99) mm = 99;
  var txt = ('0' + mm).slice(-2) + ('0' + ss).slice(-2);
  for (i = 0; i < zs.length; i++) {
    z = txt.charAt(i);
    an = SEG[+z] || '';
    var segs = zs[i].querySelectorAll('.su-seg');
    for (j = 0; j < segs.length; j++) {
      segs[j].style.opacity = an.indexOf(segs[j].getAttribute('data-seg')) >= 0 ? 1 : 0;
    }
  }
}

function suZeichnen(ms){
  var d = zustand, w = Math.max(0, ms);
  if (d.typ === 'digital') { suZiffern(w); return; }
  var sek = svg.querySelector('.su-sek'), min = svg.querySelector('.su-min');
  if (sek) sek.setAttribute('transform', 'rotate(' +
    (((w / 1000) % 60) * 6).toFixed(3) + ' ' + CX + ' ' + CY + ')');
  if (min) min.setAttribute('transform', 'rotate(' +
    (((w / 60000) % 30) * 12).toFixed(3) + ' ' + CX + ' ' + MIN_CY + ')');
}

function suGesicht(){
  var d = zustand;
  var analog = d.typ === 'analog';
  var a = svg.querySelector('.su-analog'), dig = svg.querySelector('.su-digital');
  var hell = svg.querySelector('circle.su-hell'), dunkel = svg.querySelector('circle.su-dunkel');
  if (a) a.style.display = analog ? '' : 'none';
  if (dig) dig.style.display = analog ? 'none' : '';
  if (hell) hell.style.display = analog ? '' : 'none';
  if (dunkel) dunkel.style.display = analog ? 'none' : '';
}

function suMeldung(zeige){
  var f = svg.querySelector('.su-meldwrap');
  if (!f) return;
  if (f.style.display === (zeige ? '' : 'none')) return;
  if (zeige) {
    var t = svg.querySelector('[data-su-msg]');
    if (t) t.textContent = zustand.msg || T.su_msgdef;
  }
  f.style.display = zeige ? '' : 'none';
}

function suTakt(){
  var d = zustand;
  if (!d.laeuft) return;
  var w = suWert(), ende = false;
  if (d.runter && w <= 0) { w = 0; ende = true; }
  else if (!d.runter && d.alarm && d.alarmMs > 0 && w >= d.alarmMs) {
    w = d.alarmMs; ende = true;
  }
  suZeichnen(w);
  if (ende) {
    d.laeuft = false; d.wert = w; d.ende = true;
    suMeldung(true);
    tonAn(d.sound);
    suSave();
    return;
  }
  d.raf = requestAnimationFrame(suTakt);
}

function suStart(){
  var d = zustand;
  if (d.laeuft) {                                   // stop
    d.wert = Math.max(0, suWert());
    d.laeuft = false;
    suZeichnen(d.wert);
    suSave();
    return;
  }
  if (d.ende) {                                     // again after the alarm
    d.ende = false; suMeldung(false); tonAus();
    d.wert = d.runter ? d.startMs : 0;
  }
  if (d.runter && d.wert <= 0) d.wert = d.startMs;  // timer: from the start again
  audioCtx();                                       // user gesture for Web Audio
  d.basis = d.wert; d.t0 = performance.now(); d.laeuft = true;
  suZeichnen(d.wert);
  suSave();
  d.raf = requestAnimationFrame(suTakt);
}

function suReset(){
  var d = zustand;
  d.laeuft = false; d.ende = false;
  d.wert = d.runter ? d.startMs : 0;
  suMeldung(false); tonAus();
  suZeichnen(d.wert);
  suSave();
}

// --- Dialog ---------------------------------------------------------------
function dlgBox(){ return svg.querySelector('.su-dlgwrap'); }

function dlgSetzeFeld(key, val){
  var box = dlgBox(), lbl = box.querySelector('[data-su-ddl="' + key + '"]');
  if (!lbl) return;
  var items = box.querySelectorAll('[data-su-ddi="' + key + '"]'), i;
  for (i = 0; i < items.length; i++) {
    if (items[i].getAttribute('data-su-val') === val) lbl.textContent = items[i].textContent;
  }
}

function dlgZahlen(){
  var box = dlgBox();
  box.querySelector('[data-su-feld="min"]').value = Math.floor(zustand.tmp.alarmMs / 60000);
  box.querySelector('[data-su-feld="sek"]').value =
    Math.floor(zustand.tmp.alarmMs / 1000) % 60;
}

function dlgZahlenAusFeldern(){
  var box = dlgBox(), d = zustand;
  var mi = parseInt(box.querySelector('[data-su-feld="min"]').value, 10);
  var se = parseInt(box.querySelector('[data-su-feld="sek"]').value, 10);
  if (isNaN(mi)) mi = 0;
  if (isNaN(se)) se = 0;
  mi = Math.max(0, Math.min(999, mi));
  se = Math.max(0, Math.min(59, se));
  d.tmp.alarmMs = (mi * 60 + se) * 1000;
}

function dlgFuellen(){
  var box = dlgBox(), d = zustand, i;
  d.tmp = {typ: d.typ, runter: d.runter, alarm: d.alarm, alarmMs: d.alarmMs,
           sound: d.sound, msg: d.msg};
  dlgSetzeFeld('typ', d.tmp.typ);
  dlgSetzeFeld('sound', d.tmp.sound);
  var radios = box.querySelectorAll('[data-su-feld="dir"]');
  for (i = 0; i < radios.length; i++) {
    radios[i].checked = (radios[i].value === (d.tmp.runter ? 'down' : 'up'));
  }
  box.querySelector('[data-su-feld="alarm"]').checked = d.tmp.alarm;
  box.querySelector('[data-su-feld="msg"]').value = d.tmp.msg;
  dlgZahlen();
  dlgListeZu();
}

function dlgListeZu(){
  var box = dlgBox(), l = box.querySelectorAll('[data-su-ddlb]'), i;
  for (i = 0; i < l.length; i++) l[i].hidden = true;
}

function dlgZeige(zeige){
  var box = dlgBox();
  if (!box) return;
  if (zeige) dlgFuellen();
  box.style.display = zeige ? '' : 'none';
}

function dlgOk(){
  var box = dlgBox(), d = zustand, t = d.tmp, r;
  dlgZahlenAusFeldern();
  d.typ = (t.typ === 'digital') ? 'digital' : 'analog';
  d.runter = !!t.runter;
  d.alarm = !!t.alarm;
  d.alarmMs = t.alarmMs;
  d.startMs = t.alarmMs;                 // start value while counting down
  d.sound = t.sound || 'none';
  d.msg = t.msg || '';
  r = box.querySelector('[data-su-feld="msg"]');
  if (r) d.msg = r.value || '';
  // the clock adapts to the new settings
  d.laeuft = false; d.ende = false;
  d.wert = d.runter ? d.alarmMs : 0;
  suMeldung(false); tonAus(); suGesicht();
  box.style.display = 'none';
  suZeichnen(d.wert);
  suSave();
}

function dlgSchritt(key, delta){
  var t = zustand.tmp, ms = t.alarmMs;
  var min = Math.floor(ms / 60000), sek = Math.floor(ms / 1000) % 60;
  if (key === 'min') {
    min = Math.max(0, Math.min(999, min + delta));
  } else {
    sek = sek + delta;
    if (sek > 59) { sek = 0; min = Math.min(999, min + 1); }
    if (sek < 0) { sek = 59; min = Math.max(0, min - 1); }
  }
  t.alarmMs = (min * 60 + sek) * 1000;
  dlgZahlen();
}


// ------------------------------------------------------------------ build
svg.appendChild(bauDefs());
svg.appendChild(bauGehaeuse());
svg.appendChild(bauZiffernblatt());
svg.appendChild(bauDigital());
svg.appendChild(bauResetTaste());
svg.appendChild(bauStartTaste());
svg.appendChild(bauZahnrad());
svg.appendChild(bauDialog());
svg.appendChild(bauMeldung());

// the gear shows while the pointer moves over the widget and fades out shortly
// after it rests or leaves (leave events do not arrive in QtWebEngine)
var gearTimer = null;
function zahnradZeigen(){
  var g = svg.querySelector('.su-gearwrap');
  if (!g) return;
  g.classList.add('on');
  clearTimeout(gearTimer);
  gearTimer = setTimeout(zahnradVerbergen, 1500);
}
function zahnradVerbergen(){
  var g = svg.querySelector('.su-gearwrap');
  clearTimeout(gearTimer);
  if (g) g.classList.remove('on');
}
document.addEventListener('mousemove', function(ev){
  var draussen = ev.clientX < 0 || ev.clientY < 0 ||
                 ev.clientX > window.innerWidth || ev.clientY > window.innerHeight;
  if (draussen) zahnradVerbergen();
  else zahnradZeigen();
});
document.addEventListener('mouseleave', zahnradVerbergen);
document.addEventListener('mouseout', function(ev){
  if (!ev.relatedTarget) zahnradVerbergen();
});

zustand = {
  typ: 'analog', runter: false, alarm: false,
  alarmMs: 90000, startMs: 90000,       // default 1:30
  sound: 'beep', msg: '',
  wert: 0, laeuft: false, t0: 0, basis: 0, ende: false, raf: 0, tmp: null
};
zustand.wert = zustand.runter ? zustand.startMs : 0;

// ------------------------------------------------------------------ state
// Settings and the displayed value are kept as a widget preference
// (`stopwatch.state`). The clock comes back stopped at the saved value -- a
// running clock is not resumed.
var PREF = 'stopwatch.state';

function suSave(){
  var d = zustand;
  var w = d.laeuft ? Math.max(0, suWert()) : d.wert;
  var s = JSON.stringify({typ: d.typ, dir: (d.runter ? 'down' : 'up'),
    alarm: d.alarm ? 1 : 0, alarmMs: d.alarmMs, sound: d.sound, msg: d.msg,
    value: Math.round(w)});
  try {
    if (window.sankore && window.sankore.setPreference) {
      window.sankore.setPreference(PREF, s);
    }
  } catch (e) {}
}

function suApply(v){
  var o = null, d = zustand, num;
  if (!v) return false;
  try { o = (typeof v === 'string') ? JSON.parse(v) : v; } catch (e) {}
  if (!o || typeof o !== 'object') return false;
  if (o.typ === 'digital' || o.typ === 'analog') d.typ = o.typ;
  d.runter = (o.dir === 'down');
  d.alarm = !!o.alarm;
  num = Number(o.alarmMs);
  if (isFinite(num) && num >= 0) d.alarmMs = num;
  if (typeof o.sound === 'string' && TONARTEN.indexOf(o.sound) >= 0) d.sound = o.sound;
  if (typeof o.msg === 'string') d.msg = o.msg;
  d.startMs = d.alarmMs;
  num = Number(o.value);
  if (isFinite(num) && num >= 0) d.wert = num;
  if (d.runter && d.wert > d.alarmMs) d.wert = d.alarmMs;
  return true;
}

function suLoadDone(v){
  suApply(v);
  suGesicht();
  suZeichnen(zustand.wert);
}

function suLoad(){
  try {
    if (window.sankore && window.sankore.preference) {
      window.sankore.preference(PREF, '', suLoadDone);
    } else if (window.sankore && window.sankore.async &&
               window.sankore.async.preference) {
      window.sankore.async.preference(PREF, '').then(suLoadDone);
    }
  } catch (e) {}
}

suGesicht();
suZeichnen(zustand.wert);
suLoad();

// ------------------------------------------------------------------ events
svg.addEventListener('click', function(ev){
  var el = ev.target, box;
  while (el && el !== svg && !(el.getAttribute && el.getAttribute('data-su-cmd'))) {
    el = el.parentNode;
  }
  if (!el || el === svg) {
    dlgListeZu();                       // a click anywhere else closes the list
    return;
  }
  var k = el.getAttribute('data-su-cmd');
  var d = zustand;
  if (k === 'start') suStart();
  else if (k === 'reset') suReset();
  else if (k === 'settings') dlgZeige(true);
  else if (k === 'cancel') dlgZeige(false);
  else if (k === 'ok') dlgOk();
  else if (k === 'close') { suMeldung(false); tonAus(); }
  else if (k === 'play') {
    box = dlgBox();
    var so = d.tmp ? d.tmp.sound : d.sound;
    tonAn(so);
    setTimeout(tonAus, 1400);
  }
  else if (k === 'dd') {
    box = dlgBox();
    var key = el.getAttribute('data-su-dd');
    var liste = box.querySelector('[data-su-ddlb="' + key + '"]');
    var offen = liste.hidden;
    dlgListeZu();
    liste.hidden = !offen;
  }
  else if (k === 'ddi') {
    box = dlgBox();
    var kk = el.getAttribute('data-su-ddi'), val = el.getAttribute('data-su-val');
    if (d.tmp) d.tmp[kk] = val;
    dlgSetzeFeld(kk, val);
    dlgListeZu();
  }
  else if (k === 'step') {
    dlgSchritt(el.getAttribute('data-su-step'), parseInt(el.getAttribute('data-su-d'), 10));
  }
});

// direction (radios) and the alarm tick feed the pending values of the dialog
svg.addEventListener('change', function(ev){
  var el = ev.target, d = zustand, feld;
  if (!d.tmp || !el.getAttribute) return;
  feld = el.getAttribute('data-su-feld');
  if (feld === 'alarm') d.tmp.alarm = el.checked;
  if (feld === 'dir') d.tmp.runter = (el.value === 'down');
  if (feld === 'min' || feld === 'sek') {   // clamp what was typed
    dlgZahlenAusFeldern();
    dlgZahlen();
  }
});

svg.addEventListener('input', function(ev){
  var el = ev.target, d = zustand, feld;
  if (!d.tmp || !el.getAttribute) return;
  feld = el.getAttribute('data-su-feld');
  if (feld === 'msg') { d.tmp.msg = el.value; return; }
  if (feld === 'min' || feld === 'sek') {
    var sauber = String(el.value).replace(/[^0-9]/g, '');
    if (sauber !== el.value) el.value = sauber;
    dlgZahlenAusFeldern();
  }
});

window.addEventListener('blur', function(){ dlgListeZu(); });

})();
