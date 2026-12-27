/* MIT License, Copyright (c) 2026 niwi-hh
   Licence text: https://opensource.org/license/mit */
/* Chart maker widget for OpenBoard.
   Standalone port of the chart maker: a data table next to a chart (bar
   chart, line graph or pie chart) that redraws on every input. Title and
   column headings are editable; the whole state is kept as a widget
   preference.
   Source: ported from the project's own etng2html converter (widget block
   `_charts`). */
(function(){
'use strict';

var VW = null;                      // the widget root element (.ch-win)
var PREF = 'chart.state';

const CH_I18N={
 de:{ch_bar:'Balkendiagramm',ch_line:'Liniendiagramm',
     ch_pie:'Tortendiagramm',ch_table:'Tabelle anzeigen',
     ch_label:'Bezeichnung',ch_value:'Wert',ch_title:'Diagramm-Überschrift'},
 en:{ch_bar:'Bar chart',ch_line:'Line graph',ch_pie:'Pie chart',
     ch_table:'Show table',ch_label:'Label',ch_value:'Value',ch_title:'Chart title'},
 fr:{ch_bar:'Diagramme à barres',
     ch_line:'Graphique linéaire',ch_pie:'Diagramme circulaire',
     ch_table:'Afficher le tableau',ch_label:'Étiquette',ch_value:'Valeur',
     ch_title:'Titre du graphique'},
 es:{ch_bar:'Gráfico de barras',
     ch_line:'Gráfico de líneas',ch_pie:'Gráfico circular',
     ch_table:'Mostrar tabla',ch_label:'Etiqueta',ch_value:'Valor',
     ch_title:'Título del gráfico'},
 it:{ch_bar:'Diagramma a barre',ch_line:'Diagramma a linee',
     ch_pie:'Diagramma a torta',ch_table:'Mostra tabella',
     ch_label:'Etichetta',ch_value:'Valore',ch_title:'Titolo del diagramma'}
};
function sprache(){
  let l='';
  try{ l=(window.sankore && window.sankore.lang) || ''; }catch(e){}
  if(!l) l=navigator.language || 'en';
  l=String(l).toLowerCase().split(/[-_]/)[0];
  return CH_I18N[l] ? l : 'en';
}
var uiSprache = sprache();
function chW(k){ const t=CH_I18N[uiSprache]||CH_I18N.en; return (t&&t[k])||k; }
function chEsc(s){ return String(s===undefined||s===null?'':s)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;'); }
function chR2(x){ return Math.round(x*100)/100; }
const CH_COLOR=['#4DAAA7','#A6F26A','#EC612A','#F7CD55'];
const CH_H=398, CH_W=584;                   // design size of the sample widget
function chData(g){
  if(g._ch) return g._ch;
  let d=g._chdefault||{};
  d.type=(d.type==='line'||d.type==='pie')?d.type:'bar';
  d.table=d.table!==false;
  const rows=[];
  (d.rows||[]).forEach(r=>rows.push([String((r&&r[0])||''),String((r&&r[1])||'')]));
  while(rows.length<12) rows.push(['','']);
  d.rows=rows.slice(0,12);
  // value cells in the notation of the UI language ("80.5" from a file -> "80,5")
  d.rows.forEach(r=>{ r[1]=chNumInput(r[1]); });
  g._ch=d; return d;
}
function chNum(s){
  s=String(s===undefined||s===null?'':s).replace(',','.').trim();
  if(s===''||!/^[-+]?([0-9]+[.]?[0-9]*|[.][0-9]+)$/.test(s)) return null;
  const v=parseFloat(s);
  return isFinite(v)?v:null;
}
// decimal separator of the UI language (de/fr/es comma, en dot)
function chDec(){ return (uiSprache==='en')?'.':','; }
// Value cell filter: digits, sign and separators only, letters are dropped.
// The separator is mapped to the UI notation unless it is a thousands block
// (exactly three digits behind it: "1.234" in German is 1234).
function chNumInput(s){
  s=String(s===undefined||s===null?'':s).trim();
  const dec=chDec(), grp=(dec==='.')?',':'.';
  let sign='';
  if(s[0]==='-'||s[0]==='+'){ sign=s[0]; s=s.slice(1); }
  let raw='';
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if((c>='0'&&c<='9')||c===dec||c===grp) raw+=c;
  }
  const iDec=raw.lastIndexOf(dec), iGrp=raw.lastIndexOf(grp);
  let pos=-1;
  if(iDec>=0) pos=iDec;
  else if(iGrp>=0 && (raw.length-iGrp-1)!==3) pos=iGrp;
  let whole=raw, frac='';
  if(pos>=0){ whole=raw.slice(0,pos); frac=raw.slice(pos+1); }
  const dig=x=>x.replace(/[^0-9]/g,'');
  whole=dig(whole); frac=dig(frac);
  if(whole===''&&frac==='') return sign;
  return sign+whole+(pos>=0?(dec+frac):'');
}
// a data point is a row with label AND number
function chPoints(d){
  const out=[];
  d.rows.forEach(r=>{
    const l=String(r[0]||'').trim(), v=chNum(r[1]);
    if(l!==''&&v!==null) out.push({l:l,v:v});
  });
  return out;
}
// smallest round step (1,2,5 x 10^k) giving at most 5 intervals: 40 -> 10,
// empty state 100 -> 20
function chScale(maxv){
  if(!(maxv>0)) return {top:100,step:20};
  for(let k=0;k<8;k++){
    for(let j=0;j<3;j++){
      const st=[1,2,5][j]*Math.pow(10,k);
      if(Math.ceil(maxv/st)<=5) return {top:Math.ceil(maxv/st)*st,step:st};
    }
  }
  return {top:100000,step:100000};
}
function chNumText(v){
  const r=Math.round(v*100)/100;
  return (Math.abs(r-Math.round(r))<1e-9)?String(Math.round(r))
    :String(r).replace('.',chDec());
}
function chTitle(d){ return String(d.title||'').trim()||chW('ch_title'); }
// Catmull-Rom, control points clamped to the y range of both end points --
// otherwise the curve overshoots a plateau (10/40/40/10 ran over the title).
function chSmooth(pts){
  if(!pts.length) return '';
  if(pts.length===1) return 'M'+pts[0][0]+','+pts[0][1];
  const clamp=(v,a,b)=>Math.min(Math.max(v,Math.min(a,b)),Math.max(a,b));
  let d='M'+pts[0][0]+','+pts[0][1];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i], p1=pts[i], p2=pts[i+1], p3=pts[i+2]||pts[i+1];
    const c1x=p1[0]+(p2[0]-p0[0])/6, c1y=clamp(p1[1]+(p2[1]-p0[1])/6,p1[1],p2[1]);
    const c2x=p2[0]-(p3[0]-p1[0])/6, c2y=clamp(p2[1]-(p3[1]-p1[1])/6,p1[1],p2[1]);
    d+='C'+chR2(c1x)+','+chR2(c1y)+' '+chR2(c2x)+','+chR2(c2y)
      +' '+chR2(p2[0])+','+chR2(p2[1]);
  }
  return d;
}
function chSlice(cx,cy,r,a,b,fill){
  const x1=cx+Math.cos(a)*r, y1=cy+Math.sin(a)*r;
  const x2=cx+Math.cos(b)*r, y2=cy+Math.sin(b)*r;
  const big=(b-a)>Math.PI?1:0;
  if(b-a>=2*Math.PI-1e-6)
    return '<circle cx="'+chR2(cx)+'" cy="'+chR2(cy)+'" r="'+chR2(r)+'" fill="'+fill+'"/>';
  return '<path d="M'+chR2(cx)+','+chR2(cy)+' L'+chR2(x1)+','+chR2(y1)
    +' A'+chR2(r)+','+chR2(r)+' 0 '+big+' 1 '+chR2(x2)+','+chR2(y2)
    +' Z" fill="'+fill+'"/>';
}
function chAxes(W,H,d,kind,pts){
  const font='Arial,Helvetica,sans-serif';
  const col1=String(d.col1||'').trim()||chW('ch_label');
  const col2=String(d.col2||'').trim()||chW('ch_value');
  let maxv=0;
  pts.forEach(p=>{ maxv=Math.max(maxv,Math.abs(p.v)); });
  const S=chScale(maxv), top=S.top, step=S.step;
  const L=42, R=W-10, O=34, U=Math.max(O+40,H-56);
  const y=v=>U-(U-O)*(v/top);
  const n=Math.max(1,pts.length), slot=(R-L)/n;
  const cx=i=>L+slot*(i+0.5);
  let s='';
  s+='<text x="'+chR2(W/2)+'" y="17" text-anchor="middle" font-family="'+font
    +'" font-size="13.5" font-weight="700" fill="#111">'+chEsc(chTitle(d))+'</text>';
  s+='<text x="'+chR2(L-32)+'" y="17" font-family="'+font
    +'" font-size="12.5" font-weight="700" fill="#111">'+chEsc(col2)+'</text>';
  for(let v=0;v<=top+1e-9;v+=step){
    const yy=chR2(y(v));
    s+='<line x1="'+L+'" y1="'+yy+'" x2="'+R+'" y2="'+yy
      +'" stroke="#dcdcdc" stroke-width="1"/>';
    s+='<text x="'+(L-10)+'" y="'+chR2(yy+4)+'" text-anchor="end" font-family="'+font
      +'" font-size="11.5" font-weight="700" fill="#2e2e33">'
      +chNumText(v)+'</text>';
  }
  s+='<line x1="'+L+'" y1="'+(O-6)+'" x2="'+L+'" y2="'+U
    +'" stroke="#79AD4A" stroke-width="4"/>';
  s+='<line x1="'+L+'" y1="'+U+'" x2="'+R+'" y2="'+U
    +'" stroke="#79AD4A" stroke-width="4"/>';
  for(let v=0;v<=top+1e-9;v+=step)
    s+='<line x1="'+(L-9)+'" y1="'+chR2(y(v))+'" x2="'+(L+2)+'" y2="'+chR2(y(v))
      +'" stroke="#79AD4A" stroke-width="4"/>';
  for(let v=step/2;v<top-1e-9;v+=step)
    s+='<line x1="'+(L-5)+'" y1="'+chR2(y(v))+'" x2="'+(L+1)+'" y2="'+chR2(y(v))
      +'" stroke="#79AD4A" stroke-width="3"/>';
  if(kind==='bar'){
    const bw=Math.max(4,slot*0.56);
    pts.forEach((p,i)=>{
      const x=chR2(cx(i)-bw/2), yy=chR2(y(p.v));
      s+='<rect x="'+x+'" y="'+yy+'" width="'+chR2(bw)+'" height="'+chR2(Math.max(0,U-yy))
        +'" fill="'+CH_COLOR[i%CH_COLOR.length]+'"/>';
    });
  } else if(pts.length){
    const path=chSmooth(pts.map((p,i)=>[chR2(cx(i)),chR2(y(p.v))]));
    s+='<path d="'+path+'" fill="none" stroke="#000" stroke-opacity="0.4"'
      +' stroke-width="5" transform="translate(2.5,3)"/>';
    s+='<path d="'+path+'" fill="none" stroke="#E7522A" stroke-width="4.5"/>';
  }
  pts.forEach((p,i)=>{
    s+='<text x="'+chR2(cx(i))+'" y="'+chR2(U+17)+'" text-anchor="middle" font-family="'
      +font+'" font-size="12" font-weight="700" fill="'+CH_COLOR[i%CH_COLOR.length]+'">'
      +chEsc(p.l)+'</text>';
  });
  s+='<text x="'+chR2((L+R)/2)+'" y="'+chR2(U+34)+'" text-anchor="middle" font-family="'
    +font+'" font-size="12.5" font-weight="700" fill="#111">'+chEsc(col1)+'</text>';
  return s;
}
function chPie(W,H,d,pts){
  const font='Arial,Helvetica,sans-serif';
  let s='<text x="'+chR2(W/2)+'" y="17" text-anchor="middle" font-family="'+font
    +'" font-size="13.5" font-weight="700" fill="#111">'+chEsc(chTitle(d))+'</text>';
  let sum=0;
  pts.forEach(p=>{ if(p.v>0) sum+=p.v; });
  if(sum<=0) return s;
  const cx=W/2, cy=H/2+10;
  const R=Math.max(24,Math.min(W*0.38,H*0.30));
  let a=-Math.PI/2, slices='';
  pts.forEach((p,i)=>{
    if(p.v<=0) return;
    const b=a+2*Math.PI*p.v/sum;
    slices+=chSlice(cx,cy,R,a,b,CH_COLOR[i%CH_COLOR.length]);
    a=b;
  });
  s+='<g style="filter:drop-shadow(2px 3px 4px rgba(0,0,0,.45))">'+slices+'</g>';
  a=-Math.PI/2;
  pts.forEach((p,i)=>{
    if(p.v<=0) return;
    const w=2*Math.PI*p.v/sum, mid=a+w/2;
    a+=w;
    const dx=Math.cos(mid), dy=Math.sin(mid);
    const p0=[cx+dx*R*0.97, cy+dy*R*0.97];
    const p1=[cx+dx*R*1.14, cy+dy*R*1.14];
    const right=dx>=0;
    const tx=right?Math.min(W-4,cx+R*1.22):Math.max(4,cx-R*1.22);
    s+='<polyline points="'+chR2(p0[0])+','+chR2(p0[1])+' '+chR2(p1[0])+','+chR2(p1[1])
      +' '+chR2(tx)+','+chR2(p1[1])+'" fill="none" stroke="#333" stroke-width="1.2"/>';
    const anchor=right?'start':'end';
    const pct=Math.round(100*p.v/sum);
    s+='<text x="'+chR2(tx)+'" y="'+chR2(p1[1]-3)+'" text-anchor="'+anchor
      +'" font-family="'+font+'" font-size="12" font-weight="700" fill="#111">'
      +chEsc(p.l)+':</text>';
    s+='<text x="'+chR2(tx)+'" y="'+chR2(p1[1]+13)+'" text-anchor="'+anchor
      +'" font-family="'+font+'" font-size="12" font-weight="700" fill="#111">'
      +chEsc(chNumText(p.v))+' ('+pct+'%)</text>';
  });
  return s;
}
// chart field size from the widget box, not measured: later pages are still
// display:none at load and clientWidth would be 0.
function chBox(g){
  const d=chData(g);
  const w=+g.dataset.w||CH_W;
  const h=+g.dataset.h||CH_H;
  const sc=Math.max(0.05,h/CH_H);
  const width=chR2(w/sc);
  return {sc:sc, width:width,
          W:Math.round(Math.max(120,width-14-(d.table?204:0))),
          H:CH_H-38-37};
}
function chDraw(g){
  const d=chData(g), box=g.querySelector('[data-ch-chart]');
  if(!box) return;
  const M=chBox(g), W=M.W, H=M.H;
  const pts=chPoints(d);
  const body=(d.type==='pie')?chPie(W,H,d,pts):chAxes(W,H,d,d.type,pts);
  box.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H
    +'" width="'+W+'" height="'+H+'">'+body+'</svg>';
}
function chBuild(g){
  const d=chData(g), win=g.querySelector('.ch-win');
  if(!win) return;
  const M=chBox(g), width=M.width, sc=M.sc;
  const t1=String(d.col1||'').trim()||chW('ch_label');
  const t2=String(d.col2||'').trim()||chW('ch_value');
  const uid=(g.dataset.chUid||'ch');
  let rowsHtml='';
  for(let i=0;i<d.rows.length;i++){
    rowsHtml+='<div class="ch-tr"><input class="ch-in" data-ch-cell="'+i+':0" value="'
      +chEsc(d.rows[i][0])+'"><input class="ch-in" data-ch-cell="'+i+':1" value="'
      +chEsc(d.rows[i][1])+'"></div>';
  }
  const radio=(v,k)=>'<label class="ch-rb"><input type="radio" name="ch-art-'+uid+'" '
    +'data-ch-art="'+v+'"'+(d.type===v?' checked':'')+'> '+chEsc(chW(k))+'</label>';
  win.innerHTML='<div class="ch-panel" style="width:'+width
    +'px;transform:scale('+sc+')">'
    +'<div class="ch-head"><input class="ch-head-in" data-ch-title'
    +' value="'+chEsc(d.title||'')+'" placeholder="'+chEsc(chW('ch_title'))
    +'" spellcheck="false"></div>'
    +'<div class="ch-body">'
      +'<div class="ch-table" data-ch-table'+(d.table?'':' hidden')+'>'
        +'<div class="ch-thead">'
        +'<input class="ch-col" data-ch-col="0" value="'+chEsc(d.col1||'')
        +'" placeholder="'+chEsc(chW('ch_label'))+'" spellcheck="false">'
        +'<input class="ch-col" data-ch-col="1" value="'+chEsc(d.col2||'')
        +'" placeholder="'+chEsc(chW('ch_value'))+'" spellcheck="false"></div>'
        +rowsHtml+'</div>'
      +'<div class="ch-chart" data-ch-chart></div>'
    +'</div>'
    +'<div class="ch-foot">'
      +'<label class="ch-cb"><input type="checkbox" data-ch-tab'
      +(d.table?' checked':'')+'> '+chEsc(chW('ch_table'))+'</label>'
      +radio('bar','ch_bar')+radio('line','ch_line')+radio('pie','ch_pie')
    +'</div>'
  +'</div>';
  chDraw(g);
}
function chInit(g){
  chBuild(g);
  const win=g.querySelector('.ch-win');
  if(!win||win._chInit) return;
  win._chInit=1;
  win.addEventListener('click',ev=>{
    const t=ev.target;
    if(!t||!t.closest) return;
    const kind=t.closest('[data-ch-art]');
    if(kind){
      chData(g).type=kind.dataset.chArt;
      chDraw(g); chSave(g);
      ev.stopPropagation();
      return;
    }
    if(t.closest('[data-ch-tab]')){
      const d=chData(g);
      d.table=!!t.closest('[data-ch-tab]').checked;
      const tb=win.querySelector('[data-ch-table]');
      if(tb) tb.hidden=!d.table;
      chDraw(g); chSave(g);
      ev.stopPropagation();
      return;
    }
    // click in a table row but beside the input: focus the field at the pointer
    const tr=t.closest('.ch-tr');
    if(tr&&t.tagName!=='INPUT'){
      const fields=[...tr.querySelectorAll('input')];
      let best=fields[0], dist=1e9;
      fields.forEach(inp=>{
        const b=inp.getBoundingClientRect();
        const dx=(ev.clientX<b.left)?(b.left-ev.clientX)
                :((ev.clientX>b.right)?(ev.clientX-b.right):0);
        if(dx<dist){ dist=dx; best=inp; }
      });
      if(best) best.focus();
      ev.stopPropagation();
    }
  });
  win.addEventListener('input',ev=>{
    const t=ev.target;
    if(!t||!t.dataset) return;
    if(t.dataset.chTitle!==undefined){
      chData(g).title=t.value; chDraw(g); chSave(g); return;
    }
    if(t.dataset.chCol!==undefined){
      const d=chData(g);
      if(t.dataset.chCol==='0') d.col1=t.value; else d.col2=t.value;
      chDraw(g); chSave(g); return;
    }
    if(t.dataset.chCell===undefined) return;
    const d=chData(g), p=t.dataset.chCell.split(':'), i=+p[0], k=+p[1];
    if(k===1){
      const clean=chNumInput(t.value);
      if(clean!==t.value) t.value=clean;
      if(d.rows[i]) d.rows[i][k]=clean;
    } else if(d.rows[i]){
      d.rows[i][k]=t.value;
    }
    chDraw(g); chSave(g);
  });
}


