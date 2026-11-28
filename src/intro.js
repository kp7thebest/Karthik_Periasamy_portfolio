/* =========================================================
   Intro: the Rafale, flown by the scrollbar.
   Scroll position picks a point on a camera path around the
   aircraft; the afterburner and the airflow follow the same
   progress. At the end it accelerates past the camera.
   ========================================================= */
(function(){
"use strict";
var BOOT=window.BOOT||{mark:function(){}};
if(typeof THREE==="undefined"){ BOOT.mark("three"); BOOT.mark("model"); BOOT.mark("frame"); return; }
BOOT.mark("three");

var cvs=document.getElementById("jet"), stage=document.getElementById("stage"), intro=document.getElementById("top");
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var renderer;
try{
  renderer=new THREE.WebGLRenderer({canvas:cvs,antialias:true,alpha:true,powerPreference:"high-performance"});
}catch(e){
  console.warn("WebGL unavailable; the intro runs as text only.",e);
  BOOT.mark("model"); BOOT.mark("frame"); return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.setClearColor(0x000000,0);

var scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xCDEEF4,10,34);
var camera=new THREE.PerspectiveCamera(36,1,0.05,120);

/* light: sky above, horizon below, the sun as key, sky-coloured fill, a rim from ahead for the final pass.
   Colours come from the current sky (see applySky). */
var hemi=new THREE.HemisphereLight(0xD2E8F7,0x1A1C20,0.55); scene.add(hemi);
scene.add(new THREE.AmbientLight(0xFFFFFF,0.25));
var key=new THREE.DirectionalLight(0xF3B88E,1.05); key.position.set(5,4,3); scene.add(key);
var fill=new THREE.DirectionalLight(0x9CCBEA,0.95); fill.position.set(-5,1.5,4); scene.add(fill);
var rim=new THREE.DirectionalLight(0xFFFFFF,0.7); rim.position.set(0,3,-8); scene.add(rim);

/* ---- airflow: thin streaks that rush past faster as power comes up ---- */
var N=380, seg=new Float32Array(N*6), meta=[];
for(var i=0;i<N;i++){
  var px=(Math.random()-.5)*28, py=(Math.random()-.5)*14, pz=-36+Math.random()*52;
  if(Math.abs(px)<1.8&&Math.abs(py)<1.0) px+=px<0?-2.4:2.4;    /* keep them off the airframe */
  meta.push({x:px,y:py,z:pz,l:.4+Math.random()*1.2});
}
var lgeo=new THREE.BufferGeometry(); lgeo.setAttribute("position",new THREE.BufferAttribute(seg,3));
var lmat=new THREE.LineBasicMaterial({color:0xFFFFFF,transparent:true,opacity:.12,depthWrite:false,fog:true});
var streaks=new THREE.LineSegments(lgeo,lmat); scene.add(streaks);
function stepStreaks(speed){
  for(var i=0;i<N;i++){
    var m=meta[i]; m.z+=speed; if(m.z>16) m.z-=52;
    var len=m.l*(0.25+speed*18), o=i*6;
    seg[o]=m.x; seg[o+1]=m.y; seg[o+2]=m.z;
    seg[o+3]=m.x; seg[o+4]=m.y; seg[o+5]=m.z-len;
  }
  lgeo.attributes.position.needsUpdate=true;
}

/* ---- aircraft rig (nose toward -Z, nozzles toward +Z) ---- */
var jet=new THREE.Group(), body=new THREE.Group();
body.position.z=-2.15; jet.add(body); scene.add(jet);

var PLUME_LEN=3.4;
function canvasTex(w,h,draw){ var c=document.createElement("canvas"); c.width=w; c.height=h; draw(c.getContext("2d")); return new THREE.CanvasTexture(c); }
var GLOW=canvasTex(256,256,function(x){
  var g=x.createRadialGradient(128,128,0,128,128,128);
  g.addColorStop(0,"rgba(255,255,240,1)"); g.addColorStop(.16,"rgba(255,236,170,.96)");
  g.addColorStop(.40,"rgba(255,160,70,.72)"); g.addColorStop(.68,"rgba(240,96,60,.26)");
  g.addColorStop(1,"rgba(230,80,50,0)"); x.fillStyle=g; x.fillRect(0,0,256,256);
});
var PLUME=canvasTex(16,256,function(x){
  var g=x.createLinearGradient(0,256,0,0);
  g.addColorStop(0,"rgba(255,250,225,.95)"); g.addColorStop(.09,"rgba(255,222,140,.88)");
  g.addColorStop(.30,"rgba(255,150,60,.55)"); g.addColorStop(.58,"rgba(240,96,60,.22)");
  g.addColorStop(1,"rgba(230,80,50,0)"); x.fillStyle=g; x.fillRect(0,0,16,256);
});
/* contrail: starts a little behind the nozzle, widens and fades out */
var TRAIL_LEN=16;
var TRAIL=canvasTex(16,256,function(x){
  var g=x.createLinearGradient(0,256,0,0);
  g.addColorStop(0,"rgba(255,255,255,0)"); g.addColorStop(.06,"rgba(255,255,255,.85)");
  g.addColorStop(.45,"rgba(255,255,255,.45)"); g.addColorStop(1,"rgba(255,255,255,0)");
  x.fillStyle=g; x.fillRect(0,0,16,256);
});
function makeBurner(){
  var g=new THREE.Group();
  var disc=new THREE.Mesh(new THREE.CircleGeometry(.30,36),new THREE.MeshBasicMaterial({map:GLOW,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  disc.position.z=.04; g.add(disc);
  var plume=new THREE.Mesh(new THREE.ConeGeometry(.17,PLUME_LEN,26,1,true),new THREE.MeshBasicMaterial({map:PLUME,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  plume.rotation.x=Math.PI/2; g.add(plume);
  var dias=[];
  for(var k=0;k<4;k++){
    var dm=new THREE.Mesh(new THREE.SphereGeometry(.085,14,10),new THREE.MeshBasicMaterial({color:0xFFE9C4,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
    dm.scale.set(1,1,2.1); g.add(dm); dias.push(dm);
  }
  var light=new THREE.PointLight(0xFFA040,.4,7); light.position.z=.26; g.add(light);
  var trail=new THREE.Mesh(new THREE.CylinderGeometry(.55,.07,TRAIL_LEN,18,1,true),new THREE.MeshBasicMaterial({map:TRAIL,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
  trail.rotation.x=Math.PI/2; trail.position.z=.5+TRAIL_LEN/2; g.add(trail);
  g.userData={disc:disc,plume:plume,dias:dias,light:light,trail:trail};
  glowMats.push(disc.material,plume.material); dias.forEach(function(dm){ glowMats.push(dm.material); });
  return g;
}
var burners=[], glowMats=[], night=false;
function setBurn(b,t,trailK){
  /* by day the plume is drawn as a solid cone, so keep it a short flame: a long one reaches past the
     camera in the nozzle close-up and turns into two flat beams across the copy */
  var flick=.93+.07*Math.sin(t*29)+.04*Math.sin(t*47.3), len=.34+b*(night?1.25:.38), day=night?1:.6;
  burners.forEach(function(br){
    var u=br.userData;
    u.plume.scale.set(.72+b*.55,len,.72+b*.55);
    u.plume.position.z=.06+(PLUME_LEN*len)/2;
    u.plume.material.opacity=(.14+b*.8)*flick*day;
    u.disc.scale.setScalar(.72+b*.62);
    u.disc.material.opacity=(.42+b*.58)*flick*(night?1:.85);
    u.light.intensity=(.3+b*2.6)*flick/2;
    u.light.color.setHSL(.085-b*.03,.95,.46+b*.2);
    u.trail.material.opacity=trailK*(night?.35:.75);
    var vis=Math.max(0,b-.42)*1.7;
    u.dias.forEach(function(dm,k){
      dm.position.z=.22+k*.46*(.6+b);
      dm.material.opacity=vis*(1-k*.2)*flick*day*day;
      dm.scale.set(.8+b*.5,.8+b*.5,(.8+b*.5)*2.1);
    });
  });
}

function b64ToBuffer(s){ var bin=atob(s), n=bin.length, u=new Uint8Array(n); for(var i=0;i<n;i++) u[i]=bin.charCodeAt(i); return u.buffer; }
function loadModel(){
  if(!THREE.GLTFLoader||!window.RAFALE_B64){ BOOT.mark("model"); return; }
  var buf; try{ buf=b64ToBuffer(window.RAFALE_B64); }catch(e){ BOOT.mark("model"); return; }
  new THREE.GLTFLoader().parse(buf,"",function(gltf){
    var m=gltf.scene;
    m.rotation.y=-Math.PI/2; m.updateMatrixWorld(true);
    var box=new THREE.Box3().setFromObject(m);
    m.scale.setScalar(4.34/box.getSize(new THREE.Vector3()).z); m.updateMatrixWorld(true);
    box.setFromObject(m);
    var c=box.getCenter(new THREE.Vector3());
    m.position.x-=c.x; m.position.y-=c.y; m.position.z-=box.min.z;
    m.traverse(function(o){
      if(!o.isMesh||!o.material) return;
      (Array.isArray(o.material)?o.material:[o.material]).forEach(function(mt){
        mt.side=THREE.DoubleSide; mt.transparent=false; mt.opacity=1; mt.depthWrite=true; mt.needsUpdate=true;
      });
    });
    body.add(m);
    /* twin M88 nozzles, measured off the model in body space */
    [-0.166,0.166].forEach(function(x){
      var b=makeBurner(); b.position.set(x,-.272,3.94); b.scale.setScalar(.62); body.add(b); burners.push(b);
    });
    applySky();
    BOOT.mark("model");
    window.RAFALE_B64=null;
    if(reduced) frame();
  },function(err){ console.warn("Rafale failed to parse.",err); BOOT.mark("model"); });
}

/* ---- sky: fog, light and glow follow the page's sky tokens ---- */
function cssColor(n,fb){ var v=getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return new THREE.Color(/^#[0-9a-f]{6}$/i.test(v)?v:fb); }
function applySky(){
  night=document.documentElement.getAttribute("data-sky")==="night";
  scene.fog.color.copy(cssColor("--sky2","#CDEEF4"));
  hemi.color.copy(cssColor("--sky1","#9ED8F0")); hemi.groundColor.copy(cssColor("--sky3","#F3FBF7"));
  hemi.intensity=night?.45:.8;
  key.color.copy(cssColor("--sunlight","#FFF6E0")); key.intensity=night?.6:1.15;
  fill.color.copy(cssColor("--sky1","#9ED8F0")); fill.intensity=night?.7:.55;
  lmat.color.copy(cssColor("--streak","#FFFFFF"));
  /* additive glow disappears against a pale sky, so it only glows at night */
  var bl=night?THREE.AdditiveBlending:THREE.NormalBlending;
  glowMats.forEach(function(m){ m.blending=bl; m.needsUpdate=true; });
}
applySky();
window.addEventListener("sky:change",applySky);

/* ---- camera path: each key is a scroll position and a viewpoint ---- */
var KEYS=[
  {p:0.00, pos:[ 3.9, 1.35, 7.6], look:[0.0, 0.05, 0.2]},   /* rear three-quarter, wide */
  {p:0.30, pos:[ 0.3,-0.05, 4.7], look:[0.0,-0.25, 1.2]},   /* in behind the nozzles */
  {p:0.58, pos:[-9.4, 0.8, 0.6], look:[0.0, 0.10, 0.0]},    /* port-side profile: exhaust trails off to the right, away from the copy */
  {p:0.80, pos:[-4.6, 1.1,-6.6], look:[0.0, 0.05,-0.6]},    /* ahead, off the left wing */
  {p:1.00, pos:[-4.9, 1.0,-7.0], look:[0.4, 0.40,-3.0]}     /* it goes past */
];
var curve=new THREE.CatmullRomCurve3(KEYS.map(function(k){ return new THREE.Vector3().fromArray(k.pos); }),false,"centripetal");
function ease(t){ return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
function smooth(a,b,v){ var t=Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t); }
var tmpPos=new THREE.Vector3(), tmpLook=new THREE.Vector3(), la=new THREE.Vector3(), lb=new THREE.Vector3();
function pose(p){
  var i=0; while(i<KEYS.length-2&&p>KEYS[i+1].p) i++;
  var a=KEYS[i], b=KEYS[i+1], u=ease(Math.min(1,Math.max(0,(p-a.p)/(b.p-a.p))));
  curve.getPoint((i+u)/(KEYS.length-1),tmpPos);
  la.fromArray(a.look); lb.fromArray(b.look); tmpLook.copy(la).lerp(lb,u);
}

var narrow=false, zoom=1;
function resize(){
  var w=stage.clientWidth, h=stage.clientHeight; if(!w||!h) return;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  narrow=w<720;
  /* portrait screens see a narrower slice, so pull back */
  zoom=camera.aspect<1?Math.min(2.2,Math.max(1.12,0.84/camera.aspect)):1;
  /* shift the frame so the aircraft clears the copy at the bottom-left */
  if(narrow) camera.setViewOffset(w,h,0,h*0.13,w,h);
  else camera.setViewOffset(w,h,-w*0.09,h*0.06,w,h);
  camera.updateProjectionMatrix();
}
resize(); window.addEventListener("resize",resize);

/* ---- state ---- */
var pS=0, lastT=0, vel=0, lastY=window.scrollY, burn=.15, clock=0, running=true;
var mx=0,my=0,tmx=0,tmy=0, entryT0=0, rendered=false;
window.addEventListener("scroll",function(){ var dY=Math.abs(window.scrollY-lastY); lastY=window.scrollY; vel=Math.min(1,vel+dY*0.004); },{passive:true});
if(window.matchMedia("(hover:hover) and (pointer:fine)").matches){
  window.addEventListener("mousemove",function(e){ tmx=e.clientX/innerWidth-.5; tmy=e.clientY/innerHeight-.5; });
}
window.addEventListener("boot:done",function(){ entryT0=performance.now(); });

var off=new THREE.Vector3();
function frame(){
  if(!running) return;
  if(!reduced) requestAnimationFrame(frame);
  clock+=1/60;
  var now=performance.now(), dt=Math.min(.1,(now-(lastT||now))/1000); lastT=now;
  var pT=window.introP?window.introP():0;
  if(reduced) pS=pT;
  else{
    /* ease toward the scroll position, but never faster than the full flight in ~3.2 s,
       so a fast flick still plays the whole sequence */
    var step=(pT-pS)*(1-Math.pow(1-.085,dt*60)), cap=dt/3.2;
    pS+=Math.max(-cap*1.6,Math.min(cap,step));
  }
  if(window.setIntroAnim) window.setIntroAnim(pS);
  vel*=0.94;
  var p=pS;

  /* power: lights up for the nozzle shot, eases off for the profile, full for the pass */
  var bp=.16+.84*smooth(.14,.28,p)*(1-.86*smooth(.40,.54,p))+.9*smooth(.78,.88,p);
  burn+=(Math.min(1,bp+vel*.5)-burn)*.08;
  /* contrails once the camera is clear of the tail; strongest in the climb-out */
  var tk=smooth(.46,.62,p)*(.55+.45*smooth(.8,.95,p));
  setBurn(reduced?Math.min(1,bp):burn,clock,tk);

  /* the pass: from 84% it accelerates away and climbs */
  var f=smooth(.84,1,p), fe=f*f;
  jet.position.set(0,Math.sin(clock*.6)*.05+fe*1.4,-fe*15);
  jet.rotation.set(Math.sin(clock*.4)*.02-fe*.12+my*.04,mx*.08,Math.sin(clock*.5)*.05+fe*.3);

  stepStreaks(reduced?0:(.03+burn*.32+fe*.6));
  lmat.opacity=.06+.22*burn;

  pose(p);
  /* entrance after the loader: a short dolly in */
  var e=entryT0?Math.min(1,(performance.now()-entryT0)/1800):0, ee=1-Math.pow(1-e,3);
  var k=zoom*(1+(reduced?0:.75*(1-ee)));
  off.copy(tmpPos).sub(tmpLook).multiplyScalar(k);
  camera.position.copy(tmpLook).add(off);
  camera.position.x+=mx*.35; camera.position.y-=my*.2;
  camera.lookAt(tmpLook);

  renderer.render(scene,camera);
  if(!rendered&&burners.length){ rendered=true; BOOT.mark("frame"); }
}
loadModel();
frame();
if(!burners.length) setTimeout(function(){ if(!rendered){ BOOT.mark("frame"); } },4000);

if(reduced) window.addEventListener("scroll",function(){ requestAnimationFrame(frame); },{passive:true});
else{
  /* stop drawing once the intro is off screen, start again on the way back */
  if("IntersectionObserver" in window){
    new IntersectionObserver(function(en){
      var vis=en[0].isIntersecting;
      if(vis&&!running){ running=true; frame(); } else if(!vis) running=false;
    },{rootMargin:"0px 0px 0px 0px"}).observe(intro);
  }
  document.addEventListener("visibilitychange",function(){
    if(document.hidden) running=false; else if(!running){ running=true; frame(); }
  });
}
})();
