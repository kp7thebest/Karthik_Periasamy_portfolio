/* =========================================================
   Text that moves: measured once with canvas, laid out in JS.
   1. About: the copy reflows around a wafer you can drag.
   2. Contact: the headline's letters thicken under the pointer.
   ========================================================= */
(function(){
"use strict";
var d=document, w=window;
var reduced=w.matchMedia("(prefers-reduced-motion: reduce)").matches;
function $(s,c){ return (c||d).querySelector(s); }
function clamp(v,a,b){ return Math.min(b,Math.max(a,v)); }

/* ---------------------------------------------------------
   1. About: line-by-line reflow around a moving circle
   --------------------------------------------------------- */
(function(){
  var about=$(".about"), wafer=$(".about .wafer");
  var paras=about ? [].slice.call(about.querySelectorAll(":scope > p")) : [];
  if(!about||!wafer||paras.length<2) return;
  var meas=d.createElement("canvas").getContext("2d");
  if(!meas||!meas.measureText) return;

  var flow=d.createElement("div"); flow.className="flow"; flow.setAttribute("aria-hidden","true");
  var read=d.createElement("p"); read.className="flow-read";
  read.innerHTML='<span id="flowMs">// reflowed in 0.00 ms</span> <span>· 0 DOM reads</span> <span class="flow-hint" id="flowHint">· tap or drag the wafer</span>';
  about.insertBefore(flow,paras[0]);
  flow.appendChild(wafer);
  about.insertBefore(read,paras[1].nextSibling);
  about.classList.add("reflow");
  paras.forEach(function(p){ p.classList.add("sr-only"); });
  var msEl=$("#flowMs"), hintEl=$("#flowHint");

  /* prepared state: words with widths, per paragraph */
  var blocks=[], W=0, R=0, gap=0, pool=[], used=0, height=0;
  var pos={x:0,y:0}, anchor={x:.72,y:.42}, paused=true, drag=null, t0=performance.now(), tPause=t0; /* still until someone touches it */

  function prepare(){
    W=flow.clientWidth; R=wafer.offsetWidth/2;
    gap=clamp(W*.025,12,22);
    blocks=paras.map(function(p,i){
      var cs=getComputedStyle(p);
      var font=cs.fontStyle+" "+cs.fontWeight+" "+cs.fontSize+" "+cs.fontFamily;
      meas.font=font;
      var size=parseFloat(cs.fontSize), lh=parseFloat(cs.lineHeight); if(!lh) lh=size*1.4;
      var words=p.textContent.replace(/\s+/g," ").trim().split(" ");
      return {
        cls:i===0?"ln lede":"ln", lh:lh, after:i===0?26:0,
        space:meas.measureText(" ").width,
        words:words, widths:words.map(function(t){ return meas.measureText(t).width; })
      };
    });
  }

  /* free horizontal runs on a line band [y,y+lh] beside the circle */
  function runs(y,lh){
    var m=gap, cy=pos.y, cx=pos.x, rr=R+m;
    var near=clamp(cy,y,y+lh), dy=Math.abs(cy-near);
    if(dy>=rr) return [[0,W]];
    var half=Math.sqrt(rr*rr-dy*dy), out=[];
    var L=[0,cx-half], Rr=[cx+half,W], lw=L[1]-L[0], rw=Rr[1]-Rr[0];
    /* text on both sides only when both sides make a readable column */
    var min=Math.max(200,W*.3);
    if(lw>=min && rw>=min) return [L,Rr];
    if(Math.max(lw,rw)<56) return [];
    return [lw>=rw?L:Rr];
  }

  function line(cls,txt,x,y){
    var el=pool[used];
    if(!el){ el=d.createElement("span"); pool.push(el); flow.appendChild(el); }
    if(el.className!==cls) el.className=cls;
    if(el.textContent!==txt) el.textContent=txt;
    var tr="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px)";
    if(el.style.transform!==tr) el.style.transform=tr;
    if(el.style.display) el.style.display="";
    el.style.transitionDelay=Math.min(used*28,600)+"ms";
    used++;
  }

  function layout(){
    var t=performance.now(); used=0;
    var y=0;
    for(var b=0;b<blocks.length;b++){
      var B=blocks[b], i=0, n=B.words.length, guard=0;
      while(i<n && guard++<400){
        var rs=runs(y,B.lh);
        for(var r=0;r<rs.length && i<n;r++){
          var x0=rs[r][0], room=rs[r][1]-rs[r][0]-2, wsum=0, start=i;
          while(i<n){
            var add=B.widths[i]+(i>start?B.space:0);
            /* a word that won't fit waits for the next run; only an unobstructed line may be overfilled */
            if(wsum+add>room && !(i===start && room>=W*.9)) break;
            wsum+=add; i++;
          }
          if(i>start) line(B.cls,B.words.slice(start,i).join(" "),x0,y);
        }
        y+=B.lh;
      }
      y+=B.after;
    }
    height=Math.max(y-blocks[blocks.length-1].after, pos.y+R);
    for(var k=used;k<pool.length;k++) pool[k].style.display="none";
    flow.style.height=height.toFixed(0)+"px";
    var ms=performance.now()-t;
    msEl.textContent="// reflowed in "+(ms<.1?"< 0.1":ms.toFixed(2))+" ms";
  }

  function place(now){
    var mobile=W<620;
    var ax=W*anchor.x, ay=Math.max(height,R*2)*anchor.y;
    var tt=(paused?tPause:now)-t0;
    var wx=reduced?0:Math.sin(tt*.00021)*W*(mobile?.12:.16);
    var wy=reduced?0:Math.sin(tt*.00029+1.3)*R*(mobile?.5:.7);
    var mx=mobile?R:R*.55; /* on phones the wafer stays inside the column */
    pos.x=clamp(ax+wx,mx,W-mx);
    pos.y=clamp(ay+wy,R*.6,Math.max(R*.6,height-R*.4));
    wafer.style.transform="translate("+(pos.x-R).toFixed(1)+"px,"+(pos.y-R).toFixed(1)+"px)";
  }

  /* dragging: the anchor moves with the pointer, the wobble carries on */
  wafer.addEventListener("pointerdown",function(e){
    drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,ox:pos.x,oy:pos.y,moved:false};
    wafer.setPointerCapture(e.pointerId); wafer.classList.add("grab"); e.preventDefault();
  });
  wafer.addEventListener("pointermove",function(e){
    if(!drag||e.pointerId!==drag.id) return;
    var dx=e.clientX-drag.sx, dy=e.clientY-drag.sy;
    if(Math.abs(dx)+Math.abs(dy)>4) drag.moved=true;
    var mxx=W<620?R:R*.55, nx=clamp(drag.ox+dx,mxx,W-mxx), ny=clamp(drag.oy+dy,R*.6,Math.max(R*.6,height-R*.4));
    /* solve for the anchor that puts the wafer under the finger right now */
    var tt=(paused?tPause:performance.now())-t0, mobile=W<620;
    var wx=reduced?0:Math.sin(tt*.00021)*W*(mobile?.12:.16);
    var wy=reduced?0:Math.sin(tt*.00029+1.3)*R*(mobile?.5:.7);
    anchor.x=(nx-wx)/W; anchor.y=(ny-wy)/Math.max(height,R*2);
    kick();
  });
  function end(e){
    if(!drag||e.pointerId!==drag.id) return;
    /* a tap toggles the drift; letting go after a drag sets it drifting */
    var next=drag.moved ? false : !paused;
    if(!reduced && next!==paused){
      paused=next;
      if(paused) tPause=performance.now(); else t0+=performance.now()-tPause;
      hintEl.textContent=paused?"· paused, tap to drift":"· drifting, tap to pause";
    }
    drag=null; wafer.classList.remove("grab"); kick();
  }
  wafer.addEventListener("pointerup",end);
  wafer.addEventListener("pointercancel",end);

  var visible=false, raf=0;
  function frame(now){
    raf=0;
    place(now); layout();
    if(visible && (!paused || drag)) raf=requestAnimationFrame(frame);
  }
  function kick(){ if(!raf) raf=requestAnimationFrame(frame); }

  function reprep(){ prepare(); place(performance.now()); layout(); place(performance.now()); layout(); }
  reprep();
  if(d.fonts&&d.fonts.ready) d.fonts.ready.then(reprep);
  var rt; w.addEventListener("resize",function(){ clearTimeout(rt); rt=setTimeout(reprep,80); });

  if("IntersectionObserver" in w){
    new IntersectionObserver(function(es){
      es.forEach(function(e){
        visible=e.isIntersecting;
        if(visible){ flow.classList.add("in"); kick(); }
      });
    },{rootMargin:"80px 0px"}).observe(flow);
  } else { visible=true; flow.classList.add("in"); kick(); }
})();

/* ---------------------------------------------------------
   2. Contact: per-letter weight follows the pointer
   --------------------------------------------------------- */
(function(){
  var h=$(".contact .big"); if(!h) return;
  var fine=w.matchMedia("(hover:hover) and (pointer:fine)").matches;
  if(!fine||reduced) return;
  /* wrap every letter, keeping the second line's span */
  var letters=[];
  [].slice.call(h.childNodes).forEach(function(node){
    var host=node.nodeType===3 ? null : node, txt=node.textContent;
    var frag=d.createDocumentFragment();
    txt.split("").forEach(function(ch){
      var s=d.createElement("i"); s.className="kl"; s.textContent=ch;
      if(ch===" ") s.innerHTML="&nbsp;";
      frag.appendChild(s); letters.push(s);
    });
    if(host){ host.textContent=""; host.appendChild(frag); } else h.replaceChild(frag,node);
  });
  h.setAttribute("aria-label","Get in touch.");
  var centres=[], mx=-1e4, my=-1e4, cur=letters.map(function(){ return 0; }), raf=0;
  function measure(){
    centres=letters.map(function(s){ var r=s.getBoundingClientRect(); return [r.left+r.width/2+w.scrollX, r.top+r.height/2+w.scrollY]; });
  }
  function tick(){
    raf=0; var live=false, sx=w.scrollX, sy=w.scrollY;
    for(var i=0;i<letters.length;i++){
      var dx=centres[i][0]-sx-mx, dy=(centres[i][1]-sy-my)*1.4;
      var target=Math.max(0,1-Math.sqrt(dx*dx+dy*dy)/260);
      cur[i]+=(target-cur[i])*.18;
      if(Math.abs(target-cur[i])>.002) live=true;
      var wg=Math.round(800-cur[i]*420), wd=Math.round(140-cur[i]*22);
      letters[i].style.fontVariationSettings='"wdth" '+wd+',"wght" '+wg;
    }
    if(live) raf=requestAnimationFrame(tick);
  }
  measure();
  if(d.fonts&&d.fonts.ready) d.fonts.ready.then(measure);
  w.addEventListener("resize",measure);
  h.addEventListener("pointerenter",measure);
  h.addEventListener("pointermove",function(e){ mx=e.clientX; my=e.clientY; if(!raf) raf=requestAnimationFrame(tick); });
  h.addEventListener("pointerleave",function(){ mx=my=-1e4; if(!raf) raf=requestAnimationFrame(tick); });
})();

})();
