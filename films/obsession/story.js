/* =====================================================================
   ROBINSMEDIA — "OBSESSION vs THE WALL"
   one stickman, one pickaxe, one rock wall with diamonds behind it.
   static camera (no zooms), glossy dark floor with reflections.
   ===================================================================== */
const ACC=["#ff2d2d"], NAME=["OBSESSION"];
const DUR=20.0;
const FINAL=14.6;
const HITS=[0.9,2.0,3.1, 6.2,6.85,7.5,8.15,8.8,9.45,10.1,10.75,11.4,12.05,12.7, FINAL];
const COUNT=[1,2,3, 4,23,71,148,260,389,512,661,803,921,999, 1000];
const KNEEL0=3.35, KNEEL1=5.0, KNEEL2=5.6, REST0=15.6;

/* ---------------- pickaxe geometry (local 2D) ---------------- */
const HR=.9, PT=.34;                       // grip->head, head->tip
function pickGeom(G,d){ const tn=[d[1],-d[0]]; let tp=[tn[0]*.75+d[0]*.5,tn[1]*.75+d[1]*.5]; const l=Math.hypot(...tp); tp=[tp[0]/l,tp[1]/l];
  const H=[G[0]+d[0]*HR,G[1]+d[1]*HR];
  return {G,d,H,tip:[H[0]+tp[0]*PT,H[1]+tp[1]*PT],ctl:[H[0]+tn[0]*.2+d[0]*.02,H[1]+tn[1]*.2+d[1]*.02],
    back:[H[0]-tn[0]*.17+d[0]*.05,H[1]-tn[1]*.17+d[1]*.05],end:[G[0]-d[0]*.1,G[1]-d[1]*.1],top:[G[0]+d[0]*(HR+.05),G[1]+d[1]*(HR+.05)]};}

/* ---------------- swing keyframes: [t, phi, lean, crouch, ease-in-to-this-key] ---------------- */
const KF=[]; const key=(t,phi,lean,ck,e="io")=>KF.push([t,phi,lean,ck,e]);
key(0,205,-2,.1);
[0.9,2.0].forEach(h=>{key(h-.17,222,-8,.05); key(h,115,22,.45,"in"); key(h+.16,168,-4,.2,"out"); key(h+.5,192,-1,.1);});
key(3.1-.17,224,-9,.05); key(3.1,115,22,.45,"in"); key(3.32,186,-15,.1,"out");
key(5.6,175,0,.15);
HITS.slice(3,14).forEach(h=>{key(h-.15,220,-7,.05); key(h,115,24,.45,"in"); key(h+.17,150,10,.35,"out");});
key(13.0,160,4,.2); key(13.95,232,-13,.08); key(14.45,236,-15,.05); key(FINAL,112,30,.55,"in");
key(14.85,96,33,.6,"out"); key(15.6,122,12,.3); key(20,122,12,.3);
function kfAt(t){ let i=KF.findIndex(k=>k[0]>t); if(i<=0) return KF[i<0?KF.length-1:0].slice(1);
  const a=KF[i-1], b=KF[i]; const u=Pr(t,a[0],b[0]); const e=b[4]==="in"?ei(u):b[4]==="out"?eo(u):eio(u);
  return [lerp(a[1],b[1],e),lerp(a[2],b[2],e),lerp(a[3],b[3],e)];}

