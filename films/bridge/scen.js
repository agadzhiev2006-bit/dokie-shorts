
/* =====================================================================
   PATIENCE vs SPEED vs TALENT — "ONLY ONE MAKES IT ACROSS"
   three plank bridges over a dark chasm, same dark-stage engine.
   ===================================================================== */
const LANE=[2.8,1.4,0];                 // TALENT far, SPEED mid, PATIENCE near
const ACC=["#ffc83d","#ff2d2d","#5dffa4"], NAME=["TALENT","SPEED","PATIENCE"];
const BR=10.0, PS=.36, NPL=Math.floor(BR/PS), PW=.27;
const plankX=i=>.18+i*PS;
const WEAK=[4.0,7.0], isWeak=x=>x>WEAK[0]&&x<WEAK[1];
const GUN=1.6, X0=-.55;
const dt=1/240;

/* ---------- SPEED ---------- */
const SP_V=7.4; let TFS=99, XFS=4.75;
const SPX=[]; {let x=X0; for(let i=0;i*dt<40;i++){const t=i*dt; SPX.push(x); let v=t<GUN?0:SP_V*eo(Pr(t,GUN,GUN+.55)); if(x>=XFS&&TFS>90) TFS=t; if(t>TFS) v=SP_V*Math.exp(-(t-TFS)*2.2); x+=v*dt;}}
const spX=t=>{const i=clamp(t/dt,0,SPX.length-2),i0=Math.floor(i); return lerp(SPX[i0],SPX[i0+1],i-i0);};
const spPass=x=>{for(let i=0;i<SPX.length;i++) if(SPX[i]>=x) return i*dt; return 99;};
/* ---------- TALENT (flips) ---------- */
const HOPS=[[2.05,X0,1.75],[2.9,1.75,3.75],[3.75,3.75,5.55]], HOPD=.78;
const TFT=5.75, XT=5.55;
/* ---------- PATIENCE (tap, then step) ---------- */
const PSTEPS=[]; let TC=99, TARR=99;
{let x=X0, t=2.25; const TAP=.46, MOV=.52;
 while(x<BR+.9){ let st=.72; const ahead=x+.5; let crack=false;
   if(TC>90&&ahead>4.9&&ahead<5.6){crack=true; TC=t+.28; st=1.12;}
   PSTEPS.push({t,x,st,crack,TAP,MOV}); if(x<BR+.1&&x+st>=BR+.1&&TARR>90) TARR=t+TAP+MOV; x+=st; t+=TAP+MOV+(crack?.35:0); }
}
const PEND=PSTEPS[PSTEPS.length-1];
function paAt(t){ // {x, phase:'idle'|'tap'|'move', u}
  if(t<PSTEPS[0].t) return {x:X0,ph:'idle',u:0};
  for(const s of PSTEPS){ const a=s.t, b=a+s.TAP+(s.crack?.35:0), c=b+s.MOV;
    if(t<b) return {x:s.x,ph:'tap',u:(t-a)/(b-a),crack:s.crack};
    if(t<c) return {x:s.x+s.st*eio((t-b)/(c-b)),ph:'move',u:(t-b)/(c-b),st:s.st}; }
  return {x:PEND.x+PEND.st,ph:'idle',u:0};}
const DUR=+(TARR+6.4).toFixed(2);

/* ---------- planks: fall times per lane ---------- */
const PLK=[[],[],[]];
for(let i=0;i<NPL;i++){ const x=plankX(i);
  // TALENT lane: breaks under the posing landing spot
  PLK[0].push({x,tf:(x>XT-.55&&x<XT+.45)?TFT-.02+(Math.abs(x-XT))*.08:99,crackAt:(x>XT-.55&&x<XT+.45)?5.25:99});
  // SPEED lane: collapses right behind him, gives way under him in the rotten middle
  let tf=99; if(x<XFS-.3) tf=spPass(x)+.22+hash(i)*.12; else if(x<XFS+.6) tf=TFS-.03+(x-XFS)*.05;
  PLK[1].push({x,tf,crackAt:tf-.1});
  // PATIENCE lane: only the plank he tests
  PLK[2].push({x,tf:99,crackAt:99});
}
{ const s=PSTEPS.find(s=>s.crack); const tx_=s.x+.5; let best=0; PLK[2].forEach((p,i)=>{if(Math.abs(p.x-tx_)<Math.abs(PLK[2][best].x-tx_)) best=i;}); PLK[2][best].tf=TC+.05; PLK[2][best].crackAt=TC-.25; PLK[2][best].tapped=1; }