/* ------------------------------------------------------------ bootstrap */
function chSave(g){
  var d=chData(g);
  try{
    if(window.sankore && window.sankore.setPreference)
      window.sankore.setPreference(PREF, JSON.stringify(
        {type:d.type, table:d.table, title:d.title||'', col1:d.col1||'',
         col2:d.col2||'', rows:d.rows}));
  }catch(e){}
}

function chUebernehmen(g, json){
  if(!json) return;
  var o; try{ o=JSON.parse(json); }catch(e){ return; }
  var d=chData(g);
  if(o.type==='line'||o.type==='pie'||o.type==='bar') d.type=o.type;
  d.table=o.table!==false;
  d.title=String(o.title||'');
  d.col1=String(o.col1||'');
  d.col2=String(o.col2||'');
  if(Array.isArray(o.rows)){
    for(var i=0;i<12;i++){
      var r=o.rows[i]||['',''];
      d.rows[i]=[String(r[0]||''), chNumInput(String(r[1]||''))];
    }
  }
}

function chMasse(g){
  g.dataset.w=g.clientWidth;
  g.dataset.h=g.clientHeight;
}

function chStart(){
  var g=document.getElementById('chroot');
  if(!g) return;
  VW=g;
  g._chdefault={type:'bar', table:true, title:'', col1:'', col2:'',
    rows:(function(){var r=[];for(var i=0;i<12;i++) r.push(['','']);return r;})()};
  document.documentElement.lang=uiSprache;
  chMasse(g);
  chInit(g);
  function laden(){
    chBuild(g);
    chDraw(g);
  }
  try{
    if(window.sankore && window.sankore.preference){
      window.sankore.preference(PREF, '', function(v){
        chUebernehmen(g, v); laden();
      });
      return;
    }
    if(window.sankore && window.sankore.async && window.sankore.async.preference){
      window.sankore.async.preference(PREF, '').then(function(v){
        chUebernehmen(g, v); laden();
      });
      return;
    }
  }catch(e){}
  laden();
}

window.addEventListener('resize', function(){
  if(!VW) return;
  chMasse(VW); chBuild(VW);
});

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', chStart);
else chStart();

})();