const legsC=ck=>[{a:22+12*ck,b:10+34*ck},{a:-18-6*ck,b:8+28*ck}];
function state(t){
  let [phi,lean,ck]=kfAt(t);
  const br=Math.sin(t*2*Math.PI*.55)*.5+.5;                        // breathing
  if(t>13.95&&t<FINAL-.15) { phi+=Math.sin(t*61)*1.4; lean+=Math.sin(t*47)*.6; }   // tremble at the top
  let P={hipY:1,lean,tilt:-lean*.35-4,legs:legsC(ck),arms:[{u:0,e:0},{u:0,e:0}],hipX:0};
  // stagger back after the 3rd fail
  P.hipX=-.08*Math.sin(Pr(t,3.1,3.6)*Math.PI)*(t<3.6?1:0);
  const J0=ground(skel(P),P); const sh=J0.sh; let d=dirv(phi), G=[sh[0]+d[0]*.4,sh[1]+d[1]*.4];
  let arms=[{T:[G[0]+d[0]*.17,G[1]+d[1]*.17]},{T:G}];
  // ---- kneel & lean on the pick (after 3 fails) ----
  const kn=eio(Pr(t,KNEEL0,KNEEL0+.5))*(1-eio(Pr(t,KNEEL1,KNEEL2)));
  // ---- rest: pick on the shoulder (end) ----
  const rs=eio(Pr(t,REST0,REST0+.8));
  let pose=P, pg=null;
  if(kn>0){
    const K={hipY:.5,lean:14+br*3,tilt:16,legs:[{a:4,b:94},{a:-4,b:88}],arms:[{u:0,e:0},{u:0,e:0}]};
    const JK=ground(skel(K),K); const s2=JK.sh; const ph2=Math.acos(clamp((s2[1]-.03)/(.45+HR+.05),-1,1))/D;
    const d2=dirv(ph2), G2=[s2[0]+d2[0]*.45,s2[1]+d2[1]*.45];
    K.arms=[{T:[G2[0]+d2[0]*.12,G2[1]+d2[1]*.12]},{T:G2}];
    P.arms=arms; pose=mixPose(P,K,kn);
    const Jm=ground(skel(pose),pose); // pick follows the far hand
    const dd=[lerp(d[0],d2[0],kn),lerp(d[1],d2[1],kn)], l=Math.hypot(...dd); d=[dd[0]/l,dd[1]/l];
    pg={hand:1,d};
  }
  if(rs>0){
    const R={hipY:1,lean:3+br*1.5,tilt:-6,legs:[{a:12,b:6},{a:-10,b:5}],arms:[{u:0,e:0},{u:0,e:0}]};
    const JR=ground(skel(R),R); const s3=JR.sh; const G3=[s3[0]+.62*Math.sin(10*D)+.02,s3[1]-.62*Math.cos(10*D)];
    const ph3=Math.acos(clamp((G3[1]-.24)/HR,-1,1))/D; const d3=dirv(ph3);
    R.arms=[{T:G3},{u:-8+Math.sin(t*2)*3,e:18}];
    P.arms=arms; pose=mixPose(P,R,rs); if(rs>=1) pose.arms=R.arms; if(rs>0&&rs<1){ pose.arms=[{T:[lerp(arms[0].T[0],G3[0],rs),lerp(arms[0].T[1],G3[1],rs)]}, rs<.5?arms[1]:R.arms[1]]; }
    const dd=[lerp(d[0],d3[0],rs),lerp(d[1],d3[1],rs)], l=Math.hypot(...dd); d=[dd[0]/l,dd[1]/l];
    pg={hand:0,d};
  }
  if(kn<=0&&rs<=0){ P.arms=arms; pose=P; pg={hand:1,d}; }
  pose.hipY=(pose.hipY||1)-br*.012;
  const ph2=kfAt(t+1/60)[0]; const v=Math.min(9,Math.abs(ph2-kfAt(t)[0])*60/40)+.8;
  return {k:0,x:0,z:0,P:pose,face:{},extra:{},v,pg};
}
function pickOf(S,J){ const pg=S.pg; let G=J.arms[pg.hand][2];
  if(pg.back){ G=[G[0]-pg.d[0]*.18*pg.back,G[1]-pg.d[1]*.18*pg.back]; }
  return pickGeom(G,pg.d);}

/* contact geometry: where the tip lands -> wall face */
const S_C=state(HITS[3]); const J_C=ground(skel(S_C.P),S_C.P); const PG_C=pickOf(S_C,J_C);
const WX=PG_C.tip[0]+.01, YI=PG_C.tip[1], ZI=0;
const WZ0=-1.5, WZ1=3.2, WH=5.0, WT=1.4;

/* ---------------- cracks (face coords u=z, v=y) ---------------- */
const CRK=[]; {let id=1; const R=()=>hash(id++);
  const grow=(u,v,a,len,depth,d0)=>{ let d=d0; const pts=[[u,v,d]]; for(let i=0;i<len;i++){ a+=(R()-.5)*1.0; const L=.07+R()*.09; u+=Math.cos(a)*L; v+=Math.sin(a)*L; d+=L; pts.push([u,v,d]);
      if(depth<2&&R()<.33) grow(u,v,a+(R()<.5?-1:1)*(.6+R()*.6),3+Math.floor(R()*4),depth+1,d); }
    CRK.push(pts);};
  for(let i=0;i<9;i++) grow(0,0,i/9*Math.PI*2+R()*.5,7+Math.floor(R()*5),0,0);}
function crackLvl(t){ let c=0; HITS.forEach((h,i)=>{ if(t<h) return; const tgt=i<3?.05+i*.03:(i<14?.15+(i-3)/10*.95:1.4); c=Math.max(c,lerp(i<3?(i?.05+(i-1)*.03:0):(i===3?.11:.15+(i-4)/10*.95),tgt,eo(Pr(t,h,h+.18)))); }); return c;}
const leakAt=t=>clamp((crackLvl(t)-.15)/1.0)**1.3;