/* ---------- poses ---------- */
const CROUCH={hipY:.72,lean:30,tilt:-14,legs:[{a:48,b:96},{a:-18,b:40}],arms:[{u:-30,e:30},{u:-44,e:26}]};
const TUCK={hipY:.95,lean:10,tilt:20,legs:[{a:96,b:150},{a:86,b:140}],arms:[{u:70,e:60},{u:60,e:70}],free:1};
const FLAIL=t=>({hipY:1,lean:-10,tilt:-30,legs:[{a:30+20*Math.sin(t*19),b:40+30*Math.sin(t*23)},{a:-30-20*Math.sin(t*21),b:50}],arms:[{u:150+25*Math.sin(t*17),e:20},{u:-150-25*Math.sin(t*15),e:-20}],free:1});
const POSE={hipY:1,lean:-6,tilt:-18,legs:[{a:12,b:4},{a:-10,b:4}],arms:[{u:162,e:8},{u:-158,e:-8}]}; // arms up, showing off
const idle=(t,k)=>{const P=Object.assign({},STAND); P.hipY=1+Math.sin(t*2.2+k)*.01; P.arms=[{u:-10+Math.sin(t*1.7+k)*4,e:30},{u:12-Math.sin(t*1.9+k)*4,e:30}]; P.tilt=Math.sin(t*.9+k)*4; return P;};

function state(k,t){
  let x=X0,y=0,rot=0,P,v=0,fall=0,ext={}; const z=LANE[k];
  if(k===1){ // SPEED
    x=spX(t); v=t<GUN?0:SP_V*eo(Pr(t,GUN,GUN+.55));
    if(t<GUN-.45) P=idle(t,1); else if(t<GUN) P=mixPose(idle(t,1),SET,eio(Pr(t,GUN-.45,GUN-.1)));
    else { const ph=(x-X0)/2.3*Math.PI*2; P=mixPose(SET,runPose(ph,1,18),Pr(t,GUN,GUN+.2)); }
    if(t>=TFS){ const u=t-TFS; fall=1; y=-5.5*u*u; rot=150*u+60*u*u; P=mixPose(runPose(0,1,18),FLAIL(t),eio(Pr(u,0,.25))); v=SP_V*Math.exp(-u*2.2); }
  }
  if(k===0){ // TALENT
    if(t<GUN-.3) P=idle(t,0); else if(t<HOPS[0][0]) P=mixPose(idle(t,0),CROUCH,eio(Pr(t,GUN-.3,HOPS[0][0]-.1)));
    else P=idle(t,0);
    const h=HOPS.find(h=>t>=h[0]&&t<h[0]+HOPD);
    if(h){ const u=(t-h[0])/HOPD; x=lerp(h[1],h[2],eio(u)); y=Math.sin(u*Math.PI)*1.25; rot=360*eio(Pr(u,.12,.88));
      P=mixPose(mixPose(CROUCH,TUCK,eio(Pr(u,0,.2))),CROUCH,eio(Pr(u,.82,1))); P=Object.assign({},P,{free:u>.08&&u<.92?1:0}); v=4;}
    else { const last=HOPS.filter(h=>t>=h[0]+HOPD).pop(); if(last){ x=last[2]; const ul=t-(last[0]+HOPD);
        if(last===HOPS[2]){ P=mixPose(CROUCH,POSE,eio(Pr(ul,.1,.5))); if(t>5.25) P=mixPose(POSE,FLAIL(t),eio(Pr(t,5.25,TFT)))
          ;P=Object.assign({},P); if(t<5.25){P.arms=[{u:162+Math.sin(t*6)*5,e:8},{u:-158-Math.sin(t*6)*5,e:-8}]; P.hipY=1+Math.sin(t*6)*.012;} }
        else P=mixPose(CROUCH,TUCK,0); } }
    if(t>=TFT){ const u=t-TFT; fall=1; x=XT+u*.4; y=-5.5*u*u; rot=-120*u-50*u*u; P=FLAIL(t); }
    if(t>=5.25&&t<TFT) ext.wobble=Pr(t,5.25,TFT);
  }
  if(k===2){ // PATIENCE
    const a=paAt(t); x=a.x;
    if(a.ph==='idle'){ P=idle(t,2); if(t>TARR) {P=Object.assign({},P); P.tilt=-8; P.lean=-2;} }
    else if(a.ph==='tap'){ // front foot reaches out and taps the next plank twice
      const tap=Math.max(0,Math.sin(Pr(a.u,.15,.85)*Math.PI*2));
      P={hipY:1,lean:6,tilt:24,legs:[{a:24+tap*6,b:2+tap*10},{a:-4,b:4}],arms:[{u:-22,e:34},{u:20,e:28}]};
      if(a.crack&&a.u>.45){ const k2=eio(Pr(a.u,.45,.7)); P=mixPose(P,{hipY:.92,lean:-10,tilt:30,legs:[{a:-2,b:12},{a:-10,b:18}],arms:[{u:-40,e:40},{u:36,e:40}]},k2); }
    } else { const ph=a.u*Math.PI; P=walkPose(ph,6); P.tilt=20; if(a.st>1) {P.legs[0]={a:34*Math.sin(ph),b:10+30*Math.sin(ph)}; } v=1.4; }
  }
  return {k,x,y,z,P,rot,fall,v,face:{},extra:ext};}

