/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Soccer – team building and duel pairing (pure logic, no DOM).
   Teams: talent areas spread evenly first, then genders (a child without a
          gender entry counts towards the smaller group).
   Duels: same talent area first, nearest area otherwise, A-C only when nothing
          else is left; surplus children of the larger team borrow a partner;
          opponents met earlier are avoided while possible. */
(function(global){
'use strict';

var LEVELS = ['A', 'B', 'C'];

function shuffle(arr, rnd){
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--){
    var j = Math.floor(rnd() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function levelDist(a, b){
  var ia = LEVELS.indexOf(a), ib = LEVELS.indexOf(b);
  if (ia < 0) ia = 1;
  if (ib < 0) ib = 1;
  return Math.abs(ia - ib);
}

function countBy(kids, key, value){
  var n = 0;
  for (var i = 0; i < kids.length; i++) if (kids[i][key] === value) n++;
  return n;
}

/* lower is better: area imbalance dominates, gender imbalance second */
function teamCost(a, b){
  var lev = 0, i;
  for (i = 0; i < LEVELS.length; i++){
    lev += Math.abs(countBy(a, 'level', LEVELS[i]) - countBy(b, 'level', LEVELS[i]));
  }
  var mA = countBy(a, 'gender', 'm'), wA = countBy(a, 'gender', 'w');
  var mB = countBy(b, 'gender', 'm'), wB = countBy(b, 'gender', 'w');
  var dA = a.length - mA - wA;      /* children without a gender entry */
  var dB = b.length - mB - wB;

  /* an odd child without entry counts towards the smaller gender group of its team */
  if (dA > dB){
    if (mA <= wA) mA += dA - dB; else wA += dA - dB;
  } else if (dB > dA){
    if (mB <= wB) mB += dB - dA; else wB += dB - dA;
  }
  var gen = Math.abs(mA - mB) + Math.abs(wA - wB);
  return lev * 1000 + gen * 100;
}

/* builds two teams from a list of children, returns arrays of ids */
function buildTeams(kids, rnd){
  var n = kids.length;
  if (n === 0) return { left: [], right: [] };
  var nL = Math.ceil(n / 2);
  var best = null;

  for (var restart = 0; restart < 40; restart++){
    var pool = shuffle(kids, rnd);
    var a = pool.slice(0, nL), b = pool.slice(nL);
    var cur = teamCost(a, b);

    for (var iter = 0; iter < 500 && cur > 0 && a.length && b.length; iter++){
      var i = Math.floor(rnd() * a.length);
      var j = Math.floor(rnd() * b.length);
      var t = a[i]; a[i] = b[j]; b[j] = t;
      var c = teamCost(a, b);
      if (c <= cur){ cur = c; }
      else { var u = a[i]; a[i] = b[j]; b[j] = u; }
    }

    if (!best || cur < best.cost) best = { cost: cur, a: a.slice(), b: b.slice() };
    if (best.cost === 0) break;
  }

  return {
    left: best.a.map(function(k){ return k.id; }),
    right: best.b.map(function(k){ return k.id; })
  };
}

function shares(a, b){
  return a.l === b.l || a.l === b.r || a.r === b.l || a.r === b.r;
}

/* minimum cost perfect matching of a square cost matrix (Hungarian method);
   returns row -> column */
function hungarian(cost, n){
  var INF = 1e15;
  var u = new Array(n + 1), v = new Array(n + 1);
  var p = new Array(n + 1), way = new Array(n + 1);
  var i, j;
  for (i = 0; i <= n; i++){ u[i] = 0; v[i] = 0; p[i] = 0; way[i] = 0; }
  for (i = 1; i <= n; i++){
    p[0] = i;
    var j0 = 0;
    var minv = new Array(n + 1), used = new Array(n + 1);
    for (j = 0; j <= n; j++){ minv[j] = INF; used[j] = false; }
    do {
      used[j0] = true;
      var i0 = p[j0], delta = INF, j1 = 0;
      for (j = 1; j <= n; j++){
        if (!used[j]){
          var cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
          if (cur < minv[j]){ minv[j] = cur; way[j] = j0; }
          if (minv[j] < delta){ delta = minv[j]; j1 = j; }
        }
      }
      for (j = 0; j <= n; j++){
        if (used[j]){ u[p[j]] += delta; v[j] -= delta; }
        else { minv[j] -= delta; }
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do {
      var jm = way[j0];
      p[j0] = p[jm];
      j0 = jm;
    } while (j0);
  }
  var assign = new Array(n);
  for (j = 1; j <= n; j++) assign[p[j] - 1] = j - 1;
  return assign;
}

/* builds the duels of one round.
   leftIds / rightIds: team members, byId: id -> {level}, faced: id -> {id: count} */
function buildRound(leftIds, rightIds, byId, faced, rnd){
  var bigIsLeft = leftIds.length >= rightIds.length;
  var big = (bigIsLeft ? leftIds : rightIds).slice();
  var small = (bigIsLeft ? rightIds : leftIds).slice();
  if (!big.length || !small.length){
    return big.map(function(id){
      return bigIsLeft ? { l: id, r: null } : { l: null, r: id };
    });
  }

  function levelOf(id){ return (byId[id] && byId[id].level) || 'B'; }
  function met(a, b){ return (faced[a] && faced[a][b]) || 0; }
  function duel(b, s){
    return bigIsLeft ? { l: b, r: s } : { l: s, r: b };
  }

  /* minimum cost assignment: neighbouring areas cheap, A-C very expensive,
     an opponent met before a little; surplus children get an empty column and
     borrow a partner afterwards */
  var n = big.length;
  var cost = [];
  for (var i = 0; i < n; i++){
    var row = [];
    for (var j = 0; j < n; j++){
      if (j < small.length){
        var d = levelDist(levelOf(big[i]), levelOf(small[j]));
        row.push((d === 2 ? 100000 : 0) + (d === 1 ? 1000 : 0) +
                 met(big[i], small[j]) * 20 + rnd() * 0.5);
      } else {
        row.push(0);
      }
    }
    cost.push(row);
  }

  var assign = hungarian(cost, n);
  var duels = [];
  var busySmall = {};   /* how often a small-team child plays in this round */
  var leftover = [];

  for (var i = 0; i < n; i++){
    var j = assign[i];
    if (j < small.length){
      duels.push(duel(big[i], small[j]));
      busySmall[small[j]] = (busySmall[small[j]] || 0) + 1;
    } else {
      leftover.push(big[i]);
    }
  }

  /* surplus children of the larger team borrow an already paired opponent */
  leftover.forEach(function(b){
    var best = null, bestScore = Infinity;
    small.forEach(function(s){
      var score = levelDist(levelOf(b), levelOf(s)) * 10000
                + (busySmall[s] || 0) * 100
                + met(b, s);
      if (score < bestScore || (score === bestScore && rnd() < 0.3)){
        bestScore = score; best = s;
      }
    });
    if (!best) return;
    duels.push(duel(b, best));
    busySmall[best] = (busySmall[best] || 0) + 1;
  });

  /* play order: shuffled, try to avoid the same child in consecutive duels */
  duels = shuffle(duels, rnd);
  for (var i = 1; i < duels.length; i++){
    if (!shares(duels[i - 1], duels[i])) continue;
    for (var j = i + 1; j < duels.length; j++){
      if (!shares(duels[i - 1], duels[j]) && !shares(duels[i], duels[j])){
        var tmp = duels[i]; duels[i] = duels[j]; duels[j] = tmp;
        break;
      }
    }
  }
  return duels;
}

function recordFacing(faced, a, b){
  if (!a || !b) return;
  if (!faced[a]) faced[a] = {};
  if (!faced[b]) faced[b] = {};
  faced[a][b] = (faced[a][b] || 0) + 1;
  faced[b][a] = (faced[b][a] || 0) + 1;
}

global.BFEngine = {
  shuffle: shuffle,
  levelDist: levelDist,
  teamCost: teamCost,
  buildTeams: buildTeams,
  buildRound: buildRound,
  recordFacing: recordFacing
};

})(window);