/* ---------------- hole + debris + gems ---------------- */
const HOLE=[]; for(let i=0;i<18;i++){const a=i/18*Math.PI*2; const r=.62*(.78+hash(i*3.1)*.38); HOLE.push([Math.cos(a)*r*1.05,Math.sin(a)*r*.95-.12]);}
const GEMIN=[]; for(let i=0;i<22;i++){const a=hash(i+40)*7, r=Math.sqrt(hash(i+70))*.5; GEMIN.push({u:Math.cos(a)*r,v:Math.sin(a)*r*.85-.15,s:.07+hash(i+90)*.06,rot:(hash(i+5)-.5)*50,dz:.1+hash(i+8)*.5});}
function sim(p0,v0,rest,bounce,seed){ const out=[]; let p=Object.assign({},p0), v=Object.assign({},v0); let rot=0, wr=(hash(seed)-.5)*1400;
  for(let i=0;i<240*6;i++){ out.push([p.x,p.y,p.z,rot]); v.y-=9.8/240; p.x+=v.x/240; p.y+=v.y/240; p.z+=v.z/240; rot+=wr/240;
    if(p.x>WX-.02&&p.z>WZ0){p.x=WX-.02; v.x*=-.3;}
    if(p.y<rest){ p.y=rest; if(Math.abs(v.y)>.6){v.y*=-bounce; v.x*=.6; v.z*=.6; wr*=.5;} else {v.y=0; v.x*=.9; v.z*=.9; wr*=.85;} } }
  return out;}
const CHUNKS=[]; for(let i=0;i<20;i++){ const h=HOLE[Math.floor(hash(i+3)*HOLE.length)]; const k=.3+hash(i+11)*.7;
  const r=.05+hash(i+17)*.1; const p0=V(WX-.03,YI+h[1]*k,ZI+h[0]*k);
  CHUNKS.push({r,id:i,path:sim(p0,V(-(1+hash(i+23)*3.2),.6+hash(i+29)*2.6,(hash(i+31)-.5)*3.2),r*.8,.35,i+50)});}
const GEMS=[]; for(let i=0;i<15;i++){ const k=hash(i+61); const p0=V(WX-.05,YI-.3+hash(i+63)*.4,ZI+(k-.5)*.8);
  const g0=.06+hash(i+67)*.05; GEMS.push({s:g0,id:i,t0:FINAL+.05+hash(i+71)*.5,path:sim(p0,V(-(.6+hash(i+73)*2.3),.3+hash(i+79)*1.8,(hash(i+83)-.5)*2.2),g0*.55,.3,i+90),hue:hash(i+97)});}
const CHIPS=[]; HITS.slice(0,14).forEach((h,j)=>{ for(let i=0;i<(j<3?2:5);i++){const id=j*10+i; CHIPS.push({t0:h,r:.02+hash(id+1)*.035,id,path:sim(V(WX-.03,YI+(hash(id+3)-.5)*.2,ZI+(hash(id+5)-.5)*.2),V(-(.8+hash(id+7)*2.2),.5+hash(id+9)*2.2,(hash(id+13)-.5)*1.8),.02,.3,id+300)});}});
const pathAt=(o,t,t0)=>{ const i=clamp(Math.floor((t-t0)*240),0,o.path.length-1); return o.path[i];};

