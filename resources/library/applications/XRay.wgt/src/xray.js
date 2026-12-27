/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* X-ray widget for OpenBoard.
   Setup wizard (intro, top layer, one step per x-ray layer) with an editor
   for every picture (drag to move, scale, rotate), then the device: a
   movable window (circle or rectangle) over the picture; the window shows the
   active x-ray layer. Switches and gear sit on the ring and move with it.
   Images are dropped onto the widget; OpenBoard copies them into the widget's
   objects folder, so they travel with the document. */
(function(){
'use strict';

var I18N = {
  de: {xr_title0:'Röntgenbild einrichten',
       xr_txt0:'Das Röntgengerät zeigt in einem verschiebbaren Fenster, was unter der obersten Bildfläche liegt. Wähle zuerst das Bild, das man normal sieht, danach die Bilder, die im Fenster erscheinen.',
       xr_next:'Weiter', xr_back:'Zurück', xr_start:'Start',
       xr_noimg:'Nur Bilder werden angenommen – nicht: {0}',
       xr_title1:'Oberste Ebene wählen',
       xr_txt1:'Ziehe das Bild, das man normal sieht, auf dieses Feld. Im Vorschaufenster kannst du es verschieben, skalieren und drehen.',
       xr_titleN:'Röntgen-Ebene {0}',
       xr_txtN:'Ziehe das Bild für diese Röntgen-Ebene hierher. Ordne es im Vorschaufenster über dem Bild der obersten Ebene an. Mit „Weiter“ fügst du eine weitere Ebene hinzu, mit „Start“ geht es los.',
       xr_drop:'Bild hierher ziehen', xr_added:'Bild ablegen für eine weitere Ebene',
       xr_shape:'Fensterform', xr_circle:'Kreis', xr_rect:'Rechteck',
       xr_remove:'Ebene entfernen', xr_gear:'Einstellungen',
       xr_base:'Oberste Ebene', xr_layer:'Röntgen-Ebene',
       xr_smaller:'Verkleinern', xr_bigger:'Vergrößern',
       xr_left:'Nach links drehen', xr_right:'Nach rechts drehen',
       xr_reset:'Zurücksetzen', xr_image:'Bild'},
  en: {xr_title0:'Set up the x-ray picture',
       xr_txt0:'The x-ray device shows, in a movable window, what lies under the top picture. First choose the picture that is normally visible, then the pictures that appear in the window.',
       xr_next:'Next', xr_back:'Back', xr_start:'Start',
       xr_noimg:'Only pictures are accepted – not: {0}',
       xr_title1:'Choose the top layer',
       xr_txt1:'Drag the picture that is normally visible onto this area. In the preview you can move, scale and rotate it.',
       xr_titleN:'X-ray layer {0}',
       xr_txtN:'Drag the picture for this x-ray layer here. Arrange it over the top layer picture in the preview. "Next" adds a further layer, "Start" begins.',
       xr_drop:'Drag picture here', xr_added:'Drop a picture for another layer',
       xr_shape:'Window shape', xr_circle:'Circle', xr_rect:'Rectangle',
       xr_remove:'Remove layer', xr_gear:'Settings',
       xr_base:'Top layer', xr_layer:'X-ray layer',
       xr_smaller:'Smaller', xr_bigger:'Bigger',
       xr_left:'Rotate left', xr_right:'Rotate right',
       xr_reset:'Reset', xr_image:'Image'},
  fr: {xr_title0:'Configurer l\u2019image radiographique',
       xr_txt0:'L\u2019appareil de radiographie montre, dans une fenêtre déplaçable, ce qui se trouve sous l\u2019image du dessus. Choisissez d\u2019abord l\u2019image normalement visible, puis celles qui apparaissent dans la fenêtre.',
       xr_next:'Suivant', xr_back:'Retour', xr_start:'Démarrer',
       xr_noimg:'Seules les images sont acceptées – pas : {0}',
       xr_title1:'Choisir le calque du dessus',
       xr_txt1:'Déposez ici l\u2019image normalement visible. Dans l\u2019aperçu, vous pouvez la déplacer, la redimensionner et la faire pivoter.',
       xr_titleN:'Calque de radiographie {0}',
       xr_txtN:'Déposez ici l\u2019image de ce calque. Placez-la sur l\u2019image du dessus dans l\u2019aperçu. « Suivant » ajoute un autre calque, « Démarrer » lance l\u2019appareil.',
       xr_drop:'Déposer l\u2019image ici', xr_added:'Déposer une image pour un autre calque',
       xr_shape:'Forme de la fenêtre', xr_circle:'Cercle', xr_rect:'Rectangle',
       xr_remove:'Supprimer le calque', xr_gear:'Réglages',
       xr_base:'Calque supérieur', xr_layer:'Calque de radiographie',
       xr_smaller:'Réduire', xr_bigger:'Agrandir',
       xr_left:'Pivoter à gauche', xr_right:'Pivoter à droite',
       xr_reset:'Réinitialiser', xr_image:'Image'},
  es: {xr_title0:'Configurar la imagen de radiografía',
       xr_txt0:'El aparato de rayos X muestra, en una ventana desplazable, lo que hay debajo de la imagen superior. Elija primero la imagen que se ve normalmente y después las que aparecen en la ventana.',
       xr_next:'Siguiente', xr_back:'Atrás', xr_start:'Iniciar',
       xr_noimg:'Solo se aceptan imágenes – no: {0}',
       xr_title1:'Elegir la capa superior',
       xr_txt1:'Arrastre aquí la imagen que se ve normalmente. En la vista previa puede moverla, escalarla y girarla.',
       xr_titleN:'Capa de rayos X {0}',
       xr_txtN:'Arrastre aquí la imagen de esta capa. Colóquela sobre la imagen de la capa superior en la vista previa. «Siguiente» añade otra capa, «Iniciar» comienza.',
       xr_drop:'Arrastrar imagen aquí', xr_added:'Soltar imagen para otra capa',
       xr_shape:'Forma de la ventana', xr_circle:'Círculo', xr_rect:'Rectángulo',
       xr_remove:'Quitar capa', xr_gear:'Ajustes',
       xr_base:'Capa superior', xr_layer:'Capa de rayos X',
       xr_smaller:'Reducir', xr_bigger:'Ampliar',
       xr_left:'Girar a la izquierda', xr_right:'Girar a la derecha',
       xr_reset:'Restablecer', xr_image:'Imagen'},
  it: {xr_title0:'Imposta l\u2019immagine radiografica',
       xr_txt0:'Il dispositivo radiografico mostra, in una finestra spostabile, cosa si trova sotto l\u2019immagine superiore. Scegli prima l\u2019immagine che si vede normalmente, poi le immagini che compaiono nella finestra.',
       xr_next:'Avanti', xr_back:'Indietro', xr_start:'Avvia',
       xr_noimg:'Sono accettate solo immagini – non: {0}',
       xr_title1:'Scegli il livello superiore',
       xr_txt1:'Trascina qui l\u2019immagine che si vede normalmente. Nell\u2019anteprima puoi spostarla, ridimensionarla e ruotarla.',
       xr_titleN:'Livello radiografico {0}',
       xr_txtN:'Trascina qui l\u2019immagine per questo livello radiografico. Disponila nell\u2019anteprima sopra l\u2019immagine del livello superiore. Con «Avanti» aggiungi un altro livello, con «Avvia» si parte.',
       xr_drop:'Trascina qui l\u2019immagine', xr_added:'Rilascia un\u2019immagine per un altro livello',
       xr_shape:'Forma della finestra', xr_circle:'Cerchio', xr_rect:'Rettangolo',
       xr_remove:'Rimuovi livello', xr_gear:'Impostazioni',
       xr_base:'Livello superiore', xr_layer:'Livello radiografico',
       xr_smaller:'Rimpicciolisci', xr_bigger:'Ingrandisci',
       xr_left:'Ruota a sinistra', xr_right:'Ruota a destra',
       xr_reset:'Reimposta', xr_image:'Immagine'}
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
function tf(k, a){ return String(t(k)).replace('{0}', a); }

var PREF='xray.state';
var RING='#1F7AC0', STROKE=11, DISC=8.5;
var root, svg, wiz;
/* state.layers[i] = {src, name, ox, oy, s, r}
   ox, oy: offset of the picture centre from the widget centre (fractions)
   s: scale, r: rotation in degrees */
var state={screen:'wizard', step:0, layers:[], active:0, shape:'circle',
           wx:0.5, wy:0.5, g:0.55};

function xrayListe(){
  var a=[];
  for(var i=1;i<state.layers.length;i++) if(state.layers[i]) a.push(i);
  return a;
}
function neuBild(src, name){
  return {src:src, name:name||'', ox:0, oy:0, s:1, r:0};
}
function speichern(){
  try{
    if(window.sankore && window.sankore.setPreference)
      window.sankore.setPreference(PREF, JSON.stringify(state));
  }catch(e){}
}

function svgEl(name, attrs){
  var e=document.createElementNS('http://www.w3.org/2000/svg', name);
  for(var k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
function el(tag, cls, txt){
  var e=document.createElement(tag);
  if(cls) e.className=cls;
  if(txt!==undefined) e.textContent=txt;
  return e;
}
var geladen={};
function beiLaden(g, src, wieder){
  var im=g.querySelector('image');
  if(!im) return;
  if(geladen[src]) return;
  im.addEventListener('load', function(){ geladen[src]=1; wieder(); });
}
function bildGruppe(l, w, h){
  var s=(l.s===undefined?1:l.s), r=(l.r||0), ox=(l.ox||0), oy=(l.oy||0);
  var g=svgEl('g',{transform:'translate('+(w/2+ox*w).toFixed(2)+','+(h/2+oy*h).toFixed(2)+')'
                   +' rotate('+r.toFixed(2)+') scale('+s.toFixed(4)+')'
                   +' translate('+(-w/2)+','+(-h/2)+')'});
  g.appendChild(svgEl('image',{href:l.src, x:0, y:0, width:w, height:h,
                               preserveAspectRatio:'xMidYMid meet'}));
  return g;
}

/* ------------------------------------------------------------- wizard */
function illustration(){
  return '<img src="src/intro.png" alt="" draggable="false">';
}

var vorschau=null;      // preview svg element of the current step

function bauWizard(){
  wiz.innerHTML='';
  vorschau=null;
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
    wiz.appendChild(card);
    return;
  }
  var istBasis=(state.step===1);
  var idx=istBasis ? 0 : state.step-1;            // layer index edited in this step
  card.appendChild(el('h1','xw-h', istBasis ? t('xr_title1') : tf('xr_titleN', idx)));
  card.appendChild(el('p','xw-p', istBasis ? t('xr_txt1') : t('xr_txtN')));

  /* preview / drop area */
  var pv=svgEl('svg',{'class':'xw-prev'});
  vorschau=pv;
  card.appendChild(pv);

  /* tools for the picture of this step */
  var tools=el('div','xw-tools');
  function tb(txt, tip, fn){
    var b=el('button','xw-tbtn',txt); b.title=tip;
    b.addEventListener('click',function(){ fn(); vorschauZeichnen(idx); speichern(); });
    tools.appendChild(b); return b;
  }
  tb('\u2212', t('xr_smaller'), function(){ var l=state.layers[idx]; if(l) l.s=Math.max(0.1,(l.s||1)-0.1); });
  tb('+', t('xr_bigger'), function(){ var l=state.layers[idx]; if(l) l.s=Math.min(8,(l.s||1)+0.1); });
  tb('\u27F2', t('xr_left'), function(){ var l=state.layers[idx]; if(l) l.r=(l.r||0)-15; });
  tb('\u27F3', t('xr_right'), function(){ var l=state.layers[idx]; if(l) l.r=(l.r||0)+15; });
  tb('\u21BA', t('xr_reset'), function(){ var l=state.layers[idx];
        if(l){ l.ox=0; l.oy=0; l.s=1; l.r=0; } });
  card.appendChild(tools);

  var lc=state.layers[idx];
  if(lc) card.appendChild(eineKarte(idx, lc));

  /* footer */
  var foot2=el('div','xw-foot');
  var form=el('div','xw-form');
  form.appendChild(el('span',null,t('xr_shape')+':'));
  ['circle','rect'].forEach(function(sh){
    var b=el('button','xw-btn'+(state.shape===sh?'':' zweit'),t(sh==='circle'?'xr_circle':'xr_rect'));
    b.addEventListener('click',function(){ state.shape=sh; bauWizard(); speichern(); });
    form.appendChild(b);
  });
  foot2.appendChild(form);

  var zurueck=el('button','xw-btn zweit',t('xr_back'));
  zurueck.addEventListener('click',function(){
    state.step=Math.max(1, state.step-1); bauWizard(); speichern(); });
  foot2.appendChild(zurueck);

  var hatEbene=!!state.layers[idx];                    // layer for this step exists
  var weiter=el('button','xw-btn zweit',t('xr_next'));
  weiter.disabled=!hatEbene;
  weiter.addEventListener('click',function(){ state.step++; bauWizard(); speichern(); });
  foot2.appendChild(weiter);

  var st=el('button','xw-btn',t('xr_start'));
  st.disabled=(xrayListe().length<1);
  st.addEventListener('click',function(){ state.screen='run'; zeigen(); speichern(); });
  foot2.appendChild(st);
  card.appendChild(foot2);

  wiz.appendChild(card);
  vorschauZeichnen(idx);
}

function eineKarte(i, l){
  var liste=el('div','xw-list');
  var c=el('span','xw-chip aktiv');
  var im=el('img'); im.src=l.src; im.alt=''; c.appendChild(im);
  c.appendChild(el('span',null,(i+1)+' \u00b7 '+(l.name||'')));
  var x=el('button',null,'\u2715'); x.title=t('xr_remove');
  x.addEventListener('click',function(ev){ ev.stopPropagation(); entfernen(i); });
  c.appendChild(x);
  liste.appendChild(c);
  return liste;
}

/* preview of the layer edited in this step: same coordinates as the widget */
function vorschauZeichnen(idx){
  if(!vorschau) return;
  var w=root.clientWidth||640, h=root.clientHeight||480;
  vorschau.setAttribute('viewBox','0 0 '+w+' '+h);
  vorschau.setAttribute('preserveAspectRatio','xMidYMid meet');
  while(vorschau.firstChild) vorschau.removeChild(vorschau.firstChild);

  /* the widget area itself */
  vorschau.appendChild(svgEl('rect',{x:0, y:0, width:w, height:h,
      fill:'#22313d', stroke:'#7fb4dd', 'stroke-width':2}));

  /* all layers below the one being edited, for exact positioning */
  for(var j=0;j<idx;j++){
    if(!state.layers[j]) continue;
    var gj=bildGruppe(state.layers[j], w, h);
    gj.setAttribute('opacity', (j===idx-1) ? '0.6' : '0.35');
    vorschau.appendChild(gj);
  }

  var l=state.layers[idx];
  if(l){
    var gv=bildGruppe(l, w, h);
    beiLaden(gv, l.src, function(){ vorschauZeichnen(idx); });
    vorschau.appendChild(gv);
  } else {
    var ti=svgEl('text',{x:w/2, y:h/2, 'text-anchor':'middle',
                         'font-family':'Arial', 'font-size':Math.max(12, w/34),
                         fill:'#9fc2dc'});
    ti.textContent=t('xr_drop');
    vorschau.appendChild(ti);
  }

  /* outline of the x-ray window at its current place (what you get on Start) */
  var s2=Math.min(w,h)*(state.g||0.55);
  var cx=(state.wx===undefined?0.5:state.wx)*w, cy=(state.wy===undefined?0.5:state.wy)*h;
  if(cx<s2/2) cx=s2/2; if(cx>w-s2/2) cx=w-s2/2;
  if(cy<s2/2) cy=s2/2; if(cy>h-s2/2) cy=h-s2/2;
  var rahmen = (state.shape==='circle')
    ? svgEl('circle',{cx:cx, cy:cy, r:s2/2})
    : svgEl('rect',{x:cx-s2/2, y:cy-s2/2, width:s2, height:s2});
  rahmen.setAttribute('fill','none');
  rahmen.setAttribute('stroke','#2C8BE0');
  rahmen.setAttribute('stroke-width', Math.max(2, s2*0.03));
  rahmen.setAttribute('stroke-dasharray', (s2*0.06)+' '+(s2*0.04));
  rahmen.setAttribute('opacity', '0.9');
  vorschau.appendChild(rahmen);
}

/* ---------------------------------------------------------- device (run) */
var STROKE_W=13, HALO=9;
function masse(){
  var w=root.clientWidth||1, h=root.clientHeight||1;
  var klein=Math.min(w,h);
  var s=klein*(state.g||0.55);
  var btn=Math.max(11, s*0.085);
  var r=s/2+STROKE_W/2, halo=s/2+STROKE_W+HALO;
  var keep=Math.max(btn*2.4, s*0.24);          /* part that always stays inside */
  var xmin=keep-halo, xmax=w-keep+halo;
  var ymin=keep-halo, ymax=h-keep+halo;
  var cx=state.wx*w, cy=state.wy*h;
  if(cx<xmin) cx=xmin; if(cx>xmax) cx=xmax;
  if(cy<ymin) cy=ymin; if(cy>ymax) cy=ymax;
  return {w:w, h:h, s:s, cx:cx, cy:cy, btn:btn,
          xmin:xmin, xmax:xmax, ymin:ymin, ymax:ymax, r:r, halo:halo};
}

function iconPfad(d, breit){
  return svgEl('path',{d:d, fill:'none', stroke:'#fff', 'stroke-width':(breit||2.6),
                       'stroke-linecap':'round', 'stroke-linejoin':'round'});
}

function zeichnen(){
  var m=masse();
  svg.setAttribute('viewBox','0 0 '+m.w+' '+m.h);
  while(svg.firstChild) svg.removeChild(svg.firstChild);

  /* gradient for the round blue buttons */
  var defs=svgEl('defs',{});
  var gr=svgEl('linearGradient',{id:'xrg', x1:'0', y1:'0', x2:'0', y2:'1'});
  gr.appendChild(svgEl('stop',{offset:'0', 'stop-color':'#3d97e2'}));
  gr.appendChild(svgEl('stop',{offset:'1', 'stop-color':'#1b62ac'}));
  defs.appendChild(gr);

  var clip=svgEl('clipPath',{id:'xrclip', clipPathUnits:'userSpaceOnUse'});
  clip.appendChild(state.shape==='circle'
    ? svgEl('circle',{cx:m.cx.toFixed(2), cy:m.cy.toFixed(2), r:(m.s/2).toFixed(2)})
    : svgEl('rect',{x:(m.cx-m.s/2).toFixed(2), y:(m.cy-m.s/2).toFixed(2),
                    width:m.s.toFixed(2), height:m.s.toFixed(2)}));
  defs.appendChild(clip);
  svg.appendChild(defs);

  var basis=state.layers[0];
  if(basis){
    var gB=bildGruppe(basis, m.w, m.h);
    beiLaden(gB, basis.src, zeichnen);
    svg.appendChild(gB);
  }

  /* light plate behind the frame (as in the original device) */
  if(state.shape==='circle')
    svg.appendChild(svgEl('circle',{cx:m.cx.toFixed(2), cy:m.cy.toFixed(2),
        r:m.halo.toFixed(2), fill:'#eef0f2', 'fill-opacity':'0.92'}));
  else
    svg.appendChild(svgEl('rect',{x:(m.cx-m.halo).toFixed(2), y:(m.cy-m.halo).toFixed(2),
        width:(2*m.halo).toFixed(2), height:(2*m.halo).toFixed(2),
        rx:(STROKE_W+HALO).toFixed(1), fill:'#eef0f2', 'fill-opacity':'0.92'}));

  /* window content: top layer, then the active x-ray layer (clipped) */
  if(basis){
    var gb=svgEl('g',{'clip-path':'url(#xrclip)'});
    gb.appendChild(bildGruppe(basis, m.w, m.h));
    svg.appendChild(gb);
  }
  var xl=xrayListe();
  if(state.active>=xl.length) state.active=Math.max(0,xl.length-1);
  var schicht=state.layers[xl[state.active]];
  if(schicht){
    var gc=svgEl('g',{'clip-path':'url(#xrclip)'});
    var gS=bildGruppe(schicht, m.w, m.h);
    beiLaden(gS, schicht.src, zeichnen);
    gc.appendChild(gS);
    svg.appendChild(gc);
  }

  /* blue frame */
  if(state.shape==='circle')
    svg.appendChild(svgEl('circle',{cx:m.cx.toFixed(2), cy:m.cy.toFixed(2),
        r:m.r.toFixed(2), fill:'none', stroke:'#2C8BE0', 'stroke-width':STROKE_W}));
  else
    svg.appendChild(svgEl('rect',{x:(m.cx-m.r).toFixed(2), y:(m.cy-m.r).toFixed(2),
        width:(2*m.r).toFixed(2), height:(2*m.r).toFixed(2),
        rx:(STROKE_W*1.4).toFixed(1), fill:'none', stroke:'#2C8BE0',
        'stroke-width':STROKE_W}));

  /* tab at the bottom edge, carrying the buttons */
  var by=m.cy+m.r;
  svg.appendChild(svgEl('ellipse',{cx:m.cx.toFixed(2), cy:by.toFixed(2),
      rx:(m.btn*1.45).toFixed(2), ry:(m.btn*0.95).toFixed(2), fill:'#2C8BE0'}));

  /* three buttons: layer up, layer down, shape */
  var eb=xl.length;
  var bx=m.cx, byy=by+m.btn*0.75, ab=m.btn*2.15;
  function knopf(x, art, icon){
    var g=svgEl('g',{});
    g.setAttribute('class','xr-btn'); g.setAttribute('data-xrbtn',art);
    g.appendChild(svgEl('circle',{cx:x.toFixed(2), cy:byy.toFixed(2), r:m.btn,
        fill:'url(#xrg)', stroke:'#15508f', 'stroke-width':1.2}));
    if(icon==='up')
      g.appendChild(iconPfad('M'+(x-m.btn*0.42).toFixed(2)+','+(byy+m.btn*0.14).toFixed(2)
        +' L'+x.toFixed(2)+','+(byy-m.btn*0.28).toFixed(2)
        +' L'+(x+m.btn*0.42).toFixed(2)+','+(byy+m.btn*0.14).toFixed(2)));
    else if(icon==='down')
      g.appendChild(iconPfad('M'+(x-m.btn*0.42).toFixed(2)+','+(byy-m.btn*0.14).toFixed(2)
        +' L'+x.toFixed(2)+','+(byy+m.btn*0.28).toFixed(2)
        +' L'+(x+m.btn*0.42).toFixed(2)+','+(byy-m.btn*0.14).toFixed(2)));
    else if(state.shape==='circle'){
      var q=m.btn*0.42;                       /* click -> rectangle */
      g.appendChild(svgEl('rect',{x:(x-q).toFixed(2), y:(byy-q).toFixed(2),
        width:(2*q).toFixed(2), height:(2*q).toFixed(2), fill:'none',
        stroke:'#fff', 'stroke-width':2.6}));
    }
    else{
      g.appendChild(svgEl('circle',{cx:x.toFixed(2), cy:byy.toFixed(2), r:(m.btn*0.45).toFixed(2),
        fill:'none', stroke:'#fff', 'stroke-width':2.6}));
    }
    svg.appendChild(g);
  }
  if(eb>0){
    knopf(bx-ab, 'up', 'up');
    knopf(bx, 'down', 'down');
  }
  knopf(bx+ab, 'shape', 'shape');

  /* resize handle, top right corner of the frame */
  var hk=(state.shape==='circle')?0.72:0.94;
  var hx=m.cx+m.r*hk, hy=m.cy-m.r*hk, hr=m.btn*0.95;
  var hg=svgEl('g',{});
  hg.setAttribute('class','xr-btn'); hg.setAttribute('data-xrbtn','size');
  hg.appendChild(svgEl('circle',{cx:hx.toFixed(2), cy:hy.toFixed(2), r:hr,
      fill:'#70757a', stroke:'#4d5155', 'stroke-width':1.2}));
  hg.appendChild(iconPfad('M'+(hx-hr*0.35).toFixed(2)+','+(hy-hr*0.25).toFixed(2)
    +' L'+(hx+hr*0.25).toFixed(2)+','+(hy-hr*0.25).toFixed(2)
    +' L'+(hx+hr*0.25).toFixed(2)+','+(hy+hr*0.35).toFixed(2), 2.4));
  svg.appendChild(hg);

  /* gear, top left corner: back to the setup */
  var gx=m.cx-m.r*hk, gy=m.cy-m.r*hk, gr2=m.btn*0.85;
  var zahn=svgEl('g',{'class':'xr-gear'});
  zahn.appendChild(svgEl('circle',{cx:gx.toFixed(1), cy:gy.toFixed(1), r:gr2,
      fill:'#26384a', stroke:'#dfeaf3', 'stroke-width':1.2}));
  var zx=svgEl('svg',{x:(gx-gr2*0.68).toFixed(1), y:(gy-gr2*0.68).toFixed(1),
      width:(gr2*1.36).toFixed(1), height:(gr2*1.36).toFixed(1), viewBox:'0 0 24 24'});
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
  state.layers[i]=null;                      /* slot stays: later layers keep their place */
  var n=xrayListe().length;
  if(state.active>=n) state.active=Math.max(0,n-1);
  zeigen(); speichern();
}

function hinzu(src, name, ziel){
  var sch=(ziel&&ziel.screen)||state.screen;
  var stp=(ziel&&ziel.step!==undefined)?ziel.step:state.step;
  var idx;
  if(sch==='wizard' && stp>=1) idx=stp-1;
  else idx=state.layers.length;
  while(state.layers.length<idx) state.layers.push(null);
  if(idx<state.layers.length){
    var l=state.layers[idx];
    if(l){ l.src=src; l.name=name||''; }     /* replaces, transform stays */
    else state.layers[idx]=neuBild(src, name);
  } else {
    state.layers.push(neuBild(src, name));
  }
  zeigen(); speichern();
}

/* --------------------------------------------------------------- drag */
function vorschauPunkt(ev){
  var pt=vorschau.createSVGPoint();
  pt.x=ev.clientX; pt.y=ev.clientY;
  var m=vorschau.getScreenCTM();
  if(!m) return {x:0,y:0};
  var q=pt.matrixTransform(m.inverse());
  return {x:q.x, y:q.y};
}

var zug=null;

function mausRunter(ev){
  var z=ev.target;
  /* preview: move the picture */
  if(vorschau && z && z.closest && z.closest('.xw-prev')===vorschau){
    var idx=(state.step===1)?0:state.step-1;
    var l=state.layers[idx];
    if(l){
      var p=vorschauPunkt(ev);
      zug={art:'bild', l:l, px:p.x, py:p.y,
           ox0:l.ox||0, oy0:l.oy||0};
      ev.preventDefault(); ev.stopPropagation();
    }
    return;
  }
  if(z && z.closest){
    var knopf=z.closest('.xr-btn');
    if(knopf){
      ev.stopPropagation();
      var art=knopf.getAttribute('data-xrbtn');
      var eb=xrayListe().length;
      if(art==='up' && eb>1){ state.active=(state.active-1+eb)%eb; zeichnen(); speichern(); }
      else if(art==='down' && eb>1){ state.active=(state.active+1)%eb; zeichnen(); speichern(); }
      else if(art==='shape'){ state.shape=(state.shape==='circle')?'rect':'circle';
                              zeichnen(); speichern(); }
      else if(art==='size'){
        var mm=masse(), r0=svg.getBoundingClientRect();
        zug={art:'groesse', cx:mm.cx, cy:mm.cy, rect:r0, w:mm.w, h:mm.h,
             klein:Math.min(mm.w,mm.h)};
        ev.preventDefault();
      }
      return;
    }
    if(z.closest('.xr-gear')){
      ev.stopPropagation();
      state.screen='wizard';
      state.step=Math.max(2, state.layers.length);
      zeigen(); speichern();
      return;
    }
  }
  var m=masse(), r=svg.getBoundingClientRect();
  var x=ev.clientX-r.left, y=ev.clientY-r.top;
  if(Math.abs(x-m.cx)>m.s/2+STROKE_W || Math.abs(y-m.cy)>m.s/2+STROKE_W) return;
  zug={art:'fenster', dx:x-m.cx, dy:y-m.cy, rect:r};
  ev.preventDefault();
  ev.stopPropagation();
}

function mausBewegt(ev){
  if(!zug) return;
  if(zug.art==='bild'){
    var p=vorschauPunkt(ev);
    var w=root.clientWidth||640, h=root.clientHeight||480;
    zug.l.ox=zug.ox0+(p.x-zug.px)/w;
    zug.l.oy=zug.oy0+(p.y-zug.py)/h;
    vorschauZeichnen((state.step===1)?0:state.step-1);
    return;
  }
  if(zug.art==='groesse'){
    var x=ev.clientX-zug.rect.left, y=ev.clientY-zug.rect.top;
    var halb=Math.max(Math.abs(x-zug.cx), Math.abs(y-zug.cy));
    var g=(2*halb)/zug.klein;
    state.g=Math.max(0.18, Math.min(0.92, g));
    zeichnen();
    return;
  }
  var m=masse();
  var nx=ev.clientX-zug.rect.left-zug.dx, ny=ev.clientY-zug.rect.top-zug.dy;
  nx=Math.max(m.xmin, Math.min(m.xmax, nx));
  ny=Math.max(m.ymin, Math.min(m.ymax, ny));
  state.wx=nx/m.w; state.wy=ny/m.h;
  zeichnen();
}

function mausLos(){
  if(!zug) return;
  zug=null; speichern();
}

/* ---------------------------------------------------------------- drop */
function dateiName(p){ return String(p||'').split('/').pop() || t('xr_image'); }

var meldTimer=null;
function meldung(txt){
  var el=document.getElementById('xrtoast');
  if(!el){ el=document.createElement('div'); el.id='xrtoast';
           el.className='xr-toast'; root.appendChild(el); }
  el.textContent=txt; el.hidden=false;
  clearTimeout(meldTimer);
  meldTimer=setTimeout(function(){ el.hidden=true; }, 2800);
}
function istBild(name, typ){
  if(typ && String(typ).indexOf('image/')===0) return true;
  var m=/\.([a-z0-9]+)$/i.exec(String(name||''));
  var ext=m ? m[1].toLowerCase() : '';
  return ['png','jpg','jpeg','gif','bmp','webp','svg'].indexOf(ext)>=0;
}

var dropZiel=null;

function dropVerarbeiten(ev){
  if(ev && ev.preventDefault) ev.preventDefault();
  var ziel=dropZiel || {screen:state.screen, step:state.step};
  dropZiel=null;
  var pfad=null;
  try{
    var d=window.sankore && window.sankore.dropData;
    if(d){ var m=/<path>([^<]+)<\/path>/.exec(d); if(m) pfad=m[1].trim(); }
  }catch(e){}
  if(pfad){
    var nm=dateiName(pfad);
    if(!istBild(nm)){ meldung(tf('xr_noimg', nm)); return; }
    var rel=pfad.indexOf('objects/')===0 ? pfad : ('objects/'+nm);
    hinzu(rel, nm, ziel);
    return;
  }
  var dt=ev && ev.dataTransfer;
  if(dt && dt.files && dt.files.length){
    [].slice.call(dt.files).forEach(function(f){
      if(!istBild(f.name, f.type)){ meldung(tf('xr_noimg', f.name)); return; }
      var fr=new FileReader();
      fr.onload=function(){ hinzu(fr.result, f.name, ziel); };
      fr.readAsDataURL(f);
    });
  }
}

/* ------------------------------------------------------------ bootstrap */
function uebernehmen(o){
  if(!o || typeof o!=='object') return;
  if(Array.isArray(o.layers))
    state.layers=o.layers.map(function(l){
      if(!l || !l.src) return null;
      return {src:l.src, name:l.name||'',
              ox:+l.ox||0, oy:+l.oy||0,
              s:(l.s===undefined)?1:+l.s, r:+l.r||0};
    });
  if(o.shape==='rect'||o.shape==='circle') state.shape=o.shape;
  if(typeof o.wx==='number') state.wx=o.wx;
  if(typeof o.wy==='number') state.wy=o.wy;
  if(typeof o.g==='number') state.g=Math.max(0.18, Math.min(0.92, o.g));
  if(o.screen==='run'||o.screen==='wizard') state.screen=o.screen;
  if(typeof o.step==='number') state.step=Math.max(0, o.step);
  var n=xrayListe().length;
  state.active=(typeof o.active==='number') ? Math.max(0, Math.min(Math.max(0,n-1), o.active)) : 0;
  if(state.screen==='run' && (xrayListe().length<1 || !state.layers[0])){ state.screen='wizard'; state.step=2; }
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
  document.addEventListener('mousedown', mausRunter);
  document.addEventListener('mousemove', mausBewegt);
  document.addEventListener('mouseup', mausLos);
  document.addEventListener('dragover', function(ev){
    if(ev.preventDefault) ev.preventDefault();
    dropZiel={screen:state.screen, step:state.step};
  });
  document.addEventListener('dragenter', function(ev){
    dropZiel={screen:state.screen, step:state.step};
  });
  document.addEventListener('drop', dropVerarbeiten);
  window.addEventListener('resize', function(){
    if(state.screen==='run'){ zeichnen(); return; }
    if(vorschau) vorschauZeichnen((state.step===1)?0:state.step-1);
  });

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