/* joints in world with body rotation (flips / tumbles) and lift */
function jointsW(S){ let J=ground(skel(S.P),S.P);
  if(S.rot||S.y||S.extra.wobble){ const piv=[J.hip[0],J.hip[1]+.35], a=(S.rot+(S.extra.wobble?Math.sin(S.extra.wobble*40)*6*S.extra.wobble:0))*D, c=Math.cos(a), s=Math.sin(a);
    const f=p=>{const dx=p[0]-piv[0], dy=p[1]-piv[1]; p[0]=piv[0]+dx*c+dy*s; p[1]=piv[1]-dx*s+dy*c+S.y;};
    const U=new Set([J.hip,J.neck,J.head,J.sh]); J.legs.forEach(l=>l.forEach(p=>U.add(p))); J.arms.forEach(q=>q.forEach(p=>U.add(p))); U.forEach(f); J.ha+=-S.rot; }
  const w=(p,dz=0)=>V(S.x+p[0],p[1],S.z+dz); return {J,w};}

/* ---------- environment ---------- */
function drawCliffs(t){
  const xa=C.p.x-34, xb=C.p.x+36;
  // cliff tops (glossy dark), near and far side
  const top=(x0,x1)=>{ const n=pj(V((x0+x1)/2,0,-1)), f=pj(V((x0+x1)/2,0,4.2)); const gr=g.createLinearGradient(0,f.y,0,n.y); gr.addColorStop(0,"#0b0b0f"); gr.addColorStop(1,"#15151b");
    quad(V(x0,0,4.6),V(x1,0,4.6),V(x1,0,-12),V(x0,0,-12),gr); };
  top(xa,0); top(BR,xb);
  // edges + faces dropping into the dark
  [[0,1],[BR,-1]].forEach(([x,sd])=>{ const gr=g.createLinearGradient(0,pj(V(x,0,1)).y,0,pj(V(x,-6,1)).y); gr.addColorStop(0,"#121217"); gr.addColorStop(1,"rgba(0,0,0,1)");
    quad(V(x,0,4.6),V(x,0,-12),V(x,-9,-12),V(x,-9,4.6),gr);
    seg3(V(x,0,-12),V(x,0,4.6),1,"rgba(200,200,215,.45)",0,.03); });
  // mist in the chasm
  g.save(); g.globalCompositeOperation="lighter";
  for(let i=0;i<9;i++){ const mx=.8+i*1.1+Math.sin(t*.3+i)*.4, my=-2.2-hash(i)*1.8, mz=hash(i+3)*4.2-.6; const p=pj(V(mx,my,mz)); if(p.cl) continue; const r=p.s*(1.6+hash(i+7));
    const gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r); gr.addColorStop(0,"rgba(150,160,190,.05)"); gr.addColorStop(1,"rgba(150,160,190,0)"); g.fillStyle=gr; g.fillRect(p.x-r,p.y-r,2*r,2*r);}
  g.restore();
}
function plankState(k,i,t){ const p=PLK[k][i]; if(t<p.tf) return {y:0,r:0,crack:t>p.crackAt?Pr(t,p.crackAt,p.tf):0}; const u=t-p.tf; return {y:-4.9*u*u,r:(hash(i+k*7)-.5)*400*u,crack:1,gone:u>2.2};}
function drawLaneBridge(k,t){
  const z=LANE[k], z0=z-.46, z1=z+.46;
  for(let i=0;i<NPL;i++){ const s=plankState(k,i,t); if(s.gone) continue; const x=plankX(i), weak=isWeak(x);
    const dy1=Math.sin(s.r*D)*PW*.5, x0=x-PW/2, x1=x+PW/2;
    const shake=(s.crack>0&&s.y===0)?Math.sin(t*90+i)*.012*s.crack:0;
    const yA=s.y-dy1+shake, yB=s.y+dy1+shake;
    const top=weak?"#3a2d22":"#5a3e29", side=weak?"#1d1611":"#2c1e13";
    quad(V(x0,yA,z1),V(x1,yB,z1),V(x1,yB,z0),V(x0,yA,z0),top);
    quad(V(x0,yA,z0),V(x1,yB,z0),V(x1,yB-.06,z0),V(x0,yA-.06,z0),side);
    // grain + cracks
    seg3(V(x0+.05,yA+.002,z0+.12),V(x0+.05,yA+.002,z1-.15),1,"rgba(0,0,0,.35)",0,.01);
    if(weak||s.crack>0){ const c=s.crack>0?"rgba(10,6,4,.95)":"rgba(10,6,4,.6)"; seg3(V(x,yA+.003,z0+.1),V(x+.06,yA+.003,z0+.35+s.crack*.3),1,c,0,.014); seg3(V(x+.06,yA+.003,z0+.35),V(x-.05,yA+.003,z0+.62),1,c,0,.012); }
    if(PLK[k][i].tapped&&t>TC-.35&&t<TC+.1){ const p=pj(V(x,0,z)); g.save(); g.globalCompositeOperation="lighter"; const r=p.s*.5; const gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r); gr.addColorStop(0,"rgba(255,120,90,.35)"); gr.addColorStop(1,"rgba(255,120,90,0)"); g.fillStyle=gr; g.fillRect(p.x-r,p.y-r,2*r,2*r); g.restore(); }
  }
  // posts at both ends
  [[-.12],[BR+.12]].forEach(([x])=>[z0,z1].forEach(zz=>{ seg3(V(x,0,zz),V(x,1.12,zz),1,"#2a2320",0,.07); seg3(V(x,0,zz),V(x,1.12,zz),1,"#6d5a48",0,.03); }));
}
function rope(k,side,t){ const z=LANE[k]+(side?.46:-.46); const pts=[]; for(let i=0;i<=24;i++){const u=i/24, x=lerp(-.12,BR+.12,u); const sag=Math.sin(u*Math.PI)*.28; const sway=Math.sin(t*1.3+u*4+k)*.02*Math.sin(u*Math.PI); pts.push(V(x,1.05-sag+sway,z));}
  for(let i=0;i<24;i++){ seg3(pts[i],pts[i+1],1,"#0a0807",0,.032); seg3(pts[i],pts[i+1],1,"#8a7058",0,.016); }
  // hangers
  for(let j=1;j<10;j++){const u=j/10, x=lerp(-.12,BR+.12,u); const yy=1.05-Math.sin(u*Math.PI)*.28; seg3(V(x,yy,z),V(x,0,z),1,"rgba(120,100,80,.55)",0,.008);} }