/* ---------------- drawing ---------------- */
const RF=.42; // reflection squash
const wp=(x,y,z,refl)=>V(x,refl?-y*RF:y,z);
function drawWallBody(t,refl){
  const brk=t>=FINAL; const leak=leakAt(t);
  // side face (facing camera, z=WZ0)
  quad(wp(WX,WH,WZ0,refl),wp(WX+WT,WH,WZ0,refl),wp(WX+WT,0,WZ0,refl),wp(WX,0,WZ0,refl),"#101014");
  // main face x=WX
  const a=pj(wp(WX,WH,WZ0,refl)), b=pj(wp(WX,0,WZ1,refl));
  const gr=g.createLinearGradient(a.x,a.y,b.x,b.y); gr.addColorStop(0,"#1b1b21"); gr.addColorStop(.55,"#26262e"); gr.addColorStop(1,"#141419");
  quad(wp(WX,WH,WZ0,refl),wp(WX,WH,WZ1,refl),wp(WX,0,WZ1,refl),wp(WX,0,WZ0,refl),gr);
  if(refl) return;
  // rock texture
  for(let i=0;i<70;i++){ const u=lerp(WZ0+.1,WZ1-.1,hash(i*7.3)), v=hash(i*3.7+1)*WH*.9+.05, r=.08+hash(i+2)*.22;
    g.beginPath(); for(let j=0;j<6;j++){const an=j/6*Math.PI*2; const rr=r*(.7+hash(i*11+j)*.5); const q=pj(V(WX-.001,v+Math.sin(an)*rr*.7,u+Math.cos(an)*rr)); j?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);} g.closePath();
    g.fillStyle=hash(i+33)<.6?"rgba(0,0,0,.16)":"rgba(255,255,255,.022)"; g.fill(); }
  for(let i=0;i<9;i++){ const v=.35+i*.52+hash(i+200)*.2; g.beginPath(); for(let j=0;j<=12;j++){const u=lerp(WZ0,WZ1,j/12); const q=pj(V(WX-.001,v+(hash(i*13+j)-.5)*.12,u)); j?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);} g.lineWidth=Math.max(1,pj(V(WX,v,0)).s*.008); g.strokeStyle="rgba(0,0,0,.35)"; g.stroke(); }
  // edge highlight on the corner
  seg3(V(WX,0,WZ0),V(WX,WH,WZ0),Math.max(1.5,pj(V(WX,1,WZ0)).s*.012),"rgba(120,120,140,.35)");
  // cracks
  const c=crackLvl(t); if(c>0){
    const P=p=>pj(V(WX-.002,YI+p[1],ZI+p[0]));
    for(const pass of [0,1]){ g.save(); if(pass){g.globalCompositeOperation="lighter"; g.shadowColor="#6ff3ff"; g.shadowBlur=18;}
      CRK.forEach(br=>{ g.beginPath(); let started=false;
        for(let i=0;i<br.length;i++){ const [u,v,dd]=br[i]; if(dd>c) { if(i>0){const [u0,v0,d0]=br[i-1]; const k=(c-d0)/(dd-d0); const q=P([lerp(u0,u,k),lerp(v0,v,k)]); g.lineTo(q.x,q.y);} break;}
          const q=P([u,v]); started?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y); started=true; }
        const s=pj(V(WX,YI,ZI)).s; g.lineWidth=pass?s*.008:s*.024; g.strokeStyle=pass?`rgba(120,245,255,${(.15+leak*.85).toFixed(3)})`:"#050507"; g.lineCap="round"; g.lineJoin="round"; if(pass&&leak<=0) return; g.stroke(); });
      g.restore(); }
    // impact dent
    const q=pj(V(WX-.002,YI,ZI)); g.beginPath(); g.ellipse(q.x,q.y,q.s*.06*Math.min(1,c*3+.3),q.s*.09*Math.min(1,c*3+.3),0,0,7); g.fillStyle="#050507"; g.fill();
    if(leak>0){ g.save(); g.globalCompositeOperation="lighter"; const r=q.s*(.5+leak*.9); const gg=g.createRadialGradient(q.x,q.y,0,q.x,q.y,r); gg.addColorStop(0,`rgba(90,235,255,${.35*leak})`); gg.addColorStop(1,"rgba(90,235,255,0)"); g.fillStyle=gg; g.fillRect(q.x-r,q.y-r,2*r,2*r); g.restore(); }
  }
  if(brk) drawHole(t);
}
function holePath(k){ g.beginPath(); HOLE.forEach((h,i)=>{const q=pj(V(WX-.002,YI+h[1]*k,ZI+h[0]*k)); i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);}); g.closePath();}
function drawHole(t){
  const k=eo(Pr(t,FINAL,FINAL+.12)); const c=pj(V(WX,YI-.12,ZI));
  g.save(); holePath(k); g.fillStyle="#020d12"; g.fill(); g.clip();
  const r=c.s*.9; const gg=g.createRadialGradient(c.x,c.y,0,c.x,c.y,r); gg.addColorStop(0,"rgba(150,250,255,.95)"); gg.addColorStop(.45,"rgba(40,170,210,.55)"); gg.addColorStop(1,"rgba(0,40,60,.2)"); g.fillStyle=gg; g.fillRect(c.x-r,c.y-r,2*r,2*r);
  GEMIN.slice().sort((a,b)=>b.dz-a.dz).forEach((m,i)=>{const q=pj(V(WX+m.dz,YI+m.v,ZI+m.u)); drawGem(q.x,q.y,m.s*q.s,m.rot,t,i,.8);});
  g.restore();
  holePath(k); g.lineWidth=c.s*.05; g.strokeStyle="#07070a"; g.stroke();
  holePath(k*1.04); g.lineWidth=c.s*.012; g.strokeStyle="rgba(140,240,255,.5)"; g.stroke();
}
function drawGem(x,y,s,rot,t,i,glow=1,refl=false){
  g.save(); g.translate(x,y); g.rotate(rot*D); if(refl) g.scale(1,-RF*1.6);
  if(!refl){ g.shadowColor="#5fe9ff"; g.shadowBlur=s*1.4*glow; }
  const w=s, ht=s*.42, hb=s*.95;
  g.beginPath(); g.moveTo(-w*.55,-ht); g.lineTo(w*.55,-ht); g.lineTo(w,0); g.lineTo(0,hb); g.lineTo(-w,0); g.closePath();
  const gr=g.createLinearGradient(-w,-ht,w,hb); gr.addColorStop(0,"#e9feff"); gr.addColorStop(.45,"#6fe7ff"); gr.addColorStop(1,"#1a8fc4"); g.fillStyle=gr; g.fill();
  g.shadowBlur=0; g.lineWidth=Math.max(1,s*.07); g.strokeStyle="#062a3a"; g.stroke();
  g.lineWidth=Math.max(.8,s*.04); g.strokeStyle="rgba(255,255,255,.75)"; g.beginPath(); g.moveTo(-w,0); g.lineTo(w,0); g.moveTo(-w*.55,-ht); g.lineTo(-w*.25,0); g.lineTo(0,hb); g.moveTo(w*.55,-ht); g.lineTo(w*.25,0); g.lineTo(0,hb); g.moveTo(-w*.25,0); g.lineTo(0,-ht); g.lineTo(w*.25,0); g.stroke();
  g.restore();
  if(!refl){ const tw=Math.max(0,Math.sin(t*3.1+i*2.3))**12; if(tw>.05){ g.save(); g.globalCompositeOperation="lighter"; g.strokeStyle=`rgba(255,255,255,${tw})`; g.lineWidth=Math.max(1,s*.06); const L=s*1.3*tw; const sx=x+s*.3, sy=y-s*.25; g.beginPath(); g.moveTo(sx-L,sy); g.lineTo(sx+L,sy); g.moveTo(sx,sy-L); g.lineTo(sx,sy+L); g.stroke(); g.restore(); } }
}
function drawRock(x,y,r,rot,id,alpha=1){ const pts=stonePath(1,id); g.save(); g.globalAlpha=alpha; g.translate(x,y); g.rotate(rot*D); g.beginPath(); pts.forEach((v,i)=>{i?g.lineTo(v[0]*r,v[1]*r):g.moveTo(v[0]*r,v[1]*r);}); g.closePath();
  const gr=g.createLinearGradient(-r,-r,r,r); gr.addColorStop(0,"#4a4a54"); gr.addColorStop(1,"#18181d"); g.fillStyle=gr; g.fill(); g.lineWidth=Math.max(1,r*.12); g.strokeStyle="#050506"; g.stroke(); g.restore();}
