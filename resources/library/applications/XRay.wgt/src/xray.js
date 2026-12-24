/* X-ray widget for OpenBoard.
   Layer pictures live in the widget (first image = the visible background,
   all further images = x-ray layers). A movable window (circle or rectangle)
   shows the active x-ray layer inside its opening; the ring outline is the
   device. Images are dropped onto the widget; OpenBoard copies them into
   the widget's objects folder, so they travel with the document.
   Source: ported from the project's own etng2html converter (widget block
   `_xray`). */
(function(){
'use strict';

var I18N = {
  de: {xr_hint:'Bilddateien auf das Widget ziehen – das erste Bild ist der Hintergrund, weitere Bilder sind Röntgen-Schichten',
       xr_shape:'Fensterform wechseln (Kreis / Rechteck)',
       xr_remove:'Schicht entfernen', xr_drop:'Bild ablegen'},
  en: {xr_hint:'Drop image files onto the widget – the first image is the background, further images are x-ray layers',
       xr_shape:'Switch window shape (circle / rectangle)',
       xr_remove:'Remove layer', xr_drop:'Drop image'},
  fr: {xr_hint:'Déposez des images sur le widget – la première image est le fond, les suivantes sont des calques de radiographie',
       xr_shape:'Changer la forme de la fenêtre (cercle / rectangle)',
       xr_remove:'Supprimer le calque', xr_drop:'Déposer l\u2019image'},
  es: {xr_hint:'Arrastre imágenes al widget – la primera imagen es el fondo, las siguientes son capas de radiografía',
       xr_shape:'Cambiar la forma de la ventana (círculo / rectángulo)',
       xr_remove:'Quitar capa', xr_drop:'Soltar imagen'}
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

var PREF='xray.state';
var RING='#1F7AC0', STROKE=11, DISC=8.5, DISCSTEP=23;
var root, svg, state={layers:[], active:0, shape:'circle', wx:0.5, wy:0.5};

function speichern(){
  try{
    if(window.sankore && window.sankore.setPreference)
      window.sankore.setPreference(PREF, JSON.stringify(state));
  }catch(e){}
}

/* ------------------------------------------------------------- geometry */
function masse(){
  var w=root.clientWidth || 1, h=root.clientHeight || 1;
  var s=Math.min(w,h)*0.55;
  var cx=state.wx*w, cy=state.wy*h;
  // keep the window inside the widget
  var half=s/2;
  if(cx<half) cx=half; if(cx>w-half) cx=w-half;
  if(cy<half) cy=half; if(cy>h-half) cy=h-half;
  return {w:w, h:h, s:s, cx:cx, cy:cy};
}

function svgEl(name, attrs){
  var e=document.createElementNS('http://www.w3.org/2000/svg', name);
  for(var k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

function zeichnen(){
  var m=masse();
  svg.setAttribute('viewBox','0 0 '+m.w+' '+m.h);
  while(svg.firstChild) svg.removeChild(svg.firstChild);

  var defs=svgEl('defs',{});
  var clip=svgEl('clipPath',{id:'xrclip', clipPathUnits:'userSpaceOnUse'});
  var form;
  if(state.shape==='circle')
    form=svgEl('circle',{cx:m.cx.toFixed(2), cy:m.cy.toFixed(2), r:(m.s/2).toFixed(2)});
  else
    form=svgEl('rect',{x:(m.cx-m.s/2).toFixed(2), y:(m.cy-m.s/2).toFixed(2),
                       width:m.s.toFixed(2), height:m.s.toFixed(2)});
  clip.appendChild(form); defs.appendChild(clip); svg.appendChild(defs);

  var basis=state.layers[0];
  if(basis)
    svg.appendChild(svgEl('image',{href:basis.src, x:0, y:0, width:m.w, height:m.h,
                                  preserveAspectRatio:'xMidYMid meet'}));
  var schicht=state.layers[1+state.active];
  if(schicht){
    var g=svgEl('g',{'clip-path':'url(#xrclip)'});
    g.appendChild(svgEl('image',{href:schicht.src, x:0, y:0, width:m.w, height:m.h,
                                 preserveAspectRatio:'xMidYMid meet'}));
    svg.appendChild(g);
  }

  var r;
  if(state.shape==='circle')
    r=svgEl('circle',{cx:m.cx.toFixed(2), cy:m.cy.toFixed(2),
                      r:(m.s/2+STROKE/2).toFixed(2), fill:'none',
                      stroke:RING, 'stroke-width':STROKE});
  else
    r=svgEl('rect',{x:(m.cx-m.s/2-STROKE/2).toFixed(2), y:(m.cy-m.s/2-STROKE/2).toFixed(2),
                    width:(m.s+STROKE).toFixed(2), height:(m.s+STROKE).toFixed(2),
                    fill:'none', stroke:RING, 'stroke-width':STROKE});
  r.setAttribute('class','xr-ring');
  svg.appendChild(r);

  var ebenen=state.layers.length-1;                 // x-ray layers
  if(ebenen>1){
    var yk=Math.min(m.h-DISC-2, m.cy+m.s/2+STROKE+7);
    var x0=m.cx-(ebenen-1)*DISCSTEP/2;
    for(var k=0;k<ebenen;k++){
      var d=svgEl('circle',{cx:(x0+k*DISCSTEP).toFixed(2), cy:yk.toFixed(2), r:DISC,
                            fill:(k===state.active)?RING:'#aebfcd'});
      d.setAttribute('class','xr-disc'); d.setAttribute('data-k',k);
      var ti=document.createElementNS('http://www.w3.org/2000/svg','title');
      ti.textContent=state.layers[k+1].name||('Layer '+(k+1));
      d.appendChild(ti);
      svg.appendChild(d);
    }
  }
  uiAktualisieren(m);
}

function uiAktualisieren(m){
  var hint=document.getElementById('xrhint');
  hint.textContent=t('xr_hint');
  hint.hidden = state.layers.length>0;
  var knopf=document.getElementById('xrshape');
  knopf.textContent = (state.shape==='circle') ? '\u25CB' : '\u25A1';
  knopf.title=t('xr_shape');
  var chips=document.getElementById('xrchips');
  chips.innerHTML='';
  state.layers.forEach(function(l,i){
    var c=document.createElement('span');
    c.className='xr-chip'+((i>0 && i-1===state.active)?' aktiv':'');
    var s=document.createElement('span');
    s.textContent=l.name||('Bild '+(i+1));
    c.appendChild(s);
    if(i>0){
      c.style.cursor='pointer';
      c.addEventListener('mousedown',function(ev){ ev.stopPropagation();
        state.active=i-1; zeichnen(); speichern(); });
    }
    var x=document.createElement('button');
    x.textContent='\u2715'; x.title=t('xr_remove');
    x.addEventListener('mousedown',function(ev){ ev.stopPropagation(); entfernen(i); });
    c.appendChild(x);
    chips.appendChild(c);
  });
}

function entfernen(i){
  state.layers.splice(i,1);
  var n=state.layers.length-1;
  if(state.active>=n) state.active=Math.max(0,n-1);
  zeichnen(); speichern();
}

function hinzu(src, name){
  state.layers.push({src:src, name:name||''});
  if(state.layers.length===2) state.active=0;
  zeichnen(); speichern();
}

/* --------------------------------------------------------------- drag */
var zug=null;
function maus(ev){ return {x:ev.clientX, y:ev.clientY}; }

function mausRunter(ev){
  var z=ev.target;
  if(z && z.getAttribute && z.getAttribute('class')==='xr-disc'){
    ev.stopPropagation();
    state.active=+z.getAttribute('data-k');
    zeichnen(); speichern();
    return;
  }
  var m=masse(), p=maus(ev), r=svg.getBoundingClientRect();
  var x=p.x-r.left, y=p.y-r.top;
  var s=m.s/2+STROKE;
  if(Math.abs(x-m.cx)>s || Math.abs(y-m.cy)>s) return;   // outside the window
  zug={dx:x-m.cx, dy:y-m.cy, rect:r};
  ev.preventDefault();
  ev.stopPropagation();
}

function mausBewegt(ev){
  if(!zug) return;
  var m=masse(), p=maus(ev);
  var x=p.x-zug.rect.left-zug.dx, y=p.y-zug.rect.top-zug.dy;
  var half=m.s/2;
  x=Math.max(half, Math.min(m.w-half, x));
  y=Math.max(half, Math.min(m.h-half, y));
  state.wx=x/m.w; state.wy=y/m.h;
  zeichnen();
}

function mausLos(){
  if(!zug) return;
  zug=null; speichern();
}

/* ---------------------------------------------------------------- drop */
function dateiName(p){ return String(p||'').split('/').pop() || 'Bild'; }

function dropVerarbeiten(ev){
  if(ev && ev.preventDefault) ev.preventDefault();
  var pfad=null;
  try{
    var d=window.sankore && window.sankore.dropData;
    if(d){ var m=/<path>([^<]+)<\/path>/.exec(d); if(m) pfad=m[1].trim(); }
  }catch(e){}
  if(pfad){
    var rel=pfad.indexOf('objects/')===0 ? pfad : ('objects/'+dateiName(pfad));
    hinzu(rel, dateiName(pfad));
    return;
  }
  var dt=ev && ev.dataTransfer;
  if(dt && dt.files && dt.files.length){
    [].slice.call(dt.files).forEach(function(f){
      var fr=new FileReader();
      fr.onload=function(){ hinzu(fr.result, f.name); };
      fr.readAsDataURL(f);
    });
  }
}

document.addEventListener('dragover', function(ev){
  if(ev && ev.preventDefault) ev.preventDefault();
});
document.addEventListener('drop', dropVerarbeiten);

/* ------------------------------------------------------------- bootstrap */
function starten(){
  root=document.getElementById('xr');
  svg=document.getElementById('xrsvg');
  document.documentElement.lang=uiSprache;
  try{
    if(window.sankore && window.sankore.enableDropOnWidget)
      window.sankore.enableDropOnWidget(true, true);
  }catch(e){}

  svg.addEventListener('mousedown', mausRunter);
  document.addEventListener('mousemove', mausBewegt);
  document.addEventListener('mouseup', mausLos);
  document.getElementById('xrshape').addEventListener('mousedown', function(ev){
    ev.stopPropagation();
    state.shape=(state.shape==='circle')?'rect':'circle';
    zeichnen(); speichern();
  });
  window.addEventListener('resize', function(){ zeichnen(); });

  function lade(){
    try{
      if(window.sankore && window.sankore.preference){
        window.sankore.preference(PREF, '', function(v){
          try{ var o=JSON.parse(v||'{}'); uebernehmen(o); }catch(e){}
          zeichnen();
        });
        return;
      }
      if(window.sankore && window.sankore.async && window.sankore.async.preference){
        window.sankore.async.preference(PREF, '').then(function(v){
          try{ var o=JSON.parse(v||'{}'); uebernehmen(o); }catch(e){}
          zeichnen();
        });
        return;
      }
    }catch(e){}
    zeichnen();
  }
  lade();
}

function uebernehmen(o){
  if(!o || typeof o!=='object') return;
  if(Array.isArray(o.layers))
    state.layers=o.layers.filter(function(l){ return l && l.src; })
                        .map(function(l){ return {src:l.src, name:l.name||''}; });
  if(o.shape==='rect'||o.shape==='circle') state.shape=o.shape;
  if(typeof o.wx==='number') state.wx=o.wx;
  if(typeof o.wy==='number') state.wy=o.wy;
  var n=state.layers.length-1;
  state.active=(typeof o.active==='number') ? Math.max(0, Math.min(Math.max(0,n-1), o.active)) : 0;
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', starten);
else starten();

})();