/* ---------- labels / speech ---------- */
function label(S,R,t){
  const pop=Pr(t,.25+S.k*.25,.5+S.k*.25); if(pop<=0) return;
  const out=(S.k===1&&t>TFS+.15)||(S.k===0&&t>TFT+.15);
  let lx=R.hc.x, ly=R.hc.y-R.hr*2.3;
  if(out){ const tf=S.k===1?TFS:TFT, xf=S.k===1?XFS:XT; const q=pj(V(xf,2.1,S.z)); lx=q.x; ly=q.y; }
  const sz=clamp(R.s*.15,24,52);
  const fade=out?1-Pr(t,(S.k===1?TFS:TFT)+1.6,(S.k===1?TFS:TFT)+2.4):1; if(fade<=0) return;
  g.save(); g.globalAlpha=pop*fade; tx(NAME[S.k],lx,ly,sz,out?"rgba(160,165,180,.85)":"#eef2fb",{label:1});
  if(out){ const q=eo(Pr(t,(S.k===1?TFS:TFT)+.15,(S.k===1?TFS:TFT)+.5)); g.strokeStyle="#eef2fb"; g.lineWidth=sz*.1; g.lineCap="round"; const half=NAME[S.k].length*sz*.36; g.beginPath(); g.moveTo(lx-half,ly); g.lineTo(lx-half+2*half*q,ly); g.stroke(); }
  g.restore();}