function stonePath(r,id){const n=7,pts=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2, rr=r*(.75+hash(id*13+i)*.4); pts.push([Math.cos(a)*rr,Math.sin(a)*rr*.86]);} return pts;}

function drawPick(J,w,my,refl,S){
  const pk=pickOf(S,J); const P=p=>pj(w(my(p)));
  const s=pj(w(my(pk.H))).s; const out="#06060a";
  g.save(); g.shadowBlur=0; g.lineCap="round"; g.lineJoin="round";
  // handle (wood)
  const a=P(pk.end), b=P(pk.top);
  g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.lineWidth=s*.07; g.strokeStyle=out; g.stroke();
  const hg=g.createLinearGradient(a.x,a.y,b.x,b.y); hg.addColorStop(0,"#6b4426"); hg.addColorStop(1,"#a5733f");
  g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.lineWidth=s*.045; g.strokeStyle=hg; g.stroke();
  // head (iron): curved point + short back
  const H=P(pk.H), T=P(pk.tip), C=P(pk.ctl), Bk=P(pk.back);
  const iron=(wid,col)=>{g.beginPath(); g.moveTo(Bk.x,Bk.y); g.lineTo(H.x,H.y); g.quadraticCurveTo(C.x,C.y,T.x,T.y); g.lineWidth=wid; g.strokeStyle=col; g.stroke();};
  iron(s*.1,out); iron(s*.065,"#8d939e"); iron(s*.022,"rgba(235,240,250,.75)");
  g.beginPath(); g.arc(H.x,H.y,s*.055,0,7); g.fillStyle=out; g.fill(); g.beginPath(); g.arc(H.x,H.y,s*.035,0,7); g.fillStyle="#6c717b"; g.fill();
  g.restore();
}

