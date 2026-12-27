/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Memory widget for OpenBoard.
   Matching pairs: built-in card sets (arithmetic, units, colours, clock times,
   dots, doubling), own pairs, and a countdown timer that starts with the first
   card and cannot be paused. State (chosen area/set, timer, own pairs) is kept
   as a widget preference (`memory.state`). */
(function(){
'use strict';

// ------------------------------------------------------------------ language
var I18N = {
  de: {mp_title: 'Paare finden', mp_area: 'Bereich', mp_set: 'Satz',
       mp_timer: 'Zeit', mp_off: 'Ohne Zeitlimit', mp_min: '{0} min',
       mp_start: 'Spiel starten', mp_edit: 'Eigene Paare bearbeiten',
       mp_play: 'Eigenes Spiel', mp_help: 'Hilfe', mp_ok: 'OK', mp_menu: 'Menü',
       mp_end: 'Beenden', mp_again: 'Noch einmal', mp_look: 'Lösung zeigen',
       mp_back: 'Zurück', mp_next: 'Weiter', mp_great: 'Gut gemacht!',
       mp_good: 'Nicht schlecht!', mp_againTry: 'Versuch es noch einmal',
       mp_timeUp: 'Die Zeit ist um', mp_allFound: 'Du hast alle {0} Paare gefunden.',
       mp_foundOf: 'Du hast {0} von {1} Paaren gefunden.', mp_time: 'Zeit: {0}',
       mp_pair: 'Paar {0}', mp_gameTitle: 'Titel des Spiels',
       mp_hint: 'Trage bis zu 12 Paare ein – vor jedem Spiel werden 6 davon gezogen.',
       mp_hintOne: 'Ein Spiel lässt sich schon mit einem Paar starten.', mp_cancel: 'Abbrechen',
       mp_ownArea: 'Eigene Spiele', mp_newGame: 'Neues Spiel', mp_delete: 'Spiel löschen',
       mp_delAsk: 'Dieses Spiel wirklich löschen?',
       mp_helpText: 'Klicke zwei Karten an. Passen sie zusammen, bleiben sie offen. Finde alle Paare!',
       mp_noMatch: 'Keine Paare eingetragen', mp_none: 'Diesmal war noch kein Paar dabei.',
       mp_hint2: 'Bilder auf ein Feld ziehen.', mp_noimg: 'Nur Bilder: {0}',
       mp_timerStart: 'Der Timer startet mit der ersten Karte.'},
  en: {mp_title: 'Matching pairs', mp_area: 'Area', mp_set: 'Set',
       mp_timer: 'Time', mp_off: 'No time limit', mp_min: '{0} min',
       mp_start: 'Start game', mp_edit: 'Edit own pairs',
       mp_play: 'Own game', mp_help: 'Help', mp_ok: 'OK', mp_menu: 'Menu',
       mp_end: 'End', mp_again: 'Play again', mp_look: 'Show solution',
       mp_back: 'Back', mp_next: 'Next', mp_great: 'Well done!',
       mp_good: 'Not bad!', mp_againTry: 'Try again',
       mp_timeUp: "Time's up", mp_allFound: 'You found all {0} pairs.',
       mp_foundOf: 'You found {0} of {1} pairs.', mp_time: 'Time: {0}',
       mp_pair: 'Pair {0}', mp_gameTitle: 'Name of the game',
       mp_hint: 'Enter up to 12 pairs – 6 of them are drawn before every game.',
       mp_hintOne: 'A game can be started with a single pair.', mp_cancel: 'Cancel',
       mp_ownArea: 'Own games', mp_newGame: 'New game', mp_delete: 'Delete game',
       mp_delAsk: 'Really delete this game?',
       mp_helpText: 'Click two cards. If they match, they stay open. Find all pairs!',
       mp_noMatch: 'No pairs entered', mp_none: 'No pair this time.',
       mp_hint2: 'Drag pictures onto a field.', mp_noimg: 'Images only: {0}',
       mp_timerStart: 'The timer starts with the first card.'},
  fr: {mp_title: 'Trouver les paires', mp_area: 'Domaine', mp_set: 'Série',
       mp_timer: 'Temps', mp_off: 'Sans limite de temps', mp_min: '{0} min',
       mp_start: 'Commencer', mp_edit: 'Modifier mes paires',
       mp_play: 'Mes paires', mp_help: 'Aide', mp_ok: 'OK', mp_menu: 'Menu',
       mp_end: 'Terminer', mp_again: 'Rejouer', mp_look: 'Voir la solution',
       mp_back: 'Retour', mp_next: 'Suivant', mp_great: 'Bravo !',
       mp_good: 'Pas mal !', mp_againTry: 'Réessaie',
       mp_timeUp: 'Le temps est écoulé', mp_allFound: 'Tu as trouvé les {0} paires.',
       mp_foundOf: 'Tu as trouvé {0} paires sur {1}.', mp_time: 'Temps : {0}',
       mp_pair: 'Paire {0}', mp_gameTitle: 'Titre du jeu',
       mp_hint: 'Saisis jusqu’à 12 paires – 6 sont tirées avant chaque partie.',
       mp_hintOne: 'Une partie peut déjà commencer avec une seule paire.', mp_cancel: 'Annuler',
       mp_ownArea: 'Mes jeux', mp_newGame: 'Nouveau jeu', mp_delete: 'Supprimer le jeu',
       mp_delAsk: 'Supprimer vraiment ce jeu ?',
       mp_helpText: 'Clique sur deux cartes. Si elles vont ensemble, elles restent ouvertes. Trouve toutes les paires !',
       mp_noMatch: 'Aucune paire saisie', mp_none: 'Aucune paire cette fois.',
       mp_hint2: 'Dépose une image sur un champ.', mp_noimg: 'Images seulement : {0}',
       mp_timerStart: 'Le minuteur démarre avec la première carte.'},
  es: {mp_title: 'Buscar parejas', mp_area: 'Área', mp_set: 'Serie',
       mp_timer: 'Tiempo', mp_off: 'Sin límite de tiempo', mp_min: '{0} min',
       mp_start: 'Empezar', mp_edit: 'Editar mis parejas',
       mp_play: 'Mis parejas', mp_help: 'Ayuda', mp_ok: 'OK', mp_menu: 'Menú',
       mp_end: 'Terminar', mp_again: 'Otra vez', mp_look: 'Ver la solución',
       mp_back: 'Atrás', mp_next: 'Siguiente', mp_great: '¡Bien hecho!',
       mp_good: '¡No está mal!', mp_againTry: 'Inténtalo otra vez',
       mp_timeUp: 'Se acabó el tiempo', mp_allFound: 'Has encontrado las {0} parejas.',
       mp_foundOf: 'Has encontrado {0} de {1} parejas.', mp_time: 'Tiempo: {0}',
       mp_pair: 'Pareja {0}', mp_gameTitle: 'Título del juego',
       mp_hint: 'Escribe hasta 12 parejas: en cada partida se sacan 6.',
       mp_hintOne: 'La partida ya puede empezar con una sola pareja.', mp_cancel: 'Cancelar',
       mp_ownArea: 'Mis juegos', mp_newGame: 'Nuevo juego', mp_delete: 'Borrar juego',
       mp_delAsk: '¿Borrar este juego?',
       mp_helpText: 'Pulsa dos cartas. Si van juntas, se quedan abiertas. ¡Encuentra todas las parejas!',
       mp_noMatch: 'No hay parejas', mp_none: 'Esta vez ninguna pareja.',
       mp_hint2: 'Arrastra una imagen a un campo.', mp_noimg: 'Solo imágenes: {0}',
       mp_timerStart: 'El reloj empieza con la primera carta.'},
  sk: {mp_title: 'Hľadanie dvojíc', mp_area: 'Oblasť', mp_set: 'Súbor',
       mp_timer: 'Čas', mp_off: 'Bez časového limitu', mp_min: '{0} min',
       mp_start: 'Spustiť hru', mp_edit: 'Upraviť vlastné dvojice',
       mp_play: 'Vlastná hra', mp_help: 'Pomoc', mp_ok: 'OK', mp_menu: 'Menu',
       mp_end: 'Ukončiť', mp_again: 'Znova', mp_look: 'Ukázať riešenie',
       mp_back: 'Späť', mp_next: 'Ďalej', mp_great: 'Výborne!',
       mp_good: 'Nie zlé!', mp_againTry: 'Skús to znova',
       mp_timeUp: 'Čas vypršal', mp_allFound: 'Našiel si všetkých {0} dvojíc.',
       mp_foundOf: 'Našiel si {0} z {1} dvojíc.', mp_time: 'Čas: {0}',
       mp_pair: 'Dvojica {0}', mp_gameTitle: 'Názov hry',
       mp_hint: 'Zadaj až 12 dvojíc – pred každou hrou sa vyberie 6 z nich.',
       mp_hintOne: 'Hru možno spustiť už s jednou dvojicou.', mp_cancel: 'Zrušiť',
       mp_ownArea: 'Vlastné hry', mp_newGame: 'Nová hra', mp_delete: 'Zmazať hru',
       mp_delAsk: 'Naozaj zmazať túto hru?',
       mp_helpText: 'Klikni na dve karty. Ak k sebe patria, ostanú odkryté. Nájdi všetky dvojice!',
       mp_noMatch: 'Žiadne dvojice', mp_none: 'Tentokrát žiadna dvojica.',
       mp_hint2: 'Obrázok pretiahni na pole.', mp_noimg: 'Iba obrázky: {0}',
       mp_timerStart: 'Časovač sa spustí prvou kartou.'},
  it: {mp_title: 'Trova le coppie', mp_area: 'Ambito', mp_set: 'Serie',
       mp_timer: 'Tempo', mp_off: 'Senza limite di tempo', mp_min: '{0} min',
       mp_start: 'Avvia il gioco', mp_edit: 'Modifica le tue coppie',
       mp_play: 'Gioco personale', mp_help: 'Aiuto', mp_ok: 'OK', mp_menu: 'Menu',
       mp_end: 'Termina', mp_again: 'Gioca ancora', mp_look: 'Mostra la soluzione',
       mp_back: 'Indietro', mp_next: 'Avanti', mp_great: 'Ben fatto!',
       mp_good: 'Non male!', mp_againTry: 'Riprova',
       mp_timeUp: 'Il tempo è scaduto',
       mp_allFound: 'Hai trovato tutte le {0} coppie.',
       mp_foundOf: 'Hai trovato {0} coppie su {1}.', mp_time: 'Tempo: {0}',
       mp_pair: 'Coppia {0}', mp_gameTitle: 'Titolo del gioco',
       mp_hint: 'Inserisci fino a 12 coppie: prima di ogni partita ne vengono estratte 6.',
       mp_hintOne: 'Si può iniziare una partita anche con una sola coppia.',
       mp_cancel: 'Annulla',
       mp_ownArea: 'I miei giochi', mp_newGame: 'Nuovo gioco', mp_delete: 'Elimina gioco',
       mp_delAsk: 'Eliminare davvero questo gioco?',
       mp_helpText: 'Clicca due carte. Se vanno insieme, restano aperte. Trova tutte le coppie!',
       mp_noMatch: 'Nessuna coppia inserita', mp_none: 'Stavolta nessuna coppia.',
       mp_hint2: 'Trascina un\u2019immagine su un campo.', mp_noimg: 'Solo immagini: {0}',
       mp_timerStart: 'Il timer parte con la prima carta.'}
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

function t(k, a, b){
  var s = T[k] || k;
  if (a !== undefined) s = s.replace('{0}', a);
  if (b !== undefined) s = s.replace('{1}', b);
  return s;
}

function esc(s){
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clockText(sec){
  sec = Math.max(0, Math.round(sec));
  var m = Math.floor(sec / 60), s = sec % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}


// ------------------------------------------------------------------ content
// operators per language
var MUL = {de: '\u00b7', en: '\u00d7', fr: '\u00d7', es: '\u00d7', sk: '\u00b7', it: '\u00d7'};
var DIV = {de: ':', en: '\u00f7', fr: ':', es: ':', sk: ':', it: ':'};

function L(o){ return o[LANG] || o.en; }

function textPairs(list){
  return list.map(function(p){ return [{t: p[0]}, {t: p[1]}]; });
}

function num(v){ return String(v); }

var NUMBER_SETS = [
  ['1', 1], ['2', 2], ['3', 3], ['4', 4], ['5', 5],
  ['6', 6], ['7', 7], ['8', 8], ['9', 9], ['10', 10]
];

function timesName(n, big){
  return {
    de: n + 'er-Reihe', en: n + ' times table', fr: 'Table de ' + n,
    es: 'Tabla del ' + n, sk: 'Násobilka ', it: 'Tabellina del ' + n
  };
}
function divName(n){
  return {
    de: 'Geteilt durch ' + n, en: 'Divide by ' + n, fr: 'Divisés par ' + n,
    es: 'Dividir por ' + n, sk: 'Delenie číslom ', it: 'Diviso per ' + n
  };
}

// --- clock faces and dots as SVG ------------------------------------------
function clockSvg(h, m){
  var cx = 32, cy = 32, r = 29, out = [];
  out.push('<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">');
  out.push('<circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#1B3E56" stroke-width="2.4"/>');
  var i, a, r1, r2;
  for (i = 0; i < 12; i++) {
    a = i * 30 * Math.PI / 180;
    r1 = 25.5; r2 = (i % 3 === 0) ? 20.5 : 23;
    out.push('<line x1="' + (cx + r1 * Math.sin(a)).toFixed(1) + '" y1="' +
      (cy - r1 * Math.cos(a)).toFixed(1) + '" x2="' + (cx + r2 * Math.sin(a)).toFixed(1) +
      '" y2="' + (cy - r2 * Math.cos(a)).toFixed(1) + '" stroke="#1B3E56" stroke-width="' +
      (i % 3 === 0 ? 2.2 : 1) + '" stroke-linecap="round"/>');
  }
  var ha = ((h % 12) + m / 60) * 30 * Math.PI / 180;
  var ma = m * 6 * Math.PI / 180;
  out.push('<line x1="32" y1="32" x2="' + (cx + 13 * Math.sin(ha)).toFixed(1) + '" y2="' +
    (cy - 13 * Math.cos(ha)).toFixed(1) + '" stroke="#1B3E56" stroke-width="3.4" stroke-linecap="round"/>');
  out.push('<line x1="32" y1="32" x2="' + (cx + 21 * Math.sin(ma)).toFixed(1) + '" y2="' +
    (cy - 21 * Math.cos(ma)).toFixed(1) + '" stroke="#D2403F" stroke-width="2.2" stroke-linecap="round"/>');
  out.push('<circle cx="32" cy="32" r="2.4" fill="#1B3E56"/></svg>');
  return out.join('');
}

function digitalTime(h, m){
  if (LANG === 'en') {
    var hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' am' : ' pm');
  }
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}

function dotsSvg(n){
  var out = ['<svg viewBox="0 0 64 30" xmlns="http://www.w3.org/2000/svg">'];
  var i, col, row, x, y;
  for (i = 0; i < 20; i++) {
    if (i >= n) break;
    col = i % 10; row = Math.floor(i / 10);
    x = (col < 5) ? 4 + col * 6.2 : 36 + (col - 5) * 6.2;
    y = 8 + row * 14;
    out.push('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) +
      '" r="2.4" fill="' + (col < 5 ? '#1F5FD0' : '#E01F1F') + '"/>');
  }
  out.push('</svg>');
  return out.join('');
}

// colour mixes: [inputs], result. One result = exactly one recipe, in both sets,
// and never more than two colours.
var MIX_SMALL = [
  [['#1F5FD0', '#F5D400'], '#2FA12F'],      // blue + yellow = green
  [['#E01F1F', '#F5D400'], '#F08A1C'],      // red + yellow = orange
  [['#1F5FD0', '#E01F1F'], '#8A3FBF'],      // blue + red = violet
  [['#111111', '#FFFFFF'], '#9A9A9A'],      // black + white = grey
  [['#1F5FD0', '#2FA12F'], '#1FB9B0'],      // blue + green = turquoise
  [['#E01F1F', '#2FA12F'], '#8B5A2B']       // red + green = brown
];

// the big set = the same six plus six more, same colours, same recipes
var MIX = MIX_SMALL.concat([
  [['#E01F1F', '#FFFFFF'], '#E8609A'],      // red + white = pink
  [['#F5D400', '#111111'], '#808000'],      // yellow + black = olive
  [['#E01F1F', '#E8609A'], '#C2185B'],      // red + pink = magenta
  [['#F5D400', '#FFFFFF'], '#F2E3C2'],      // yellow + white = cream
  [['#1F5FD0', '#111111'], '#12306B'],      // blue + black = dark blue
  [['#8B5A2B', '#FFFFFF'], '#C89B6E']       // brown + white = light brown
]);

// the twelve result colours are also the border colours of the matched pairs
var BORDER_COLORS = [
  '#2FA12F', '#F08A1C', '#8A3FBF', '#9A9A9A', '#1FB9B0', '#8B5A2B',
  '#E8609A', '#808000', '#C2185B', '#F2E3C2', '#12306B', '#C89B6E'
];

function mixSvg(colors, result){
  var out = ['<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">'];
  var i, n = colors.length, x;
  if (n === 1) {
    var fill = colors[0] === '#FFFFFF' ? '#F4F4F4' : colors[0];
    out.push('<circle cx="32" cy="32" r="21" fill="' + fill + '" stroke="#4A4A56" stroke-width="1.6"/>');
  } else {
    for (i = 0; i < n; i++) {
      x = 32 + (i - (n - 1) / 2) * 17;
      out.push('<circle cx="' + x.toFixed(1) + '" cy="32" r="14" fill="' + colors[i] +
        '" stroke="#4A4A56" stroke-width="1.4"/>');
    }
  }
  out.push('</svg>');
  return out.join('');
}

function cur(cents){
  return LANG === 'en' ? cents + 'c' : cents + ' Ct';
}
function eur(cents, withDecimals){
  var v = cents / 100;
  if (LANG === 'en') return '\u20ac' + (withDecimals ? v.toFixed(2) : String(v));
  var s = withDecimals ? v.toFixed(2) : String(v);
  return s.replace('.', ',') + ' \u20ac';
}


// ------------------------------------------------------------------ sets
var AREAS = [
  {id: 'addition',
   name: {de: 'Addieren', en: 'Addition', fr: 'Addition', es: 'Sumar', sk: 'Sčítanie', it: 'Addizione'},
   sets: [
     {name: {de: 'Schwierige Aufgaben bis 20', en: 'Hard sums up to 20',
             fr: 'Additions difficiles jusqu’à 20', es: 'Sumas difíciles hasta 20',
             sk: 'Ťažké príklady do 20', it: 'Addizioni difficili fino a 20'},
      mk: function(){
        return textPairs([['5+6', '11'], ['4+8', '12'], ['6+7', '13'], ['5+9', '14'],
                          ['7+8', '15'], ['7+9', '16'], ['8+9', '17'], ['9+9', '18']]);
      }}
   ]},

  {id: 'multiplication',
   name: {de: 'Multiplizieren', en: 'Multiplication', fr: 'Multiplication',
          es: 'Multiplicar', sk: 'Násobenie', it: 'Moltiplicazione'},
   sets: (function(){
     var out = [], n, k, pairs;
     for (n = 1; n <= 10; n++) {
       (function(n){
         out.push({name: timesName(n, false), mk: function(){
           var p = [];
           for (k = 1; k <= 10; k++) p.push([n + ' ' + MUL[LANG] + ' ' + k, num(n * k)]);
           return textPairs(p);
         }});
       })(n);
     }
     for (n = 11; n <= 20; n++) {
       (function(n){
         out.push({name: timesName(n, true), mk: function(){
           var p = [];
           for (k = 11; k <= 20; k++) p.push([n + ' ' + MUL[LANG] + ' ' + k, num(n * k)]);
           return textPairs(p);
         }});
       })(n);
     }
     return out;
   })()},

  {id: 'division',
   name: {de: 'Dividieren', en: 'Division', fr: 'Division', es: 'Dividir', sk: 'Delenie', it: 'Divisione'},
   sets: (function(){
     var out = [], n;
     for (n = 1; n <= 10; n++) {
       (function(n){
         out.push({name: divName(n), mk: function(){
           var p = [], k;
           for (k = 1; k <= 10; k++) p.push([num(n * k) + ' ' + DIV[LANG] + ' ' + n, num(k)]);
           return textPairs(p);
         }});
       })(n);
     }
     for (n = 11; n <= 20; n++) {
       (function(n){
         out.push({name: divName(n), mk: function(){
           var p = [], k;
           for (k = 11; k <= 20; k++) p.push([num(n * k) + ' ' + DIV[LANG] + ' ' + n, num(k)]);
           return textPairs(p);
         }});
       })(n);
     }
     return out;
   })()},

  {id: 'units',
   name: {de: 'Größen', en: 'Units', fr: 'Unités', es: 'Unidades', sk: 'Jednotky', it: 'Misure'},
   sets: [
     {name: {de: 'mm \u2194 cm', en: 'mm \u2194 cm', fr: 'mm \u2194 cm', es: 'mm \u2194 cm', sk: 'mm \u2194 cm', it: 'mm \u2194 cm'},
      mk: function(){ return textPairs(scalePairs(10, 'mm', 'cm')); }},
     {name: {de: 'cm \u2194 m', en: 'cm \u2194 m', fr: 'cm \u2194 m', es: 'cm \u2194 m', sk: 'cm \u2194 m', it: 'cm \u2194 m'},
      mk: function(){ return textPairs(scalePairs(100, 'cm', 'm')); }},
     {name: {de: 'm \u2194 km', en: 'm \u2194 km', fr: 'm \u2194 km', es: 'm \u2194 km', sk: 'm \u2194 km', it: 'm \u2194 km'},
      mk: function(){ return textPairs(scalePairs(1000, 'm', 'km')); }},
     {name: {de: 'g \u2194 kg', en: 'g \u2194 kg', fr: 'g \u2194 kg', es: 'g \u2194 kg', sk: 'g \u2194 kg', it: 'g \u2194 kg'},
      mk: function(){ return textPairs(scalePairs(1000, 'g', 'kg')); }},
     {name: {de: 'kg \u2194 t', en: 'kg \u2194 t', fr: 'kg \u2194 t', es: 'kg \u2194 t', sk: 'kg \u2194 t', it: 'kg \u2194 t'},
      mk: function(){ return textPairs(scalePairs(1000, 'kg', 't')); }},
     {name: {de: 'mm\u00b3 \u2194 cm\u00b3', en: 'mm\u00b3 \u2194 cm\u00b3', fr: 'mm\u00b3 \u2194 cm\u00b3',
             es: 'mm\u00b3 \u2194 cm\u00b3', sk: 'mm\u00b3 \u2194 cm\u00b3', it: 'mm\u00b3 \u2194 cm\u00b3'},
      mk: function(){ return textPairs(scalePairs(1000, 'mm\u00b3', 'cm\u00b3')); }},
     {name: {de: 'cm\u00b3 \u2194 m\u00b3', en: 'cm\u00b3 \u2194 m\u00b3', fr: 'cm\u00b3 \u2194 m\u00b3',
             es: 'cm\u00b3 \u2194 m\u00b3', sk: 'cm\u00b3 \u2194 m\u00b3', it: 'cm\u00b3 \u2194 m\u00b3'},
      mk: function(){ return textPairs(scalePairs(1000000, 'cm\u00b3', 'm\u00b3')); }},
     {name: {de: 'ct \u2194 \u20ac', en: 'ct \u2194 \u20ac', fr: 'ct \u2194 \u20ac', es: 'ct \u2194 \u20ac', sk: 'ct \u2194 \u20ac', it: 'ct \u2194 \u20ac'},
      mk: function(){
        var p = [], i;
        for (i = 1; i <= 12; i++) p.push([cur(i * 100), eur(i * 100, false)]);
        return textPairs(p);
      }},
     {name: {de: 'ct \u2194 \u20ac (Kommastellen)', en: 'ct \u2194 \u20ac (decimals)',
             fr: 'ct \u2194 \u20ac (décimales)', es: 'ct \u2194 \u20ac (decimales)',
             sk: 'ct \u2194 \u20ac (desatinné)', it: 'ct \u2194 \u20ac (decimali)'},
      mk: function(){
        var list = [1, 5, 40, 60, 80, 105, 125, 150, 275, 325, 720, 999], p = [], i;
        for (i = 0; i < list.length; i++) p.push([cur(list[i]), eur(list[i], true)]);
        return textPairs(p);
      }}
   ]},

  {id: 'doubling',
   name: {de: 'Verdoppeln & Halbieren', en: 'Doubling & halving',
          fr: 'Doubler & diviser par 2', es: 'Doblar y dividir por 2',
          sk: 'Dvojnásobok a polovica', it: 'Raddoppiare e dimezzare'},
   sets: [
     {name: {de: 'Verdoppeln und Halbieren bis 20', en: 'Doubling and halving up to 20',
             fr: 'Doubler et diviser par 2 jusqu’à 20',
             es: 'Doblar y dividir por 2 hasta 20',
             sk: 'Dvojnásobok a polovica do 20', it: 'Raddoppiare e dimezzare fino a 20'},
      mk: function(){
        var p = [
          ['2 ' + MUL[LANG] + ' 6', '12'], ['2 ' + MUL[LANG] + ' 7', '14'],
          ['2 ' + MUL[LANG] + ' 8', '16'], ['2 ' + MUL[LANG] + ' 9', '18'],
          ['2 ' + MUL[LANG] + ' 10', '20'],
          ['20 ' + DIV[LANG] + ' 2', '10'], ['18 ' + DIV[LANG] + ' 2', '9'],
          ['16 ' + DIV[LANG] + ' 2', '8'], ['14 ' + DIV[LANG] + ' 2', '7'],
          ['12 ' + DIV[LANG] + ' 2', '6']
        ];
        return textPairs(p);
      }}
   ]},

  {id: 'colours',
   name: {de: 'Farben', en: 'Colours', fr: 'Couleurs', es: 'Colores', sk: 'Farby', it: 'Colori'},
   sets: [
     {name: {de: 'Farben: einfach', en: 'Colours: easy', fr: 'Couleurs : facile',
             es: 'Colores: fácil', sk: 'Farby: ľahké', it: 'Colori: facile'},
      mk: function(){
        return MIX_SMALL.map(function(m){
          return [{s: mixSvg(m[0], null)}, {s: mixSvg([m[1]], m[1])}, m[1]];
        });
      }},
     {name: {de: 'Farben: schwierig', en: 'Colours: hard', fr: 'Couleurs : difficile',
             es: 'Colores: difícil', sk: 'Farby: ťažké', it: 'Colori: difficile'},
      mk: function(){
        return MIX.map(function(m){
          return [{s: mixSvg(m[0], null)}, {s: mixSvg([m[1]], m[1])}, m[1]];
        });
      }}
   ]},

  {id: 'clocks',
   name: {de: 'Uhrzeiten', en: 'Times', fr: 'Heures', es: 'Horas', sk: 'Čas', it: 'Ore'},
   sets: [
     {name: {de: 'Volle und halbe Stunden', en: 'Full and half hours',
             fr: 'Heures pleines et demies', es: 'Horas en punto y medias',
             sk: 'Celé a polovičné hodiny', it: 'Ore intere e mezze'},
      mk: function(){
        var list = [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
                    [1, 30], [2, 30], [3, 30], [4, 30], [5, 30], [6, 30]];
        return list.map(function(hm){
          return [{s: clockSvg(hm[0], hm[1])}, {t: digitalTime(hm[0], hm[1])}];
        });
      }},
     {name: {de: 'Viertelstunden', en: 'Quarter hours', fr: 'Quarts d’heure',
             es: 'Cuartos de hora', sk: 'Štvrťhodiny', it: 'Quarti d\u2019ora'},
      mk: function(){
        var list = [[7, 15], [7, 45], [8, 15], [8, 45], [9, 15], [9, 45],
                    [10, 15], [10, 45], [11, 15], [11, 45], [12, 15], [12, 45]];
        return list.map(function(hm){
          return [{s: clockSvg(hm[0], hm[1])}, {t: digitalTime(hm[0], hm[1])}];
        });
      }},
     {name: {de: '5-Minuten-Schritte', en: '5-minute steps', fr: 'Par pas de 5 minutes',
             es: 'Pasos de 5 minutos', sk: 'Kroky po 5 minútach', it: 'Passi di 5 minuti'},
      mk: function(){
        var list = [[7, 5], [7, 20], [7, 40], [7, 55], [8, 10], [8, 25],
                    [8, 50], [9, 35], [10, 20], [11, 5], [11, 50], [12, 35]];
        return list.map(function(hm){
          return [{s: clockSvg(hm[0], hm[1])}, {t: digitalTime(hm[0], hm[1])}];
        });
      }}
   ]},

  {id: 'dots',
   name: {de: 'Punkte und Zahlen', en: 'Dots and numbers', fr: 'Points et nombres',
          es: 'Puntos y números', sk: 'Body a čísla', it: 'Punti e numeri'},
   sets: [
     {name: {de: 'Punkte und Zahlen bis 10', en: 'Dots and numbers up to 10',
             fr: 'Points et nombres jusqu’à 10', es: 'Puntos y números hasta 10',
             sk: 'Body a čísla do 10', it: 'Punti e numeri fino a 10'},
      mk: function(){
        var p = [], i;
        for (i = 1; i <= 10; i++) p.push([{s: dotsSvg(i)}, {t: String(i)}]);
        return p;
      }},
     {name: {de: 'Punkte und Zahlen bis 20', en: 'Dots and numbers up to 20',
             fr: 'Points et nombres jusqu’à 20', es: 'Puntos y números hasta 20',
             sk: 'Body a čísla do 20', it: 'Punti e numeri fino a 20'},
      mk: function(){
        var p = [], i;
        for (i = 11; i <= 20; i++) p.push([{s: dotsSvg(i)}, {t: String(i)}]);
        return p;
      }}
   ]}
];

var OWN_AREA = {id: 'own', name: {de: 'Eigene Spiele', en: 'Own games', fr: 'Mes jeux',
                                   es: 'Mis juegos', sk: 'Vlastné hry', it: 'I miei giochi'}, sets: []};

function areaList(){ return AREAS.concat([OWN_AREA]); }

// amount of a unit in the next bigger one, values 1..12
function scalePairs(factor, from, to){
  var p = [], i;
  for (i = 1; i <= 12; i++) p.push([i * factor + ' ' + from, i + ' ' + to]);
  return p;
}


// ------------------------------------------------------------------ state
var PREF = 'memory.state';
var MAX_OWN = 12;
var OWN_DRAW = 6;
var SET_DRAW = 8;

var st = {
  area: 'addition', set: 0, timer: 0,
  screen: 'menu', page: 0,
  own: [], ownTitle: '', games: [], ownIdx: 0, ownNew: false,
  cards: [], found: 0, busy: false, title: '',
  src: null, end: null, help: false, ownBackup: null, confirmDel: false,
  timerLeft: 0, timerId: null, timerUsed: false, timerRunning: false
};

function emptyOwn(){
  var out = [], i;
  for (i = 0; i < MAX_OWN; i++) out.push(['', '']);
  return out;
}
st.own = emptyOwn();
st.games = [{name: '', pairs: emptyOwn()}];

function copyPairs(list){
  var out = [], i, p;
  for (i = 0; i < MAX_OWN; i++) {
    p = (list && list[i]) || ['', ''];
    out.push([String(p[0] == null ? '' : p[0]), String(p[1] == null ? '' : p[1])]);
  }
  return out;
}

// the working copy (st.own / st.ownTitle) belongs to st.games[st.ownIdx]
function commitOwn(){
  var g = st.games[st.ownIdx];
  if (!g) { g = {name: '', pairs: emptyOwn()}; st.games[st.ownIdx] = g; }
  g.pairs = copyPairs(st.own);
  g.name = st.ownTitle || '';
}

function loadWorking(){
  var g = st.games[st.ownIdx] || st.games[0];
  if (!g) { g = {name: '', pairs: emptyOwn()}; st.games = [g]; st.ownIdx = 0; }
  st.own = copyPairs(g.pairs);
  st.ownTitle = g.name || '';
}

function areaById(id){
  var list = areaList(), i;
  for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return AREAS[0];
}

function save(){
  commitOwn();
  st.games.forEach(function(g, i){
    if (!g.name) {
      g.name = t('mp_play') + ' ' + (i + 1);
      if (i === st.ownIdx) st.ownTitle = g.name;
    }
  });
  var s = JSON.stringify({area: st.area, set: st.set, timer: st.timer,
                          games: st.games, ownIdx: st.ownIdx});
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
  if (typeof o.area === 'string' && areaById(o.area).id === o.area) st.area = o.area;
  var n = Number(o.set);
  if (isFinite(n)) st.set = Math.max(0, Math.round(n));
  n = Number(o.timer);
  if (isFinite(n)) st.timer = Math.max(0, Math.min(60, Math.round(n)));
  if (Object.prototype.toString.call(o.games) === '[object Array]' && o.games.length) {
    st.games = o.games.map(function(g){
      return {name: String(g && g.name != null ? g.name : ''),
              pairs: copyPairs(g && g.pairs)};
    });
    var oi = Number(o.ownIdx);
    st.ownIdx = isFinite(oi) ? Math.max(0, Math.min(st.games.length - 1, Math.round(oi))) : 0;
  } else if (Object.prototype.toString.call(o.own) === '[object Array]') {
    // older state: one game in own / ownTitle
    st.games = [{name: String(o.ownTitle || ''), pairs: copyPairs(o.own)}];
    st.ownIdx = 0;
  }
  loadWorking();
  var a = areaById(st.area);
  if (st.set >= a.sets.length) st.set = 0;
  return true;
}

function load(){
  try {
    if (window.sankore && window.sankore.preference) {
      window.sankore.preference(PREF, '', function(v){ apply(v); render(); });
    } else if (window.sankore && window.sankore.async &&
               window.sankore.async.preference) {
      window.sankore.async.preference(PREF, '').then(function(v){
        apply(v); render();
      });
    }
  } catch (e) {}
}


// ------------------------------------------------------------------ game
function shuffle(list){
  var i, j, x;
  for (i = list.length - 1; i > 0; i--) {
    j = Math.floor(Math.random() * (i + 1));
    x = list[i]; list[i] = list[j]; list[j] = x;
  }
  return list;
}

function isImage(v){ return String(v).indexOf('objects/') === 0; }

function ownSide(v){
  return isImage(v) ? {i: String(v)} : {t: String(v)};
}

function ownPairs(){
  var out = [], i;
  for (i = 0; i < MAX_OWN; i++) {
    if (st.own[i][0] !== '' && st.own[i][1] !== '') {
      out.push([ownSide(st.own[i][0]), ownSide(st.own[i][1])]);
    }
  }
  return out;
}

function startGame(pairs, title, drawCount, src){
  var pool = shuffle(pairs.slice()).slice(0, Math.min(drawCount, pairs.length));
  var cards = [], lines = [], i;
  for (i = 0; i < pool.length; i++) {
    // a colour pair brings its own colour along; everything else takes the
    // next of the twelve colours of the colour sets
    lines.push(pool[i][2] || BORDER_COLORS[i % BORDER_COLORS.length]);
    cards.push({side: pool[i][0], pair: i, open: false, done: false});
    cards.push({side: pool[i][1], pair: i, open: false, done: false});
  }
  st.line = lines;
  shuffle(cards);
  stopTimer();
  st.cards = cards;
  st.found = 0;
  st.busy = false;
  st.title = title || '';
  st.src = src;
  st.end = null;
  st.screen = 'game';
  st.help = false;
  st.timerLeft = st.timer * 60;
  st.timerUsed = false;
  st.timerRunning = false;
  render();
}

function startSetGame(ownGame){
  if (ownGame) {
    var pairs = ownPairs();
    if (pairs.length < 1) return;
    startGame(pairs, st.ownTitle || t('mp_play'), OWN_DRAW,
              {own: true, pairs: pairs});
    return;
  }
  if (st.area === 'own') { startSetGame(true); return; }
  var area = areaById(st.area), set = area.sets[st.set];
  if (!set) return;
  var p = set.mk();
  startGame(p, L(set.name), SET_DRAW, {own: false});
}

function flip(i){
  var c = st.cards[i];
  if (!c || c.done || c.open || st.busy) return;
  var open = [], k;
  for (k = 0; k < st.cards.length; k++) {
    if (st.cards[k].open && !st.cards[k].done) open.push(k);
  }
  if (open.length >= 2) return;
  if (st.timer > 0 && !st.timerRunning && !st.timerUsed) startTimer();
  var el = document.querySelector('[data-card="' + i + '"]');
  function apply(){
    c.open = true;
    if (open.length === 1) {
      var other = st.cards[open[0]];
      if (other.pair === c.pair) {
        other.done = true;
        c.done = true;
        st.found++;
      } else {
        st.busy = true;
        setTimeout(function(){
          other.open = false;
          c.open = false;
          st.busy = false;
          render();
        }, 900);
      }
    }
    render();
    var allDone = st.cards.length > 0 && st.cards.every(function(x){ return x.done; });
    if (allDone) setTimeout(function(){ endGame('done'); }, 600);
  }
  if (el) {
    el.classList.add('mp-mid');
    setTimeout(apply, 130);
  } else {
    apply();
  }
}

function startTimer(){
  st.timerRunning = true;
  st.timerUsed = true;
  st.timerId = setInterval(function(){
    st.timerLeft--;
    if (st.timerLeft <= 0) {
      st.timerLeft = 0;
      stopTimer();
      endGame('time');
      return;
    }
    var el = document.getElementById('mpClock');
    if (el) {
      el.textContent = clockText(st.timerLeft);
      el.classList.toggle('low', st.timerLeft <= 30);
    }
  }, 1000);
}

function stopTimer(){
  if (st.timerId) { clearInterval(st.timerId); st.timerId = null; }
  st.timerRunning = false;
}

function endGame(why){
  stopTimer();
  var total = st.cards.length / 2;
  st.end = {found: st.found, total: total, why: why,
            used: st.timer > 0 ? (st.timer * 60 - st.timerLeft) : 0};
  st.screen = 'end';
  st.help = false;
  render();
}


// ------------------------------------------------------------------ render
function ico(kind){
  var h = '<svg viewBox="0 0 24 24" aria-hidden="true">';
  if (kind === 'back') return h + '<path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  if (kind === 'next') return h + '<path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  if (kind === 'start') return h + '<path d="M7 5 L19 12 L7 19 Z" fill="currentColor"/></svg>';
  if (kind === 'menu') return h + '<path d="M4 7 H20 M4 12 H20 M4 17 H20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  if (kind === 'again') return h + '<path d="M20 12 A8 8 0 1 1 16.5 5.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M12 4 L17 5.4 L16 10 Z" fill="currentColor"/></svg>';
  if (kind === 'eye') return h + '<circle cx="10" cy="11" r="4.6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M13.4 14.6 L19 20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  if (kind === 'stop') return h + '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
  if (kind === 'help') return h + '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9.4 9.6 A2.7 2.7 0 1 1 12.8 12.2 V13.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12.8" cy="17" r="1.3" fill="currentColor"/></svg>';
  return h + '</svg>';
}

function jester(){
  return '<svg viewBox="0 0 48 48" aria-hidden="true">' +
    '<path d="M22 20 L5 9 L15 27 Z" fill="#2E6EA6"/>' +
    '<path d="M22 20 L26 3 L33 18 Z" fill="#3B7FBC"/>' +
    '<path d="M22 20 L43 11 L33 27 Z" fill="#2E6EA6"/>' +
    '<circle cx="5" cy="9" r="2.2" fill="#F2C230"/>' +
    '<circle cx="26" cy="3" r="2.2" fill="#F2C230"/>' +
    '<circle cx="43" cy="11" r="2.2" fill="#F2C230"/>' +
    '<circle cx="24" cy="33" r="10.5" fill="#F2C230"/>' +
    '<circle cx="20" cy="31" r="1.6" fill="#1B3E56"/>' +
    '<circle cx="28" cy="31" r="1.6" fill="#1B3E56"/>' +
    '<path d="M19 36 Q24 41 29 36" fill="none" stroke="#1B3E56" stroke-width="2" stroke-linecap="round"/></svg>';
}

function sideHtml(side){
  if (!side) return '';
  if (side.s !== undefined) return '<span class="mp-pic">' + side.s + '</span>';
  if (side.i !== undefined) {
    return '<span class="mp-pic"><img src="' + esc(side.i) + '" alt=""></span>';
  }
  return esc(side.t);
}

var headEl, stageEl, footEl, popEl;

function renderHead(){
  var h = '';
  if (st.screen === 'game' || st.screen === 'show' || st.screen === 'end') {
    h += '<div class="mp-htitle">' + esc(st.title || t('mp_title')) + '</div>';
    if (st.timer > 0) {
      h += '<div class="mp-clock' + (st.timerLeft <= 30 && st.timerRunning ? ' low' : '') +
        '" id="mpClock">' + clockText(st.screen === 'end' && st.end ?
        Math.max(0, st.timerLeft) : st.timerLeft) + '</div>';
    }
  } else {
    h += '<div class="mp-htitle">' + esc(t('mp_title')) + '</div>';
  }
  headEl.innerHTML = h;
}

function dropdown(id, value, options){
  var out = ['<span class="mp-dd" data-dd="' + id + '">' +
    '<button type="button" class="mp-ddb" data-cmd="ddopen">' +
    '<span class="mp-ddlbl">' + esc(options[value] ? options[value][1] : '') + '</span>' +
    '<span class="mp-ddarrow">\u25be</span></button>'];
  if (st.openDd === id) {
    out.push('<span class="mp-ddl">');
    options.forEach(function(o, i){
      out.push('<button type="button" class="mp-ddi' + (i === value ? ' on' : '') +
        '" data-cmd="ddpick" data-ddval="' + i + '">' + esc(o[1]) + '</button>');
    });
    out.push('</span>');
  }
  out.push('</span>');
  return out.join('');
}

function renderMenu(){
  var area = areaById(st.area);
  var isOwn = (area.id === 'own');
  var list = areaList();
  var areas = list.map(function(a){
    return [a.id, a.id === 'own' ? t('mp_ownArea') : L(a.name)];
  });
  var areaIdx = 0, i;
  for (i = 0; i < list.length; i++) if (list[i].id === st.area) areaIdx = i;
  var sets = isOwn
    ? st.games.map(function(g, k){ return [k, g.name || (t('mp_play') + ' ' + (k + 1))]; })
    : area.sets.map(function(x, k){ return [k, L(x.name)]; });
  var times = [[0, t('mp_off')]];
  for (i = 1; i <= 60; i++) times.push([i, t('mp_min', i)]);
  var canStart = !isOwn || ownPairs().length >= 1;

  var h = '<div class="mp-menu">' +
    '<div class="mp-mrow"><span class="mp-mlbl">' + esc(t('mp_area')) + '</span>' +
    dropdown('area', areaIdx, areas) + '</div>' +
    '<div class="mp-mrow"><span class="mp-mlbl">' + esc(t('mp_set')) + '</span>' +
    dropdown('set', isOwn ? st.ownIdx : st.set, sets) + '</div>' +
    '<div class="mp-mrow"><span class="mp-mlbl">' + esc(t('mp_timer')) + '</span>' +
    dropdown('timer', st.timer, times) + '</div>' +
    '<button type="button" class="mp-big' + (canStart ? '' : ' off') +
    '" data-cmd="start"' + (canStart ? '' : ' disabled') + '>' +
    esc(t('mp_start')) + '</button>' +
    (st.timer > 0 ? '<div class="mp-note">' + esc(t('mp_timerStart')) + '</div>' : '') +
    (isOwn && ownPairs().length < 1 ? '<div class="mp-note">' + esc(t('mp_noMatch')) + '</div>' : '') +
    '<div class="mp-mrow2">' +
    '<button type="button" class="mp-btn" data-cmd="edit">' + esc(t('mp_edit')) + '</button>' +
    (isOwn ? '<button type="button" class="mp-btn" data-cmd="newgame">' +
      esc(t('mp_newGame')) + '</button>' : '') +
    '</div></div>';
  stageEl.innerHTML = h;
  footEl.innerHTML = '<button type="button" class="mp-fbtn" data-cmd="help">' +
    ico('help') + '<span>' + esc(t('mp_help')) + '</span></button>';
}

function renderGame(showAll){
  var cards = st.cards, n = cards.length;
  var cols = (n <= 4) ? n : (n <= 6 ? 3 : 4);
  var rows = Math.max(1, Math.ceil(n / cols));
  // square cards: take the size that fits into the stage for columns and rows
  var u = Math.min(window.innerWidth / 940, window.innerHeight / 680);
  var gap = 10 * u;
  var roomW = Math.max(0, stageEl.clientWidth - 30 * u);
  var roomH = Math.max(0, stageEl.clientHeight - 30 * u);
  var card = Math.max(24, Math.min((roomW - (cols - 1) * gap) / cols,
                                   (roomH - (rows - 1) * gap) / rows));
  var gw = cols * card + (cols - 1) * gap;
  var gh = rows * card + (rows - 1) * gap;
  var h = '<div class="mp-grid" style="width:' + gw.toFixed(1) + 'px;height:' +
    gh.toFixed(1) + 'px;gap:' + gap.toFixed(1) + 'px;grid-template-columns:repeat(' +
    cols + ',' + card.toFixed(1) + 'px);grid-template-rows:repeat(' + rows + ',' +
    card.toFixed(1) + 'px)">';
  cards.forEach(function(c, i){
    var open = showAll || c.open || c.done;
    if (open) {
      h += '<div class="mp-card mp-face' + (c.done ? ' mp-done' : '') +
        '"' + (c.done ? ' style="border-color:' + (st.line && st.line[c.pair] || '#E9B21E') + '"' : '') +
        ' data-card="' + i + '">' + sideHtml(c.side) + '</div>';
    } else {
      h += '<div class="mp-card mp-back" data-card="' + i + '">' + jester() + '</div>';
    }
  });
  h += '</div>';
  stageEl.innerHTML = h;
  if (showAll) {
    footEl.innerHTML =
      '<button type="button" class="mp-fbtn" data-cmd="menu">' + ico('menu') +
      '<span>' + esc(t('mp_menu')) + '</span></button>' +
      '<button type="button" class="mp-fbtn" data-cmd="again">' + ico('again') +
      '<span>' + esc(t('mp_again')) + '</span></button>';
  } else {
    footEl.innerHTML =
      '<button type="button" class="mp-fbtn" data-cmd="menu">' + ico('back') +
      '<span>' + esc(t('mp_menu')) + '</span></button>' +
      '<button type="button" class="mp-fbtn" data-cmd="help">' + ico('help') +
      '<span>' + esc(t('mp_help')) + '</span></button>' +
      '<button type="button" class="mp-fbtn" data-cmd="end">' + ico('stop') +
      '<span>' + esc(t('mp_end')) + '</span></button>';
  }
}

function renderEnd(){
  var e = st.end || {found: 0, total: 0, why: 'done', used: 0};
  var title, text;
  if (e.why === 'time') {
    title = t('mp_timeUp');
    text = t('mp_foundOf', e.found, e.total);
  } else if (e.found >= e.total && e.total > 0) {
    title = t('mp_great');
    text = t('mp_allFound', e.total);
  } else if (e.found > 0) {
    title = (e.found * 2 >= e.total) ? t('mp_good') : t('mp_againTry');
    text = t('mp_foundOf', e.found, e.total);
  } else {
    title = t('mp_againTry');
    text = t('mp_none');
  }
  if (st.timer > 0) text += ' \u00b7 ' + t('mp_time', clockText(e.used));
  stageEl.innerHTML = '<div class="mp-end"><h2>' + esc(title) + '</h2><p>' +
    esc(text) + '</p></div>';
  footEl.innerHTML =
    '<button type="button" class="mp-fbtn" data-cmd="menu">' + ico('menu') +
    '<span>' + esc(t('mp_menu')) + '</span></button>' +
    '<button type="button" class="mp-fbtn" data-cmd="again">' + ico('again') +
    '<span>' + esc(t('mp_again')) + '</span></button>' +
    '<button type="button" class="mp-fbtn" data-cmd="look">' + ico('eye') +
    '<span>' + esc(t('mp_look')) + '</span></button>';
}

function slotHtml(i, k, v){
  var key = i + ':' + k;
  if (isImage(v)) {
    return '<span class="mp-slot mp-has" data-slot="' + key + '">' +
      '<img src="' + esc(v) + '" alt="">' +
      '<button type="button" class="mp-x" data-cmd="clear" data-slot="' + key +
      '" title="">×</button></span>';
  }
  return '<input data-in="' + key + '" data-slot="' + key + '" value="' + esc(v) + '">';
}

function renderEdit(){
  var from = st.page * 6, k, i, p;
  var h = '<div class="mp-edit">' +
    '<div class="mp-erow">' +
    '<input class="mp-etitle" data-in="title" placeholder="' + esc(t('mp_gameTitle')) +
    '" value="' + esc(st.ownTitle) + '">' +
    (st.ownNew ? '' : '<button type="button" class="mp-del" data-cmd="askdel">' +
      esc(t('mp_delete')) + '</button>') +
    '</div>' +
    '<p class="mp-ehint">' + esc(t('mp_hint')) + '</p>' +
    '<p class="mp-ehint">' + esc(t('mp_hintOne')) + ' ' + esc(t('mp_hint2')) +
    '</p><div class="mp-epairs">';
  for (k = 0; k < 6; k++) {
    i = from + k;
    p = st.own[i] || ['', ''];
    h += '<div class="mp-epair"><b>' + esc(t('mp_pair', i + 1)) + '</b>' +
      slotHtml(i, 0, p[0]) + slotHtml(i, 1, p[1]) + '</div>';
  }
  h += '</div><div class="mp-dots"><span class="mp-dot' + (st.page === 0 ? ' on' : '') +
    '"></span><span class="mp-dot' + (st.page === 1 ? ' on' : '') + '"></span></div></div>';
  stageEl.innerHTML = h;
  var foot = '<button type="button" class="mp-fbtn" data-cmd="editback">' +
    ico('back') + '<span>' + esc(t('mp_back')) + '</span></button>';
  foot += '<button type="button" class="mp-fbtn" data-cmd="editcancel">' +
    '<span>' + esc(t('mp_cancel')) + '</span></button>';
  if (st.page === 0) {
    foot += '<button type="button" class="mp-fbtn" data-cmd="editnext">' +
      ico('next') + '<span>' + esc(t('mp_next')) + '</span></button>';
  } else {
    foot += '<button type="button" class="mp-fbtn" data-cmd="editplay"' +
      (ownPairs().length < 1 ? ' disabled' : '') + '>' +
      ico('start') + '<span>' + esc(t('mp_start')) + '</span></button>';
  }
  footEl.innerHTML = foot;
}

function render(){
  if (!headEl) {
    headEl = document.getElementById('mpHead');
    stageEl = document.getElementById('mpStage');
    footEl = document.getElementById('mpFoot');
    popEl = document.getElementById('mpPop');
  }
  document.body.dataset.screen = st.screen;
  renderHead();
  if (st.screen === 'menu') renderMenu();
  else if (st.screen === 'game') renderGame(false);
  else if (st.screen === 'show') renderGame(true);
  else if (st.screen === 'end') renderEnd();
  else if (st.screen === 'edit') renderEdit();
  popEl.hidden = !(st.help || st.confirmDel);
  if (st.help) {
    popEl.innerHTML = '<div class="mp-popwin"><div>' + esc(t('mp_helpText')) +
      '</div><button type="button" class="mp-big" data-cmd="closehelp">' +
      esc(t('mp_ok')) + '</button></div>';
  } else if (st.confirmDel) {
    popEl.innerHTML = '<div class="mp-popwin"><div>' + esc(t('mp_delAsk')) +
      '</div><div class="mp-popbtn">' +
      '<button type="button" class="mp-btn" data-cmd="closehelp">' +
      esc(t('mp_cancel')) + '</button>' +
      '<button type="button" class="mp-btn mp-red" data-cmd="delyes">' +
      esc(t('mp_delete')) + '</button></div></div>';
  } else {
    popEl.innerHTML = '';
  }
}


// ------------------------------------------------------------------ events
function closeDrop(){
  if (st.openDd) { st.openDd = null; render(); }
}

document.addEventListener('click', function(ev){
  var el = ev.target, card, cmd = null, dd = null, ddval = null, i, inp = null;
  if (!el || !el.closest) return;
  card = el.closest('[data-card]');
  if (card && st.screen === 'game') {
    flip(+card.getAttribute('data-card'));
    return;
  }
  var btn = el.closest('[data-cmd]');
  if (btn) {
    cmd = btn.getAttribute('data-cmd');
    dd = btn.getAttribute('data-dd') || null;
    ddval = btn.getAttribute('data-ddval');
  }
  var ddm = el.closest('[data-dd]');
  if (!btn && ddm && st.openDd === ddm.getAttribute('data-dd')) {
    st.openDd = null;
    render();
    return;
  }
  if (!cmd) {
    if (st.openDd) closeDrop();
    return;
  }
  if (cmd === 'ddopen') {
    var key = dd || (ddm ? ddm.getAttribute('data-dd') : null);
    st.openDd = (st.openDd === key) ? null : key;
    render();
    return;
  }
  if (cmd === 'ddpick') {
    var box = btn.closest('[data-dd]');
    var which = box ? box.getAttribute('data-dd') : null;
    var val = +ddval;
    st.openDd = null;
    if (which === 'area') {
      var prev = st.area, l2 = areaList();
      st.area = l2[val] ? l2[val].id : st.area;
      if (prev !== st.area) st.set = 0;
    } else if (which === 'set') {
      if (st.area === 'own') {
        st.ownIdx = Math.max(0, Math.min(st.games.length - 1, val));
        loadWorking();
      } else {
        st.set = val;
      }
    } else if (which === 'timer') {
      st.timer = val;
    }
    save();
    render();
    return;
  }
  if (st.openDd) st.openDd = null;
  if (cmd === 'start') startSetGame(false);
  else if (cmd === 'ownplay') startSetGame(true);
  else if (cmd === 'edit') {
    st.area = 'own';
    st.ownNew = false;
    st.ownBackup = {own: JSON.stringify(st.own), title: st.ownTitle};
    st.page = 0;
    st.screen = 'edit';
    st.help = false;
    render();
  }
  else if (cmd === 'newgame') {
    st.area = 'own';
    st.games.push({name: '', pairs: emptyOwn()});
    st.ownIdx = st.games.length - 1;
    loadWorking();
    st.ownNew = true;
    st.ownBackup = {own: JSON.stringify(st.own), title: st.ownTitle};
    st.page = 0;
    st.screen = 'edit';
    st.help = false;
    render();
  }
  else if (cmd === 'editback') {
    if (st.page > 0) { st.page--; render(); }
    else {
      st.ownNew = false;
      st.ownBackup = null;
      st.screen = 'menu';
      save();
      render();
    }
  }
  else if (cmd === 'editnext') {
    st.page = 1;
    render();
  }
  else if (cmd === 'editplay') {
    st.ownNew = false;
    st.ownBackup = null;
    save();
    if (ownPairs().length >= 1) startSetGame(true);
  }
  else if (cmd === 'editcancel') {
    if (st.ownNew) {
      // the game was only created in this session: drop it again
      st.games.pop();
      st.ownIdx = Math.max(0, st.games.length - 1);
      st.ownNew = false;
      loadWorking();
    } else if (st.ownBackup) {
      try { st.own = JSON.parse(st.ownBackup.own); st.ownTitle = st.ownBackup.title; }
      catch (e) {}
    }
    st.ownBackup = null;
    loadWorking();
    commitOwn();
    st.page = 0;
    st.screen = 'menu';
    save();
    render();
  }
  else if (cmd === 'menu') {
    stopTimer();
    st.screen = 'menu';
    st.help = false;
    render();
  }
  else if (cmd === 'end') endGame('stop');
  else if (cmd === 'again') {
    if (st.src && st.src.own) startSetGame(true);
    else startSetGame(false);
  }
  else if (cmd === 'clear') {
    var skey = btn.getAttribute('data-slot');
    if (skey) {
      var sp = skey.split(':');
      if (st.own[+sp[0]]) st.own[+sp[0]][+sp[1]] = '';
      save();
      render();
    }
  }
  else if (cmd === 'look') { st.screen = 'show'; render(); }
  else if (cmd === 'askdel') { st.confirmDel = true; render(); }
  else if (cmd === 'delyes') {
    st.confirmDel = false;
    st.games.splice(st.ownIdx, 1);
    if (!st.games.length) st.games = [{name: '', pairs: emptyOwn()}];
    st.ownIdx = Math.max(0, Math.min(st.games.length - 1, st.ownIdx));
    loadWorking();
    st.ownNew = false;
    st.ownBackup = null;
    st.page = 0;
    st.screen = 'menu';
    save();
    render();
  }
  else if (cmd === 'help') { st.help = true; render(); }
  else if (cmd === 'closehelp') { st.help = false; st.confirmDel = false; render(); }
});

document.addEventListener('input', function(ev){
  var el = ev.target;
  if (!el || !el.getAttribute) return;
  var key = el.getAttribute('data-in');
  if (key === null) return;
  if (key === 'title') { st.ownTitle = el.value; return; }
  var parts = key.split(':');
  var i = +parts[0], k = +parts[1];
  if (st.own[i]) st.own[i][k] = el.value;
});

document.addEventListener('keydown', function(ev){
  var el = ev.target;
  if (!el || !el.getAttribute || el.getAttribute('data-in') === null) return;
  if (ev.key === 'Enter') ev.preventDefault();
});

/* ---------------------------------------------------------------- drop */
function toast(text){
  var el = document.getElementById('mpToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'mpToast';
    el.className = 'mp-toast';
    el.hidden = true;
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(function(){ el.hidden = true; }, 2800);
}

function isImageFile(name, mime){
  if (mime && String(mime).indexOf('image/') === 0) return true;
  var m = /\.([a-z0-9]+)$/i.exec(String(name || ''));
  var ext = m ? m[1].toLowerCase() : '';
  return ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg'].indexOf(ext) >= 0;
}

var dropSlot = null;

document.addEventListener('dragover', function(ev){
  if (ev.preventDefault) ev.preventDefault();
  var el = ev.target, t = el && el.closest ? el.closest('[data-slot]') : null;
  if (t) dropSlot = t.getAttribute('data-slot');
});
document.addEventListener('dragenter', function(ev){
  var el = ev.target, t = el && el.closest ? el.closest('[data-slot]') : null;
  if (t) dropSlot = t.getAttribute('data-slot');
});

// the field under the pointer: from the drop coordinates, else the one the drag
// passed over, else the first empty field (a drop onto the set-up screen always
// lands somewhere sensible)
function slotAt(ev){
  var el = null, t = null;
  if (ev && typeof ev.clientX === 'number') {
    el = document.elementFromPoint(ev.clientX, ev.clientY);
    if (el && el.closest) t = el.closest('[data-slot]');
  }
  if (t) return t.getAttribute('data-slot');
  if (dropSlot) return dropSlot;
  var i, k;
  for (i = 0; i < MAX_OWN; i++) {
    for (k = 0; k < 2; k++) {
      if (!st.own[i][k]) return i + ':' + k;
    }
  }
  return null;
}

document.addEventListener('drop', function(ev){
  if (ev.preventDefault) ev.preventDefault();
  var slot = slotAt(ev);
  dropSlot = null;
  if (st.screen !== 'edit') return;
  if (!slot) { toast(t('mp_noMatch')); return; }
  var path = null, m;
  try {
    var d = window.sankore && window.sankore.dropData;
    if (d) {
      m = /<path>([^<]+)<\/path>/.exec(d);
      if (m) path = m[1].trim();
    }
  } catch (e) {}
  if (path) {
    var nm = String(path).split('/').pop() || '';
    if (!isImageFile(nm)) { toast(t('mp_noimg', nm)); return; }
    var rel = path.indexOf('objects/') === 0 ? path : ('objects/' + nm);
    var parts = slot.split(':');
    if (st.own[+parts[0]]) {
      st.own[+parts[0]][+parts[1]] = rel;
      save();
      render();
    }
    return;
  }
  var dt = ev.dataTransfer;
  if (!dt || !dt.files || !dt.files.length) {
    // a drop arrived, but neither OpenBoard's drop data nor a file came with it
    toast(t('mp_noimg', ''));
    return;
  }
  if (dt.files && dt.files.length) {
    [].slice.call(dt.files).forEach(function(f){
      if (!isImageFile(f.name, f.type)) { toast(t('mp_noimg', f.name)); return; }
      var fr = new FileReader();
      fr.onload = function(){
        var parts = slot.split(':');
        if (st.own[+parts[0]]) {
          st.own[+parts[0]][+parts[1]] = fr.result;
          save();
          render();
        }
      };
      fr.readAsDataURL(f);
    });
  }
});

window.addEventListener('blur', closeDrop);

window.addEventListener('resize', function(){
  if (st.screen === 'game' || st.screen === 'show') render();
});


// ------------------------------------------------------------------ build
try {
  if (window.sankore && window.sankore.enableDropOnWidget) {
    window.sankore.enableDropOnWidget(true, true);
  }
} catch (e) {}

render();
load();

})();
