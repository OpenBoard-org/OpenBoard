/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Soccer widget for OpenBoard.
   Quiz duels on a football pitch: balanced teams, ability matched pairs,
   ball moving station by station. State is kept as a widget preference. */
(function(){
'use strict';

var PREF = 'soccer.state';
var I18N = window.BF_I18N;
var engine = window.BFEngine;

var LANG = (function(){
  var l = '';
  try { l = (window.sankore && window.sankore.lang) || ''; } catch(e){}
  if (!l) l = navigator.language || 'en';
  l = String(l).toLowerCase().split(/[-_]/)[0];
  return I18N[l] ? l : 'en';
})();

function t(k, vars){
  var d = I18N[LANG] || I18N.en;
  var s = (d && d[k]) || I18N.en[k] || k;
  if (vars) s = s.replace(/\{(\w+)\}/g, function(m, n){ return vars[n] !== undefined ? vars[n] : m; });
  return s;
}

function esc(s){
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function uid(){ return 'k' + Math.random().toString(36).slice(2, 9); }

/* ------------------------------------------------------------ stations */
/* three stations per half, in this order from the centre line to the goal;
   the right half mirrors the ranges */
var STATION_RANGE = [
  { x: [382, 448], y: [268, 532] },   /* near the centre circle   */
  { x: [168, 262], y: [232, 568] },   /* around the penalty area  */
  { x: [76, 142], y: [318, 482] }     /* inside the penalty area  */
];

function rnd(a, b){ return a + Math.random() * (b - a); }

function pickStation(idx, sign, avoid){
  var rg = STATION_RANGE[idx];
  var x = 0, y = 400, tries = 0;
  do {
    x = rnd(rg.x[0], rg.x[1]);
    y = rnd(rg.y[0], rg.y[1]);
    tries++;
  } while (tries < 12 && avoid.some(function(p){
    return Math.abs(p.x - x) < 90 && Math.abs(p.y - y) < 110;
  }));
  if (sign > 0) x = 940 - x;
  return { x: Math.round(x), y: Math.round(y) };
}

function makeStations(){
  var st = {};
  [-1, 1].forEach(function(sign){
    var pts = [];
    for (var i = 0; i < 3; i++){
      var p = pickStation(i, sign, pts);
      pts.push(p);
      st[String(sign * (i + 1))] = p;
    }
  });
  return st;
}

/* every move to a station takes a new place, forward and back alike, so the
   next station is never known in advance */
function refreshStation(pos){
  var sign = pos > 0 ? 1 : -1;
  var idx = Math.abs(pos) - 1;
  if (!state.stations) state.stations = makeStations();
  var others = [];
  for (var i = 1; i <= 3; i++){
    if (i - 1 !== idx && state.stations[String(sign * i)]) others.push(state.stations[String(sign * i)]);
  }
  state.stations[String(pos)] = pickStation(idx, sign, others);
}

/* the ball comes back to the centre line at a new place every time; only the
   kick-off starts on the centre spot */
function newMidY(prev){
  var y = 400;
  for (var i = 0; i < 20; i++){
    y = Math.round(rnd(185, 615));
    if (Math.abs(y - prev) > 70) break;
  }
  return y;
}

function freshMid(){
  var prev = state.mid ? state.mid.y : 400;
  state.mid = { x: 470, y: newMidY(prev) };
}

function station(p){
  var key = String(p);
  if (key === '0') return state.mid || { x: 470, y: 400 };
  if (key === '4') return { x: 916, y: 400 };
  if (key === '-4') return { x: 24, y: 400 };
  var st = state.stations;
  if (st && st[key]) return st[key];
  return { x: 470, y: 400 };
}


/* --------------------------------------------------------------- state */
var DEFAULT_SETTINGS = { mode: 'goals', goals: 1, minutes: 10, sound: false, advanced: false };

var state = {
  className: '',
  children: [],
  stations: null,
  mid: { x: 470, y: 400 },
  settings: Object.assign({}, DEFAULT_SETTINGS),
  game: null
};

var el = {};
var openDd = null;
var accepted = {};
var hintTimer = null;
var hideTimer = null;
var tickTimer = null;
var ballTimer = null;
var busy = false;
var ballX = 470, ballY = 400;

/* ============================================================ DOM setup */
function cacheDom(){
  el.panels = document.getElementById('panels');
  el.flash = document.getElementById('flash');
  el.chipL = document.getElementById('chipL');
  el.chipR = document.getElementById('chipR');
  el.ball = document.getElementById('ball');
  el.vs = document.getElementById('vsLabel');
  el.scoreL = document.getElementById('scoreL');
  el.scoreR = document.getElementById('scoreR');
  el.nameL = document.getElementById('nameL');
  el.nameR = document.getElementById('nameR');
  el.clock = document.getElementById('clock');
  el.btnUndo = document.getElementById('btnUndo');
  el.btnNew = document.getElementById('btnNew');
  el.btnSettings = document.getElementById('btnSettings');
  el.turf = document.getElementById('turf');
}

function buildTurf(){
  var h = '', i;
  for (i = 0; i < 20; i++){
    h += '<rect x="' + (40 + i * 43) + '" y="122" width="43" height="557"' +
         (i % 2 ? ' class="alt"' : '') + '/>';
  }
  el.turf.innerHTML = h;
}

function applyTexts(){
  document.documentElement.lang = LANG;
  el.btnSettings.title = t('settings');
  el.btnUndo.textContent = '\u21B6 ' + t('undo');
  el.btnNew.textContent = t('newGame');
  el.nameL.textContent = t('leftTeam');
  el.nameR.textContent = t('rightTeam');
  el.vs.textContent = t('vs');
}

function settingsApply(){}

/* ================================================================ save */
function save(){
  try{
    if (!window.sankore || !window.sankore.setPreference) return;
    var g = state.game, gp = null, k;
    if (g){
      gp = {};
      for (k in g) if (k !== 'undo') gp[k] = g[k];
    }
    window.sankore.setPreference(PREF, JSON.stringify({
      className: state.className, children: state.children,
      stations: state.stations, mid: state.mid,
      settings: state.settings, game: gp
    }));
  }catch(e){}
}

function applyLoaded(json){
  if (!json) return;
  var o;
  try { o = JSON.parse(json); } catch(e){ return; }
  if (!o) return;
  state.className = String(o.className || '');
  if (o.stations && typeof o.stations === 'object') state.stations = o.stations;
  if (o.mid && typeof o.mid === 'object') state.mid = o.mid;
  if (Array.isArray(o.children)){
    state.children = o.children.map(function(k){
      return {
        id: k.id || uid(),
        name: String(k.name || ''),
        gender: (k.gender === 'w' || k.gender === 'm') ? k.gender : '',
        level: (k.level === 'A' || k.level === 'C') ? k.level : 'B',
        present: k.present !== false
      };
    });
  }
  if (o.settings && typeof o.settings === 'object'){
    var s = o.settings;
    state.settings = {
      mode: (s.mode === 'time') ? 'time' : 'goals',
      goals: Math.max(1, Math.min(99, parseInt(s.goals, 10) || 1)),
      minutes: Math.max(1, Math.min(120, parseInt(s.minutes, 10) || 10)),
      sound: s.sound === true,
      advanced: s.advanced === true
    };
  }
  if (o.game && typeof o.game === 'object' && Array.isArray(o.game.left)){
    o.game.undo = [];
    state.game = o.game;
  }
}

function load(done){
  try{
    if (window.sankore && window.sankore.preference){
      window.sankore.preference(PREF, '', function(v){ applyLoaded(v); done(); });
      return;
    }
    if (window.sankore && window.sankore.async && window.sankore.async.preference){
      window.sankore.async.preference(PREF, '').then(function(v){ applyLoaded(v); done(); });
      return;
    }
  }catch(e){}
  done();
}

/* ================================================================ sound */
var actx = null;
function audio(){
  if (!actx){
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ actx = null; }
  }
  if (actx && actx.state === 'suspended'){ try { actx.resume(); } catch(e){} }
  return actx;
}

function beep(freq, freq2, dur, vol, type){
  if (!state.settings.sound) return;
  var c = audio();
  if (!c) return;
  try{
    var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (freq2 && freq2 !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }catch(e){}
}

/* referee whistle: two slightly different high tones beating against each
   other, their harmonics, a breath of noise and the rattle of the pea */
function whistleBuffer(ctx, dur){
  var sr = ctx.sampleRate;
  var n = Math.max(1, Math.floor(sr * dur));
  var buf = ctx.createBuffer(1, n, sr);
  var d = buf.getChannelData(0);
  var ph1 = 0, ph2 = 0, lp = 0;
  var f1 = 3480, f2 = 3660;
  for (var i = 0; i < n; i++){
    var t = i / sr;
    var rise = 1 + 0.045 * Math.exp(-t * 38);                 /* pitch settles */
    var jit  = 1 + 0.012 * Math.sin(2 * Math.PI * 47 * t);    /* the pea shakes */
    ph1 += 2 * Math.PI * f1 * rise * jit / sr;
    ph2 += 2 * Math.PI * f2 * rise / sr;
    var tone = Math.sin(ph1) + 0.62 * Math.sin(ph2)
             + 0.34 * Math.sin(2 * ph1) + 0.17 * Math.sin(3 * ph1)
             + 0.11 * Math.sin(4 * ph1);
    var noise = Math.random() * 2 - 1;
    lp += 0.60 * (noise - lp);
    var air = noise - lp;
    var pea = 0.55 + 0.45 * Math.sin(2 * Math.PI * 47 * t);
    var env = Math.min(1, t / 0.008) * Math.min(1, (dur - t) / 0.045);
    d[i] = (tone * 0.16 + air * 0.22) * pea * env;
  }
  return buf;
}

function whistle(blasts){
  if (!state.settings.sound) return;
  var c = audio();
  if (!c) return;
  try{
    var t = c.currentTime + 0.02;
    blasts.forEach(function(ms){
      var dur = ms / 1000;
      var src = c.createBufferSource();
      src.buffer = whistleBuffer(c, dur);
      var g = c.createGain();
      g.gain.value = 1.5;
      src.connect(g); g.connect(c.destination);
      src.start(t);
      t += dur + 0.10;
    });
  }catch(e){}
}

function soundKick(){ beep(190, 70, 0.16, 0.32, 'sine'); }
function soundGoal(){
  var notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach(function(f, i){
    setTimeout(function(){ beep(f, f, 0.34, 0.22, 'triangle'); }, i * 105);
  });
}

/* ================================================================ ball */
function applyBall(){
  el.ball.setAttribute('transform', 'translate(' + ballX.toFixed(1) + ',' + ballY.toFixed(1) + ')');
}

function moveBall(to, animate, done){
  if (ballTimer){ clearInterval(ballTimer); ballTimer = null; }
  if (!animate){
    ballX = to.x; ballY = to.y; applyBall();
    if (done) done();
    return;
  }
  var fromX = ballX, fromY = ballY, t0 = Date.now(), dur = 620;
  ballTimer = setInterval(function(){
    var p = Math.min(1, (Date.now() - t0) / dur);
    var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    ballX = fromX + (to.x - fromX) * e;
    ballY = fromY + (to.y - fromY) * e - Math.sin(p * Math.PI) * 16;
    applyBall();
    if (p >= 1){
      clearInterval(ballTimer); ballTimer = null;
      ballX = to.x; ballY = to.y; applyBall();
      if (done) done();
    }
  }, 16);
}

/* ========================================================== dropdowns */
var GENDERS = ['', 'w', 'm'];
var LEVELS = ['A', 'B', 'C'];
var MODES = ['goals', 'time'];

function ddOptions(id){
  if (id === 'mode'){
    return MODES.map(function(m){ return [m, t('mode_' + m)]; });
  }
  if (id.charAt(0) === 'g') return GENDERS.map(function(g){ return [g, g === '' ? '\u2014' : t('g_' + g)]; });
  return LEVELS.map(function(l){ return [l, l]; });
}

function ddValue(id){
  if (id === 'mode') return state.settings.mode;
  var kid = findKid(id.slice(2));
  if (!kid) return '';
  return id.charAt(0) === 'g' ? kid.gender : kid.level;
}

function ddLabel(value){
  if (value === '') return '';
  if (value === 'm' || value === 'w') return t('g_' + value);
  if (value === 'goals' || value === 'time') return t('mode_' + value);
  return value;
}

function ddHtml(id){
  return '<span class="bf-dd" data-dd="' + esc(id) + '">' +
    '<button type="button" class="bf-ddb" data-ddown="1">' +
    '<span class="bf-ddlbl">' + esc(ddLabel(ddValue(id))) + '</span>' +
    '<span class="bf-ddarrow">\u25be</span></button></span>';
}

function ddApply(id, value){
  if (id === 'mode'){
    state.settings.mode = value;
    syncModeFields();
  } else {
    var kid = findKid(id.slice(2));
    if (!kid) return;
    if (id.charAt(0) === 'g') kid.gender = value; else kid.level = value;
  }
  save();
}

function ddNode(id){
  return el.panels.querySelector('.bf-dd[data-dd="' + id + '"]');
}

function ddUpdate(id){
  var node = ddNode(id);
  if (!node) return;
  var lbl = node.querySelector('.bf-ddlbl');
  if (lbl) lbl.textContent = ddLabel(ddValue(id));
}

/* the open list lives in its own layer outside the panel, so that the
   scrolling class list cannot clip it */
function ddOpenMenu(id, btn){
  var menu = document.getElementById('ddMenu');
  if (!menu || !btn) return;
  var opts = ddOptions(id), cur = ddValue(id), h = '';
  opts.forEach(function(o){
    h += '<button type="button" class="bf-ddi' + (o[0] === cur ? ' on' : '') +
      '" data-ddv="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
  });
  menu.innerHTML = h;
  menu.setAttribute('data-dd', id);
  menu.style.display = 'flex';
  var r = btn.getBoundingClientRect();
  menu.style.width = Math.round(r.width) + 'px';
  menu.style.left = Math.round(r.left) + 'px';
  var below = window.innerHeight - r.bottom;
  if (below < 130 && r.top > below){
    menu.style.top = '';
    menu.style.bottom = Math.round(window.innerHeight - r.top + 2) + 'px';
  } else {
    menu.style.bottom = '';
    menu.style.top = Math.round(r.bottom + 2) + 'px';
  }
  openDd = id;
}

function ddClose(){
  var menu = document.getElementById('ddMenu');
  if (menu){ menu.style.display = 'none'; menu.innerHTML = ''; menu.removeAttribute('data-dd'); }
  openDd = null;
}

/* ============================================================== panels */
function closePanels(){
  ddClose();
  el.panels.hidden = true;
  el.panels.innerHTML = '';
}

function flash(text){
  el.flash.textContent = text;
  el.flash.hidden = false;
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(function(){ el.flash.hidden = true; }, 1400);
}

/* ------------------------------------------------------------------ help */
function openHelp(){
  closePanels();
  el.panels.hidden = false;
  var lang = I18N[LANG] || I18N.en;
  el.panels.innerHTML =
    '<div class="panel">' +
      '<div class="phead"><h2>' + esc(t('helpTitle')) + '</h2>' +
        '<span class="pheadbtns">' +
          '<button class="xbtn" type="button" id="btnHelpX">\u2715</button>' +
        '</span></div>' +
      '<div class="helptext">' + ((lang && lang.help) || I18N.en.help) + '</div>' +
      '<div class="pactions">' +
        '<button class="btn primary" type="button" id="btnHelpClose">' + esc(t('close')) + '</button>' +
      '</div>' +
    '</div>';
  document.getElementById('btnHelpX').addEventListener('click', openSetup);
  document.getElementById('btnHelpClose').addEventListener('click', openSetup);
}

/* ------------------------------------------------------------ settings */
function openSetup(){
  closePanels();
  el.panels.hidden = false;
  el.panels.innerHTML =
    '<div class="panel">' +
      '<div class="phead"><h2>' + esc(t('settings')) + '</h2>' +
        '<span class="pheadbtns">' +
          '<button class="xbtn" type="button" id="btnHelp" title="' + esc(t('helpTitle')) + '">?</button>' +
          '<button class="xbtn" type="button" id="btnSetupX">\u2715</button>' +
        '</span></div>' +
      '<h3>' + esc(t('classTitle')) + '</h3>' +
      '<input class="cnameinput" id="inpClassName" type="text" value="' + esc(state.className) + '" placeholder="' + esc(t('className')) + '">' +
      '<div class="kidlist" id="kidRows"></div>' +
      '<div class="hint" id="kidHint" hidden></div>' +
      '<div><button class="btn" type="button" id="btnAddKid">+ ' + esc(t('addChild')) + '</button></div>' +
      '<h3>' + esc(t('mode')) + '</h3>' +
      '<div class="opts">' +
        '<label>' + ddHtml('mode') + '</label>' +
        '<label id="lblGoals">' + esc(t('goals')) + stepperHtml('goals', state.settings.goals, 1, 99) + '</label>' +
        '<label id="lblMinutes">' + esc(t('minutes')) + stepperHtml('minutes', state.settings.minutes, 1, 120) + '</label>' +
      '</div>' +
      '<label class="chk"><input type="checkbox" id="chkSound"' + (state.settings.sound ? ' checked' : '') + '>' + esc(t('sound')) + '</label>' +
      '<button type="button" class="advbtn" id="btnAdv">\u25b8 ' + esc(t('advanced')) + '</button>' +
      '<div class="advbox" id="advBox" hidden>' +
        '<label class="chk"><input type="checkbox" id="chkAdv"' + (state.settings.advanced ? ' checked' : '') + '>' + esc(t('advEdit')) + '</label>' +
      '</div>' +
      '<div class="pactions">' +
        '<button class="btn primary" type="button" id="btnStart">' + esc(t('start')) + '</button>' +
        '<button class="btn" type="button" id="btnSetupClose">' + esc(t('close')) + '</button>' +
      '</div>' +
    '</div>';

  bindSetup();
  renderKidRows();
  syncModeFields();
}

function stepperHtml(key, value, min, max){
  return '<span class="bf-stp" data-stp="' + key + '" data-min="' + min + '" data-max="' + max + '">' +
    '<button type="button" class="bf-stpb" data-stpdir="-1">\u2212</button>' +
    '<input class="bf-stpv" type="text" inputmode="numeric" value="' + value + '">' +
    '<button type="button" class="bf-stpb" data-stpdir="1">+</button>' +
  '</span>';
}

function setNumber(key, value){
  var min = key === 'goals' ? 1 : 1;
  var max = key === 'goals' ? 99 : 120;
  value = Math.max(min, Math.min(max, value));
  if (key === 'goals') state.settings.goals = value; else state.settings.minutes = value;
  return value;
}

function syncModeFields(){
  var lg = document.getElementById('lblGoals');
  var lm = document.getElementById('lblMinutes');
  if (!lg || !lm) return;
  lg.hidden = state.settings.mode !== 'goals';
  lm.hidden = state.settings.mode !== 'time';
}

function bindSetup(){
  var root = el.panels;
  var rows = document.getElementById('kidRows');

  document.getElementById('btnHelp').addEventListener('click', openHelp);
  document.getElementById('btnSetupX').addEventListener('click', closePanels);
  document.getElementById('btnSetupClose').addEventListener('click', closePanels);

  document.getElementById('btnAddKid').addEventListener('click', function(){
    state.children.push({ id: uid(), name: '', gender: '', level: 'B', present: true });
    renderKidRows();
    save();
    var list = document.getElementById('kidRows');
    var last = list.lastElementChild;
    if (last){
      var inp = last.querySelector('.kname');
      if (inp) inp.focus();
    }
  });

  document.getElementById('chkSound').addEventListener('change', function(e){
    state.settings.sound = e.target.checked; save();
  });
  document.getElementById('chkAdv').addEventListener('change', function(e){
    state.settings.advanced = e.target.checked;
    save();
    renderKidRows();
  });
  document.getElementById('inpClassName').addEventListener('input', function(e){
    state.className = e.target.value;
    save();
  });
  document.getElementById('btnStart').addEventListener('click', startGame);

  rows.addEventListener('input', function(e){
    var row = e.target.closest('.kidrow');
    if (!row) return;
    var kid = findKid(row.getAttribute('data-id'));
    if (!kid) return;
    if (e.target.classList.contains('kname')){
      kid.name = e.target.value;
      e.target.className = 'kname' + (nameIsTaken(kid.name, kid.id) ? ' dup' : '');
      save();
    }
  });
  rows.addEventListener('change', function(e){
    var row = e.target.closest('.kidrow');
    if (!row) return;
    var kid = findKid(row.getAttribute('data-id'));
    if (!kid) return;
    if (e.target.classList.contains('kname')){
      var v = e.target.value.trim();
      if (nameIsTaken(v, kid.id)){
        v = accepted[kid.id] || '';
        showHint(t('nameTaken'));
      } else {
        accepted[kid.id] = v;
      }
      kid.name = v;
      e.target.value = v;
      e.target.className = 'kname';
      save();
    }
    if (e.target.classList.contains('kpreschk')){ kid.present = e.target.checked; save(); }
  });
  rows.addEventListener('click', function(e){
    var row = e.target.closest('.kidrow');
    if (!row) return;
    if (e.target.classList.contains('kdel')){
      state.children = state.children.filter(function(k){ return k.id !== row.getAttribute('data-id'); });
      ddClose();
      renderKidRows();
      save();
    }
  });

}

function bindPanelEvents(){
  var root = el.panels;
  root.addEventListener('change', function(e){
    if (!e.target.classList.contains('bf-stpv')) return;
    var box = e.target.closest('.bf-stp');
    if (!box) return;
    var key = box.getAttribute('data-stp');
    e.target.value = setNumber(key, parseInt(e.target.value, 10) || 1);
    save();
  });
  root.addEventListener('keydown', function(e){
    if (e.key === 'Enter' && e.target.classList.contains('bf-stpv')) e.preventDefault();
  });
  root.addEventListener('click', function(e){
    if (e.target.closest('#btnAdv')){
      var bx = document.getElementById('advBox');
      var bt = document.getElementById('btnAdv');
      if (bx && bt){
        bx.hidden = !bx.hidden;
        bt.textContent = (bx.hidden ? '\u25b8 ' : '\u25be ') + t('advanced');
      }
      return;
    }
    var stpb = e.target.closest('[data-stpdir]');
    if (stpb){
      var sbox = stpb.closest('.bf-stp');
      var key = sbox.getAttribute('data-stp');
      var cur = key === 'goals' ? state.settings.goals : state.settings.minutes;
      cur = cur + parseInt(stpb.getAttribute('data-stpdir'), 10);
      sbox.querySelector('.bf-stpv').value = setNumber(key, cur);
      save();
      return;
    }
    var dd = e.target.closest('.bf-dd');
    if (!dd) return;
    var id = dd.getAttribute('data-dd');
    if (e.target.closest('[data-ddown]')){
      if (openDd === id) ddClose();
      else ddOpenMenu(id, e.target.closest('[data-ddown]'));
      return;
    }
  });

  document.addEventListener('click', function(e){
    var menu = document.getElementById('ddMenu');
    if (!menu || menu.style.display === 'none') return;
    var t = e.target;
    if (t && t.closest && menu.contains(t)){
      var pick = t.closest('[data-ddv]');
      if (pick){
        var did = menu.getAttribute('data-dd');
        ddApply(did, pick.getAttribute('data-ddv'));
        ddClose();
        ddUpdate(did);
      }
      return;
    }
    if (t && t.closest && t.closest('.bf-dd')) return;
    ddClose();
  });

  document.addEventListener('scroll', function(e){
    if (e.target && e.target.id === 'ddMenu') return;
    ddClose();
  }, true);
}

function renderKidRows(){
  var box = document.getElementById('kidRows');
  if (!box) return;
  var h = '';
  var adv = !!state.settings.advanced;
  state.children.forEach(function(k){
    h += '<div class="kidrow' + (adv ? '' : ' noadv') + '" data-id="' + esc(k.id) + '">' +
      '<input class="kname" type="text" value="' + esc(k.name) + '" placeholder="' + esc(t('name')) + '">' +
      (adv ? ddHtml('g:' + k.id) : '') +
      (adv ? ddHtml('l:' + k.id) : '') +
      '<label class="kpres"><input type="checkbox" class="kpreschk"' + (k.present ? ' checked' : '') + '>' + esc(t('present')) + '</label>' +
      '<button class="kdel" type="button" title="' + esc(t('remove')) + '">\u2715</button>' +
    '</div>';
  });
  box.innerHTML = h;
  state.children.forEach(function(k){ if (accepted[k.id] === undefined) accepted[k.id] = k.name; });
}

/* --------------------------------------------------------------- lineup */
function showLineup(){
  closePanels();
  var g = state.game;
  if (!g) return;
  el.panels.hidden = false;
  el.panels.innerHTML =
    '<div class="panel">' +
      '<div class="phead"><h2>' + esc(t('lineup')) + '</h2>' +
        '<button class="xbtn" type="button" id="btnLineupX">\u2715</button></div>' +
      (state.className.trim() ? '<div class="classtag">' + esc(state.className.trim()) + '</div>' : '') +
      '<div class="teams">' + teamColumn(g, 'left') + teamColumn(g, 'right') + '</div>' +
      '<div class="pactions">' +
        '<button class="btn primary" type="button" id="btnKickoff">' + esc(t('kickoff')) + '</button>' +
      '</div>' +
    '</div>';
  document.getElementById('btnLineupX').addEventListener('click', closePanels);
  document.getElementById('btnKickoff').addEventListener('click', kickoff);
}

function teamColumn(g, side){
  var ids = g[side] || [];
  var head = side === 'left' ? t('leftTeam') : t('rightTeam');
  var sub = side === 'left' ? t('defendsLeft') : t('defendsRight');
  var h = '<div class="teamcol ' + side + '">' +
    '<div class="tcolhead">' + esc(head) + '</div>' +
    '<div class="tsub">' + esc(sub) + '</div>' +
    '<ul class="roster">';
  ids.forEach(function(id){
    var k = g.kids[id] || { name: '', level: '' };
    h += '<li><span class="rname">' + esc(k.name || t('noName')) + '</span></li>';
  });
  h += '</ul></div>';
  return h;
}

/* ------------------------------------------------------------------ end */
function showEnd(){
  closePanels();
  var g = state.game;
  if (!g) return;
  var ln = t('leftTeam'), rn = t('rightTeam');
  var winner = null;
  if (g.scoreL > g.scoreR) winner = 'left';
  else if (g.scoreR > g.scoreL) winner = 'right';

  el.panels.hidden = false;
  el.panels.innerHTML =
    '<div class="panel">' +
      '<div class="phead"><h2>' + esc(t('final')) + '</h2>' +
        '<button class="xbtn" type="button" id="btnEndX">\u2715</button></div>' +
      '<div class="bigscore">' +
        '<span class="nametag l">' + esc(ln) + '</span>' +
        '<span>' + g.scoreL + '</span><span>:</span><span>' + g.scoreR + '</span>' +
        '<span class="nametag r">' + esc(rn) + '</span>' +
      '</div>' +
      '<div class="winner">' + esc(winner ? t('win', { team: winner === 'left' ? ln : rn }) : t('draw')) + '</div>' +
      '<div class="pactions">' +
        '<button class="btn primary" type="button" id="btnAgain">' + esc(t('newGame')) + '</button>' +
        '<button class="btn" type="button" id="btnEditClass">' + esc(t('editClass')) + '</button>' +
      '</div>' +
    '</div>';
  document.getElementById('btnEndX').addEventListener('click', closePanels);
  document.getElementById('btnAgain').addEventListener('click', startGame);
  document.getElementById('btnEditClass').addEventListener('click', openSetup);
}

/* ============================================================ game flow */
function findKid(id){
  for (var i = 0; i < state.children.length; i++) if (state.children[i].id === id) return state.children[i];
  return null;
}

function normName(n){ return String(n || '').trim().toLowerCase(); }

function nameIsTaken(name, exceptId){
  var n = normName(name);
  if (!n) return false;
  for (var i = 0; i < state.children.length; i++){
    var k = state.children[i];
    if (k.id !== exceptId && normName(k.name) === n) return true;
  }
  return false;
}

function showHint(text){
  var h = document.getElementById('kidHint');
  if (!h) return;
  h.textContent = text;
  h.hidden = false;
  if (hintTimer) clearTimeout(hintTimer);
  hintTimer = setTimeout(function(){ h.hidden = true; }, 4000);
}

function startGame(){
  var kids = state.children.filter(function(k){ return k.present && k.name.trim() !== ''; });
  if (kids.length < 2){
    if (!document.getElementById('kidHint')) openSetup();
    showHint(t('needTwo'));
    return;
  }
  for (var i = 0; i < kids.length; i++){
    for (var j = i + 1; j < kids.length; j++){
      if (normName(kids[i].name) === normName(kids[j].name)){
        var dupName = kids[i].name.trim();
        openSetup();
        showHint(t('nameTaken') + ' (' + dupName + ')');
        return;
      }
    }
  }

  state.stations = makeStations();
  state.mid = { x: 470, y: 400 };

  var teams = engine.buildTeams(kids, Math.random);
  var map = {};
  kids.forEach(function(k){ map[k.id] = { name: k.name, level: k.level, gender: k.gender }; });

  var g = {
    left: teams.left,
    right: teams.right,
    kids: map,
    scoreL: 0,
    scoreR: 0,
    ball: 0,
    faced: {},
    round: null,
    duelIndex: 0,
    roundNo: 1,
    phase: 'lineup',
    timerEnd: null,
    undo: []
  };
  g.round = engine.buildRound(g.left, g.right, g.kids, g.faced, Math.random);

  state.game = g;
  busy = false;
  stopTimer();
  closePanels();
  save();
  renderAll();
  showLineup();
}

function kickoff(){
  var g = state.game;
  if (!g) return;
  g.phase = 'play';
  whistle([620]);
  if (state.settings.mode === 'time'){
    g.timerEnd = Date.now() + state.settings.minutes * 60000;
    startTimer();
  } else {
    g.timerEnd = null;
  }
  closePanels();
  save();
  renderAll();
}

function currentDuel(){
  var g = state.game;
  if (!g || !g.round) return null;
  return g.round[g.duelIndex] || null;
}

function pushUndo(){
  var g = state.game;
  g.undo.push(JSON.stringify({
    ball: g.ball, scoreL: g.scoreL, scoreR: g.scoreR,
    round: g.round, duelIndex: g.duelIndex, roundNo: g.roundNo,
    faced: g.faced, phase: g.phase, stations: state.stations, mid: state.mid
  }));
  if (g.undo.length > 30) g.undo.shift();
}

function undo(){
  var g = state.game;
  if (!g || !g.undo.length) return;
  var snap = JSON.parse(g.undo.pop());
  g.ball = snap.ball;
  g.scoreL = snap.scoreL;
  g.scoreR = snap.scoreR;
  g.round = snap.round;
  g.duelIndex = snap.duelIndex;
  g.roundNo = snap.roundNo;
  g.faced = snap.faced;
  g.phase = snap.phase;
  if (snap.stations) state.stations = snap.stations;
  if (snap.mid) state.mid = snap.mid;
  busy = false;
  closePanels();
  moveBall(station(g.ball), true, null);
  renderAll();
  save();
}

function award(side){
  var g = state.game;
  if (!g || g.phase !== 'play' || busy) return;
  var d = currentDuel();
  if (!d) return;

  busy = true;
  pushUndo();

  var winner = side === 'left' ? d.l : d.r;
  var loser = side === 'left' ? d.r : d.l;
  engine.recordFacing(g.faced, winner, loser);
  soundKick();

  var nb = (g.ball + (side === 'left' ? 1 : -1));
  if (Math.abs(nb) >= 1 && Math.abs(nb) <= 3) refreshStation(nb);
  else if (nb === 0) freshMid();
  var goal = (nb >= 4 || nb <= -4);
  if (goal){
    if (nb >= 4) g.scoreL++; else g.scoreR++;
  }
  g.ball = goal ? 0 : nb;
  g.duelIndex++;

  moveBall(station(nb), true, function(){
    if (goal){
      soundGoal();
      flash(t('goal'));
      renderScore();
      setTimeout(function(){
        freshMid();
        moveBall(station(0), true, function(){ afterMove(true); });
      }, 900);
    } else {
      afterMove(false);
    }
  });
}

function afterMove(goal){
  var g = state.game;
  if (!g) return;
  busy = false;

  if (isOver(goal)){
    endGame();
    return;
  }
  if (g.duelIndex >= g.round.length){
    g.roundNo++;
    g.round = engine.buildRound(g.left, g.right, g.kids, g.faced, Math.random);
    g.duelIndex = 0;
  }
  save();
  renderAll();
}

function isOver(goal){
  var g = state.game;
  if (!g || !goal) return g && g.phase === 'end';
  if (state.settings.mode === 'goals') return Math.max(g.scoreL, g.scoreR) >= state.settings.goals;
  if (state.settings.mode === 'time') return isTimeUp();
  return false;
}

function isTimeUp(){
  var g = state.game;
  return !!(g && g.timerEnd != null && Date.now() >= g.timerEnd);
}

function endGame(){
  var g = state.game;
  if (!g || g.phase === 'end') return;
  g.phase = 'end';
  stopTimer();
  whistle([240, 240, 720]);
  save();
  renderAll();
  showEnd();
}

/* ================================================================ timer */
function fmtClock(ms){
  ms = Math.max(0, ms);
  var s = Math.round(ms / 1000);
  var m = Math.floor(s / 60);
  s = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function stopTimer(){
  if (tickTimer){ clearInterval(tickTimer); tickTimer = null; }
}

function startTimer(){
  stopTimer();
  tickTimer = setInterval(onTick, 250);
  onTick();
}

function onTick(){
  var g = state.game;
  if (!g){ stopTimer(); return; }
  if (g.timerEnd == null){ el.clock.textContent = ''; return; }
  var left = g.timerEnd - Date.now();
  el.clock.textContent = fmtClock(left);
  if (left <= 0 && g.phase === 'play' && !busy){
    flash(t('timeUp'));
    endGame();
  }
}

/* ============================================================== renders */
function renderScore(){
  var g = state.game;
  el.scoreL.textContent = g ? g.scoreL : 0;
  el.scoreR.textContent = g ? g.scoreR : 0;
}

function setChip(node, id){
  var g = state.game;
  var nameEl = node.querySelector('.cname');
  if (!id || !g || !g.kids[id]){
    node.classList.add('hidden');
    nameEl.textContent = '';
    return;
  }
  node.classList.remove('hidden');
  var k = g.kids[id];
  nameEl.textContent = k.name || t('noName');
  /* shrink long names so they stay inside the chip */
  var len = nameEl.textContent.length;
  nameEl.setAttribute('font-size', len > 13 ? 22 : (len > 10 ? 26 : 30));
}

function renderDuels(){
  var d = currentDuel();
  var g = state.game;
  if (!g || g.phase !== 'play' || !d){
    el.chipL.classList.add('hidden');
    el.chipR.classList.add('hidden');
    return;
  }
  setChip(el.chipL, d.l);
  setChip(el.chipR, d.r);
}

function renderAll(){
  var g = state.game;
  renderScore();
  settingsApply();

  el.btnUndo.disabled = !(g && g.undo && g.undo.length);
  el.btnNew.disabled = !g;

  if (!g){
    el.chipL.classList.add('hidden');
    el.chipR.classList.add('hidden');
    el.clock.textContent = '';
    ballX = 470; ballY = 400; applyBall();
    return;
  }

  if (g.timerEnd != null){
    el.clock.textContent = fmtClock(g.timerEnd - Date.now());
  } else {
    el.clock.textContent = '';
  }

  moveBall(station(g.ball), false, null);
  renderDuels();
}

/* =========================================================== interaction */
function bindStatic(){
  el.btnSettings.addEventListener('click', openSetup);
  el.btnUndo.addEventListener('click', undo);
  el.btnNew.addEventListener('click', function(){
    if (state.children.length === 0){ openSetup(); return; }
    startGame();
  });
  el.chipL.addEventListener('click', function(){ award('left'); });
  el.chipR.addEventListener('click', function(){ award('right'); });
}

/* ============================================================= bootstrap */
function start(){
  cacheDom();
  buildTurf();
  applyTexts();
  bindStatic();
  bindPanelEvents();
  load(function(){
    settingsApply();
    if (!state.stations) state.stations = makeStations();
    renderAll();
    if (!state.game){
      openSetup();
    } else if (state.game.phase === 'lineup'){
      showLineup();
    } else if (state.game.phase === 'end'){
      showEnd();
    } else if (state.game.phase === 'play'){
      if (state.game.timerEnd != null) startTimer();
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();

})();
