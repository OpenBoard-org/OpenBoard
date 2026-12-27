/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Puzzle widget for OpenBoard.
   Standalone port of the PictureReveal tile cover: a grid of tiles lies over
   the board content; a click reveals a tile, a click on the empty spot covers
   it again. The control bar sets the difficulty (tile size), the tile shape
   (puzzle pieces / squares) and offers cover, show all and auto play.
   Source: ported from the project's own etng2html converter (widget block
   `_picture_reveal`). */
(function(){
'use strict';

var I18N = {
  de: {pz_label:'Wähle den Schwierigkeitsgrad und die Form:',
       pz_pieces:'Puzzleteile', pz_squares:'Quadrate',
       pz_hide:'Verdecken', pz_all:'Alle zeigen',
       pz_play:'Klicke auf Spielen, um das Bild Schritt für Schritt aufzudecken',
       pz_bar:'Steuerleiste ein-/ausblenden'},
  en: {pz_label:'Choose the difficulty level and the shape:',
       pz_pieces:'Puzzle pieces', pz_squares:'Squares',
       pz_hide:'Cover', pz_all:'Show all',
       pz_play:'Click play to reveal the picture step by step',
       pz_bar:'Show / hide control bar'},
  fr: {pz_label:'Choisissez le niveau de difficulté et la forme :',
       pz_pieces:'Pièces de puzzle', pz_squares:'Carrés',
       pz_hide:'Cacher', pz_all:'Tout montrer',
       pz_play:'Cliquez sur lecture pour révéler l\u2019image pas à pas',
       pz_bar:'Afficher / masquer la barre'},
  es: {pz_label:'Elija la dificultad y la forma:',
       pz_pieces:'Piezas de puzzle', pz_squares:'Cuadrados',
       pz_hide:'Tapar', pz_all:'Mostrar todo',
       pz_play:'Pulse reproducir para descubrir la imagen paso a paso',
       pz_bar:'Mostrar / ocultar la barra'},
  it: {pz_label:'Scegli il livello di difficoltà e la forma:',
       pz_pieces:'Pezzi del puzzle', pz_squares:'Quadrati',
       pz_hide:'Copri', pz_all:'Mostra tutto',
       pz_play:'Clicca su riproduci per scoprire l\u2019immagine passo per passo',
       pz_bar:'Mostra / nascondi la barra'}
};

function sprache(){
  var l='';
  try{ l=(window.sankore && window.sankore.lang) || ''; }catch(e){}
  if(!l) l=navigator.language || 'en';
  l=String(l).toLowerCase().split(/[-_]/)[0];
  return I18N[l] ? l : 'en';
}
var uiSprache = sprache();
function t(k){ var d=I18N[uiSprache]||I18N.en; var w=d[k]; return (w===undefined)? k : w; }

function texte(){
  document.documentElement.lang=uiSprache;
  document.querySelectorAll('[data-i18n]').forEach(function(el){
    var w=(I18N[uiSprache]||I18N.en)[el.dataset.i18n]; if(w) el.textContent=w; });
  document.querySelectorAll('[data-i18n-title]').forEach(function(el){
    var w=(I18N[uiSprache]||I18N.en)[el.dataset.i18nTitle]; if(w) el.title=w; });
}

/* ---------------------------------------------------------------- geometry */
var PZS=[0,52,46,40];            // target tile size per level
var PZTAKT=3000;                 // auto reveal: 3 s per tile
var PZ_BAR=44.0;                 // bar strip height
var SEED=0x5a17c3;               // fixed seam seed (gives the puzzle its shape)
var PREF='puzzle.state';

function pzKante(r,c,waag){
  var v=(r*73856093 ^ c*19349663 ^ (waag?83492791:0) ^ SEED)>>>0;
  return ((v>>>7)&1)===1;
}
function pzPfad(x,y,tw,th,dirn){
  var K=[[[x,y],[1,0],tw,[0,-1]],[[x+tw,y],[0,1],th,[1,0]],
         [[x+tw,y+th],[-1,0],tw,[0,1]],[[x,y+th],[0,-1],th,[-1,0]]];
  var f=function(n){ return Number(n).toFixed(2); };
  var d='M'+f(x)+','+f(y);
  K.forEach(function(e,i){
    var p0=e[0],dv=e[1],ln=e[2],nm=e[3],dr=dirn[i];
    var pt=function(q,o){ return [p0[0]+dv[0]*q*ln+nm[0]*o, p0[1]+dv[1]*q*ln+nm[1]*o]; };
    if(!dr){ var q2=pt(1,0); d+='L'+f(q2[0])+','+f(q2[1]); return; }
    var s=0.34*dr*ln, a=pt(0.33,0), c1=pt(0.38,s), c2=pt(0.62,s),
        b=pt(0.67,0), e2=pt(1,0);
    d+='L'+f(a[0])+','+f(a[1])+'C'+f(c1[0])+','+f(c1[1])+' '+f(c2[0])+','+f(c2[1])
      +' '+f(b[0])+','+f(b[1])+'L'+f(e2[0])+','+f(e2[1]);
  });
  return d+'Z';
}

/* ------------------------------------------------------------------- state */
var g, svg, FG='#5a5ad8', LC='#9c9cf0';   // cover fill / outline (converter: playing colours)

function masse(){
  var w=g.clientWidth, h=g.clientHeight;
  var barh=(g.dataset.bar==='1') ? (h>=90?PZ_BAR:Math.max(16,h*0.25)) : 0;
  return {w:w, h:h, barh:barh, area:Math.max(1,h-barh)};
}

function speichern(){
  var weg=[];
  g.querySelectorAll('.pz-t[data-off="1"]').forEach(function(el){
    weg.push(el.dataset.r+':'+el.dataset.c);
  });
  var s=JSON.stringify({level:+g.dataset.level, shape:g.dataset.shape,
                        bar:g.dataset.bar, weg:weg});
  try{ if(window.sankore && window.sankore.setPreference)
         window.sankore.setPreference(PREF, s); }catch(e){}
}

function uebernehmen(json){
  if(!json) return;
  var o; try{ o=JSON.parse(json); }catch(e){ return; }
  if(o.level>=1 && o.level<=3) g.dataset.level=String(o.level);
  if(o.shape==='squares'||o.shape==='puzzle') g.dataset.shape=o.shape;
  if(o.bar==='0'||o.bar==='1') g.dataset.bar=o.bar;
  g._pzweg = (o.weg && o.weg.length) ? ';'+o.weg.join(';')+';' : '';
}

function laden(fertig){
  try{
    if(window.sankore && window.sankore.preference){
      window.sankore.preference(PREF, '', function(v){ uebernehmen(v); fertig(); });
      return;
    }
    if(window.sankore && window.sankore.async && window.sankore.async.preference){
      window.sankore.async.preference(PREF, '').then(function(v){ uebernehmen(v); fertig(); });
      return;
    }
  }catch(e){}
  fertig();
}

/* ------------------------------------------------------------------ drawing */
function setzen(kachel, off){
  if(off){
    kachel.dataset.off='1';
    kachel.setAttribute('fill','none'); kachel.setAttribute('stroke','none');
    kachel.setAttribute('pointer-events','all');
  } else {
    delete kachel.dataset.off;
    kachel.setAttribute('fill',FG);
    kachel.setAttribute('stroke',LC);
    kachel.removeAttribute('pointer-events');
  }
}

function bauen(){
  beschriften();
  var m=masse();
  var level=+g.dataset.level, quad=(g.dataset.shape==='squares');
  var s=PZS[level]||46;
  var spalten=Math.max(1,Math.round(m.w/s));
  var zeilen=Math.max(1,Math.round(m.area/s));
  g._pzspalten=spalten; g._pzzeilen=zeilen; g._pzarea=m.area; g._pzw=m.w;
  svg.setAttribute('viewBox','0 0 '+m.w+' '+m.area);
  svg.style.height=m.area+'px';
  var bar=g.querySelector('#pzbar');
  if(g.dataset.bar==='1'){ bar.style.display=''; bar.style.height=m.barh+'px'; }
  else { bar.style.display='none'; }
  var gear=g.querySelector('#pzgear');
  if(gear) gear.style.bottom=(m.barh+4)+'px';
  var tw=m.w/spalten, th=m.area/zeilen;
  var weg=(g._pzweg||'');
  svg.innerHTML='';
  for(var r=0;r<zeilen;r++) for(var c=0;c<spalten;c++){
    var dirn=[0,0,0,0];
    if(!quad){
      if(r>0)             dirn[0]=pzKante(r,c,true)?-1:1;
      if(r<zeilen-1)      dirn[2]=pzKante(r+1,c,true)?1:-1;
      if(c>0)             dirn[3]=pzKante(r,c,false)?-1:1;
      if(c<spalten-1)     dirn[1]=pzKante(r,c+1,false)?1:-1;
    }
    var p=document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('class','pz-t');
    p.dataset.r=r; p.dataset.c=c;
    p.setAttribute('d',pzPfad(c*tw,r*th,tw,th,dirn));
    p.setAttribute('stroke-width','1.4');
    setzen(p, weg.indexOf(';'+r+':'+c+';')>=0);
    svg.appendChild(p);
  }
}

function neuLevel(){
  g._pzweg='';                 // tile indices of the old grid are void
  bauen(); speichern();
}

function beschriften(){
  var lt=document.getElementById('pzlevelt');
  if(lt) lt.textContent='Level '+g.dataset.level;
  var st=document.getElementById('pzshapet');
  if(st) st.textContent=t(g.dataset.shape==='squares' ? 'pz_squares' : 'pz_pieces');
}
function zuklappen(){
  ['pzlevell','pzshapel'].forEach(function(id){
    var el=document.getElementById(id); if(el) el.hidden=true; });
}
function umschalten(id){
  ['pzlevell','pzshapel'].forEach(function(k){
    var el=document.getElementById(k); if(!el) return;
    el.hidden = (k===id) ? !el.hidden : true;
  });
}

/* ---------------------------------------------------------------- actions */
var timer=null;
function stop(){
  if(timer){ clearInterval(timer); timer=null;
    var b=document.getElementById('pzplay'); if(b) b.innerHTML='&#9654;'; }
}
function cmd(k){
  if(k==='play'){
    if(timer){ stop(); return; }
    var b=document.getElementById('pzplay'); if(b) b.innerHTML='&#10074;&#10074;';
    timer=setInterval(function(){
      var zu=[].slice.call(svg.querySelectorAll('.pz-t'))
               .filter(function(el){ return el.dataset.off!=='1'; });
      if(!zu.length){ stop(); return; }
      setzen(zu[Math.floor(Math.random()*zu.length)], true);
      speichern();
    }, PZTAKT);
  } else if(k==='hide'){ stop(); g._pzweg=''; bauen(); speichern(); }
  else if(k==='all'){ stop();
    g._pzweg='';
    svg.querySelectorAll('.pz-t').forEach(function(el){
      setzen(el,true); g._pzweg+=el.dataset.r+':'+el.dataset.c+';'; });
    speichern(); }
}

function treffer(evt){
  var m=svg.getScreenCTM(); if(!m) return null;
  var p=svg.createSVGPoint(); p.x=evt.clientX; p.y=evt.clientY;
  var q=p.matrixTransform(m.inverse());
  var sp=g._pzspalten, ze=g._pzzeilen;
  var c=Math.floor(q.x/(g._pzw/sp)), r=Math.floor(q.y/(g._pzarea/ze));
  if(!(r>=0 && c>=0 && r<ze && c<sp)) return null;
  return svg.querySelector('.pz-t[data-r="'+r+'"][data-c="'+c+'"]');
}

function start(){
  g=document.getElementById('pz');
  svg=document.getElementById('pzsvg');
  if(!g||!svg) return;
  texte();
  laden(function(){
    bauen();
    beschriften();
  });
  svg.addEventListener('click',function(evt){
    var el=treffer(evt); if(!el) return;
    var off=(el.dataset.off!=='1');
    setzen(el, off);
    var key=';'+el.dataset.r+':'+el.dataset.c+';';
    var w=(g._pzweg||'');
    if(off){ if(w.indexOf(key)<0) w+=key.slice(1); }
    else { w=w.split(key).join(';'); }
    g._pzweg=w;
    speichern();
  });
  document.getElementById('pzlevelb').addEventListener('click',function(e){
    e.stopPropagation(); umschalten('pzlevell');
  });
  document.getElementById('pzshapeb').addEventListener('click',function(e){
    e.stopPropagation(); umschalten('pzshapel');
  });
  document.getElementById('pzlevell').addEventListener('click',function(e){
    var b=e.target.closest('[data-level]'); if(!b) return;
    g.dataset.level=b.dataset.level; zuklappen(); neuLevel();
  });
  document.getElementById('pzshapel').addEventListener('click',function(e){
    var b=e.target.closest('[data-shape]'); if(!b) return;
    g.dataset.shape=b.dataset.shape; zuklappen(); bauen(); speichern();
  });
  document.addEventListener('click',function(){ zuklappen(); });
  document.getElementById('pzhide').addEventListener('click',function(){ cmd('hide'); });
  document.getElementById('pzall').addEventListener('click',function(){ cmd('all'); });
  document.getElementById('pzplay').addEventListener('click',function(){ cmd('play'); });
  document.getElementById('pzgear').addEventListener('click',function(){
    g.dataset.bar=(g.dataset.bar==='1')?'0':'1';
    bauen(); speichern();
  });
  window.addEventListener('resize',function(){ bauen(); });
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start);
else start();

})();