function speech(R,txt,a,b,t,sz=1){ if(t<a||t>b) return; const o=1-Pr(t,b-.25,b);
  g.save(); g.globalAlpha=o; const s=clamp(R.s*.13,26,54)*sz; tx(typeText(txt,a,20,t),R.hc.x,R.hc.y-R.hr*2.3-s*1.8,s,"#d7e4ff"); g.restore();}

/* ---------- camera ---------- */
const SHOTS=[
 [0,GUN,t=>{const k=eio(Pr(t,0,GUN)); return {pos:V(lerp(-6.8,-5.6,k),lerp(2.0,1.7,k),lerp(1.2,1.4,k)),tgt:V(4.5,lerp(.3,.5,k),1.4),fov:52};},"none",0],
 [GUN,TFS-.25,t=>{const x=spX(t); return {pos:V(x-.6,1.5,-3.4),tgt:V(x+1.4,.8,1.4),fov:42};},"cut",0],
 [TFS-.25,TFS+1.0,t=>{const k=eio(Pr(t,TFS-.25,TFS+1.0)); return {pos:V(XFS+3.0,lerp(1.6,1.2,k),-3.2),tgt:V(XFS+.3,lerp(.4,-2.2,k),1.4),fov:48};},"whip",.22],
 [TFS+1.0,4.55,t=>{const x=state(0,t).x; return {pos:V(x-1.8,2.3,-2.8),tgt:V(x+.6,1.3,2.8),fov:44};},"zoom",.35],
 [4.55,TFT+1.6,t=>{const k=eio(Pr(t,TFT,TFT+1.6)); return {pos:V(XT+2.2,lerp(2.0,1.6,k),lerp(-1.6,-1.8,k)),tgt:V(XT,lerp(1.1,-2.2,k),2.8),fov:lerp(42,48,k)};},"cut",0],
 [TFT+1.6,TC-1.6,t=>{const k=eio(Pr(t,TFT+1.6,TC-1.6)); return {pos:V(lerp(1.5,3.2,k),lerp(6.2,4.0,k),lerp(-7.5,-5.6,k)),tgt:V(lerp(3.6,4.6,k),0,1.2),fov:46};},"cut",0],
 [TC-1.6,TC+1.3,t=>{const x=paAt(t).x; return {pos:V(x+2.0,.6,-2.5),tgt:V(x+.5,.55,0),fov:46};},"zoom",.4],
 [TC+1.3,TARR-1.8,t=>{const x=paAt(t).x; return {pos:V(x-.4,1.35,-3.1),tgt:V(x+1.0,.8,.2),fov:42};},"whip",.25],
 [TARR-1.8,TARR+2.6,t=>{const x=paAt(t).x; const k=eio(Pr(t,TARR-1.8,TARR+2.6)); return {pos:V(BR+3.0,lerp(.55,.75,k),-2.7),tgt:V(lerp(x,BR+.6,k),1.05,.3),fov:46};},"cut",0],
 [TARR+2.6,DUR,t=>{const k=eio(Pr(t,TARR+2.6,TARR+5)); return {pos:V(lerp(BR+3.0,BR+3.4,k),lerp(.75,3.6,k),lerp(-2.7,-8.2,k)),tgt:V(lerp(BR+.6,BR-1.4,k),lerp(1.05,.25,k),lerp(.3,1.1,k)),fov:46};},"zoom",.5],
];
function camAt(t){
  let i=SHOTS.findIndex(s=>t>=s[0]&&t<s[1]); if(i<0) i=SHOTS.length-1;
  let c=SHOTS[i][2](t); const [a,,,typ,td]=SHOTS[i]; let blur=0;
  if(i>0&&(typ==="whip"||typ==="zoom")&&t<a+td){const p=SHOTS[i-1][2](a-.001); const k=eio(Pr(t,a,a+td)); c={pos:vlerp(p.pos,c.pos,k),tgt:vlerp(p.tgt,c.tgt,k),fov:lerp(p.fov,c.fov,k)}; if(typ==="whip") blur=Math.sin(k*Math.PI)*10;}
  return {c,blur,i};}
