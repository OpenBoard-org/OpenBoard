/* Voting widget for OpenBoard.
   Standalone port of the voting window (poll: start/countdown, one click on a
   pill = one vote, four views, compact view, settings for question type).
   Source: ported from the project's own etng2html converter (widget block
   `_voting`). */
(function(){
'use strict';

// ---------------------------------------------------------------- language
var I18N = {
  "de": {
    "vw_title": "Ergebnisse der Abstimmung",
    "vw_nosession": "Keine Sitzung",
    "vw_total": "Anzahl der Stimmen insgesamt",
    "vw_hint": "Starttaste drücken, um mit der Abstimmung zu beginnen",
    "vw_vote": "Jetzt abstimmen!",
    "vw_pie": "Tortendiagramm",
    "vw_bar": "Balkendiagramm",
    "vw_table": "Tabelle",
    "vw_results": "Ergebnisse",
    "vw_pct": "% anzeigen",
    "vw_answers": "Antworten anzeigen",
    "vw_reset": "Diese Umfrage zurücksetzen",
    "vw_settings": "Einstellungen",
    "vw_full": "Vollbild",
    "vw_handset": "Handapparat",
    "vw_answer": "Abstimmung",
    "vw_option": "Abstimmung",
    "vw_count": "Anzahl",
    "vw_start": "Start",
    "vw_stop": "Stopp",
    "vw_qtype": "Frage-Typ",
    "vw_from": "1 bis",
    "vw_froma": "A bis",
    "vw_ok": "OK",
    "vw_cancel": "Abbrechen"
  },
  "en": {
    "vw_title": "Voting results",
    "vw_nosession": "No session",
    "vw_total": "Total number of votes",
    "vw_hint": "Press the Start button to begin voting",
    "vw_vote": "Vote now!",
    "vw_pie": "Pie chart",
    "vw_bar": "Bar chart",
    "vw_table": "Table",
    "vw_results": "Results",
    "vw_pct": "Show %",
    "vw_answers": "Show answers",
    "vw_reset": "Reset this poll",
    "vw_settings": "Settings",
    "vw_full": "Fullscreen",
    "vw_handset": "Handset",
    "vw_answer": "Vote",
    "vw_option": "Option",
    "vw_count": "Count",
    "vw_start": "Start",
    "vw_stop": "Stop",
    "vw_qtype": "Question type",
    "vw_from": "1 to",
    "vw_froma": "A to",
    "vw_ok": "OK",
    "vw_cancel": "Cancel"
  },
  "fr": {
    "vw_title": "Résultats du vote",
    "vw_nosession": "Aucune session",
    "vw_total": "Nombre total de votes",
    "vw_hint": "Appuyez sur le bouton Démarrer pour commencer le vote",
    "vw_vote": "Votez maintenant !",
    "vw_pie": "Diagramme circulaire",
    "vw_bar": "Diagramme à barres",
    "vw_table": "Tableau",
    "vw_results": "Résultats",
    "vw_pct": "Afficher %",
    "vw_answers": "Afficher les réponses",
    "vw_reset": "Réinitialiser ce vote",
    "vw_settings": "Paramètres",
    "vw_full": "Plein écran",
    "vw_handset": "Appareil",
    "vw_answer": "Vote",
    "vw_option": "Option",
    "vw_count": "Nombre",
    "vw_start": "Démarrer",
    "vw_stop": "Arrêter",
    "vw_qtype": "Type de question",
    "vw_from": "1 à",
    "vw_froma": "A à",
    "vw_ok": "OK",
    "vw_cancel": "Annuler"
  },
  "es": {
    "vw_title": "Resultados de la votación",
    "vw_nosession": "Sin sesión",
    "vw_total": "Número total de votos",
    "vw_hint": "Pulse el botón Iniciar para comenzar la votación",
    "vw_vote": "¡Voten ahora!",
    "vw_pie": "Diagrama circular",
    "vw_bar": "Diagrama de barras",
    "vw_table": "Tabla",
    "vw_results": "Resultados",
    "vw_pct": "Mostrar %",
    "vw_answers": "Mostrar respuestas",
    "vw_reset": "Reiniciar esta encuesta",
    "vw_settings": "Ajustes",
    "vw_full": "Pantalla completa",
    "vw_handset": "Mando",
    "vw_answer": "Voto",
    "vw_option": "Opción",
    "vw_count": "Cantidad",
    "vw_start": "Iniciar",
    "vw_stop": "Detener",
    "vw_qtype": "Tipo de pregunta",
    "vw_from": "1 a",
    "vw_froma": "A a",
    "vw_ok": "OK",
    "vw_cancel": "Cancelar"
  }
};

function sprache(){
  var l='';
  try{ l=(window.sankore && window.sankore.lang) || ''; }catch(e){}
  if(!l) l=navigator.language || 'en';
  l=String(l).toLowerCase().split(/[-_]/)[0];
  return I18N[l] ? l : 'en';
}
var uiSprache = sprache();
function i18n(k){ var t=I18N[uiSprache]||I18N.en; var w=t[k]; return (w===undefined)? k : w; }

function vwTexte(){
  var t=I18N[uiSprache]||I18N.en;
  document.documentElement.lang=uiSprache;
  document.querySelectorAll('[data-i18n]').forEach(function(el){
    var w=t[el.dataset.i18n]; if(w) el.textContent=w; });
  document.querySelectorAll('[data-i18n-title]').forEach(function(el){
    var w=t[el.dataset.i18nTitle]; if(w) el.title=w; });
}

// ------------------------------------------------------------------ state
var VW_PREF='voting.state';

function vwSpeichern(g){
  var d=vwD(g);
  var s=JSON.stringify({votes:d.votes,
                        phase:(d.phase==='count'?'live':d.phase),
                        view:d.view, pct:d.pct?1:0, ans:d.ans?1:0,
                        nr:d.nr, anzahl:d.anzahl,
                        modus:(g._vwmodus||'normal')});
  try{ if(window.sankore && window.sankore.setPreference) window.sankore.setPreference(VW_PREF, s); }catch(e){}
}

function vwUebernehmen(g, json){
  if(!json) return false;
  var o; try{ o=JSON.parse(json); }catch(e){ return false; }
  var d=vwD(g);
  if(Array.isArray(o.votes)) d.votes=o.votes;
  if(o.phase==='idle'||o.phase==='live'||o.phase==='stopped') d.phase=o.phase;
  if(o.view) d.view=o.view;
  d.pct=!!o.pct; d.ans=!!o.ans;
  if(o.nr) d.nr=o.nr;
  if(o.anzahl>=2 && o.anzahl<=10) d.anzahl=o.anzahl;
  g._vwmodus=(o.modus==='kompakt')?'kompakt':'normal';
  return true;
}

function vwLaden(g, fertig){
  var ok=false;
  try{
    if(window.sankore && window.sankore.preference){
      window.sankore.preference(VW_PREF, '', function(v){
        vwUebernehmen(g, v);
        if(fertig) fertig();
      });
      ok=true;
    }else if(window.sankore && window.sankore.async && window.sankore.async.preference){
      window.sankore.async.preference(VW_PREF, '').then(function(v){
        vwUebernehmen(g, v); if(fertig) fertig();
      });
      ok=true;
    }
  }catch(e){}
  return ok;
}

// ------------------------------------------------------------------ layout
function vwMasse(g){
  var w=window.innerWidth, h=window.innerHeight;
  g.dataset.w=w; g.dataset.h=h;
  var mini=(g.dataset.mini==='1');
  var s = mini ? (h/143.5) : (h/645);
  var win=g.querySelector('.vw-win');
  if(win){
    win.style.setProperty('--s', s.toFixed(5));
    win.style.fontSize=Math.max(6, 13*s).toFixed(2)+'px';
  }
  if(g._vwmodus==='kompakt' && typeof vwKompaktMasse==='function') vwKompaktMasse(g);
}

// ------------------------------------------------------------------- start
function vwBoot(){
  var g=document.getElementById('vw');
  if(!g) return;
  vwTexte();
  vwInit(g);
  vwMasse(g);
  vwRender(g);
  vwLaden(g, function(){ g._vwgeladen=1; vwMasse(g); vwModus(g, g._vwmodus); });
  window.addEventListener('resize', function(){ vwMasse(g); vwRender(g); });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', vwBoot);
else vwBoot();

// ------------------------------------------------------------------- core
// -------------------------------------- Abstimmungs-Widget (VotingWidget)
// behaviour derived from the original capture:
//   start -> countdown 3-2-1 -> vote (click on a pill = 1 vote)
//   stop halts, does NOT reset; starting again continues
//   reset (3rd button from the right) clears the votes and returns to the start
// states: idle -> count -> live <-> stopped; reset leads to idle.
function vwD(g){
  if(!g._vw){
    g._vw={votes:[], phase:'idle', view:g.dataset.view||'results',
           start:g.dataset.view||'results',
           pct:g.dataset.pct==='1', ans:g.dataset.ans==='1',
           farben:(g.dataset.farbe||'').split(';'),
           lbl:(g.dataset.lbl||'').split(';'),
           nr:g.dataset.nr||'numbers',
           anzahl:parseInt(g.dataset.anz||'3',10), t:null, cd:0};
  }
  return g._vw;
}
function vwAnz(d){ return d.votes.length; }
// pills: count and label are changeable in the gear dialog. Numbers
// are named 1..n, letters A.. (the letters A..x should label the pills
// umschriften -- ja").
const VW_PALETTE=['#1e91f9','#d95913','#82226f','#d32f2f','#2f9e44',
                  '#c9a227','#4a4ad8','#8d6bd8','#00a5b5','#d94f9c'];
const VW_MAX=10;                 // most options, numbers or letters A..J
function vwPillen(g){
  const d=vwD(g);
  let s='';
  for(let i=0;i<d.anzahl;i++){
    const far=d.farben[i] || VW_PALETTE[i % VW_PALETTE.length];
    const txt=(d.nr==='letters')? String.fromCharCode(65+i) : String(i+1);
    const lab=d.lbl[i] || txt;
    s+='<button class="vw-pill" data-vwvote="'+i+'" style="--c:'+far+'"'
      +' title="'+lab+'">'+txt+'</button>';
  }
  const box=g.querySelector('[data-vwpills]');
  const kbox=g.querySelector('[data-vkpillen]');
  if(box) box.innerHTML=s;
  if(kbox) kbox.innerHTML=s;
}
// compact view: dimensions from the original captures (340 wide; height
// 112 + rows*54 + 22). --k is the factor on this reference size.
function vwKompaktMasse(g){
  const vk=g.querySelector('[data-vk]');
  const w=parseFloat(g.dataset.w), h=parseFloat(g.dataset.h);
  const d=vwD(g);
  const reihen=Math.ceil(d.anzahl/5);
  const hoehe=112+reihen*54+22;
  const k=Math.min(1, w/340, (h>0? h/hoehe : 1));
  if(vk){
    vk.style.setProperty('--k', k.toFixed(3));
    vk.style.setProperty('--vkh', hoehe+'px');
  }
}
function vwVerschieden(d){
  let n=0;
  for(let i=0;i<vwN(d);i++){ if(d.votes.filter(q=>q===i).length) n++; }
  return n;
}
// Umschalter normal <-> kompakt (Vollbild-Knopf in beiden Ansichten).
function vwModus(g, modus){
  const win=g.querySelector('.vw-win'), vk=g.querySelector('[data-vk]');
  if(!win||!vk) return;
  if(modus===undefined) modus=(g._vwmodus==='kompakt')?'normal':'kompakt';
  g._vwmodus=modus;
  const kompakt=(modus==='kompakt');
  win.hidden=kompakt;
  vk.hidden=!kompakt;
  if(kompakt) vwKompaktMasse(g);
  vwRender(g); if(g._vwgeladen) vwSpeichern(g);
}
function vwProz(d,i){ const n=vwAnz(d)||1; return Math.round(100*d.votes.filter(v=>v===i).length/n); }
function vwSektor(cx,cy,r,a0,a1,c){
  const px=a=>cx+r*Math.cos(a), py=a=>cy+r*Math.sin(a);
  const gross=(a1-a0)>Math.PI?1:0;
  return '<path d="M'+cx+','+cy+' L'+px(a0).toFixed(2)+','+py(a0).toFixed(2)
    +' A'+r+','+r+' 0 '+gross+' 1 '+px(a1).toFixed(2)+','+py(a1).toFixed(2)
    +' Z" fill="'+c+'"/>';
}
function vwN(d){ return Math.max(1, d.anzahl||3); }
function vwFarbe(d,i){ return d.farben[i] || VW_PALETTE[i % VW_PALETTE.length]; }
function vwLabel(d,i){
  return d.lbl[i] || ((d.nr==='letters')? String.fromCharCode(65+i) : String(i+1));
}
function vwLegende(d,x,y,mitProzent){
  // Only the ACTIVE answers: the XML may contain more <VotingData> than
  // are shown (one sample p.1: 10 answers, dialog set to 3 -- the
  // legend still showed all ten). Line spacing and font shrink
  // with the count so that 10 entries do not run out of the image.
  const n=vwN(d), ab=Math.min(31, 300/n), fs=(n<=5)?19:14;
  let out='';
  for(let i=0;i<n;i++){
    const v=d.votes.filter(q=>q===i).length;
    const w=mitProzent? vwProz(d,i)+' %' : String(v);
    out+='<circle cx="'+x+'" cy="'+(y+i*ab)+'" r="'+(fs/2.1).toFixed(1)
      +'" fill="'+vwFarbe(d,i)+'"/>'
      +'<text x="'+(x+22)+'" y="'+(y+i*ab+fs*0.35).toFixed(1)
      +'" fill="#e9e7ef" font-size="'+fs
      +'" font-family="Arial,Helvetica,sans-serif">'+w+'</text>';
  }
  return out;
}
function vwOptZeile(d,art){
  const an = art==='pct'? d.pct : d.ans;
  const lab= art==='pct'? i18n('vw_pct') : i18n('vw_answers');
  return '<div class="vw-opt"><label><input type="checkbox" data-vwopt="'+art+'"'
    +(an?' checked':'')+'> '+lab+'</label></div>';
}
// pie chart (dimensions from the video: centre 299/247, r 169, legend x 530)
function vwPie(d){
  const n=vwAnz(d); let a=-Math.PI/2, s='';
  for(let i=0;i<vwN(d);i++){
    const v=d.votes.filter(q=>q===i).length;
    if(!v) continue;
    // Only ONE answer with votes = full circle: a sector over 360 degrees has
    // identical start and end point and is not drawn by the browser
    // (measured: path in the DOM, pie invisible).
    if(v===n){ s+='<circle cx="299" cy="247" r="169" fill="'+vwFarbe(d,i)+'"/>'; break; }
    const b=a+2*Math.PI*v/(n||1);
    s+=vwSektor(299,247,169,a,b,vwFarbe(d,i)); a=b;
  }
  if(!n) s='<circle cx="299" cy="247" r="169" fill="none" stroke="#3a3846" stroke-width="2"/>';
  return '<div class="vw-chart"><svg viewBox="0 0 642 520">'+s
    +vwLegende(d,530,209,d.pct)+'</svg></div>'+vwOptZeile(d,'pct');
}
// bar chart (plot 118..493 x 117..349, columns 104 wide from x 132)
function vwBar(d){
  const n=vwN(d), werte=[];
  for(let i=0;i<n;i++) werte.push(d.votes.filter(q=>q===i).length);
  const max=Math.max(1,...werte);
  const schritt=(max<=8)?2:Math.max(2,Math.ceil(max/6));
  const oben=Math.ceil(max/schritt)*schritt;
  const L=118,R=493,O=117,U=349;
  const y=v=>U-(U-O)*v/oben;
  let s='';
  for(let v=0;v<=oben;v+=schritt){
    const yy=y(v);
    s+='<line x1="'+L+'" y1="'+yy.toFixed(2)+'" x2="'+R+'" y2="'+yy.toFixed(2)
      +'" stroke="#4a4753" stroke-width="1.5"/>'
      +'<text x="'+(L-12)+'" y="'+(yy+6).toFixed(2)+'" fill="#cfccd6" font-size="17"'
      +' text-anchor="end" font-family="Arial">'+v+'</text>';
  }
  // bar width from the number of answers (before it was fixed at 104 px -> with ten
  // options the bars ran over the edge and into the legend).
  const feld=(R-L)/n, bw=feld*0.78, fs=(n<=4)?18:((n<=6)?14:11);
  for(let i=0;i<n;i++){
    const cx=L+feld*(i+0.5), yy=y(werte[i]);
    s+='<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+yy.toFixed(2)+'" width="'+bw.toFixed(1)
      +'" height="'+(U-yy).toFixed(2)+'" fill="'+vwFarbe(d,i)+'"/>';
    // adapt the label to the bar width (otherwise ten answers write
    // over each other); overly long names are shortened.
    let lab=vwLabel(d,i);
    const maxz=Math.max(2,Math.floor(bw/(fs*0.58)));
    if(lab.length>maxz) lab=lab.slice(0,Math.max(1,maxz-1))+'…';
    s+='<text x="'+cx.toFixed(1)+'" y="'+(U+28)+'" fill="#cfccd6" font-size="'+fs
      +'" text-anchor="middle" font-family="Arial">'+lab+'</text>';
  }
  return '<div class="vw-chart"><svg viewBox="0 0 642 520">'+s
    +vwLegende(d,530,209,d.pct)+'</svg></div>'+vwOptZeile(d,'pct');
}
// Tabelle = "Abstimmung | Anzahl" (Farbe + Zahl)
function vwTabelle(d){
  let rows='';
  for(let i=0;i<vwN(d);i++){
    const v=d.votes.filter(q=>q===i).length;
    rows+='<tr><td><span class="vw-dot" style="background:'+vwFarbe(d,i)
      +'"></span></td><td>'+(d.pct? vwProz(d,i)+' %' : v)+'</td></tr>';
  }
  return '<div class="vw-tbl"><table><tr><th>'+i18n('vw_option')+'</th><th>'
    +i18n('vw_count')+'</th></tr>'+rows+'</table></div>'+vwOptZeile(d,'ans');
}
// results = one row per vote (handset 1..n according to SessionType)
function vwErgebnisse(d){
  let rows='';
  d.votes.forEach((v,i)=>{
    const nr = (d.nr==='letters')? String.fromCharCode(65+i) : String(i+1);
    const ant= d.ans? (d.lbl[v]||'') : '<span class="vw-haken">✓</span>';
    rows+='<tr><td>'+nr+'</td><td>'+ant+'</td></tr>';
  });
  return '<div class="vw-tbl"><table><tr><th>'+i18n('vw_handset')+'</th><th>'
    +i18n('vw_answer')+'</th></tr>'+rows+'</table></div>'+vwOptZeile(d,'ans');
}
function vwCountdown(d){
  const rest=Math.max(0,d.cd-Date.now())/1000;
  const z=Math.max(1,Math.ceil(rest));
  const anteil=rest-Math.floor(rest);
  const r=182, C=2*Math.PI*r;
  return '<div class="vw-cd"><svg viewBox="0 0 642 520">'
    +'<circle cx="320" cy="233" r="'+r+'" fill="none" stroke="#1e91f9"'
    +' stroke-width="14" stroke-linecap="round"'
    +' stroke-dasharray="'+(C*anteil).toFixed(1)+' '+C.toFixed(1)+'"'
    +' transform="rotate(-90 320 233)"/>'
    +'<text x="320" y="233" fill="#ffffff" font-size="200" font-weight="700"'
    +' text-anchor="middle" dominant-baseline="central" font-family="Arial">'+z+'</text>'
    +'</svg></div>';
}
function vwRender(g){
  const d=vwD(g);
  const stage=g.querySelector('[data-vwstage]');
  const hdr=g.querySelector('[data-vwhdr]');
  const views=g.querySelector('[data-vwviews]');
  const st=g.querySelector('.vw-start');
  if(st) st.dataset.ph=d.phase;
  const stk=g.querySelector('.vk-start');
  if(stk) stk.dataset.ph=d.phase;
  const zk=g.querySelector('[data-vkzahl]');
  if(zk) zk.textContent=vwAnz(d);
  if(hdr) hdr.textContent = (d.phase==='idle')? i18n('vw_nosession')
      : i18n('vw_total')+' '+vwAnz(d);
  if(views){
    // The four view buttons only appear with the vote (in the
    // original they are missing when idle AND during the countdown).
    views.hidden = (d.phase==='idle' || d.phase==='count');
    views.querySelectorAll('[data-vwview]').forEach(b=>{
      b.dataset.an = (b.dataset.vwview===d.view)?'1':'0'; });
  }
  if(!g._vwpillen || g._vwanz!==d.anzahl || g._vwnr!==d.nr){
    g._vwanz=d.anzahl; g._vwnr=d.nr; g._vwpillen=1; vwPillen(g);
  }
  g.querySelectorAll('.vw-pill').forEach(b=>{ b.disabled=(d.phase!=='live'); });
  if(!stage) return;
  if(d.phase==='idle'){ stage.innerHTML='<div class="vw-hint">'+i18n('vw_hint')+'</div>'; return; }
  if(d.phase==='count'){ stage.innerHTML=vwCountdown(d); return; }
  if(d.phase==='live' && !vwAnz(d)){
    stage.innerHTML='<div class="vw-hint">'+i18n('vw_vote')+'</div>'; return; }
  if(d.view==='pie') stage.innerHTML=vwPie(d);
  else if(d.view==='bar') stage.innerHTML=vwBar(d);
  else if(d.view==='table') stage.innerHTML=vwTabelle(d);
  else stage.innerHTML=vwErgebnisse(d);
}
function vwStart(g){
  const d=vwD(g);
  if(d.phase==='live'||d.phase==='count'){ vwStop(g); return; }
  d.phase='count'; d.cd=Date.now()+3050;
  clearInterval(d.t);
  d.t=setInterval(()=>{
    if(Date.now()>=d.cd){ clearInterval(d.t); d.t=null; d.phase='live'; vwSpeichern(g); }
    vwRender(g);
  },60);
  vwRender(g);
}
function vwStop(g){
  const d=vwD(g);
  clearInterval(d.t); d.t=null;
  if(d.phase!=='idle') d.phase='stopped';
  vwRender(g); vwSpeichern(g);
}
function vwReset(g){
  const d=vwD(g);
  clearInterval(d.t); d.t=null;
  d.votes=[]; d.phase='idle'; d.view=d.start;
  vwRender(g); vwSpeichern(g);
}
// fullscreen: stretch the widget over the whole page (original: fills the
// screen). The stored transform is kept for resetting.
function vwFull(g){
  // fullscreen = compact view (as in the original captures), a second
  // click back. IMPORTANT: even an ALREADY compact widget (page 2,
  // ActiveView="MinimisedResults") must expand -- before, the button did
  // nothing there because both states were "compact".
  vwModus(g);
}
function vwDlg(g, auf){
  const box=g.querySelector('[data-vwdlg]');
  if(!box) return;
  const d=vwD(g);
  if(auf){
    const n=Math.max(2, Math.min(VW_MAX, d.anzahl||3));
    box.querySelectorAll('[data-vwnr]').forEach(r=>{ r.checked=(r.value===d.nr); });
    const z=box.querySelector('[data-vwanz]');        // "1 to [4]"
    if(z) z.value=n;
    const l=box.querySelector('[data-vwanzl]');       // "A to [D]"
    if(l) l.value=String.fromCharCode(64+n);
    box.hidden=false;
    return;
  }
  box.hidden=true;
}
function vwDlgOk(g){
  const box=g.querySelector('[data-vwdlg]');
  if(!box) return;
  const d=vwD(g);
  const r=[...box.querySelectorAll('[data-vwnr]')].find(x=>x.checked);
  if(r) d.nr=r.value;
  let anzahl=d.anzahl;
  if(d.nr==='letters'){
    // "A to D": the letter names the LAST option -- D means four options
    const l=box.querySelector('[data-vwanzl]');
    const ch=((l && l.value)||'').trim().toUpperCase();
    const i=ch.length===1 ? ch.charCodeAt(0)-64 : 0;
    if(i>=1) anzahl=i;                // 'A' falls through to the minimum below
  }else{
    const z=box.querySelector('[data-vwanz]');
    const i=parseInt((z && z.value)||'', 10);
    if(!isNaN(i)) anzahl=i;
  }
  if(!(anzahl>=2)) anzahl=2;
  if(anzahl>VW_MAX) anzahl=VW_MAX;
  d.anzahl=anzahl;
  box.hidden=true;
  vwRender(g); vwSpeichern(g);
}
function vwInit(g){
  vwD(g);
  g.addEventListener('click',ev=>{
    const t=ev.target;
    if(!t || !t.closest) return;
    const p=t.closest('[data-vwvote]');
    if(p){
      ev.stopPropagation();
      const d=vwD(g);
      if(d.phase==='live'){ d.votes.push(parseInt(p.dataset.vwvote,10)); vwRender(g); vwSpeichern(g); }
      return;
    }
    const v=t.closest('[data-vwview]');
    if(v){ vwD(g).view=v.dataset.vwview; vwRender(g); vwSpeichern(g); return; }
    const c=t.closest('[data-vwcmd]');
    if(!c) return;
    const k=c.dataset.vwcmd;
    if(k==='start') vwStart(g);
    else if(k==='reset') vwReset(g);
    else if(k==='full') vwFull(g);
    else if(k==='settings') vwDlg(g,true);
    else if(k==='dlgcancel') vwDlg(g,false);
    else if(k==='dlgok'){ vwDlgOk(g); }
  });
  g.addEventListener('change',ev=>{
    const o=ev.target.closest && ev.target.closest('[data-vwopt]'); if(!o) return;
    const d=vwD(g);
    if(o.dataset.vwopt==='pct') d.pct=o.checked; else d.ans=o.checked;
    vwRender(g); vwSpeichern(g);
  });
  const win0=g.querySelector('.vw-win');
  g._vwmodus=(win0 && win0.dataset.mini==='1')?'kompakt':'normal';
  vwModus(g, g._vwmodus);
}


})();