/* ---------------- frame ---------------- */
const CAMP=V(-1.05,1.5,-5.6), CAMT=V(.72,1.18,.45), FOV=37;
function shakeAt(t){ let m=0;
  HITS.forEach((h,i)=>{const u=t-h; const M=i===14?56:(i<3?16:10), d=i===14?.9:.22; if(u>=0&&u<d) m=Math.max(m,M*(1-u/d)**1.5);});
  if(t>13.95&&t<FINAL) m=Math.max(m,2.5);
  const u=t-KNEEL0-.45; if(u>=0&&u<.25) m=Math.max(m,7*(1-u/.25));
  return m;}
function hitIdx(t){let n=-1; HITS.forEach((h,i)=>{if(t>=h) n=i;}); return n;}
function render(t){
  setCam(CAMP,CAMT,FOV);
  const m=shakeAt(t);
  g.setTransform(1,0,0,1,0,0); g.fillStyle="#000"; g.fillRect(0,0,W,H);
  const sx=(Math.sin(t*91)+Math.sin(t*57)*.6)*m+Math.sin(t*1.7)*4, sy=(Math.cos(t*79)+Math.cos(t*43)*.6)*m+Math.cos(t*1.3)*4;
  const roll=(Math.sin(t*.8)*.5+sx*.03)*D;
  g.translate(W/2+sx,H/2+sy); g.rotate(roll); g.scale(1.03,1.03); g.translate(-W/2,-H/2);
  // background: curtains soft focus
  gOff.setTransform(g0.getTransform()); gOff.save(); gOff.setTransform(1,0,0,1,0,0); gOff.fillStyle="#000"; gOff.fillRect(0,0,W,H); gOff.restore();
  g=gOff; drawCurtains(t,7.5); g=g0;
  g.save(); g.setTransform(1,0,0,1,0,0); g.filter="blur(1.6px)"; g.drawImage(off,0,0); g.restore();
  const S=state(t); const brk=t>=FINAL; const glowB=brk?eo(Pr(t,FINAL,FINAL+.6)):0; const leak=leakAt(t);
  // floor
  const nA=pj(V(0,0,-3)), fA=pj(V(0,0,7.5));
  const fg=g.createLinearGradient(0,fA.y,0,nA.y); fg.addColorStop(0,"#0a0a0d"); fg.addColorStop(1,"#17161b");
  quad(V(-25,0,7.5),V(25,0,7.5),V(25,0,-12),V(-25,0,-12),fg);
  g.save(); g.globalCompositeOperation="lighter";
  const pool=(x,z,rx,ry,col)=>{const p=pj(V(x,0,z)); const gg=g.createRadialGradient(0,0,0,0,0,1); gg.addColorStop(0,col); gg.addColorStop(1,"rgba(0,0,0,0)"); g.save(); g.translate(p.x,p.y); g.scale(p.s*rx,p.s*ry); g.fillStyle=gg; g.beginPath(); g.arc(0,0,1,0,7); g.fill(); g.restore();};
  pool(.2,0,2.2,.6,"rgba(255,235,220,.11)");
  if(leak>0||brk) pool(WX-.7,ZI,2.0+glowB*1.5,.7+glowB*.4,`rgba(80,230,255,${(.05*leak+.22*glowB).toFixed(3)})`);
  g.restore();
  // reflections
  gOff.save(); gOff.setTransform(1,0,0,1,0,0); gOff.clearRect(0,0,W,H); gOff.restore(); gOff.setTransform(g0.getTransform());
  g=gOff; drawWallBody(t,true); drawPuppet(S,t,true);
  if(brk){ GEMS.forEach(o=>{ if(t<o.t0) return; const p=pathAt(o,t,o.t0); const q=pj(V(p[0],-p[1]*RF,p[2])); drawGem(q.x,q.y,o.s*q.s,p[3]*.2,t,o.id,0,true);});
    const hc=pj(V(WX-.01,-(YI-.12)*RF,ZI)); const r=hc.s*.9; const gg=g.createRadialGradient(hc.x,hc.y,0,hc.x,hc.y,r); gg.addColorStop(0,`rgba(120,240,255,${.9*glowB})`); gg.addColorStop(1,"rgba(120,240,255,0)"); g.fillStyle=gg; g.fillRect(hc.x-r,hc.y-r,2*r,2*r);}
  g=g0;
  g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha=.16; g.filter="blur(4px)"; g.drawImage(off,0,0); g.restore();
  // spotlight cone
  g.save(); g.globalCompositeOperation="lighter"; {const top=pj(V(-1.2,9,1)), b1=pj(V(-.9,0,0)), b2=pj(V(1.4,0,0));
    const gr=g.createLinearGradient(0,top.y,0,b1.y); gr.addColorStop(0,"rgba(255,240,225,0)"); gr.addColorStop(.6,"rgba(255,240,225,.03)"); gr.addColorStop(1,"rgba(255,240,225,.075)");
    g.beginPath(); g.moveTo(top.x-top.s*.2,top.y); g.lineTo(top.x+top.s*.2,top.y); g.lineTo(b2.x,b2.y); g.lineTo(b1.x,b1.y); g.closePath(); g.fillStyle=gr; g.fill();} g.restore();
  // wall
  drawWallBody(t,false);
  // debris behind the character (rest on floor) & gems
  const dist=p=>dot(vsub(V(p[0],p[1],p[2]),C.p),C.f);
  const objs=[];
  CHIPS.forEach(o=>{ const u=t-o.t0; if(u<0||u>1.6) return; const p=pathAt(o,t,o.t0); objs.push({d:dist(p),draw:()=>{const q=pj(V(p[0],p[1],p[2])); drawRock(q.x,q.y,o.r*q.s,p[3],o.id+500,1-Pr(u,1.1,1.6));}});});
  if(brk){ CHUNKS.forEach(o=>{const p=pathAt(o,t,FINAL); objs.push({d:dist(p),draw:()=>{const q=pj(V(p[0],p[1],p[2])); shadowAt(p[0],p[2],o.r); drawRock(q.x,q.y,o.r*q.s,p[3],o.id);}});});
    GEMS.forEach(o=>{ if(t<o.t0) return; const p=pathAt(o,t,o.t0); objs.push({d:dist(p),draw:()=>{const q=pj(V(p[0],p[1],p[2])); drawGem(q.x,q.y,o.s*q.s,p[3]*.2,t,o.id+30,1);}});}); }
  let R=null;
  objs.push({d:dist([0,1,0]),draw:()=>{ shadowBlob(.1,0,1.1); R=drawPuppet(S,t,false,drawPick); }});
  objs.sort((a,b)=>b.d-a.d).forEach(o=>o.draw());
  // cyan light spill on him after the break
  if(brk){ g.save(); g.globalCompositeOperation="lighter"; const p=pj(V(.5,1.1,0)); const r=p.s*1.6; const gg=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r); gg.addColorStop(0,`rgba(90,230,255,${.16*glowB})`); gg.addColorStop(1,"rgba(90,230,255,0)"); g.fillStyle=gg; g.fillRect(p.x-r,p.y-r,2*r,2*r); g.restore(); }
  // impact sparks (metal on rock)
  HITS.forEach((h,i)=>{ const u=t-h; if(u<0||u>.22) return; const p=pj(V(WX-.02,YI,ZI)); const k=u/.22; const big=i<3||i===14;
    g.save(); g.globalCompositeOperation="lighter"; g.lineCap="round"; g.lineWidth=p.s*.014;
    for(let j=0;j<(big?14:8);j++){const a=Math.PI*(.55+hash(i*20+j)*.9)+(hash(j+i)-.5)*.3; const r1=p.s*(.04+k*.3)*(1+hash(j)*.8), r2=r1+p.s*(.08+.1*hash(j+3))*(1-k);
      g.strokeStyle=j%3?`rgba(255,200,120,${1-k})`:`rgba(255,255,255,${1-k})`; g.beginPath(); g.moveTo(p.x+Math.cos(a)*r1,p.y+Math.sin(a)*r1+k*k*p.s*.2); g.lineTo(p.x+Math.cos(a)*r2,p.y+Math.sin(a)*r2+k*k*p.s*.25); g.stroke();}
    g.restore();});
  // label + speech
  if(R){ label(S,R,t); speech(R,"AGAIN.","#ff2d2d",4.55,5.75,t,1.5); }
  // ---------- screen overlay ----------
  g.setTransform(1,0,0,1,0,0);
  if(t<2.6){ g.save(); g.globalAlpha=1-Pr(t,2.3,2.6); tx(typeText("OBSESSION",.05,22,t),540,250,66,"#d7e4ff",{glow:"rgba(255,60,60,.55)"}); if(t>.5) tx(typeText("VS THE WALL",.5,22,t),540,335,56,"#d7e4ff"); g.restore(); }
  if(t>3.55&&t<6.0){ g.save(); g.globalAlpha=1-Pr(t,5.7,6.0); tx(typeText("MOST PEOPLE",3.55,24,t),540,250,58,"#d7e4ff"); if(t>4.05) tx(typeText("QUIT AT HIT #3.",4.05,24,t),540,330,58,"#d7e4ff"); g.restore(); }
  // hit counter
  const hi=hitIdx(t); if(hi>=0&&t<16.4){ const n=COUNT[hi], u=t-HITS[hi]; const pop=1+.35*Math.exp(-u*9)*(u<.6?1:0); const fin=hi===14;
    g.save(); g.globalAlpha=1-Pr(t,16.0,16.4); g.translate(540,fin?470:455); g.scale(pop,pop); tx("HIT #"+n,0,0,fin?72:52,fin?"#bff6ff":"#eef2fb",fin?{glow:"rgba(80,230,255,.9)"}:{label:1}); g.restore(); }
  if(t>16.7){ tx(typeText("HOW MANY HITS",16.7,22,t),540,250,60,"#d7e4ff"); if(t>17.4) tx(typeText("WOULD YOU TAKE?",17.4,22,t),540,335,62,"#d7e4ff"); }
  g.save(); g.font='700 26px SM'; g.textAlign='center'; g.fillStyle='rgba(200,215,255,0.13)'; g.fillText('R O B I N S M E D I A',W/2,1560); g.restore();
  // time-skip flicker during the grind
  [7.83,9.13,10.43,11.73].forEach(a=>{const u=t-a; if(u>=0&&u<.1){g.fillStyle=`rgba(0,0,0,${.55*Math.sin(u/.1*Math.PI)})`; g.fillRect(0,0,W,H);}});
  // flashes
  let fl=0; [[FINAL,.45,.95],[HITS[2],.15,.25]].forEach(([a,d,M])=>{const u=t-a; if(u>=0&&u<d) fl=Math.max(fl,M*(1-u/d));});
  if(fl>0){g.fillStyle=`rgba(225,252,255,${fl})`; g.fillRect(0,0,W,H);}
  if(t<.15){g.fillStyle=`rgba(0,0,0,${1-t/.15})`; g.fillRect(0,0,W,H);}
  const fo=Pr(t,DUR-.5,DUR); if(fo>0){g.fillStyle=`rgba(0,0,0,${fo})`; g.fillRect(0,0,W,H);}
  cv.style.filter=`saturate(1.05) contrast(1.06)`;
  const hb=(t>13.3&&t<FINAL)?[13.45,13.95,14.4].reduce((a,b)=>{const u=t-b; return u>=0&&u<.35?Math.max(a,1-u/.35):a;},0):0;
  document.getElementById("vig").style.background=`radial-gradient(110% 75% at 50% 52%,transparent 42%,rgba(${brk?"0,14,20":"0,0,0"},${(.72+hb*.2).toFixed(2)}) 100%)`;
  document.getElementById("grain").style.backgroundPosition=`${Math.floor(hash(Math.floor(t*30))*220)}px ${Math.floor(hash(Math.floor(t*30)+7)*220)}px`;
}
function shadowAt(x,z,r){const p=pj(V(x,0,z)); g.save(); g.translate(p.x,p.y); g.scale(p.s*r*1.3,p.s*r*.3); g.beginPath(); g.arc(0,0,1,0,7); g.fillStyle="rgba(0,0,0,.5)"; g.fill(); g.restore();}