function shakeAt(t){ let m=0;
  [[GUN,.25,8],[TFS,.7,42],[TFT,.7,40],[TC,.45,18],[TARR,.35,10],[5.25,.5,6]].forEach(([a,d,M])=>{const u=t-a; if(u>=0&&u<d) m=Math.max(m,M*(1-u/d)**1.5);});
  HOPS.forEach(h=>{const u=t-(h[0]+HOPD); if(u>=0&&u<.25) m=Math.max(m,9*(1-u/.25));});
  if(t>GUN&&t<TFS){ m=Math.max(m,2.5+Math.abs(Math.sin((spX(t)-X0)/2.3*Math.PI*2))*3); }
  return m;}

/* ---------- frame ---------- */
function render(t){
  const {c,blur,i:si}=camAt(t); setCam(c.pos,c.tgt,c.fov);
  const m=shakeAt(t);
  g.setTransform(1,0,0,1,0,0); g.fillStyle="#000"; g.fillRect(0,0,W,H);
  const sx=(Math.sin(t*91)+Math.sin(t*57)*.6)*m+Math.sin(t*1.7)*4, sy=(Math.cos(t*79)+Math.cos(t*43)*.6)*m+Math.cos(t*1.3)*4;
  const roll=(Math.sin(t*.8)*.6+sx*.03)*D;
  g.translate(W/2+sx,H/2+sy); g.rotate(roll); g.scale(1.03,1.03); g.translate(-W/2,-H/2);
  gOff.setTransform(g0.getTransform()); gOff.save(); gOff.setTransform(1,0,0,1,0,0); gOff.fillStyle="#000"; gOff.fillRect(0,0,W,H); gOff.restore();
  g=gOff; drawCurtains(t); g=g0;
  g.save(); g.setTransform(1,0,0,1,0,0); g.filter="blur(1.6px)"; g.drawImage(off,0,0); g.restore();
  drawCliffs(t);
  const S=[0,1,2].map(k=>state(k,t));
  // reflections only for those standing on solid rock
  gOff.save(); gOff.setTransform(1,0,0,1,0,0); gOff.clearRect(0,0,W,H); gOff.restore(); gOff.setTransform(g0.getTransform());
  g=gOff; S.forEach(st=>{ if(!st.fall&&(st.x<-.05||st.x>BR+.05)&&!st.y) drawPuppet(st,t,true);}); g=g0;
  g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha=.13; g.filter="blur(4px)"; g.drawImage(off,0,0); g.restore();
  // spot pools on the rock
  g.save(); g.globalCompositeOperation="lighter";
  S.forEach(st=>{ if(st.fall) return; const p=pj(V(st.x+.2,0,st.z)); const rx=p.s*2.2, ry=p.s*.5; const gg=g.createRadialGradient(0,0,0,0,0,1); gg.addColorStop(0,"rgba(255,235,220,.09)"); gg.addColorStop(1,"rgba(255,220,200,0)"); g.save(); g.translate(p.x,p.y); g.scale(rx,ry); g.fillStyle=gg; g.beginPath(); g.arc(0,0,1,0,7); g.fill(); g.restore(); });
  g.restore();
  const objs=[], R={};
  [0,1,2].forEach(k=>{ objs.push({z:LANE[k]+.47,draw:()=>rope(k,1,t)}); objs.push({z:LANE[k]+.01,draw:()=>drawLaneBridge(k,t)}); objs.push({z:LANE[k]-.47,draw:()=>rope(k,0,t)}); });
  S.forEach(st=>objs.push({z:st.z+(st.fall?.005:0.0),draw:()=>{ if(!st.fall&&!st.y) shadowBlob(st.x+.1,st.z,1); else if(!st.fall&&st.y>0){g.save(); g.globalAlpha=clamp(1-st.y); shadowBlob(st.x+.1,st.z,.8); g.restore();}
      const fade=st.fall?clamp(1+st.y/7):1; if(fade<=0) return; g.save(); g.globalAlpha=fade; R[st.k]=drawPuppet(st,t); g.restore(); }}));
  objs.sort((a,b)=>b.z-a.z).forEach(o=>o.draw());
  drawCones(S.filter(s=>!s.fall));
  // labels & speech
  S.forEach(st=>{ if(R[st.k]) label(st,R[st.k],t); });
  if(R[1]) speech(R[1],"TOO EASY.",GUN+.15,TFS-.1,t);
  if(R[0]) speech(R[0],"WATCH THIS.",4.6,5.35,t);
  if(R[2]) speech(R[2],"SLOW IS STILL FORWARD.",TARR+.35,TARR+2.5,t,.95);
  // screen overlay text
  g.setTransform(1,0,0,1,0,0);
  if(t<GUN+.7){ g.save(); g.globalAlpha=1-Pr(t,GUN+.4,GUN+.7); tx(typeText("ONLY ONE",.1,22,t),540,250,62,"#d7e4ff"); if(t>.55) tx(typeText("MAKES IT ACROSS",.55,24,t),540,335,54,"#d7e4ff"); g.restore(); }
  const QT=TARR+2.8; if(t>QT){ tx(typeText("WHICH ONE",QT,22,t),540,250,62,"#d7e4ff"); if(t>QT+.55) tx(typeText("ARE YOU?",QT+.55,22,t),540,335,70,"#d7e4ff"); }
  g.save(); g.font='700 26px SM'; g.textAlign='center'; g.fillStyle='rgba(200,215,255,0.13)'; g.fillText('R O B I N S M E D I A',W/2,1560); g.restore();
  let fl=0; [[GUN,.2,.35],[TFS,.3,.7],[TFT,.3,.65],[TC,.25,.3],[TARR,.3,.35]].forEach(([a,d,M])=>{const u=t-a; if(u>=0&&u<d) fl=Math.max(fl,M*(1-u/d));});
  if(fl>0){g.fillStyle=`rgba(255,255,255,${fl})`; g.fillRect(0,0,W,H);}
  if(t<.15){g.fillStyle=`rgba(0,0,0,${1-t/.15})`; g.fillRect(0,0,W,H);}
  const fo=Pr(t,DUR-.5,DUR); if(fo>0){g.fillStyle=`rgba(0,0,0,${fo})`; g.fillRect(0,0,W,H);}
  cv.style.filter=`${blur>.3?`blur(${blur.toFixed(1)}px) `:""}contrast(1.06)`;
  document.getElementById("vig").style.background=`radial-gradient(110% 75% at 50% 52%,transparent 42%,rgba(0,0,0,.72) 100%)`;
  document.getElementById("grain").style.backgroundPosition=`${Math.floor(hash(Math.floor(t*30))*220)}px ${Math.floor(hash(Math.floor(t*30)+7)*220)}px`;
}
/* scripted sfx */
sfx(0,"music",0,1); sfx(GUN,"go",0,1);
for(let t=GUN+.1;t<TFS;t+=.13) sfx(t,"step",0,.5);
PLK[1].forEach(p=>{ if(p.tf<90&&p.tf<TFS-.05) sfx(p.tf,"creak",.1,.35); });
sfx(TFS-.05,"snap",0,1); sfx(TFS,"fall",0,1); sfx(TFS+.9,"thud",0,.35);
HOPS.forEach(h=>{ sfx(h[0],"whoosh",.2,.6); sfx(h[0]+HOPD,"land",.2,.7); });
sfx(5.25,"creak",.2,.8); sfx(TFT-.05,"snap",0,1); sfx(TFT,"fall",0,1); sfx(TFT+.9,"thud",0,.35);
PSTEPS.forEach(s=>{ sfx(s.t+s.TAP*.35,"tap",-.2,.55); sfx(s.t+s.TAP*.7,"tap",-.2,.45); sfx(s.t+s.TAP+(s.crack?.35:0)+s.MOV*.8,"step",-.2,.45); });
sfx(TC-.25,"creak",-.2,.9); sfx(TC+.05,"snap",-.2,.8); sfx(TC+.08,"fall",-.2,.4); sfx(TARR,"arrive",0,1); sfx(TARR+2.8,"end",0,1);
window.SFXEV=SFX; window.render=render; window.DUR=DUR; window.T_={TFS,TFT,TC,TARR,DUR};
document.fonts.load("700 40px SM").then(()=>render(+(new URLSearchParams(location.search).get("t")||0)));
</script></body></html>
