/* =========================================================
   Page behaviour: loader, intro text, rail, sections.
   The 3D aircraft lives in intro.js and reports into BOOT.
   ========================================================= */
(function(){
"use strict";
var d=document, w=window, root=d.documentElement;
var reduced=w.matchMedia("(prefers-reduced-motion: reduce)").matches;
function $(s,c){ return (c||d).querySelector(s); }
function $$(s,c){ return [].slice.call((c||d).querySelectorAll(s)); }
function clamp(v,a,b){ return Math.min(b,Math.max(a,v)); }
function smooth(a,b,v){ var t=clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }
/* theme colours live in CSS (one set per sky); canvases read them from here */
function tok(n){ return getComputedStyle(root).getPropertyValue(n).trim(); }

/* always start at the top unless a section was linked directly */
if("scrollRestoration" in history) history.scrollRestoration="manual";
var startHash=(location.hash&&d.getElementById(location.hash.slice(1))&&location.hash!=="#top")?location.hash:null;
w.scrollTo(0,0);

/* ---------------------------------------------------------
   Loader: honest progress, driven by real milestones
   --------------------------------------------------------- */
var STEPS={dom:.12,fonts:.32,three:.52,model:.9,frame:1};
var NOTES={fonts:"// setting type",three:"// starting the renderer",model:"// fuelling the airframe",frame:"// lighting the afterburner",end:"// cleared for takeoff"};
var done={}, target=0, shown=0, bootStart=performance.now(), finished=false, fullAt=0;
var loader=$("#loader"), countEl=$("#loadCount"), barEl=$("#loadBar"), noteEl=$("#loadNote");
var BOOT=w.BOOT={
  mark:function(k){
    if(done[k]) return; done[k]=true;
    var v=0; for(var key in done) v=Math.max(v,STEPS[key]||0);
    target=Math.max(target,v);
  },
  ready:false
};
/* --- glyph field: the Rafale planform typed out in monospace --- */
var field=(function(){
  var cv=$("#loadField"); if(!cv||!cv.getContext) return null;
  var g=cv.getContext("2d"), W=0, H=0, cw=10, chh=16, cells=[], dots=[], plume=[];
  var top=[[1,.5],[.9,.47],[.78,.455],[.74,.455],[.7,.36],[.66,.36],[.68,.45],[.6,.44],[.2,.07],[.14,.07],[.14,.4],[.04,.42],[.04,.5]];
  var poly=top.slice(); for(var i=top.length-2;i>0;i--) poly.push([top[i][0],1-top[i][1]]);
  var PHRASE="KARTHIK PERIASAMY  ELECTRONICS + MATHEMATICS  BITS PILANI  WIRELESS POWER  RAFALE  M88  ";
  var NOISE="ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=<>/\\[]";
  var mx=-1e4, my=-1e4, burn=0, exitAt=0, C={};
  function colours(){ ["--faint","--dim","--ice","--ink","--ember","--hi"].forEach(function(n){ C[n]=tok(n); }); }
  function inside(u,v){
    var c=false;
    for(var i=0,j=poly.length-1;i<poly.length;j=i++){
      var xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
      if(((yi>v)!==(yj>v)) && (u<(xj-xi)*(v-yi)/(yj-yi)+xi)) c=!c;
    }
    return c;
  }
  function rnd(){ return NOISE[(Math.random()*NOISE.length)|0]; }
  function layout(){
    colours();
    var dpr=Math.min(w.devicePixelRatio||1,2);
    W=cv.clientWidth; H=cv.clientHeight; if(!W||!H) return;
    cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); g.setTransform(dpr,0,0,dpr,0,0);
    var small=W<620; cw=small?8:10; chh=small?13:16;
    g.font="500 "+Math.round(chh*.72)+"px 'IBM Plex Mono', ui-monospace, monospace";
    g.textAlign="center"; g.textBaseline="middle";
    var portrait=H>W*1.1, SV=.828, L, cx, cy;
    if(portrait){ L=Math.min(W*.88/(.86*SV), H*.5/.96); cx=W*.5; cy=H*.42; }
    else { L=Math.min(W*.58/.96, H*.48/(.86*SV)); cx=W*.55; cy=H*.375; }
    function uv(px,py){
      return portrait ? [ .52-(py-cy)/L, .5+(px-cx)/(L*SV) ] : [ .52+(px-cx)/L, .5+(py-cy)/(L*SV) ];
    }
    cells=[]; dots=[]; plume=[];
    var cols=Math.ceil(W/cw), rows=Math.ceil(H/chh), grid=[], r, c;
    for(r=0;r<rows;r++){ grid.push([]); for(c=0;c<cols;c++){
      var x=c*cw+cw/2, y=r*chh+chh/2, q=uv(x,y);
      grid[r].push(inside(q[0],q[1]) ? {x:x,y:y,u:q[0],v:q[1]} : null);
    }}
    var k=0;
    for(r=0;r<rows;r++) for(c=0;c<cols;c++){
      var o=grid[r][c];
      if(o){
        o.edge=!(grid[r-1]&&grid[r-1][c]) || !(grid[r+1]&&grid[r+1][c]) || !grid[r][c-1] || !grid[r][c+1];
        var ch=PHRASE[k++%PHRASE.length];
        o.ch=o.edge ? "+" : (ch===" " ? "·" : ch);
        o.j=(Math.random()-.5)*.05; o.s=Math.random(); o.n=rnd();
        cells.push(o);
      } else {
        var x2=c*cw+cw/2, y2=r*chh+chh/2, q2=uv(x2,y2);
        var spread=.05+(.04-q2[0])*.42;
        if(q2[0]<.04 && q2[0]>-.24 && Math.abs(q2[1]-.5)<spread*.8) plume.push({x:x2,y:y2,k:1-(.04-q2[0])/.28,s:Math.random()});
        else if(r%2===0 && c%3===0) dots.push({x:x2,y:y2,s:Math.random()});
      }
    }
  }
  function draw(now,p,isDone){
    if(!W) return;
    g.clearRect(0,0,W,H);
    var et=exitAt ? clamp((now-exitAt)/1000,0,1) : 0, still=reduced;
    g.globalAlpha=1-et*et;
    var lift=function(o){ return et ? -et*et*(30+o.s*170) : 0; };
    var R=110, R2=R*R, i, o, dx, dy, hot;
    /* outside dots, woken by the pointer */
    g.fillStyle=C["--faint"];
    for(i=0;i<dots.length;i++){ o=dots[i]; dx=o.x-mx; dy=o.y-my; hot=dx*dx+dy*dy<R2;
      g.globalAlpha=(1-et*et)*(hot?.85:.28);
      g.fillText(hot&&!still ? rnd() : "·", o.x, o.y+lift(o)); }
    g.globalAlpha=1-et*et;
    /* the aircraft, written in from tail to nose */
    var front=p*1.14-.06, band=.085, groups={faint:[],soft:[],edge:[],ember:[],hot:[]};
    for(i=0;i<cells.length;i++){ o=cells[i];
      var t=o.u+o.j;
      dx=o.x-mx; dy=o.y-my; hot=!still && dx*dx+dy*dy<R2;
      if(et && o.s<et*1.4) { groups.ember.push([rnd(),o]); continue; }
      if(t>front) groups.faint.push(["·",o]);
      else if(t>front-band && !still) groups.ember.push([rnd(),o]);
      else if(hot) groups.hot.push([Math.random()<.3?rnd():o.ch,o]);
      else (o.edge?groups.edge:groups.soft).push([o.ch,o]);
    }
    function paint(list,color,alpha){
      g.fillStyle=color; var a=g.globalAlpha; g.globalAlpha=a*alpha;
      for(var n=0;n<list.length;n++) g.fillText(list[n][0], list[n][1].x, list[n][1].y+lift(list[n][1]));
      g.globalAlpha=a;
    }
    paint(groups.faint,C["--faint"],.55);
    paint(groups.soft,C["--dim"],.9);
    paint(groups.edge,C["--ice"],.95);
    paint(groups.hot,C["--ink"],1);
    paint(groups.ember,C["--ember"],1);
    /* afterburner once the last milestone lands */
    burn+=((isDone?1:0)-burn)*(still?1:.08);
    if(burn>.02){
      for(i=0;i<plume.length;i++){ o=plume[i];
        var flick=still?1:(.55+.45*Math.sin(now*.018+o.s*40));
        var a=burn*(.25+.75*o.k)*flick*(1-et*et);
        if(a<.05 || (!still && Math.random()>.5+o.k*.5)) continue;
        g.fillStyle=o.k>.72?C["--hi"]:C["--ember"];
        g.globalAlpha=Math.min(1,a*1.15); g.fillText(still?"=":(o.k>.72?"=≡*#="[(o.s*5+now*.03)%5|0]:"=~-*·"[(o.s*5+now*.02)%5|0]), o.x, o.y+lift(o));
      }
      g.globalAlpha=1;
    }
  }
  layout();
  w.addEventListener("resize",layout);
  w.addEventListener("sky:change",colours);
  if(d.fonts&&d.fonts.ready) d.fonts.ready.then(layout);
  loader.addEventListener("pointermove",function(e){ mx=e.clientX; my=e.clientY; });
  loader.addEventListener("pointerleave",function(){ mx=my=-1e4; });
  return { draw:draw, exit:function(t){ exitAt=t; } };
})();
var stepEls=$$("#loadSteps li");
function paintSteps(){
  var prev=STEPS.dom;
  stepEls.forEach(function(li){
    var k=li.getAttribute("data-k"), end=STEPS[k], b=li.lastElementChild, txt, cls="";
    if(shown>=end-.001){ txt="ok"; cls="ok"; }
    else if(shown>=prev-.001){ txt=String(Math.round(clamp((shown-prev)/(end-prev),0,.99)*100)).padStart(2,"0")+"%"; cls="run"; }
    else txt="--";
    if(b.textContent!==txt) b.textContent=txt;
    if(li.className!==cls) li.className=cls;
    prev=end;
  });
}
var fieldOn=true;
function fieldLoop(now){
  if(!fieldOn||!field) return;
  field.draw(now,shown,shown>=1);
  requestAnimationFrame(fieldLoop);
}
requestAnimationFrame(fieldLoop);

function tickLoader(){
  if(finished) return;
  shown+=(target-shown)*(reduced?1:0.09);
  if(target-shown<0.004) shown=target;
  var n=Math.round(shown*100);
  countEl.textContent=String(n).padStart(3,"0");
  barEl.style.transform="scaleX("+shown+")";
  paintSteps();
  /* the note names the step in progress, not the one just finished */
  var note=NOTES.end; for(var k in NOTES){ if(STEPS[k] && shown<STEPS[k]-0.001){ note=NOTES[k]; break; } }
  if(noteEl.textContent!==note) noteEl.textContent=note;
  var minTime=reduced?0:1300;
  var now=performance.now();
  if(shown>=1 && !fullAt) fullAt=now;
  /* let the afterburner light for a beat before the wipe */
  if(shown>=1 && now-bootStart>minTime && now-fullAt>(reduced?0:520)){ finishLoader(); return; }
  requestAnimationFrame(tickLoader);
}
function finishLoader(){
  finished=true;
  setTimeout(function(){
    loader.classList.add("out");
    if(field) field.exit(performance.now());
    BOOT.ready=true;
    w.dispatchEvent(new Event("boot:done"));
    setTimeout(function(){ root.classList.remove("loading"); if(startHash) jumpTo(startHash,true); },reduced?0:650);
    setTimeout(function(){ loader.style.display="none"; fieldOn=false; },reduced?0:1150);
  },reduced?0:220);
}
BOOT.mark("dom");
if(d.fonts&&d.fonts.ready) d.fonts.ready.then(function(){ BOOT.mark("fonts"); fitName(); });
else BOOT.mark("fonts");
if(typeof THREE==="undefined"){ BOOT.mark("three"); BOOT.mark("model"); BOOT.mark("frame"); }
/* never trap anyone behind the loader */
setTimeout(function(){ ["three","model","frame"].forEach(BOOT.mark); },7000);
requestAnimationFrame(tickLoader);

/* ---------------------------------------------------------
   Intro: scroll progress drives the copy and the HUD
   --------------------------------------------------------- */
var intro=$("#top"), stage=$("#stage");
var phases=$$(".phase"), dots=$$("#dots span"), hint=$("#hint"), hudName=$("#hudName");
var fl=$("#fl"), ruler=$("#altRuler");
/* clouds: each layer moves at its own rate; the tile is 900px tall so the offset wraps */
var cloudLayers={};
function clouds(sel,y){
  if(reduced) return;
  (cloudLayers[sel]=cloudLayers[sel]||$$(sel+" .clouds i")).forEach(function(l,i){ l.style.translate="0 "+(-((y*[.05,.12,.22][i])%900)).toFixed(1)+"px"; });
}
var entry=reduced?1:0, entryStart=0;
w.addEventListener("boot:done",function(){ entryStart=performance.now(); });

/* ---------------------------------------------------------
   First visit: the intro is "held". Native scrolling is off and
   wheel / touch / keys drive the flight directly, so a fast flick
   can't skip it (Safari keeps momentum going through scrollTo, so
   fighting native scroll doesn't work). Released once the jet has
   flown off; after that the page scrolls normally.
   --------------------------------------------------------- */
var held=false, vT=0, animP=null;
function span(){ return Math.max(1,intro.offsetHeight-w.innerHeight); }
function introP(){
  if(held) return vT;
  return clamp((w.scrollY-intro.offsetTop)/span(),0,1);
}
w.introP=introP;
function hold(on){
  held=on; root.classList.toggle("held",on);
  if(on) vT=clamp((w.scrollY-intro.offsetTop)/span(),0,1);
}
w.addEventListener("boot:done",function(){
  if(!reduced && !startHash && typeof THREE!=="undefined") hold(true);
});
/* the copy follows the aircraft's own (smoothed, speed-capped) progress */
w.setIntroAnim=function(p){
  animP=p;
  if(held && vT>=.999 && p>=.985) hold(false);
  renderIntro();
};
function nudge(px){
  vT=clamp(vT+px/span(),0,1);
  w.scrollTo(0,Math.round(intro.offsetTop+vT*span()));
  renderIntro();
}
function loading(){ return root.classList.contains("loading"); }
d.addEventListener("wheel",function(e){
  if(loading()){ e.preventDefault(); return; }
  if(!held) return;
  e.preventDefault();
  nudge(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?w.innerHeight:1));
},{passive:false});
var touchY=null;
d.addEventListener("touchstart",function(e){ touchY=e.touches[0].clientY; },{passive:true});
d.addEventListener("touchmove",function(e){
  if(loading()){ e.preventDefault(); return; }
  if(!held||touchY===null) return;
  e.preventDefault();
  var y=e.touches[0].clientY; nudge((touchY-y)*1.8); touchY=y;
},{passive:false});
d.addEventListener("keydown",function(e){
  if(!held||e.altKey||e.metaKey||e.ctrlKey) return;
  var vh=w.innerHeight, m={ArrowDown:90,ArrowUp:-90,PageDown:vh*.9,PageUp:-vh*.9," ":e.shiftKey?-vh*.9:vh*.9,End:1e6,Home:-1e6};
  if(!(e.key in m)) return;
  var t=e.target; if(t&&(t.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
  e.preventDefault(); nudge(m[e.key]);
});

function renderIntro(){
  var p=animP!==null?animP:introP();
  if(!reduced && entryStart){ entry=clamp((performance.now()-entryStart)/900,0,1); }
  var e=1-Math.pow(1-entry,3);
  var active=0;
  phases.forEach(function(el,i){
    var a=parseFloat(el.dataset["in"]), b=parseFloat(el.dataset.out);
    var op=smooth(a,a+.05,p)*(1-smooth(b-.05,b,p));
    if(i===0) op*=e;
    var mid=(a+b)/2, y=(1-op)*34*(p<mid?1:-1);
    if(i===0) y+= (1-e)*40;
    el.style.opacity=op.toFixed(3);
    el.style.transform="translate3d(0,"+y.toFixed(1)+"px,0)";
    el.style.visibility=op<0.01?"hidden":"visible";
    if(op>0.5) active=i;
  });
  dots.forEach(function(s,i){ s.classList.toggle("on",i===active); });
  hint.style.opacity=(1-smooth(.01,.05,p))*e;
  hudName.classList.toggle("on",p>.17);
  /* climb to Rafale cruise: FL400 */
  fl.textContent=String(Math.min(400,Math.round(p/.985*400))).padStart(3,"0");
  ruler.style.setProperty("--alt",((1-p)*100).toFixed(1)+"%");
  /* climbing: the clouds sink past the jet */
  clouds(".stage",-p*2600);
}

/* the surname is set wide; scale it so it always fits the screen */
var fitEl=$("#fitName");
function fitName(){
  if(!fitEl) return;
  fitEl.style.fontSize="";
  var max=stage.clientWidth-2*parseFloat(getComputedStyle(fitEl.parentNode.parentNode).left||0);
  var wNow=fitEl.scrollWidth;
  if(wNow>max&&wNow>0){
    var fs=parseFloat(getComputedStyle(fitEl).fontSize);
    fitEl.style.fontSize=(fs*max/wNow*0.985).toFixed(1)+"px";
  }
}

/* ---------------------------------------------------------
   After the intro: progress bar, rail, active section
   --------------------------------------------------------- */
var site=$("#site"), body=d.body, prog=$("#prog");
var sections=$$(".sec[id]"), links=$$("#navList a.nl"), ind=$("#ind");
var pill=$("#pill"), pillN=$("#pillN"), pillT=$("#pillT");
var railFl=$("#railFl"), railRuler=$("#railRuler");
var current=null;

function setActive(id){
  if(id===current) return; current=id;
  links.forEach(function(a){
    var on=a.getAttribute("href")==="#"+id;
    a.classList.toggle("on",on);
    if(on){
      a.setAttribute("aria-current","true");
      ind.style.transform="translateY("+(a.parentNode.offsetTop+(a.offsetHeight-22)/2)+"px)";
    } else a.removeAttribute("aria-current");
  });
  var s=d.getElementById(id);
  if(s){ pillN.textContent=s.dataset.n; pillT.textContent=s.dataset.t; }
}

function onScroll(){
  renderIntro();
  var top=site.getBoundingClientRect().top;
  body.classList.toggle("past",top<w.innerHeight*0.35);
  var siteTop=site.offsetTop, max=root.scrollHeight-w.innerHeight-siteTop;
  var pp=clamp((w.scrollY-siteTop)/Math.max(max,1),0,1);
  prog.style.transform="scaleX("+pp.toFixed(4)+")";
  /* the page is the descent from cruise: FL400 at About, touchdown at Contact */
  var fl2=Math.round((1-pp)*40)*10;
  railFl.textContent=fl2?"FL "+String(fl2).padStart(3,"0"):"touchdown";
  railRuler.style.setProperty("--alt",(pp*100).toFixed(1)+"%");
  clouds(".site",w.scrollY-siteTop);
  /* the section crossing 40% of the viewport is the active one */
  var line=w.innerHeight*0.4, id=sections[0].id;
  for(var i=0;i<sections.length;i++){
    if(sections[i].getBoundingClientRect().top<=line) id=sections[i].id;
  }
  setActive(id);
}
var ticking=false;
w.addEventListener("scroll",function(){
  if(!ticking){ ticking=true; requestAnimationFrame(function(){ ticking=false; onScroll(); }); }
},{passive:true});
w.addEventListener("resize",function(){ fitName(); onScroll(); });
(function loop(){ if(entry<1){ renderIntro(); requestAnimationFrame(loop); } })();

/* navigation */
function jumpTo(hash,instant){
  if(held) hold(false); /* the rail and links always go where they're asked */
  var el=hash==="#top"?intro:d.getElementById(hash.slice(1));
  if(!el) return;
  var y=hash==="#top"?0:el.getBoundingClientRect().top+w.scrollY;
  w.scrollTo({top:y,behavior:(instant||reduced)?"auto":"smooth"});
}
$$('a[href^="#"]').forEach(function(a){
  a.addEventListener("click",function(e){
    var h=a.getAttribute("href"); if(h.length<2) return;
    e.preventDefault(); setNav(false); jumpTo(h);
    if(history.replaceState) history.replaceState(null,"",h==="#top"?location.pathname:h);
  });
});

/* mobile: the rail becomes a drawer opened from a floating pill */
function setNav(open){
  body.classList.toggle("nav-open",open);
  pill.setAttribute("aria-expanded",open?"true":"false");
  if(open){ var f=$("#navList a.nl.on")||links[0]; setTimeout(function(){ f.focus(); },250); }
}
pill.addEventListener("click",function(){ setNav(!body.classList.contains("nav-open")); });
$("#railClose").addEventListener("click",function(){ setNav(false); pill.focus(); });
$("#scrim").addEventListener("click",function(){ setNav(false); });
d.addEventListener("keydown",function(e){ if(e.key==="Escape"&&body.classList.contains("nav-open")){ setNav(false); pill.focus(); } });

/* ---------------------------------------------------------
   Section behaviour
   --------------------------------------------------------- */
function once(el,fn,thr,margin){
  if(!el) return;
  if(!("IntersectionObserver" in w)||reduced){ fn(); return; }
  var io=new IntersectionObserver(function(en){ if(en[0].isIntersecting){ fn(); io.disconnect(); } },{threshold:thr||0.25,rootMargin:margin||"0px"});
  io.observe(el);
}

/* headings: the one motion on the page — each title rises into place */
$$(".sh").forEach(function(h){ once(h,function(){ h.classList.add("in"); },0.4); });
/* contrail dividers: a jet draws the line as the top of each section comes up */
$$(".sec + .sec").forEach(function(s){ once(s,function(){ s.classList.add("flown"); },0,"0px 0px -18% 0px"); });

/* count-up figures */
function countUp(el,to,dec,sep,suf,dur){
  var t0=performance.now();
  function fmt(v){
    var s=v.toFixed(dec);
    if(sep) s=s.replace(/\B(?=(\d{3})+(?!\d))/g,",");
    return s+(suf?"<small>"+suf+"</small>":"");
  }
  if(reduced){ el.innerHTML=fmt(to); return; }
  (function f(n){
    var k=clamp((n-t0)/dur,0,1), e=1-Math.pow(1-k,3);
    el.innerHTML=fmt(to*e);
    if(k<1) requestAnimationFrame(f);
  })(t0);
}
once($("#stats"),function(){
  $$("#stats b").forEach(function(b){
    countUp(b,parseFloat(b.dataset.count),parseInt(b.dataset.dec||"0",10),!!b.dataset.sep,b.dataset.suffix||"",1400);
  });
},0.35);
once($("#cov"),function(){
  $("#covFill").style.transform="scaleX(.9978)";
  var n=$("#covNum"), t0=performance.now();
  if(reduced){ n.textContent="99.78%"; return; }
  (function f(t){ var k=clamp((t-t0)/1400,0,1), e=1-Math.pow(1-k,3);
    n.textContent=(99.78*e).toFixed(2)+"%"; if(k<1) requestAnimationFrame(f); })(t0);
},0.5);

/* experience: one dataset drives the diagram, the detail card and the mobile timeline */
var ROLES={
  "p-nucurrent":{t:"NuCurrent Inc.",when:"Jul 2026 – Dec 2026 · ongoing",c:"var(--ember)",
    s:"Wireless power engineering intern · Bengaluru, Karnataka",
    b:["Work on GenA, NuCurrent's in-house applied-AI EDA platform, which simulates circuit, thermal and EMI interactions to make wireless power antenna design dramatically faster.",
       "Developed voxel meshing features for GenA Magnetics, and contributed to the in-house Numag electromagnetic solver — improving coil geometry handling and simulation accuracy.",
       "Hands-on hardware and firmware testing of prototype products using Qi and NFC-based wireless charging."]},
  "p-allegro":{t:"Allegro MicroSystems",when:"Jun 2024 – Aug 2024",c:"var(--soft)",
    s:"Analog design intern · Hyderabad, Telangana",
    b:["Characterised more than 40 BCD devices across channel lengths in Cadence Virtuoso and Spectre X, sweeping DC, AC and transient.",
       "Extracted and validated threshold voltage, on-resistance and switching metrics across PVT variation.",
       "Automated the simulation data extraction and analysis workflow.",
       "Compiled the device datasheets and characterisation reports the analog design and verification teams worked from."]},
  "p-bits":{t:"BITS Pilani",when:"Oct 2022 – May 2027",c:"var(--ice)",
    s:"B.E. (Hons.) Electronics & Communication with M.Sc. (Hons.) Mathematics · Pilani, Rajasthan",
    b:["A dual degree that runs signals, devices and VLSI alongside probability, estimation and optimisation.",
       "The mathematics half is what makes the fault-simulation and estimator work on this site possible.",
       "Still ongoing — the reference clock everything else on this diagram is measured against."]}
};
var ORDER=["p-nucurrent","p-allegro","p-bits"];
function el(tag,cls,txt){ var e=d.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
function roleBlock(id,wrap){
  var r=ROLES[id];
  var a=el("div"); a.appendChild(el("div","when",r.when)); a.appendChild(el("h3",null,r.t)); a.appendChild(el("div","where",r.s));
  var ul=el("ul","mk work"); r.b.forEach(function(x){ ul.appendChild(el("li",null,x)); });
  wrap.appendChild(a); wrap.appendChild(ul);
}
var readout=$("#readout"), timing=$("#timing"), rbtns=$$(".role-btn"), pulses=$$(".pulse");
function showRole(id){
  readout.innerHTML=""; roleBlock(id,readout);
  timing.classList.add("has-sel");
  pulses.forEach(function(p){ p.setAttribute("aria-pressed",p.id===id?"true":"false"); });
  rbtns.forEach(function(b){ b.setAttribute("aria-selected",b.dataset.role===id?"true":"false"); });
}
rbtns.forEach(function(b){ b.addEventListener("click",function(){ showRole(b.dataset.role); }); });
pulses.forEach(function(p){
  p.addEventListener("click",function(){ showRole(p.id); });
  p.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); showRole(p.id); } });
});
showRole(ORDER[0]);
(function(){
  var list=$("#rlist"), tl=el("div","tl");
  ORDER.forEach(function(id,i){
    var it=el("div","tli"+(i===0?" now":"")); it.style.setProperty("--c",ROLES[id].c);
    it.appendChild(el("div","when",ROLES[id].when)); it.appendChild(el("h3",null,ROLES[id].t)); it.appendChild(el("div","where",ROLES[id].s));
    var ul=el("ul","mk work"); ROLES[id].b.forEach(function(x){ ul.appendChild(el("li",null,x)); }); it.appendChild(ul);
    tl.appendChild(it);
  });
  list.appendChild(tl);
  var ticks=$("#ticks"), NS="http://www.w3.org/2000/svg", T0=2022.75, T1=2027.45, X0=60, X1=975;
  [2023,2024,2025,2026,2027].forEach(function(y){
    var x=X0+(y-T0)/(T1-T0)*(X1-X0);
    var l=d.createElementNS(NS,"line");
    l.setAttribute("x1",x); l.setAttribute("x2",x); l.setAttribute("y1",12); l.setAttribute("y2",205);
    l.setAttribute("class","axis"); l.setAttribute("stroke-dasharray","2 6"); ticks.appendChild(l);
    var t=d.createElementNS(NS,"text");
    t.setAttribute("x",x); t.setAttribute("y",228); t.setAttribute("class","axis-lbl");
    t.setAttribute("text-anchor","middle"); t.textContent=y; ticks.appendChild(t);
  });
})();

