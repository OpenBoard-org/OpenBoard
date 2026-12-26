/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */

/* Number line widget for OpenBoard.  Two views: the setup (range, smallest
   unit, shown value) and the line itself.  The line is a long ruler that can be
   dragged horizontally under a fixed red arrow; a movable arrow set marks the
   neighbouring numbers of the shown value; a button shows the shown value as
   base ten blocks.  Everything is drawn on the reference box 1024 x 600, the
   viewBox scales it. */
(function(){
'use strict';

var NS = 'http://www.w3.org/2000/svg';
var W = 1024, H = 640;
var PAD = 26, L = W - 2 * PAD, AX = W / 2;   // value range and the arrow x
var EXT = 560;                               // blank bar beyond both ends
var MINPX = 40;                              // least distance between two ticks
var TOPY = 30, BARH = 72;                    // the bar of the ruler
var TIPY = 182;                              // tip of the red arrow: below the tick labels
var LAB = 20;                                // cap height of the tick labels
var TICKL = 46;                              // length of the long ticks

// ------------------------------------------------------------------ language
var I18N = {
 de: {title: 'Zahlenstrahl', range: 'Zahlenraum', to: 'bis',
      step: 'Skalierung\n(Wert je Strich)', value: 'Wunschzahl', start: 'Start',
      settings: 'Einstellungen', reset: 'Zur\u00fccksetzen', blocks: 'Anzeigen', blocksHide: 'Ausblenden',
      optD: 'Dienes-Material', optM: 'Nachbarzahlen',
      help: 'Anleitung', helpClose: 'Zur\u00fcck zu den Einstellungen',
      manual: [
        'Einstellungen',
        '  • Zahlenraum: Start- und Endzahl (z. B. 0 und 1000).',
        '  • Skalierung: Wert eines Striches (z. B. 1, 10 oder 0,01).',
        '  • Wunschzahl: die Zahl, auf die der rote Pfeil beim Start zeigt.',
        '  • Dienes-Material und Nachbarzahlen lassen sich ein- und ausschalten,',
        '     solange der Zahlenraum es erlaubt.',
        '',
        'Zahlenstrahl',
        '  • Der Strahl wird mit der Maus nach links oder rechts gezogen.',
        '     Ein Schwung lässt ihn nachlaufen, bis er auf einem Strich einrastet.',
        '  • Der rote Pfeil steht fest in der Mitte und zeigt die Wunschzahl.',
        '',
        'Nachbarzahlen',
        '  • Die kleinen Pfeile unten werden auf den Strahl gezogen.',
        '  • Ein Pfeil haftet nur, wenn seine Spitze auf der Zahl steht, die er',
        '     bezeichnet (z. B. der linke Nachbarzehner bei 444 auf der 440).',
        '  • Sobald ein Pfeil haftet, ist die Wunschzahl festgelegt: Der Strahl',
        '     lässt sich weiter bewegen, die Pfeile wandern mit.',
        '',
        'Dienes-Material',
        '  • „Anzeigen“ füllt das Feld mit der Wunschzahl in Dienes-Blöcken,',
        '     „Ausblenden“ leert es wieder.',
        '',
        'Zurücksetzen setzt alles zurück, „Einstellungen“ führt zurück zur Auswahl.'
      ],
      eEnd: 'Die Endzahl liegt nicht \u00fcber der Startzahl.',
      eStep: 'Kleinste Einheit: positive Zahl, h\u00f6chstens zwei Nachkommastellen.',
      eRest: 'Der Zahlraum ist kein Vielfaches der kleinsten Einheit.',
      eTicks: 'Zu viele Striche (h\u00f6chstens 1000).',
      eVal: 'Der Anzeigewert muss auf einem Strich liegen.',
      code: {one: ['NE', 'NE'], tens: ['NZ', 'NZ'], hund: ['NH', 'NH'],
             th: ['NT', 'NT'], tth: ['NZT', 'NZT'], hth: ['NHT', 'NHT'],
             mio: ['NM', 'NM']},
      tip: {one: 'Nachbareiner', tens: 'Nachbarzehner', hund: 'Nachbarhunderter',
            th: 'Nachbartausender', tth: 'Nachbarzehntausender',
            hth: 'Nachbarhunderttausender', mio: 'Nachbarmillion'},
      ts: '.', ds: ','},
 en: {title: 'Number line', range: 'Number range', to: 'to',
      step: 'Scale (value per tick)', value: 'Chosen number', start: 'Start',
      settings: 'Settings', reset: 'Reset', blocks: 'Show', blocksHide: 'Hide',
      optD: 'Base ten blocks', optM: 'Neighbouring numbers',
      help: 'Instructions', helpClose: 'Back to settings',
      manual: [
        'Settings',
        '  • Number range: start and end number (e.g. 0 and 1000).',
        '  • Scale: the value of one tick (e.g. 1, 10 or 0.01).',
        '  • Number at the arrow: the number the red arrow points at when the',
        '     widget starts.',
        '  • Base ten blocks and neighbouring numbers can be switched on and off',
        '     as far as the range allows.',
        '',
        'The line',
        '  • Drag the line to the left or to the right; a flick sends it on until',
        '     it settles on a tick.',
        '  • The red arrow stays in the middle and marks the chosen number.',
        '',
        'Neighbouring numbers',
        '  • Drag the small arrows from the bottom line onto the line.',
        '  • An arrow only holds when its tip stands on the number it names',
        '     (e.g. the lower tens neighbour of 444 on 440).',
        '  • As soon as an arrow holds, the chosen number is fixed: the line',
        '     can still be moved, the arrows travel with it.',
        '',
        'Base ten blocks',
        '  • „Show“ fills the box with the chosen number in base ten blocks,',
        '     „Hide“ empties it again.',
        '',
        'Reset puts everything back, „Settings“ returns to the form.'
      ],
      eEnd: 'The end number is not above the start number.',
      eStep: 'Smallest unit: positive number, at most two decimal places.',
      eRest: 'The range is not a multiple of the smallest unit.',
      eTicks: 'Too many ticks (1000 at most).',
      eVal: 'The displayed value has to sit on a tick.',
      code: {one: ['NB', 'NA'], tens: ['TB', 'TA'], hund: ['HB', 'HA'],
             th: ['ThB', 'ThA'], tth: ['TThB', 'TThA'],
             hth: ['HThB', 'HThA'], mio: ['MB', 'MA']},
      tip: {one: 'number before', tens: 'tens before', hund: 'hundreds before',
            th: 'thousands before', tth: 'ten thousands before',
            hth: 'hundred thousands before', mio: 'millions before'},
      ts: ',', ds: '.'},
 fr: {title: 'Droite gradu\u00e9e', range: 'Nombres de \u2026 \u00e0 \u2026', to: '\u00e0',
      step: 'Unit\u00e9 de graduation', value: 'Nombre choisi', start: 'D\u00e9marrer',
      settings: 'R\u00e9glages', reset: 'R\u00e9initialiser', blocks: 'Afficher', blocksHide: 'Masquer',
      optD: 'Mat\u00e9riel multibase', optM: 'Nombres voisins',
      help: 'Instructions', helpClose: 'Retour aux r\u00e9glages',
      manual: [
        'Réglages',
        '  • Nombres de … à … : nombre de début et de fin (par ex. 0 et 1000).',
        '  • Unité de graduation : valeur d’un trait (par ex. 1, 10 ou 0,01).',
        '  • Nombre repéré : le nombre sur lequel la flèche rouge pointe au départ.',
        '  • Le matériel multibase et les nombres voisins s’activent ou se',
        '     désactivent selon l’étendue.',
        '',
        'La droite',
        '  • On tire la droite vers la gauche ou vers la droite ; une impulsion la',
        '     laisse rouler jusqu’à ce qu’elle s’arrête sur un trait.',
        '  • La flèche rouge reste au milieu et désigne le nombre repéré.',
        '',
        'Nombres voisins',
        '  • On amène les petites flèches du bas sur la droite.',
        '  • Une flèche ne tient que si sa pointe est sur le nombre qu’elle désigne',
        '     (par ex. la dizaine inférieure de 444 sur 440).',
        '  • Dès qu’une flèche tient, le nombre repéré est fixé : la droite peut',
        '     encore être déplacée, les flèches la suivent.',
        '',
        'Matériel multibase',
        '  • « Afficher » remplit le cadre avec le nombre repéré en blocs multibase,',
        '     « Masquer » le vide à nouveau.',
        '',
        'Réinitialiser remet tout en place, « Réglages » revient au formulaire.'
      ],
      eEnd: 'Le nombre de fin n\u2019est pas au-dessus du nombre de d\u00e9but.',
      eStep: 'Plus petite unit\u00e9 : nombre positif, deux d\u00e9cimales au plus.',
      eRest: 'L\u2019\u00e9tendue n\u2019est pas un multiple de la plus petite unit\u00e9.',
      eTicks: 'Trop de traits (1000 au maximum).',
      eVal: 'La valeur affich\u00e9e doit tomber sur un trait.',
      code: {one: ['NP', 'NS'], tens: ['DI', 'DS'], hund: ['CI', 'CS'],
             th: ['MI', 'MS'], tth: ['DMI', 'DMS'], hth: ['CMI', 'CMS'],
             mio: ['MioI', 'MioS']},
      tip: {one: 'nombre pr\u00e9c\u00e9dent', tens: 'dizaine inf\u00e9rieure',
            hund: 'centaine inf\u00e9rieure', th: 'millier inf\u00e9rieur',
            tth: 'dizaine de mille inf\u00e9rieure',
            hth: 'centaine de mille inf\u00e9rieure', mio: 'million inf\u00e9rieur'},
      ts: '\u202f', ds: ','},
 es: {title: 'Recta num\u00e9rica', range: '\u00c1mbito num\u00e9rico', to: 'a',
      step: 'Unidad de graduaci\u00f3n', value: 'N\u00famero elegido', start: 'Iniciar',
      settings: 'Ajustes', reset: 'Restablecer', blocks: 'Mostrar', blocksHide: 'Ocultar',
      optD: 'Bloques multibase', optM: 'N\u00fameros vecinos',
      help: 'Instrucciones', helpClose: 'Volver a los ajustes',
      manual: [
        'Ajustes',
        '  • Ámbito numérico: número inicial y final (p. ej. 0 y 1000).',
        '  • Unidad de graduación: valor de una marca (p. ej. 1, 10 o 0,01).',
        '  • Número señalado: el número al que apunta la flecha roja al empezar.',
        '  • Los bloques multibase y los números vecinos se pueden activar o',
        '     desactivar según el intervalo.',
        '',
        'La recta',
        '  • La recta se arrastra hacia la izquierda o hacia la derecha; un impulso',
        '     la deja correr hasta que encaja en una marca.',
        '  • La flecha roja queda fija en el centro y señala el número señalado.',
        '',
        'Números vecinos',
        '  • Las flechas pequeñas de abajo se llevan sobre la recta.',
        '  • Una flecha solo queda fija si su punta está en el número que designa',
        '     (p. ej. la decena anterior de 444 en 440).',
        '  • En cuanto una flecha queda fija, el número señalado queda fijado: la',
        '     recta se puede seguir moviendo y las flechas la acompañan.',
        '',
        'Bloques multibase',
        '  • «Mostrar» llena el recuadro con el número señalado en bloques',
        '     multibase; «Ocultar» lo vacía.',
        '',
        'Restablecer lo pone todo en su sitio; «Ajustes» vuelve al formulario.'
      ],
      eEnd: 'El n\u00famero final no est\u00e1 por encima del inicial.',
      eStep: 'Unidad m\u00ednima: n\u00famero positivo, dos decimales como m\u00e1ximo.',
      eRest: 'El intervalo no es un m\u00faltiplo de la unidad m\u00ednima.',
      eTicks: 'Demasiadas marcas (1000 como m\u00e1ximo).',
      eVal: 'El valor indicado debe caer sobre una marca.',
      code: {one: ['NA', 'NP'], tens: ['DA', 'DP'], hund: ['CA', 'CP'],
             th: ['MA', 'MP'], tth: ['DMA', 'DMP'], hth: ['CMA', 'CMP'],
             mio: ['MLLa', 'MLLp']},
      tip: {one: 'n\u00famero anterior', tens: 'decena anterior',
            hund: 'centena anterior', th: 'millar anterior',
            tth: 'decena de millar anterior',
            hth: 'centena de millar anterior', mio: 'mill\u00f3n anterior'},
      ts: '.', ds: ','},
 it: {title: 'Retta numerica', range: 'Ambito numerico', to: 'a',
      step: 'Unit\u00e0 di graduazione', value: 'Numero scelto', start: 'Avvia',
      settings: 'Impostazioni', reset: 'Reimposta', blocks: 'Mostra', blocksHide: 'Nascondi',
      optD: 'Blocchi multibase', optM: 'Numeri vicini',
      help: 'Istruzioni', helpClose: 'Torna alle impostazioni',
      manual: [
        'Impostazioni',
        '  • Ambito numerico: numero iniziale e finale (per es. 0 e 1000).',
        '  • Unità di graduazione: valore di un trattino (per es. 1, 10 o 0,01).',
        '  • Numero indicato: il numero su cui punta la freccia rossa all’avvio.',
        '  • I blocchi multibase e i numeri vicini si possono attivare o',
        '     disattivare secondo l’ambito.',
        '',
        'La retta',
        '  • La retta si trascina a sinistra o a destra; una spinta la lascia',
        '     scorrere finché non si ferma su un trattino.',
        '  • La freccia rossa resta fissa al centro e indica il numero scelto.',
        '',
        'Numeri vicini',
        '  • Le frecce piccole in basso si trascinano sulla retta.',
        '  • Una freccia si fissa solo se la sua punta sta sul numero che indica',
        '     (per es. la decina inferiore di 444 sulla 440).',
        '  • Appena una freccia è fissa, il numero scelto è fissato: la retta si',
        '     può ancora muovere e le frecce la seguono.',
        '',
        'Blocchi multibase',
        '  • «Mostra» riempie il riquadro con il numero scelto in blocchi',
        '     multibase, «Nascondi» lo svuota.',
        '',
        'Reimposta rimette tutto a posto; «Impostazioni» torna al modulo.'
      ],
      eEnd: 'Il numero finale non \u00e8 sopra quello iniziale.',
      eStep: 'Unit\u00e0 minima: numero positivo, al massimo due decimali.',
      eRest: 'L\u2019intervallo non \u00e8 un multiplo dell\u2019unit\u00e0 minima.',
      eTicks: 'Troppi trattini (al massimo 1000).',
      eVal: 'Il valore indicato deve cadere su un trattino.',
      code: {one: ['NP', 'NS'], tens: ['DI', 'DS'], hund: ['CI', 'CS'],
             th: ['MI', 'MS'], tth: ['DMI', 'DMS'], hth: ['CMI', 'CMS'],
             mio: ['MLNi', 'MLNs']},
      tip: {one: 'numero precedente', tens: 'decina inferiore',
            hund: 'centinaia inferiore', th: 'migliaio inferiore',
            tth: 'decina di migliaia inferiore',
            hth: 'centinaia di migliaia inferiore', mio: 'milione inferiore'},
      ts: '.', ds: ','}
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

// --------------------------------------------------------------- digits
// cap height 14, glyph box 9 wide, drawn as paths so the digit forms follow
// the school tradition of the interface language
var G = {
  '0':'M4.5,1.1C2.4,1.1 1.3,3.5 1.3,7C1.3,10.5 2.4,12.9 4.5,12.9C6.6,12.9 7.7,10.5 7.7,7C7.7,3.5 6.6,1.1 4.5,1.1Z',
  '2':'M1.6,4.4C1.6,2.3 2.9,1.1 4.5,1.1C6.4,1.1 7.5,2.3 7.5,4.2C7.5,6.1 6.1,7.4 4.5,9C3.4,10.1 2.3,11.5 1.7,12.9L7.5,12.9',
  '3':'M1.7,3.5C2,2 3.1,1.1 4.6,1.1C6.4,1.1 7.4,2.1 7.4,3.7C7.4,5.3 6.2,6.5 4.2,6.6C6.6,6.7 7.7,8 7.7,9.7C7.7,11.7 6.3,12.9 4.3,12.9C2.7,12.9 1.6,12.1 1.3,10.6',
  '5':'M7.3,1.1L2.5,1.1L2.1,6.2C2.8,5.7 3.7,5.4 4.6,5.4C6.6,5.4 7.7,6.9 7.7,9.2C7.7,11.5 6.4,12.9 4.4,12.9C2.8,12.9 1.7,12.2 1.3,11.1',
  '6':'M6.6,1.4C4,1.8 1.6,4.4 1.6,8.3C1.6,11.1 3.1,12.9 5,12.9C6.8,12.9 7.7,11.5 7.7,9.5C7.7,7.6 6.6,6.2 5,6.2C3.3,6.2 2.1,7.4 1.7,8.8',
  '8':'M4.5,1.1C2.8,1.1 1.9,2.1 1.9,3.5C1.9,4.9 3,5.8 4.5,6.2C6,5.8 7.1,4.9 7.1,3.5C7.1,2.1 6.2,1.1 4.5,1.1ZM4.5,6.2C2.8,6.6 1.4,7.6 1.4,9.4C1.4,11.4 2.8,12.9 4.5,12.9C6.2,12.9 7.6,11.4 7.6,9.4C7.6,7.6 6.2,6.6 4.5,6.2Z',
  '9':'M2.4,12.6C5,12.2 7.4,9.6 7.4,5.7C7.4,2.9 5.9,1.1 4,1.1C2.2,1.1 1.3,2.5 1.3,4.5C1.3,6.4 2.4,7.8 4,7.8C5.7,7.8 6.9,6.6 7.3,5.2',
  '-':'M1.8,7L7,7',
  ',':'M4.8,11.2L4.2,13.2',
  '.':'M4.5,12.1L4.5,12.6',
  ' ':'',
  '1':'M2.5,7.2L6.4,1.3L6.4,12.9',
  '4':'M7.2,1.3L3.6,9.6L9.3,9.6M7.9,6.3L7.9,12.9',
  '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6'
};
var VAR = {
  de: { '1':'M2.5,7.2L6.4,1.3L6.4,12.9', '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6' },
  en: { '1':'M4,3.4L5,1.4L5,12.9',   '7':'M1.5,1.1L7.5,1.1L3.9,12.9' },
  fr: { '1':'M1.4,5.4L4.6,1.3L4.6,12.8M2,12.8L7.2,12.8', '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6' },
  es: { '1':'M3.3,3.6L4.7,1.3L4.7,12.8M2.4,12.8L7,12.8', '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6' },
  it: { '1':'M2.5,7.2L6.4,1.3L6.4,12.9', '7':'M1.5,1.1L7.5,1.1L3.9,12.9M3.3,7.6L7.2,7.6' }
};
var GW = { '4': 10.6, '-': 8.2, ',': 6, '.': 6, ' ': 5 };

function glyph(ch){
  var v = VAR[LANG] || VAR.en;
  return (v[ch] != null) ? v[ch] : G[ch];
}

// ------------------------------------------------------------------ helpers
function sv(tag, attrs, kids){
  var n = document.createElementNS(NS, tag), k, i, list;
  for (k in (attrs || {})) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
  if (kids != null){
    list = Array.isArray(kids) ? kids : [kids];
    for (i = 0; i < list.length; i++){
      if (list[i] == null) continue;
      n.appendChild(typeof list[i] === 'string' ? document.createTextNode(list[i]) : list[i]);
    }
  }
  return n;
}

function clear(n){ while (n.firstChild) n.removeChild(n.firstChild); }

function nRight(x, y, w, h){
  return sv('path', {d: 'M' + (x + w) + ',' + y + 'H' + x + 'V' + (y + h) + 'H' + (x + w),
    transform: 'translate(' + w + ',0) scale(-1,1)', fill: 'none'});
}

// a number drawn with the digit paths; cx = centre, baseY = baseline
function numGlyphs(parent, str, cx, baseY, capH, colour){
  var s = capH / 14, i, ch, w = 0, x;
  for (i = 0; i < str.length; i++){ ch = str.charAt(i); w += (GW[ch] || 9) + 3; }
  w -= 3;
  x = cx - w * s / 2;
  for (i = 0; i < str.length; i++){
    ch = str.charAt(i);
    var d = glyph(ch);
    if (d) parent.appendChild(sv('path', {d: d,
      transform: 'translate(' + x + ',' + (baseY - capH) + ') scale(' + s + ')',
      fill: 'none', stroke: colour, 'stroke-width': 2.2,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'}));
    x += ((GW[ch] || 9) + 3) * s;
  }
  return w * s;
}

function numWidth(str, capH){
  var s = capH / 14, i, w = 0;
  for (i = 0; i < str.length; i++) w += (GW[str.charAt(i)] || 9) + 3;
  return (w - 3) * s;
}

// -------------------------------------------------------------- number text
function fmtNum(v, dec){
  var s = Math.abs(v).toFixed(dec), neg = v < -1e-9, p = s.split('.');
  var ip = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, T.ts);
  var out = (neg ? '-' : '') + ip;
  if (dec > 0) out += T.ds + p[1];
  return out;
}

// ------------------------------------------------------------------ state
var KEY = 'numberline.state';
var st = {start: 0, end: 1000, step: 1, value: 500,
          dx: null, marks: null, dienes: false, pin: null,
          optD: true, optM: true};
var nSteps = 0, pxStep = 0, dec = 0, labelEvery = 10, tiers = [], dienesValue = null;

var svg = document.getElementById('nl');
var gMain = document.getElementById('main');
var gLine = document.getElementById('line');
var gBody = document.getElementById('lineBody');
var gArrow = document.getElementById('arrow');
var gMarks = document.getElementById('marks');
var gTools = document.getElementById('tools');
var gDienes = document.getElementById('dienes');
var gDienesBtn = document.getElementById('dienesBtn');
var gBack = document.getElementById('back');
var fo = document.getElementById('setup');

function save(){
  try{
    window.sankore.setPreference(KEY, JSON.stringify(st));
  }catch (e){}
}

// ------------------------------------------------------------------ setup
function parseNum(s){
  s = String(s).trim().replace(/\s/g, '').replace(T.ds, '.');
  if (s === '' || !/^-?\d+(\.\d+)?$/.test(s)) return null;
  return parseFloat(s);
}
function decimalsOf(s){
  s = String(s).trim().replace(/\s/g, '');
  var i = s.indexOf(T.ds);
  if (i < 0) i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
}

var inStart = document.getElementById('s-start'), inEnd = document.getElementById('s-end');
var inStep = document.getElementById('s-step'), inVal = document.getElementById('s-val');
var btnGo = document.getElementById('s-go'), errBox = document.getElementById('s-err');

function validate(){
  var a = parseNum(inStart.value), b = parseNum(inEnd.value),
      s = parseNum(inStep.value), v = parseNum(inVal.value);
  if (a == null || b == null) return {ok: false, msg: T.eEnd};
  if (!(b > a)) return {ok: false, msg: T.eEnd};
  if (s == null || !(s > 0) || decimalsOf(inStep.value) > 2) return {ok: false, msg: T.eStep};
  if (decimalsOf(inStart.value) > 2 || decimalsOf(inEnd.value) > 2) return {ok: false, msg: T.eStep};
  var n = (b - a) / s;
  if (Math.abs(n - Math.round(n)) > 1e-6) return {ok: false, msg: T.eRest};
  if (n > 1000) return {ok: false, msg: T.eTicks};
  if (v == null || v < a - 1e-9 || v > b + 1e-9) return {ok: false, msg: T.eVal};
  var k = (v - a) / s;
  if (Math.abs(k - Math.round(k)) > 1e-6) return {ok: false, msg: T.eVal};
  return {ok: true, a: a, b: b, s: s, v: v};
}

var chkD = document.getElementById('s-dienes'), chkM = document.getElementById('s-marks');
var labD = document.getElementById('s-l-dienes'), labM = document.getElementById('s-l-marks');

// what the numbers in the form allow
function optionLimits(){
  var a = parseNum(inStart.value), b = parseNum(inEnd.value), s = parseNum(inStep.value);
  var nums = (a != null && b != null && s != null && s > 0 && b > a);
  return {marks: nums && b <= LIMIT_M + 1e-9,
          dienes: nums && a >= 0 && b <= LIMIT_D + 1e-9 && isPow10(s) &&
                  Math.abs(a - Math.round(a)) < 1e-9 &&
                  Math.abs(b - Math.round(b)) < 1e-9};
}

function check(){
  var r = validate(), lim = optionLimits();
  btnGo.disabled = !r.ok;
  errBox.textContent = r.ok ? '' : r.msg;
  chkD.disabled = !lim.dienes;
  chkM.disabled = !lim.marks;
  labD.className = lim.dienes ? '' : 'off';
  labM.className = lim.marks ? '' : 'off';
  chkD.checked = lim.dienes && chkD.checked;
  chkM.checked = lim.marks && chkM.checked;
  if (!chkD.dataset.touched) chkD.checked = lim.dienes && st.optD;
  if (!chkM.dataset.touched) chkM.checked = lim.marks && st.optM;
  return r;
}

// the shown value follows a new range: the middle of the range
function valueToRange(){
  var a = parseNum(inStart.value), b = parseNum(inEnd.value), s = parseNum(inStep.value);
  if (a == null || b == null || s == null || !(s > 0) || !(b > a)) return;
  var n = (b - a) / s;
  if (Math.abs(n - Math.round(n)) > 1e-6) return;
  var k = Math.round(n / 2);
  inVal.value = inText(a + k * s);
}

function inText(v){
  var s = String(v);
  if (s.indexOf('e') >= 0) s = v.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
  return s.replace('.', T.ds);
}

function fillSetup(){
  inStart.value = inText(st.start);
  inEnd.value = inText(st.end);
  inStep.value = inText(st.step);
  inVal.value = inText(st.value);
  chkD.dataset.touched = '';
  chkM.dataset.touched = '';
  chkD.checked = st.optD;
  chkM.checked = st.optM;
  check();
}

function showSetup(){
  gMain.setAttribute('display', 'none');
  fo.setAttribute('display', '');
  var hb = document.getElementById('s-helpbox');
  if (hb) hb.className = 'nl-help';
  fillSetup();
}

// ------------------------------------------------------------------ line
function valueAt(i){ return st.start + i * st.step; }

function buildLine(){
  var i, x, len, g = gBody;
  clear(g);
  var n = nSteps, x0 = PAD, x1 = PAD + n * pxStep;
  var bx0 = x0 - EXT, bx1 = x1 + EXT;
  // the bar (light cream plastic)
  g.appendChild(sv('rect', {x: bx0, y: TOPY, width: bx1 - bx0, height: BARH,
    rx: 8, fill: '#FCF9EF', stroke: '#BFB89C', 'stroke-width': 1.6}));
  // alternating bands at the label intervals
  for (i = 0; i < n; i += labelEvery){
    var j = Math.min(i + labelEvery, n);
    if ((i / labelEvery) % 2 === 0)
      g.appendChild(sv('rect', {x: x0 + i * pxStep, y: TOPY + 2,
        width: (j - i) * pxStep, height: BARH - 4, fill: '#F1EBD3'}));
  }
  g.appendChild(sv('rect', {x: x0, y: TOPY, width: n * pxStep, height: BARH,
    fill: 'none', stroke: '#BFB89C', 'stroke-width': 1.6}));
  // ticks
  var y0 = TOPY + BARH;
  for (i = 0; i <= n; i++){
    x = x0 + i * pxStep;
    if (i % labelEvery === 0) len = TICKL;
    else if (labelEvery > 1 && i % (labelEvery / 2) === 0) len = 32;
    else len = 18;
    g.appendChild(sv('line', {x1: x, y1: y0, x2: x, y2: y0 + len, stroke: '#1A1A1A',
      'stroke-width': len === TICKL ? 2.6 : (len === 32 ? 1.9 : 1.2)}));
  }
  // labels
  for (i = 0; i <= n; i += labelEvery){
    numGlyphs(g, fmtNum(valueAt(i), dec), x0 + i * pxStep, y0 + TICKL + LAB + 4, LAB, '#1A1A1A');
  }
  // the whole strip is a grip, not only the bar
  g.appendChild(sv('rect', {x: bx0, y: TOPY, width: bx1 - bx0,
    height: BARH + TICKL + LAB + 10, fill: 'none', 'pointer-events': 'all'}));
}

function applyDx(v){
  st.dx = v;
  gLine.setAttribute('transform', 'translate(' + st.dx + ' 0)');
  if (st.marks && st.marks.length) moveStuckMarks();
  updateArrow();
}

function setDx(v){
  // the arrow always sits on a tick: no positions between two ticks
  var i = Math.round((AX - v - PAD) / pxStep);
  i = Math.min(nSteps, Math.max(0, i));
  applyDx(AX - (PAD + i * pxStep));
}

// ---------------------------------------------------------------- momentum
// a flick sends the line on, the run dies away and ends on a tick
var COAST_DECAY = 0.95, COAST_MIN = 0.03, COAST_MAX = 6, COAST_FRAME = 16;
var coast = null;

function stopCoast(){
  if (coast){ clearInterval(coast.timer); coast = null; }
}

function startCoast(v){
  stopCoast();
  v = Math.max(-COAST_MAX, Math.min(COAST_MAX, v));
  if (Math.abs(v) < COAST_MIN) return;
  var pos = st.dx, lo = AX - PAD - nSteps * pxStep, hi = AX - PAD;
  coast = {v: v, timer: setInterval(function(){
    if (!coast) return;
    var lastV = arrowValue(), hit = false;
    pos += coast.v * COAST_FRAME;
    if (pos < lo){ pos = lo; hit = true; }
    if (pos > hi){ pos = hi; hit = true; }
    coast.v *= COAST_DECAY;
    applyDx(pos);
    if (st.dienes && arrowValue() !== lastV) showDienes(arrowValue());
    if (hit || Math.abs(coast.v) < COAST_MIN){
      clearInterval(coast.timer); coast = null;
      setDx(pos);
      if (st.dienes) showDienes(arrowValue());
      save();
    }
  }, COAST_FRAME)};
}

function dxForValue(v){
  return AX - (PAD + (v - st.start) / st.step * pxStep);
}

function arrowValue(){
  if (st.pin != null) return st.pin;
  var i = Math.round((AX - st.dx - PAD) / pxStep);
  return valueAt(Math.min(nSteps, Math.max(0, i)));
}

// a pinned value keeps the red arrow on its tick when the line is moved
function updateArrow(){
  var ax = AX;
  if (st.pin != null) ax = PAD + (st.pin - st.start) / st.step * pxStep + st.dx;
  gArrow.setAttribute('transform', 'translate(' + (ax - AX) + ' 0)');
}

// ------------------------------------------------------------------ arrow
// an upward arrow: triangular head and a shaft below it
function arrowPath(cx, tip, hw, hh, sw, sh){
  return cx + ',' + tip + ' ' + (cx + hw) + ',' + (tip + hh) + ' ' + (cx + sw) + ',' + (tip + hh) +
         ' ' + (cx + sw) + ',' + (tip + hh + sh) + ' ' + (cx - sw) + ',' + (tip + hh + sh) + ' ' +
         (cx - sw) + ',' + (tip + hh) + ' ' + (cx - hw) + ',' + (tip + hh);
}

function buildArrow(){
  clear(gArrow);
  var hw = 124, hh = 122, sw = 34, sh = 96;
  gArrow.appendChild(sv('polygon', {points: arrowPath(AX, TIPY, hw, hh, sw, sh),
    fill: 'rgba(229,38,42,0.32)', stroke: '#E5262A', 'stroke-width': 3.4,
    'stroke-linejoin': 'miter'}));
  var t = sv('text', {x: AX, y: TIPY + hh - 9, 'text-anchor': 'middle',
    'font-family': 'Arial,Helvetica,sans-serif', 'font-size': 30,
    'font-weight': 'bold', fill: '#E5262A'}, T.value);
  gArrow.appendChild(t);
  try{
    var w = t.getComputedTextLength(), room = 176;
    if (w > room) t.setAttribute('font-size', (30 * room / w).toFixed(1));
  }catch (e){}
}

// ------------------------------------------------------------------ tiers
var TIER_COL = {one: '#E5262A', tens: '#2AA8E0', hund: '#8DC045', th: '#F39223',
                tth: '#8E2E88', hth: '#76BFE0', mio: '#3D3D3D'};
var TIER_KEY = {1: 'one', 10: 'tens', 100: 'hund', 1000: 'th', 10000: 'tth',
                100000: 'hth', 1000000: 'mio'};

function buildTiers(){
  tiers = [];
  if (!st.optM || st.end > LIMIT_M + 1e-9) return;
  var span = st.end - st.start, jump = st.step * 10, k;
  for (k = 0; k < 6; k++){
    var key = TIER_KEY[Math.round(jump * 1000) / 1000];
    if (key && jump <= span + 1e-9) tiers.push({key: key, jump: jump});
    jump *= 10;
  }
}

// ------------------------------------------------------------------ marks
var MW = 42, MH = 48, MHH = 34, MSW = 11, MSH = 14;

function markShape(key, side){
  // small arrow pointing up; the code sits in the wide part
  var g = sv('g');
  var col = TIER_COL[key];
  g.appendChild(sv('polygon', {points: arrowPath(MW / 2, 0, MW / 2 - 2, MHH, MSW, MSH),
    fill: col, 'fill-opacity': 0.32, stroke: col, 'stroke-width': 2,
    'stroke-linejoin': 'miter'}));
  var code = T.code[key];
  var codeTxt = sv('text', {x: MW / 2, y: MHH - 6, 'text-anchor': 'middle',
    'font-family': 'Arial,Helvetica,sans-serif', 'font-size': 13,
    'font-weight': 'bold', fill: col}, (code && code.length) ? code[side ? 1 : 0] : '');
  g.appendChild(codeTxt);
  try{
    var cw2 = codeTxt.getComputedTextLength();
    if (cw2 > MW - 10) codeTxt.setAttribute('font-size', (13 * (MW - 10) / cw2).toFixed(1));
  }catch (e){}
  g.appendChild(sv('title', null, T.tip[key]));
  return g;
}

function buildMarks(){
  clear(gMarks);
  var i, k;
  if (!st.marks) st.marks = [];
  var list = [];
  for (i = 0; i < tiers.length; i++)
    for (k = 0; k < 2; k++) list.push({tier: tiers[i].key, side: k});
  markEls = [];
  for (i = 0; i < list.length; i++){
    var m = st.marks[i];
    if (!m || m.tier !== list[i].tier || m.side !== list[i].side) continue;
    var g = sv('g', {class: 'grab', 'data-mark': i,
      transform: 'translate(' + m.x + ' ' + m.y + ')'},
      markShape(m.tier, m.side));
    g.appendChild(sv('rect', {x: 0, y: 0, width: MW, height: MH,
      fill: 'none', 'pointer-events': 'all'}));
    attachMarkDrag(g, i);
    gMarks.appendChild(g);
    markEls[i] = g;
  }
}

// the row starts right of the reset button; the pairs stand mirror symmetric
// around the middle of the row, the smallest step next to the centre
function defaultMarks(){
  var out = [], i, k, off, gap = MW + 6, n = Math.max(1, tiers.length);
  var maxOff = gap / 2 + (n - 1) * gap, cx = 144 + maxOff + MW / 2, y = H - MH - 8;
  for (i = 0; i < tiers.length; i++){
    off = gap / 2 + i * gap;
    for (k = 0; k < 2; k++)
      out.push({tier: tiers[i].key, side: k, x: cx + (k ? off : -off) - MW / 2,
                y: y, val: null});
  }
  return out;
}

// ------------------------------------------------------------------ dienes
var U = 3.8, DK = 1.52;
var COL = {front: '#BF9E90', top: '#D5B7A6', side: '#A9867A', line: '#5E4746'};
var PX0 = 436, PY0 = 410, PW = 576, PH = 222;
var CX0 = PX0 + 10, CY0 = PY0 + 10, CW = PW - 20, CH = PH - 20;

function block(parent, x, y, cols, rows, deep){
  deep = deep || 1;
  var w = cols * U, h = rows * U, d = DK * deep, i;
  parent.appendChild(sv('rect', {x: x, y: y, width: w, height: h,
    fill: COL.front, stroke: COL.line, 'stroke-width': 0.4}));
  for (i = 1; i < cols; i++)
    parent.appendChild(sv('line', {x1: x + i * U, y1: y, x2: x + i * U, y2: y + h,
      stroke: COL.line, 'stroke-width': 0.3}));
  for (i = 1; i < rows; i++)
    parent.appendChild(sv('line', {x1: x, y1: y + i * U, x2: x + w, y2: y + i * U,
      stroke: COL.line, 'stroke-width': 0.3}));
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

// base ten blocks of n: thousand cubes first (ten in a row, ten rows at most),
// below them hundreds, tens and ones
var GAP = 0.8 * U, GAP5 = 2.5 * U, GAPSEG = 4 * U, GAPV = 1.6 * U;

// x of the k-th block of a row: small gaps, a wider one after the fifth
function colX(k, box){ return k * (box + GAP) + (k >= 5 ? GAP5 : 0); }

function dienesContent(n){
  var g = sv('g');
  var th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10,
      t = Math.floor(n / 10) % 10, o = n % 10;
  if (st.step > 1) o = 0;
  if (st.step > 10) t = 0;
  if (st.step > 100) h = 0;
  var cw = 10 * U, cd = DK * 10;
  var y = (th > 0) ? cd : 0, i, r, c, x, k;

  if (th > 0){
    for (i = 0; i < th; i++){
      r = Math.floor(i / 10); c = i % 10;
      block(g, colX(c, cw), y + r * (cw + cd + GAPV), 10, 10, 10);
    }
    y += Math.ceil(th / 10) * (cw + cd + GAPV) + GAPV;
  }
  if (h > 0){
    for (k = 0; k < h; k++) block(g, colX(k, cw), y + DK, 10, 10, 1);
    y += cw + DK + GAPV;
  }
  if (t > 0 || o > 0){
    x = 0;
    for (k = 0; k < t; k++){
      block(g, x, y + DK + 9 * U, 1, 10, 1);
      x += U + GAP + (k === 4 ? GAP5 : 0);
    }
    if (t > 0 && o > 0) x += GAPSEG;
    for (k = 0; k < o; k++){
      block(g, x, y + DK + 18 * U, 1, 1, 1);
      x += U + GAP + (k === 4 ? GAP5 : 0);
    }
  }
  return g;
}

function drawDienesBox(){
  clear(gDienes);
  gDienes.appendChild(sv('rect', {x: PX0, y: PY0, width: PW, height: PH,
    fill: '#FFED86', stroke: '#F39223', 'stroke-width': 6}));
}

function showDienes(n){
  drawDienesBox();
  if (n == null) return;
  if (n <= 0){
    numGlyphs(gDienes, '0', CX0 + CW / 2, CY0 + CH / 2 + 20, 40, '#8B6A22');
    return;
  }
  var content = dienesContent(n);
  gDienes.appendChild(content);
  var bb;
  try { bb = content.getBBox(); } catch (e){ return; }
  if (!bb.width || !bb.height) return;
  var s = Math.min((CW - 8) / bb.width, (CH - 8) / bb.height, 6);
  content.setAttribute('transform', 'translate(' +
    (CX0 + CW / 2 - s * (bb.x + bb.width / 2)) + ',' +
    (CY0 + CH / 2 - s * (bb.y + bb.height / 2)) + ') scale(' + s + ')');
}

// ------------------------------------------------------------------ buttons
function buildDienesBtn(){
  clear(gDienesBtn);
  var bw = 72, bh = 56, bx = PX0 + PW - bw - 8, by = PY0 + PH - bh - 8;
  gDienesBtn.appendChild(sv('rect', {x: bx, y: by, width: bw, height: bh, rx: 8,
    fill: '#F39223', stroke: '#B36A12', 'stroke-width': 2}));
  var lbl = st.dienes ? T.blocksHide : T.blocks;
  var txt = sv('text', {x: bx + bw / 2, y: by + 36, 'text-anchor': 'middle',
    'font-family': 'Arial,Helvetica,sans-serif', 'font-size': 16, fill: '#FFFFFF'}, lbl);
  gDienesBtn.appendChild(txt);
  try{
    var tw = txt.getComputedTextLength();
    if (tw > bw - 12) txt.setAttribute('font-size', (16 * (bw - 12) / tw).toFixed(1));
  }catch (e){}
  var g = sv('g', {class: 'grab-nl', 'data-btn': 'dienes',
    'pointer-events': 'all'},
    sv('rect', {x: bx, y: by, width: bw, height: bh, fill: 'none',
      'pointer-events': 'all'}));
  g.appendChild(sv('title', null, lbl));
  gDienesBtn.appendChild(g);
}

function buildBack(){
  clear(gBack);
  var s = 52, x = 16, y = H - s - 8;
  var rx = x + s + 10;
  gBack.appendChild(sv('rect', {x: x, y: y, width: s, height: s, rx: 6,
    fill: '#F2F2F2', stroke: '#8C949A', 'stroke-width': 2}));
  gBack.appendChild(sv('polygon', {points: (x + 29) + ',' + (y + 11) + ' ' +
    (x + 13) + ',' + (y + 22) + ' ' + (x + 29) + ',' + (y + 33),
    fill: 'none', stroke: '#1F7AC0', 'stroke-width': 4, 'stroke-linejoin': 'round'}));
  var g = sv('g', {'data-btn': 'back'}, sv('rect', {x: x, y: y, width: s, height: s,
    fill: 'none', 'pointer-events': 'all'}));
  g.appendChild(sv('title', null, T.settings));
  gBack.appendChild(g);

  // reset: everything back to the start position
  gBack.appendChild(sv('rect', {x: rx, y: y, width: s, height: s, rx: 6,
    fill: '#F2F2F2', stroke: '#8C949A', 'stroke-width': 2}));
  var cx = rx + s / 2, cy = y + s / 2, r = 13;
  var a1 = -40 * Math.PI / 180, a2 = a1 + 290 * Math.PI / 180;
  var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  var x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
  var tx = -Math.sin(a2), ty = Math.cos(a2);
  gBack.appendChild(sv('path', {d: 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) +
    ' A ' + r + ' ' + r + ' 0 1 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2),
    fill: 'none', stroke: '#1F7AC0', 'stroke-width': 4, 'stroke-linecap': 'round'}));
  gBack.appendChild(sv('polygon', {points: (x2 + 13 * tx).toFixed(2) + ',' +
    (y2 + 13 * ty).toFixed(2) + ' ' + (x2 + 7 * ty + 3 * tx).toFixed(2) + ',' +
    (y2 - 7 * tx + 3 * ty).toFixed(2) + ' ' + (x2 - 7 * ty + 3 * tx).toFixed(2) + ',' +
    (y2 + 7 * tx + 3 * ty).toFixed(2), fill: '#1F7AC0'}));
  var g2 = sv('g', {'data-btn': 'reset'}, sv('rect', {x: rx, y: y, width: s, height: s,
    fill: 'none', 'pointer-events': 'all'}));
  g2.appendChild(sv('title', null, T.reset));
  gBack.appendChild(g2);
}

// back to the start: line on the shown value, arrows in the row, nothing pinned
function resetAll(){
  stopCoast();
  st.marks = defaultMarks();
  st.pin = null;
  st.dienes = false;
  if (dienesOn()) drawDienesBox(); else clear(gDienes);
  buildMarks();
  setDx(dxForValue(st.value));
  save();
}

// ------------------------------------------------------------------ drag
var drag = null;
var markEls = [];

function toUser(e){
  var p = svg.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}

function attachMarkDrag(g, idx){
  g.addEventListener('mousedown', function(e){
    e.preventDefault(); e.stopPropagation();
    drag = {kind: 'mark', idx: idx, g: g, u0: toUser(e),
            x0: st.marks[idx].x, y0: st.marks[idx].y,
            val0: st.marks[idx].val};
    g.classList.add('drag');
  });
}

var SNAPY = TIPY;                            // same row as the tip of the red arrow

function tierJump(key){
  var i;
  for (i = 0; i < tiers.length; i++) if (tiers[i].key === key) return tiers[i].jump;
  return null;
}

// the value the mark stands for: the neighbour of the shown value
function markTarget(m, v){
  var j = tierJump(m.tier), lo, hi;
  if (j == null) return null;
  lo = Math.floor(v / j) * j;
  if (Math.abs(lo - v) < 1e-9){ lo -= j; hi = v + j; }   // v lies on a step: both neighbours outside
  else hi = lo + j;
  return m.side ? hi : lo;
}

// the mark only holds when its tip is over the ruler and nearest to its value
function snapMark(idx){
  var m = st.marks[idx], target = markTarget(m, arrowValue()), i, ok;
  var tipy = m.y, tipx = m.x + MW / 2;
  i = Math.round((tipx - st.dx - PAD) / pxStep);
  ok = (target != null) &&
       tipy >= TOPY && tipy <= SNAPY + 14 &&
       i >= 0 && i <= nSteps && Math.abs(valueAt(i) - target) < 1e-9;
  if (ok){
    if (st.pin == null) st.pin = arrowValue();
    m.val = target;
    m.x = PAD + i * pxStep + st.dx - MW / 2;
    m.y = SNAPY;
    layoutStuck();
  } else {
    m.val = drag.val0; m.x = drag.x0; m.y = drag.y0;
  }
  if (markEls[idx]) markEls[idx].setAttribute('transform', 'translate(' + m.x + ' ' + m.y + ')');
  updateArrow();
}

function tierIndex(key){
  var i;
  for (i = 0; i < tiers.length; i++) if (tiers[i].key === key) return i;
  return 0;
}

// two arrows of the same number (e.g. the lower tens and the lower hundreds both
// on 500) stand one below the other: the smaller step on top
function layoutStuck(){
  var i, j, m, o, row;
  for (i = 0; i < st.marks.length; i++){
    m = st.marks[i];
    if (m.val == null) continue;
    row = 0;
    for (j = 0; j < st.marks.length; j++){
      o = st.marks[j];
      if (j === i || o.val == null) continue;
      if (Math.abs(o.val - m.val) > 1e-9) continue;
      if (tierIndex(o.tier) < tierIndex(m.tier) ||
          (tierIndex(o.tier) === tierIndex(m.tier) && j < i)) row++;
    }
    m.y = SNAPY + row * (MH + 6);
    if (markEls[i]) markEls[i].setAttribute('transform',
      'translate(' + m.x + ' ' + m.y + ')');
  }
}

// arrows that hold on a value travel with the line
function moveStuckMarks(){
  var i, m;
  for (i = 0; i < st.marks.length; i++){
    m = st.marks[i];
    if (m.val == null || !markEls[i]) continue;
    m.x = PAD + (m.val - st.start) / st.step * pxStep + st.dx - MW / 2;
    markEls[i].setAttribute('transform', 'translate(' + m.x + ' ' + m.y + ')');
  }
}

gLine.addEventListener('mousedown', function(e){
  e.preventDefault(); e.stopPropagation();
  var carry = coast ? coast.v : 0;
  stopCoast();
  drag = {kind: 'line', u0: toUser(e), dx0: st.dx, v: 0, carry: carry,
          grabT: Date.now(), lastX: toUser(e).x, lastT: Date.now()};
  gLine.classList.add('drag');
});

document.addEventListener('mousemove', function(e){
  if (!drag) return;
  var u = toUser(e), dx, dy;
  if (drag.kind === 'line'){
    dx = drag.dx0 + (u.x - drag.u0.x);
    var now = Date.now(), dt = now - drag.lastT;
    if (dt > 0){
      drag.v = 0.5 * drag.v + 0.5 * (u.x - drag.lastX) / dt;   // px per ms
      drag.lastX = u.x; drag.lastT = now;
    }
    var before = arrowValue();
    setDx(dx);
    if (st.dienes && arrowValue() !== before) showDienes(arrowValue());
  } else {
    dx = Math.min(W - 44, Math.max(0, drag.x0 + (u.x - drag.u0.x)));
    dy = Math.min(H - 52, Math.max(0, drag.y0 + (u.y - drag.u0.y)));
    st.marks[drag.idx].x = dx; st.marks[drag.idx].y = dy;
    drag.g.setAttribute('transform', 'translate(' + dx + ' ' + dy + ')');
  }
  e.preventDefault();
});

document.addEventListener('mouseup', function(){
  if (!drag) return;
  var v = 0;
  if (drag.kind === 'mark'){
    drag.g.classList.remove('drag');
    snapMark(drag.idx);
  } else if (drag.kind === 'line'){
    gLine.classList.remove('drag');
    // while the line is held its old speed bleeds away; a push adds to it
    var held = Date.now() - drag.grabT;
    var carry = drag.carry * Math.pow(COAST_DECAY, held / COAST_FRAME);
    v = ((Date.now() - drag.lastT < 80) ? drag.v : 0) + carry;
  }
  drag = null;
  if (Math.abs(v) >= COAST_MIN){ startCoast(v); return; }
  save();
});

// clicks on the buttons
svg.addEventListener('click', function(e){
  var t = e.target, n = t;
  while (n && n !== svg){
    if (n.getAttribute){
      if (n.getAttribute('data-btn') === 'back'){ save(); showSetup(); return; }
      if (n.getAttribute('data-btn') === 'reset'){ resetAll(); return; }
      if (n.getAttribute('data-btn') === 'dienes'){ toggleDienes(); return; }
    }
    n = n.parentNode;
  }
});

// base ten blocks only exist in powers of ten, and nothing below the smallest
// unit of the line may be shown
var LIMIT_D = 100000, LIMIT_M = 1000000;

function isPow10(v){
  var s = Math.round(v);
  return (Math.abs(v - s) < 1e-9) && (s === 1 || s === 10 || s === 100 ||
         s === 1000 || s === 10000);
}

function dienesOn(){
  return st.optD && dienesAllowed();
}

function dienesAllowed(){
  return st.start >= 0 && st.end <= LIMIT_D && isPow10(st.step) &&
         Math.abs(st.start - Math.round(st.start)) < 1e-9 &&
         Math.abs(st.end - Math.round(st.end)) < 1e-9;
}

function toggleDienes(){
  st.dienes = !st.dienes;
  if (st.dienes) showDienes(arrowValue()); else drawDienesBox();
  buildDienesBtn();
  save();
}

// ------------------------------------------------------------------ start
function startMain(v){
  stopCoast();
  nSteps = Math.round((v.b - v.a) / v.s);
  pxStep = Math.max(MINPX, L / nSteps);
  dec = Math.max(0, Math.round(-Math.log(v.s) / Math.LN10));
  if (dec > 2) dec = 2;
  if (v.s >= 1) dec = 0;
  st.start = v.a; st.end = v.b; st.step = v.s; st.value = v.v;

  labelEvery = 10;
  if (nSteps < 10) labelEvery = 1;
  var wMax = numWidth(fmtNum(Math.max(Math.abs(v.a), Math.abs(v.b)), dec), 14) + 14;
  while (labelEvery * pxStep < Math.max(46, wMax) && labelEvery < 1000) labelEvery *= 10;

  buildTiers();
  buildLine();
  buildArrow();
  buildBack();
  buildDienesBtn();
  if (!dienesOn()) st.dienes = false;
  gDienesBtn.setAttribute('display', dienesOn() ? '' : 'none');
  st.marks = (st.marks && st.marks.length === tiers.length * 2) ? st.marks : null;
  if (!st.marks) st.marks = defaultMarks();
  buildMarks();
  fo.setAttribute('display', 'none');
  gMain.setAttribute('display', '');
  setDx(dxForValue(st.value));
  clear(gDienes);
  if (dienesOn()){ drawDienesBox(); if (st.dienes) showDienes(arrowValue()); }
  save();
}

// ------------------------------------------------------------------ init
function init(){
  document.getElementById('s-title').textContent = T.title;
  document.getElementById('s-l-range').textContent = T.range;
  document.getElementById('s-to').textContent = T.to;
  document.getElementById('s-l-step').textContent = T.step;
  document.getElementById('s-l-val').textContent = T.value;
  labD.textContent = T.optD;
  labM.textContent = T.optM;
  btnGo.textContent = T.start;
  var bHelp = document.getElementById('s-help');
  var bHelpClose = document.getElementById('s-help-close');
  var helpBox = document.getElementById('s-helpbox');
  bHelp.textContent = T.help;
  document.getElementById('s-help-title').textContent = T.title;
  document.getElementById('s-help-text').textContent = T.manual.join('\n');
  bHelpClose.textContent = T.helpClose;
  bHelp.addEventListener('click', function(){ helpBox.className = 'nl-help on'; });
  bHelpClose.addEventListener('click', function(){ helpBox.className = 'nl-help'; });

  var attached = false;
  var apply = function(v){
    var p;
    try { p = JSON.parse(v); } catch (e){ return; }
    if (p && isFinite(p.start) && isFinite(p.end) && isFinite(p.step) &&
        isFinite(p.value)){
      st.start = p.start; st.end = p.end; st.step = p.step; st.value = p.value;
      st.marks = p.marks || null;
      st.pin = (p.pin != null && isFinite(p.pin)) ? p.pin : null;
      st.dienes = !!p.dienes;
      st.optD = (p.optD == null) ? true : !!p.optD;
      st.optM = (p.optM == null) ? true : !!p.optM;
    }
  };
  try{
    if (window.sankore && window.sankore.preference){
      window.sankore.preference(KEY, '', function(v){ apply(v); fillSetup(); });
    } else if (window.sankore && window.sankore.async && window.sankore.async.preference){
      window.sankore.async.preference(KEY, '', function(v){ apply(v); fillSetup(); });
    }
  }catch (e){}
  showSetup();

  chkD.addEventListener('change', function(){ chkD.dataset.touched = '1'; });
  chkM.addEventListener('change', function(){ chkM.dataset.touched = '1'; });
  var onEdit = function(){ check(); };
  var onRange = function(){ valueToRange(); check(); };
  inStart.addEventListener('input', onRange);
  inEnd.addEventListener('input', onRange);
  inStep.addEventListener('input', onRange);
  inVal.addEventListener('input', onEdit);
  var onKey = function(e){ if (e.key === 'Enter') e.preventDefault(); };
  inStart.addEventListener('keydown', onKey);
  inEnd.addEventListener('keydown', onKey);
  inStep.addEventListener('keydown', onKey);
  inVal.addEventListener('keydown', onKey);

  btnGo.addEventListener('click', function(){
    var r = check();
    if (!r.ok) return;
    var oD = chkD.checked, oM = chkM.checked;
    var same = (r.a === st.start && r.b === st.end && r.s === st.step &&
                r.v === st.value && oD === st.optD && oM === st.optM);
    if (!same){ st.marks = null; st.pin = null; st.dienes = false; }
    st.optD = oD; st.optM = oM;
    startMain(r);
  });
}

init();
})();
