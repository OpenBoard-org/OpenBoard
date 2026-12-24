/* X-ray widget for OpenBoard.
   Setup wizard (intro -> top layer -> further layers) and the device: a
   movable window (circle or rectangle) over the picture; the window shows the
   active x-ray layer. Switches below the ring change the layer, the gear at
   the ring returns to the setup. Images are dropped onto the widget;
   OpenBoard copies them into the widget's objects folder, so they travel
   with the document.
   Source: ported from the project's own etng2html converter (widget block
   `_xray`). */
(function(){
'use strict';

var I18N = {
  de: {xr_title0:'Röntgenbild einrichten',
       xr_txt0:'Das Röntgengerät zeigt in einem verschiebbaren Fenster, was unter der obersten Bildfläche liegt. Wähle zuerst das Bild, das man normal sieht, danach die Bilder, die im Fenster erscheinen.',
       xr_next:'Weiter',
       xr_title1:'Oberste Ebene wählen',
       xr_txt1:'Ziehe das Bild, das man normal sieht, mit der Maus auf dieses Feld.',
       xr_drop:'Bild hierher ziehen',
       xr_title2:'Weitere Ebenen wählen',
       xr_txt2:'Ziehe die Bilder für die Röntgen-Ebenen hierher. Mit „Start“ geht es los; das Zahnrad am Gerät holt dich hierher zurück.',
       xr_start:'Start', xr_shape:'Fensterform', xr_circle:'Kreis',
       xr_rect:'Rechteck', xr_remove:'Ebene entfernen',
       xr_gear:'Einstellungen', xr_base:'Oberste Ebene', xr_layer:'Ebene'},
  en: {xr_title0:'Set up the x-ray picture',
       xr_txt0:'The x-ray device shows, in a movable window, what lies under the top picture. First choose the picture that is normally visible, then the pictures that appear in the window.',
       xr_next:'Next',
       xr_title1:'Choose the top layer',
       xr_txt1:'Drag the picture that is normally visible onto this area.',
       xr_drop:'Drag picture here',
       xr_title2:'Choose further layers',
       xr_txt2:'Drag the pictures for the x-ray layers here. "Start" begins; the gear on the device brings you back here.',
       xr_start:'Start', xr_shape:'Window shape', xr_circle:'Circle',
       xr_rect:'Rectangle', xr_remove:'Remove layer',
       xr_gear:'Settings', xr_base:'Top layer', xr_layer:'Layer'},
  fr: {xr_title0:'Configurer l\u2019image radiographique',
       xr_txt0:'L\u2019appareil de radiographie montre, dans une fenêtre déplaçable, ce qui se trouve sous l\u2019image du dessus. Choisissez d\u2019abord l\u2019image normalement visible, puis celles qui apparaissent dans la fenêtre.',
       xr_next:'Suivant',
       xr_title1:'Choisir le calque du dessus',
       xr_txt1:'Déposez ici l\u2019image normalement visible.',
       xr_drop:'Déposer l\u2019image ici',
       xr_title2:'Choisir d\u2019autres calques',
       xr_txt2:'Déposez ici les images des calques de radiographie. « Démarrer » lance l\u2019appareil ; l\u2019engrenage sur l\u2019appareil vous ramène ici.',
       xr_start:'Démarrer', xr_shape:'Forme de la fenêtre', xr_circle:'Cercle',
       xr_rect:'Rectangle', xr_remove:'Supprimer le calque',
       xr_gear:'Réglages', xr_base:'Calque supérieur', xr_layer:'Calque'},
  es: {xr_title0:'Configurar la imagen de radiografía',
       xr_txt0:'El aparato de rayos X muestra, en una ventana desplazable, lo que hay debajo de la imagen superior. Elija primero la imagen que se ve normalmente y después las que aparecen en la ventana.',
       xr_next:'Siguiente',
       xr_title1:'Elegir la capa superior',
       xr_txt1:'Arrastre aquí la imagen que se ve normalmente.',
       xr_drop:'Arrastrar imagen aquí',
       xr_title2:'Elegir más capas',
       xr_txt2:'Arrastre aquí las imágenes de las capas de rayos X. Con «Iniciar» empieza; el engranaje del aparato le devuelve aquí.',
       xr_start:'Iniciar', xr_shape:'Forma de la ventana', xr_circle:'Círculo',
       xr_rect:'Rectángulo', xr_remove:'Quitar capa',
       xr_gear:'Ajustes', xr_base:'Capa superior', xr_layer:'Capa'}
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
var root, svg, wiz;
var state={screen:'wizard', step:0, layers:[], active:0, shape:'circle', wx:0.5, wy:0.5};

function speichern(){
  try{
    if(window.sankore && window.sankore.setPreference)
      window.sankore.setPreference(PREF, JSON.stringify(state));
  }catch(e){}
}

function svgEl(name, attrs, kids){
  var e=document.createElementNS('http://www.w3.org/2000/svg', name);
  for(var k in attrs) e.setAttribute(k, attrs[k]);
  (kids||[]).forEach(function(c){ e.appendChild(c); });
  return e;
}
function el(tag, cls, txt){
  var e=document.createElement(tag);
  if(cls) e.className=cls;
  if(txt!==undefined) e.textContent=txt;
  return e;
}

/* ------------------------------------------------------------- wizard */
function illustration(){
  // small picture: photo frame, ring, hidden layer below, switches
  var s='<svg viewBox="0 0 260 96" xmlns="http://www.w3.org/2000/svg">';
  s+='<rect x="4" y="14" width="120" height="68" rx="6" fill="#e9dfc8" stroke="#9aa7b3" stroke-width="2"/>';
  s+='<rect x="46" y="40" width="36" height="28" fill="#5a4632"/>';   /* what you see */
  s+='<circle cx="64" cy="48" r="26" fill="#101418" stroke="#1F7AC0" stroke-width="5"/>';
  s+='<ellipse cx="60" cy="48" rx="8" ry="11" fill="#d8e2ea"/>';     /* what x-ray shows */
  s+='<line x1="60" y1="37" x2="60" y2="59" stroke="#7a8b99" stroke-width="2"/>';
  s+='<circle cx="48" cy="82" r="4" fill="#1F7AC0"/><circle cx="60" cy="82" r="4" fill="#aebfcd"/>';
  s+='<path d="M136 48 h28" stroke="#9fb6c9" stroke-width="4" stroke-linecap="round"/>';
  s+='<path d="M158 40 l10 8 -10 8" fill="none" stroke="#9fb6c9" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
  s+='<rect x="176" y="30" width="80" height="36" rx="5" fill="#2b4051" stroke="#6fa8d4" stroke-width="2"/>';
  s+='<text x="216" y="47" text-anchor="middle" font-family="Arial" font-size="11" fill="#e6eef5">'+t('xr_base')+'</text>';
  s+='<text x="216" y="60" text-anchor="middle" font-family="Arial" font-size="11" fill="#e6eef5">'+t('xr_layer')+' 1 …</text>';
  s+='</svg>';
  return s;
}

function bauWizard(){
  wiz.innerHTML='';
  var card=el('div','xw-card');
  if(state.step===0){
    card.appendChild(el('h1','xw-h',t('xr_title0')));
    var art=el('div','xw-art');
    art.innerHTML=illustration();
    card.appendChild(art);
    card.appendChild(el('p','xw-p',t('xr_txt0')));
    var foot=el('div','xw-foot');
    var w=el('button','xw-btn',t('xr_next'));
    w.addEventListener('click',function(){ state.step=1; bauWizard(); speichern(); });
    foot.appendChild(w); card.appendChild(foot);
  } else if(state.step===1){
    card.appendChild(el('h1','xw-h',t('xr_title1')));
    card.appendChild(el('p','xw-p',t('xr_txt1')));
    card.appendChild(dropFeld());
    card.appendChild(eBenenListe(false));
    var foot1=el('div','xw-foot');
    var w1=el('button','xw-btn',t('xr_next'));
    w1.disabled=(state.layers.length<1);
    w1.addEventListener('click',function(){ state.step=2; bauWizard(); speichern(); });
    foot1.appendChild(w1); card.appendChild(foot1);
  } else {
    card.appendChild(el('h1','xw-h',t('xr_title2')));
    card.appendChild(el('p','xw-p',t('xr_txt2')));
    card.appendChild(dropFeld());
    card.appendChild(eBenenListe(true));
    var foot2=el('div','xw-foot');
    var form=el('div','xw-form');
    form.appendChild(el('span',null,t('xr_shape')+':'));
    ['circle','rect'].forEach(function(sh){
      var b=el('button','xw-btn'+(state.shape===sh?'':' zweit'),t(sh==='circle'?'xr_circle':'xr_rect'));
      b.addEventListener('click',function(){ state.shape=sh; bauWizard(); speichern(); });
      form.appendChild(b);
    });
    foot2.appendChild(form);
    var st=el('button','xw-btn',t('xr_start'));
    st.disabled=(state.layers.length<2);
    st.addEventListener('click',function(){
      state.screen='run'; zeigen(); speichern();
    });
    foot2.appendChild(st);
    card.appendChild(foot2);
  }
  wiz.appendChild(card);
}

function dropFeld(){
  var d=el('div','xw-drop',t('xr_drop'));
  return d;
}

function eBenenListe(mitBasis){
  var liste=el('div','xw-list');
  state.layers.forEach(function(l,i){
    var c=el('span','xw-chip'+((i>0 && i-1===state.active)?' aktiv':''));
    if(l.src && l.src.indexOf('data:')!==0){
      var im=el('img'); im.src=l.src; im.alt=''; c.appendChild(im);
    }
    c.appendChild(el('span',null,l.name||((i===0)?t('xr_base'):(t('xr_layer')+' '+i))));
    var x=el('button',null,'\u2715'); x.title=t('xr_remove');
    x.addEventListener('click',function(ev){ ev.stopPropagation(); entfernen(i); });
    c.appendChild(x);
    if(i>0){
      c.style.cursor='pointer';
      c.addEventListener('click',function(){ state.active=i-1; bauWizard(); speichern(); });
    }
    liste.appendChild(c);
  });
  return liste;
}

/* ---------------------------------------------------------- device (run) */
function masse(){
  var w=root.clientWidth || 1, h=root.clientHeight || 1;
  var s=Math.min(w,h)*0.55;
  var cx=state.wx*w, cy=state.wy*h, half=s/2;
  if(cx<half) cx=half; if(cx>w-half) cx=w-half;
  if(cy<half) cy=half; if(cy>h-half) cy=h-half;
  return {w:w, h:h, s:s, cx:cx, cy:cy};
}

function zeichnen(){
  var m=masse();
  svg.setAttribute('viewBox','0 0 '+m.w+' '+m.h);
  while(svg.firstChild) svg.removeChild(svg.firstChild);

  var defs=svgEl('defs',{});
  var clip=svgEl('clipPath',{id:'xrclip', clipPathUnits:'userSpaceOnUse'});
  clip.appendChild(state.shape==='circle'
    ? svgEl('circle',{cx:m.cx.toFixed(2), cy:m.cy.toFixed(2), r:(m.s/2).toFixed(2)})
    : svgEl('rect',{x:(m.cx-m.s/2).toFixed(2), y:(m.cy-m.s/2).toFixed(2),
                    width:m.s.toFixed(2), height:m.s.toFixed(2)}));
  defs.appendChild(clip); svg.appendChild(defs);

  var basis=state.layers[0];
  if(basis) svg.appendChild(svgEl('image',{href:basis.src, x:0, y:0, width:m.w, height:m.h,
                                           preserveAspectRatio:'xMidYMid meet'}));
  var schicht=state.layers[1+state.active];
  if(schicht){
    var g=svgEl('g',{'clip-path':'url(#xrclip)'});
    g.appendChild(svgEl('image',{href:schicht.src, x:0, y:0, width:m.w, height:m.h,
                                 preserveAspectRatio:'xMidYMid meet'}));
    svg.appendChild(g);
  }

  var ring;
  if(state.shape==='circle')
    ring=svgEl('circle',{cx:m.cx.toFixed(2), cy:m.cy.toFixed(2),
                         r:(m.s/2+STROKE/2).toFixed(2), fill:'none',
                         stroke:RING, 'stroke-width':STROKE});
  else
    ring=svgEl('rect',{x:(m.cx-m.s/2-STROKE/2).toFixed(2), y:(m.cy-m.s/2-STROKE/2).toFixed(2),
                       width:(m.s+STROKE).toFixed(2), height:(m.s+STROKE).toFixed(2),
                       fill:'none', stroke:RING, 'stroke-width':STROKE});
  svg.appendChild(ring);

  /* switches below the ring (one per x-ray layer, like the original) */
  var ebenen=state.layers.length-1;
  if(ebenen>0){
    var yk=Math.min(m.h-DISC-2, m.cy+m.s/2+STROKE+10);
    var x0=m.cx-(ebenen-1)*DISCSTEP/2;
    var grp=svgEl('g',{});
    for(var k=0;k<ebenen;k++){
      var d=svgEl('circle',{cx:(x0+k*DISCSTEP).toFixed(2), cy:yk.toFixed(2), r:DISC,
                            fill:(k===state.active)?RING:'#aebfcd',
                            stroke:'#0f3d63', 'stroke-width':1.5});
      d.setAttribute('class','xr-disc'); d.setAttribute('data-k',k);
      grp.appendChild(d);
    }
    svg.appendChild(grp);
  }

  /* gear at the ring: back to the setup */
  var gx=m.cx+m.s*0.36, gy=m.cy+m.s*0.36, gr=13;
  var zahn=svgEl('g',{'class':'xr-gear'});
  zahn.appendChild(svgEl('circle',{cx:gx.toFixed(1), cy:gy.toFixed(1), r:gr,
                                  fill:'#26384a', stroke:'#dfeaf3', 'stroke-width':1.5}));
  var zx=svgEl('svg',{x:(gx-8).toFixed(1), y:(gy-8).toFixed(1), width:16, height:16,
                      viewBox:'0 0 24 24'});
  var zp=document.createElementNS('http://www.w3.org/2000/svg','path');
  zp.setAttribute('fill','#dfeaf3'); zp.setAttribute('fill-rule','evenodd');
  zp.setAttribute('d','M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z');
  zx.appendChild(zp); zahn.appendChild(zx);
  var zt=document.createElementNS('http://www.w3.org/2000/svg','title');
  zt.textContent=t('xr_gear'); zahn.appendChild(zt);
  svg.appendChild(zahn);
}

function zeigen(){
  var wz=(state.screen!=='run');
  wiz.hidden=!wz;
  svg.hidden=wz;
  if(wz) bauWizard(); else zeichnen();
}

/* --------------------------------------------------------------- actions */
function entfernen(i){
  state.layers.splice(i,1);
  var n=state.layers.length-1;
  if(state.active>=n) state.active=Math.max(0,n-1);
  zeigen(); speichern();
}

function hinzu(src, name){
  state.layers.push({src:src, name:name||''});
  if(state.layers.length===2) state.active=0;
  zeigen(); speichern();
}

/* --------------------------------------------------------------- drag */
var zug=null;

function mausRunter(ev){
  var z=ev.target;
  if(z && z.closest){
    var disc=z.closest('.xr-disc');
    if(disc){
      ev.stopPropagation();
      state.active=+disc.getAttribute('data-k');
      zeichnen(); speichern();
      return;
    }
    if(z.closest('.xr-gear')){
      ev.stopPropagation();
      state.screen='wizard'; state.step=2;
      zeigen(); speichern();
      return;
    }
  }
  var m=masse(), r=svg.getBoundingClientRect();
  var x=ev.clientX-r.left, y=ev.clientY-r.top;
  var s=m.s/2+STROKE;
  if(Math.abs(x-m.cx)>s || Math.abs(y-m.cy)>s) return;
  zug={dx:x-m.cx, dy:y-m.cy, rect:r};
  ev.preventDefault();
  ev.stopPropagation();
}

function mausBewegt(ev){
  if(!zug) return;
  var m=masse();
  var x=ev.clientX-zug.rect.left-zug.dx, y=ev.clientY-zug.rect.top-zug.dy;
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

/* ------------------------------------------------------------ bootstrap */
function uebernehmen(o){
  if(!o || typeof o!=='object') return;
  if(Array.isArray(o.layers))
    state.layers=o.layers.filter(function(l){ return l && l.src; })
                        .map(function(l){ return {src:l.src, name:l.name||''}; });
  if(o.shape==='rect'||o.shape==='circle') state.shape=o.shape;
  if(typeof o.wx==='number') state.wx=o.wx;
  if(typeof o.wy==='number') state.wy=o.wy;
  if(o.screen==='run'||o.screen==='wizard') state.screen=o.screen;
  if(typeof o.step==='number') state.step=Math.max(0, Math.min(2, o.step));
  var n=state.layers.length-1;
  state.active=(typeof o.active==='number') ? Math.max(0, Math.min(Math.max(0,n-1), o.active)) : 0;
  if(state.screen==='run' && state.layers.length<2){ state.screen='wizard'; state.step=2; }
}

function starten(){
  root=document.getElementById('xr');
  svg=document.getElementById('xrsvg');
  wiz=document.getElementById('xrwiz');
  document.documentElement.lang=uiSprache;
  try{
    if(window.sankore && window.sankore.enableDropOnWidget)
      window.sankore.enableDropOnWidget(true, true);
  }catch(e){}
  svg.addEventListener('mousedown', mausRunter);
  document.addEventListener('mousemove', mausBewegt);
  document.addEventListener('mouseup', mausLos);
  document.addEventListener('dragover', function(ev){ if(ev.preventDefault) ev.preventDefault(); });
  document.addEventListener('drop', dropVerarbeiten);
  window.addEventListener('resize', function(){ if(state.screen==='run') zeichnen(); });

  function lade(){
    try{
      if(window.sankore && window.sankore.preference){
        window.sankore.preference(PREF, '', function(v){
          try{ uebernehmen(JSON.parse(v||'{}')); }catch(e){}
          zeigen();
        });
        return;
      }
      if(window.sankore && window.sankore.async && window.sankore.async.preference){
        window.sankore.async.preference(PREF, '').then(function(v){
          try{ uebernehmen(JSON.parse(v||'{}')); }catch(e){}
          zeigen();
        });
        return;
      }
    }catch(e){}
    zeigen();
  }
  lade();
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', starten);
else starten();

})();