/* photo strip: drag to scroll with a mouse; touch scrolls natively */
(function(){
  var s=$("#strip"); if(!s) return;
  var down=false, x0=0, l0=0, moved=0;
  s.addEventListener("pointerdown",function(e){
    if(e.pointerType!=="mouse") return;
    down=true; moved=0; x0=e.clientX; l0=s.scrollLeft; s.classList.add("drag");
  });
  w.addEventListener("pointermove",function(e){
    if(!down) return; var dx=e.clientX-x0; moved=Math.max(moved,Math.abs(dx)); s.scrollLeft=l0-dx;
  });
  w.addEventListener("pointerup",function(){ if(down){ down=false; s.classList.remove("drag"); } });
})();

/* the wafer in About: a die map in the sky's colours, turning slowly; redrawn when the sky changes */
(function(){
  var c=$("#wafer"); if(!c) return;
  var x=c.getContext("2d"), W=c.width, R=W/2, cell=W/11;
  function draw(){
    var night=root.getAttribute("data-sky")==="night";
    x.clearRect(0,0,W,W);
    x.save(); x.beginPath(); x.arc(R,R,R-2,0,Math.PI*2); x.clip();
    var g=x.createRadialGradient(R*0.7,R*0.6,10,R,R,R);
    g.addColorStop(0,night?"#2A3C55":"#F4F8FA"); g.addColorStop(1,night?"#16243A":"#C9D6DE");
    x.fillStyle=g; x.fillRect(0,0,W,W);
    var hiC=tok("--hi"), iceC=tok("--ice");
    for(var gy=0;gy<W;gy+=cell){
      for(var gx=0;gx<W;gx+=cell){
        var cx=gx+cell/2, cy=gy+cell/2, dist=Math.hypot(cx-R,cy-R);
        if(dist>R-cell*0.55) continue;
        /* thin-film sheen: hue drifts diagonally across the wafer, kept soft */
        var t=(gx+gy)/(2*W), hue=170+t*60, light=night?24+8*Math.sin(t*6+gx*0.01):80+6*Math.sin(t*6+gx*0.01);
        x.fillStyle="hsl("+hue.toFixed(0)+","+(night?20:38)+"%,"+light.toFixed(1)+"%)";
        x.fillRect(gx+2,gy+2,cell-4,cell-4);
        x.fillStyle="hsla("+hue.toFixed(0)+",30%,"+(night?light+12:light-14).toFixed(1)+"%,.35)";
        var rows=3+((gx*7+gy*3)%4);
        for(var r=0;r<rows;r++) x.fillRect(gx+7,gy+8+r*(cell-16)/rows,cell-14,2);
        x.globalAlpha=.7;
        if((gx*13+gy*7)%9===0){ x.fillStyle=hiC; x.fillRect(gx+cell-12,gy+6,5,5); }
        if((gx*5+gy*11)%11===0){ x.fillStyle=iceC; x.fillRect(gx+7,gy+cell-12,8,4); }
        x.globalAlpha=1;
      }
    }
    /* the orientation flat at the bottom, cut to the page colour */
    x.fillStyle=tok("--bg"); x.fillRect(0,W-22,W,22);
    x.restore();
  }
  draw(); w.addEventListener("sky:change",draw);
})();

/* IST clock in the HUD */
(function(){
  var c=$("#clock"); if(!c) return;
  function t(){ try{ c.textContent="IST "+new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Kolkata"}).format(new Date()); }catch(e){} }
  t(); setInterval(function(){ t(); if(w.SKY) SKY.set(); },30000);
})();

fitName(); onScroll();
})();