/* ---------------- sfx events ---------------- */
HITS.forEach((h,i)=>{ sfx(h-.12,"swish",0,i===14?.9:.45); sfx(h,i===14?"boom":"clang",0,i<3?1:(i===14?1:.8)); if(i>=3&&i<14) sfx(h+.02,"crack",0,.25+i*.04); });
CHIPS.forEach(o=>{ const k=o.path.findIndex((p,j)=>j>20&&p[1]<=.021); if(k>0) sfx(o.t0+k/240,"tick",0,.25);});
CHUNKS.forEach(o=>{ const k=o.path.findIndex((p,j)=>j>10&&p[1]<=o.r*.8+.001); if(k>0) sfx(FINAL+k/240,"land",0,.5);});
GEMS.forEach(o=>{ const k=o.path.findIndex((p,j)=>j>10&&p[1]<=o.s*.55+.001); if(k>0) sfx(o.t0+k/240,"tink",0,.6);});
sfx(FINAL,"shatter",0,1); sfx(FINAL+.1,"chime",0,1); sfx(KNEEL0+.45,"thud",0,.7); sfx(3.9,"breath",0,.6); sfx(4.6,"breath",0,.5);
[13.45,13.95,14.4].forEach(t=>sfx(t,"heart",0,1)); sfx(13.0,"riser",0,.7);
window.SFXEV=SFX; window.render=render; window.DUR=DUR;
document.fonts.load("700 40px SM").then(()=>render(+(new URLSearchParams(location.search).get("t")||0)));
