/* =====================================================================
   FELAREX "VS" ENGINE — HOTEL CORRIDOR FIRE RUN
   three long burning hotel corridors stacked, each strip scrolls with its
   runner (side-scroller), nothing ever scales. A wall of fire chases all
   three. PANIC crashes through everything, FREEZE hesitates at every
   obstacle, FOCUS reads each one and makes the exit.
   ===================================================================== */
const W=1080,H=1920, cv=document.getElementById('c'), g=cv.getContext('2d');
const D=Math.PI/180;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), Pr=(t,a,b)=>clamp((t-a)/(b-a)), lerp=(a,b,p)=>a+(b-a)*p;
const eio=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}, eo=x=>1-Math.pow(1-clamp(x),3), ei=x=>clamp(x)**3, eio2=x=>{x=clamp(x);return x*x*(3-2*x)};
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const V=(x,y,z)=>({x,y,z}), vsub=(a,b)=>V(a.x-b.x,a.y-b.y,a.z-b.z), vmul=(a,k)=>V(a.x*k,a.y*k,a.z*k);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z, cross=(a,b)=>V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x), norm=a=>vmul(a,1/Math.hypot(a.x,a.y,a.z));
const SFX=[]; const sfx=(t,k,pan=0,gn=1)=>SFX.push([+t.toFixed(3),k,pan,gn]);
const nz=(t,s)=>Math.sin(t*1.7+s)*.5+Math.sin(t*3.1+s*2.3)*.3+Math.sin(t*7.3+s*.7)*.2;

/* ---------------- camera: same height/distance for every strip; only slides in x ---------------- */
let C;
function setCam(pos,tgt,fov){const f=norm(vsub(tgt,pos)); const r=norm(cross(V(0,1,0),f)); const u=cross(f,r); C={p:pos,r,u,f,F:W/2/Math.tan(fov*D/2)};}
function pj(P){const d=vsub(P,C.p); let zc=dot(d,C.f); const cl=zc<.35; zc=Math.max(zc,.05); const s=C.F/zc; return {x:W/2+dot(d,C.r)*s,y:H/2-dot(d,C.u)*s,s,cl};}
const CAMY=5.86, CAMD=20.6, FOV=25;
const camAtX=x=>setCam(V(x,CAMY,-CAMD),V(x,CAMY,0),FOV);
camAtX(0);

const Y=[8.25,4.1,0], TH=3.3, ZF=-.75, ZB=1.0;
const ACC=["#ff4a3a","#d9dde8","#4aa8ff"], NAME=["PANIC","FREEZE","FOCUS"];

/*__CORE__*/

/* ---------------- extra poses ---------------- */
const HURDLE={hipY:.95,lean:30,tilt:-18,legs:[{a:88,b:6},{a:-40,b:100}],arms:[{u:110,e:20},{u:-40,e:40}],free:1};
const LYFACE={hipY:.2,lean:84,tilt:-14,legs:[{a:-74,b:4},{a:-86,b:16}],arms:[{u:100,e:14},{u:60,e:40}],floorPad:.05};
const BASH=(u)=>({hipY:.95,lean:26+12*Math.sin(u*Math.PI),tilt:-12,legs:[{a:30,b:20},{a:-30,b:10}],arms:[{u:-20,e:110},{u:-50,e:60}]});
const WINDMILL=(t)=>{const w=t*13; return {hipY:.98,lean:-14+Math.sin(w)*8,tilt:-12,legs:[{a:14,b:6},{a:-12,b:8}],arms:[{u:180+Math.sin(w)*90,e:20},{u:-180+Math.sin(w+1.2)*90,e:20}]};};

/* ---------------- course builder ----------------
   each runner has a script; the builder turns it into motion segments
   AND places the obstacles where/when they have to happen.            */
const COURSE=[];
function build(k,x0,speed,script){
  const segs=[], obs=[], ev=[]; let t=0, x=x0;
  const push=(dur,dx,mode,ex={})=>{segs.push(Object.assign({t0:t,t1:t+dur,x0:x,x1:x+dx,mode},ex)); t+=dur; x+=dx;};
  const E=(tt,kind,gain=1)=>ev.push([tt,kind,gain]);
  for(const a of script){ const [op,p1,p2]=a;
    if(op==='run'){ const sp=p2||speed; const n=Math.max(1,Math.round(p1/1.3)); push(p1/sp,p1,'run',{sp}); }
    else if(op==='dash'){ push(p1/(speed*1.25),p1,'dash',{sp:speed*1.25}); }
    else if(op==='hole'){ const gap=p1; obs.push({type:'hole',x0:x+.5,x1:x+.5+gap,t:t-.42}); E(t-.42,'collapse',.8); E(t,'whoosh',.5);
      const dur=.42+gap*.12; push(dur,gap+1.0,'jump',{h:.55+gap*.2}); E(t,'land',.8); push(.2,.45,'land'); }
    else if(op==='beam'){ obs.push({type:'beam',hx:x+2.15,t:t-.42}); E(t-.42,'creak',.5); E(t-.2,'crash',.8); E(t,'slide',.8);
      push(.62,2.05,'slide'); push(.26,.4,'getup'); }
    else if(op==='cart'){ obs.push({type:'cart',x:x+1.05,t:-1}); E(t,'whoosh',.5); push(.5,2.1,'vault',{h:.95}); E(t,'land',.7); push(.16,.35,'land'); }
    else if(op==='debris'){ obs.push({type:'cart',x:x+.9,t:-1,low:1}); push(.1,.45,'run',{sp:speed}); push(.42,1.1,'trip'); E(t,'thud',.8); push(.3,0,'lie'); push(.5,.25,'rise'); }
    else if(op==='jet'||op==='jetp'){ const wait=p1, jx=x+1.45; const arrive=t; const off=arrive+wait;
      obs.push({type:'jet',x:jx,on:[[-9,off],[off+1.0,off+2.3],[off+3.0,off+4.3],[off+5.0,off+6.4],[off+7.1,99]]}); E(arrive-.8,'flare',.7); E(off+1.0,'flare',.6);
      if(op==='jet') push(wait,0,'wait'); else { push(.35,-.45,'recoil'); push(wait-.35,0,'flail'); }
      E(t,'whoosh',.6); push(.5,2.9+(op==='jetp'?.45:0),'dash',{sp:speed*1.3}); }
    else if(op==='door'||op==='bash'||op==='exit'){ const n=p1, dx=x+.98; const tk=[];
      for(let i=0;i<n;i++){ tk.push(t+(op==='bash'?.35:.42)); E(t+(op==='bash'?.35:.42),'kick',1); push(op==='bash'?.55:.66,0,op==='bash'?'bash':'kick'); }
      obs.push({type:op==='exit'?'exit':'door',x:dx,kicks:tk,burst:tk[n-1]}); E(tk[n-1]+.02,'doorburst',op==='exit'?1:.7);
      if(op==='exit'){ push(.7,3.0,'dive',{h:.55}); E(t,'land',.9); push(.45,.2,'kneel'); push(99,0,'outside'); }
      else push(.1,.2,'run',{sp:speed}); }
    else if(op==='chunk'){ obs.push({type:'chunk',x:x+1.7,t:t-.3}); E(t-.3,'crash',.8); push(.72,3.3,'dive',{h:.85}); E(t,'land',.8); push(.3,.3,'land'); }
    else if(op==='hes'){ push(p1,-.15,'hes'); }
    else if(op==='trap'){ obs.push({type:'pile',x:x+1.6,t:t-.15}); E(t-.15,'collapse',1); E(t-.1,'crash',1); push(.32,.35,'skid'); push(.5,-.35,'recoil'); push(1.0,0,'flail2'); push(.6,0,'kneel2'); push(99,0,'slump'); }
    else if(op==='edge'){ obs.push({type:'hole',x0:x+.55,x1:x+2.95,t:t-.15,big:1}); E(t-.15,'collapse',1); push(.3,.25,'skid'); push(.8,0,'windmill'); push(.6,-.55,'back'); push(1.1,0,'hes'); push(.6,0,'cover'); push(99,0,'cover'); }
  }
  return {k,segs,obs,ev,speed,x0};
}
COURSE[2]=build(2,0,4.9,[['run',3.4],['hole',1.2],['run',3.2],['beam'],['run',3.6],['jet',.85],['run',3.0],['cart'],['run',3.6],['hole',1.5],['run',2.6],['door',2],['run',3.6],['chunk'],['run',3.0],['beam'],['run',2.8],['cart'],['run',3.2],['jet',.55],['run',2.8],['hole',1.1],['run',3.0],['chunk'],['run',3.2],['beam'],['run',3.0],['exit',3]]);
COURSE[0]=build(0,.4,5.6,[['run',3.8],['debris'],['run',3.6],['beam'],['run',4.2],['hole',1.3],['run',3.8],['bash',3],['run',4.2],['jetp',1.0],['run',4.2],['cart'],['run',4.4],['debris'],['run',4.0],['hole',1.2],['run',4.0],['trap']]);
COURSE[1]=build(1,0,4.7,[['run',2.6],['hes',.9],['hole',1.0],['run',3.2],['hes',.7],['beam'],['run',3.5],['jet',1.7],['run',3.4],['cart'],['run',2.6],['hes',1.0],['run',3.0],['door',4],['run',3.6],['hes',.6],['run',3.2],['cart'],['run',3.0],['hes',.6],['run',2.8],['edge']]);
const segAt=(k,t)=>{const S=COURSE[k].segs; for(const s of S) if(t<s.t1) return s; return S[S.length-1];};
const finalSeg=k=>COURSE[k].segs.find(s=>s.t1>90);
const EXIT=COURSE[2].obs.find(o=>o.type==='exit');
const T_OUT=finalSeg(2).t0-.45-.7, T_BURST=EXIT.burst;
const T_END0=finalSeg(0).t0, T_END1=COURSE[1].segs.find(s=>s.mode==='cover').t0;
const P_STRIKE=T_END0+.2, F_STRIKE=T_END1+.6;
const T_Q=T_OUT+1.9, SDUR=T_Q+2.5;
const SL0=T_BURST-.12, SL1=T_BURST+.75, SLK=.4;
const DUR=SDUR+(SL1-SL0)*(1/SLK-1);
const tsOf=t=>t<SL0?t:(t<SL0+(SL1-SL0)/SLK?SL0+(t-SL0)*SLK:t-(SL1-SL0)*(1/SLK-1));
const tReal=ts=>ts<SL0?ts:(ts<SL1?SL0+(ts-SL0)/SLK:ts+(SL1-SL0)*(1/SLK-1));

function X(k,t){ const C0=COURSE[k]; if(t<=0) return C0.x0+t*C0.speed; const s=segAt(k,t); if(s.t1>90) return s.x0+(s.mode==='outside'?0:0);
  const u=Pr(t,s.t0,s.t1); let e=u;
  if(s.mode==='slide'||s.mode==='trip'||s.mode==='recoil'||s.mode==='back'||s.mode==='skid') e=eo(u);
  if(s.mode==='dive'||s.mode==='jump'||s.mode==='vault') e=eio2(u)*.5+u*.5;
  return lerp(s.x0,s.x1,e); }
// smoothed tracking camera per strip
function camX(k,t){ let a=0,n=0; for(let i=-6;i<=2;i++){ a+=X(k,t+i*.05); n++; } let c=a/n+1.55; if(k===2) c=Math.min(c,EXIT.x+1.1); return c; }

/* ---------------- character state from segment ---------------- */
function stateOf(k,t){
  const s=segAt(k,t), C0=COURSE[k]; const u=Pr(t,s.t0,s.t1); let x=X(k,t), y=Y[k], P, flip=0, v=4;
  const ph=x*2*Math.PI/1.75; const run=()=>{ const P0=RUN(ph,k===2?.12:0,1); if(k===0) P0.arms[0]={u:150+Math.sin(t*15)*22,e:18}; return P0; };
  const prevRun=()=>RUN(s.x0*2*Math.PI/1.75,k===2?.12:0,1);
  switch(s.mode){
    case 'run': P=run(); break;
    case 'dash': P=RUN(ph,.45,1); v=6; break;
    case 'jump': { P=mixPose(prevRun(),TUCK,eo(u/.22)); if(u>.78) P=mixPose(TUCK,LANDP,eio((u-.78)/.22)); P=Object.assign({},P,{free:1}); y+=Math.sin(Math.PI*u)*s.h; v=6; break; }
    case 'vault': { P=mixPose(prevRun(),HURDLE,eo(u/.2)); if(u>.78) P=mixPose(HURDLE,LANDP,eio((u-.78)/.22)); P=Object.assign({},P,{free:1}); y+=Math.sin(Math.PI*u)*s.h; v=6; break; }
    case 'land': P=mixPose(LANDP,run(),eio(u)); break;
    case 'slide': P=mixPose(prevRun(),SLIDE,eo(u/.2)); v=6; break;
    case 'getup': P=mixPose(SLIDE,run(),eio(u)); break;
    case 'trip': P=mixPose(prevRun(),LYFACE,eio(u)); break;
    case 'lie': P=Object.assign({},LYFACE,{legs:[{a:-74+Math.sin(t*12)*8,b:4},{a:-86,b:16+Math.sin(t*12)*10}]}); break;
    case 'rise': P=mixPose(LYFACE,run(),eio(u)); break;
    case 'wait': P=CROUCH(t); if(s.t1-t<.12) P=mixPose(CROUCH(t),RUN(ph,.45,1),1-(s.t1-t)/.12); break;
    case 'recoil': P=mixPose(prevRun(),RECOIL(t),eo(u/.4)); break;
    case 'flail': P=mixPose(RECOIL(t),FLAIL(t),eo(u/.3)); break;
    case 'kick': { const tk=t-s.t0; if(tk<.22) P=mixPose(k===2?CROUCH(t):STAND(t),CHAMBER,eio(tk/.22)); else if(tk<.3) P=mixPose(CHAMBER,KICK,eo((tk-.22)/.08)); else if(tk<.44) P=KICK; else P=mixPose(KICK,k===2?CROUCH(t):STAND(t),eio((tk-.44)/.22)); break; }
    case 'bash': { const tk=t-s.t0; const q=tk<.35?eio(tk/.35):1-eio((tk-.35)/.2); P=BASH(q); x+=q*.25; break; }
    case 'dive': { P=mixPose(prevRun(),DIVE,eo(u/.3)); if(u>.8) P=mixPose(DIVE,LANDP,eio((u-.8)/.2)); P=Object.assign({},P,{free:1}); y+=Math.sin(Math.PI*u)*s.h; v=7; break; }
    case 'kneel': P=mixPose(LANDP,HANDSKNEES(t),eio(u)); break;
    case 'outside': { const tt=t-s.t0; P=HANDSKNEES(t); if(tt>.9){ P=mixPose(HANDSKNEES(t),STAND(t),eio(Pr(tt,.9,1.4))); if(tt>1.2){ flip=1; P.tilt=-6+Math.sin(t*1.1)*3; } } v=1.5; break; }
    case 'hes': P=HEADGRAB(t); if(u<.15) P=mixPose(prevRun(),HEADGRAB(t),u/.15); if(s.t1<90&&s.t1-t<.15&&segAt(k,s.t1+.01).mode!=='cover') P=mixPose(HEADGRAB(t),RUN(ph),1-(s.t1-t)/.15); v=1; break;
    case 'skid': P=mixPose(prevRun(),{hipY:.9,lean:-24,tilt:-10,legs:[{a:40,b:6},{a:-10,b:20}],arms:[{u:120,e:20},{u:-60,e:20}]},eo(u)); break;
    case 'windmill': P=WINDMILL(t); break;
    case 'back': { P=mixPose(WINDMILL(t),RECOIL(t),eo(u/.3)); const p2=x*2*Math.PI/1.1; P.legs=[{a:-16*Math.sin(p2),b:12},{a:16*Math.sin(p2),b:12}]; break; }
    case 'cover': P=mixPose(HEADGRAB(t),COVER(t),eio(u)); if(s.t1>90) P=COVER(t); v=1; break;
    case 'flail2': { flip=u>.15&&u<.75?1:0; P=FLAIL(t); break; }
    case 'kneel2': P=mixPose(FLAIL(t),KNEEL(t),eio(u)); break;
    case 'slump': P=mixPose(KNEEL(t),SLUMP(t),eio(Pr(t,s.t0,s.t0+.6))); v=.6; break;
    default: P=STAND(t);
  }
  return {k,x,y,z:0,P,flip,v};
}

/* ---------------- fire chasing from behind ---------------- */
const LAG=[.32,.36,.42], GAP=[.85,.85,1.0];
function fireF(k,t){ let f=X(k,t-LAG[k])-GAP[k];
  if(k===0&&t>T_END0) f=lerp(f,X(0,t)-1.05,eio(Pr(t,T_END0,T_END0+2)));
  if(k===1&&t>T_END1-1.2) f=lerp(f,X(1,t)-1.0,eio(Pr(t,T_END1-1.2,T_END1+.6)));
  if(k===2&&t>T_OUT) f=Math.min(f,EXIT.x-.8);
  return f; }

/*__PRIM__*/
/*__FIRE__*/

/* ---------------- obstacles ---------------- */
const BEAM_L=2.6;
function beamPts(o,t){ const H=[o.hx,TH-.05]; let th; const tf=o.t, th_=tf+.24;
  if(t<tf) th=3+Math.sin(t*8+o.hx)*1; else if(t<th_) th=lerp(4,62,ei(Pr(t,tf,th_))); else th=62+9*Math.sin((t-th_)*5.4)*Math.exp(-(t-th_)*1.1);
  const a=th*D; return {A:[H[0]-BEAM_L*Math.cos(a),H[1]-BEAM_L*Math.sin(a)],B:H}; }
function drawBeam(k,t,o){ const bm=beamPts(o,t); const A=V(bm.A[0],Y[k]+bm.A[1],-.05), B=V(bm.B[0],Y[k]+bm.B[1],-.05); const a=pj(A), b=pj(B);
  g.save(); g.lineCap="butt"; g.strokeStyle="#07040a"; g.lineWidth=.26*a.s; g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.stroke();
  g.strokeStyle="#5b3920"; g.lineWidth=.2*a.s; g.stroke(); g.strokeStyle="rgba(255,150,70,.35)"; g.lineWidth=.05*a.s; g.stroke();
  g.globalCompositeOperation="lighter"; g.setLineDash([.12*a.s,.18*a.s]); g.lineDashOffset=-t*30; g.strokeStyle=`rgba(255,${Math.round(120+40*Math.sin(t*9))},30,.75)`; g.lineWidth=.05*a.s; g.stroke(); g.setLineDash([]);
  if(t>o.t-.4){ for(let i=0;i<6;i++){ const u=(i+.5)/6; tongue(lerp(bm.A[0],bm.B[0],u),Y[k]+lerp(bm.A[1],bm.B[1],u)+.08,-.08,.3+.25*hash(i+o.hx)+.1*nz(t*2,i),.2,i*2.1+o.hx,t,0,1); }
    glow((bm.A[0]+bm.B[0])/2,Y[k]+(bm.A[1]+bm.B[1])/2,-.1,1.2,"255,120,30",.3); }
  g.restore(); }
function drawHole(k,t,o){ if(t<o.t-.02) return; const y0=Y[k]; const k1=eo(Pr(t,o.t,o.t+.2));
  quad(V(o.x0,y0+.006,ZF),V(o.x1,y0+.006,ZF),V(o.x1,y0+.006,ZB),V(o.x0,y0+.006,ZB),`rgba(8,3,2,${k1})`);
  g.save(); g.globalCompositeOperation="lighter"; glow((o.x0+o.x1)/2,y0,.1,.6+(o.x1-o.x0)*.6,"255,110,30",.5*k1); g.restore();
  for(let i=0;i<5;i++){ const u=t-o.t-i*.035; if(u<0||u>.6) continue; const x=lerp(o.x0,o.x1,(i+.5)/5), y=y0-4.9*u*u; const p=pj(V(x,y,-.3+i*.12)); const w=(o.x1-o.x0)/5*p.s, h=.08*p.s;
    g.save(); g.translate(p.x,p.y); g.rotate((hash(i+o.x0)-.5)*u*7); g.fillStyle="#3a1d14"; g.fillRect(-w/2,-h/2,w,h); g.restore(); }
  g.save(); g.globalCompositeOperation="lighter"; fireBand(k,t,o.x0+.05,o.x1-.02,.1,(o.big?1.3:.6)*eo(Pr(t,o.t+.15,o.t+.5)),.17,Math.round(o.x0*7)); g.restore(); }
function holeSection(k,t,o){ if(t<o.t) return; const y0=Y[k];
  const a=pj(V(o.x0,y0,ZF)), b=pj(V(o.x1,y0-.55,ZF)); g.save(); g.beginPath(); g.moveTo(a.x,a.y);
  for(let i=1;i<8;i++){ const u=i/8; g.lineTo(lerp(a.x,b.x,u),lerp(a.y,b.y,.15+.75*hash(i+o.x0*3))); } g.lineTo(b.x,a.y); g.closePath();
  const gr=g.createLinearGradient(0,a.y,0,b.y); gr.addColorStop(0,"rgba(255,120,30,.95)"); gr.addColorStop(1,"rgba(80,10,0,.2)"); g.fillStyle=gr; g.fill(); g.restore(); }
function drawCart(k,t,o){ const y0=Y[k], x=o.x;
  if(o.low){ // fallen burning chair / plank pile
    const p=pj(V(x,y0+.15,-.05)); g.save(); g.translate(p.x,p.y); g.rotate(-.25); g.fillStyle="#2c1c12"; g.fillRect(-.45*p.s,-.07*p.s,.9*p.s,.14*p.s); g.rotate(.6); g.fillRect(-.3*p.s,-.06*p.s,.6*p.s,.12*p.s); g.restore();
    g.save(); g.globalCompositeOperation="lighter"; for(let i=0;i<3;i++) tongue(x-.3+i*.3,y0+.2,-.08,.35+.15*nz(t*2,i+x),.25,i*3+x,t,0,1); g.restore(); return; }
  rectZ(x-.42,y0+.55,x+.42,y0+.85,-.05,"#3b3f4a"); rectZ(x-.4,y0+.18,x+.4,y0+.24,-.05,"#2a2e38");
  seg3(V(x-.38,y0+.12,-.05),V(x-.38,y0+.85,-.05),3,"#1a1d26"); seg3(V(x+.38,y0+.12,-.05),V(x+.38,y0+.85,-.05),3,"#1a1d26");
  [x-.3,x+.3].forEach(wx=>{ const p=pj(V(wx,y0+.07,-.05)); g.beginPath(); g.arc(p.x,p.y,.07*p.s,0,7); g.fillStyle="#0b0c10"; g.fill(); });
  rectZ(x-.38,y0+.85,x+.38,y0+.9,-.06,"#e8e2d6"); // tablecloth
  g.save(); g.globalCompositeOperation="lighter"; for(let i=0;i<4;i++) tongue(x-.32+i*.21,y0+.88,-.1,.5+.25*hash(i+x)+.12*nz(t*2,i+x),.28,i*2.7+x,t,0,1); glow(x,y0+1.1,-.1,1.0,"255,120,30",.3); g.restore(); }
function jetOn(o,t){ let v=0; o.on.forEach(([a,b])=>{ v=Math.max(v,eo(Pr(t,a,a+.14))*(1-eo(Pr(t,b,b+.2)))); }); return v; }
function drawJet(k,t,o){ const c=jetOn(o,t), y0=Y[k];
  rectZ(o.x-.42,y0,o.x+.42,y0+2.15,ZB-.02,"#120604"); g.save(); g.globalCompositeOperation="lighter"; glow(o.x,y0+1,ZB-.1,1.2,"255,110,30",.35+.3*c);
  fireColumn(o.x,y0,ZB-.3,.4+.6*hash(o.x),.6,t,Math.round(o.x*10));
  if(c>0){ fireColumn(o.x,y0,.35,2.9*c,.95,t,Math.round(o.x*10)+5); fireColumn(o.x,y0,-.15,2.4*c,.8,t*1.1,Math.round(o.x*10)+9); glow(o.x,y0+1.2,0,2.0,"255,140,40",.4*c); }
  g.restore(); }
function doorFly(o,t,k){ const u=t-o.burst; return {x:o.x+.1+Math.min(u,.45)*4.4, rot:eo(Pr(u,0,.45))*Math.PI/2, y:Y[k]+lerp(1.2,.08,eo(Pr(u,0,.45)))}; }
function drawDoor(k,t,o){ const y0=Y[k]; let dx=0; o.kicks.forEach(tk=>{ const u=t-tk; if(u>0&&u<.4&&tk<o.burst) dx+=.07*Math.sin(u*40)*Math.exp(-u*9); });
  // lintel from ceiling
  rectZ(o.x-.05,y0+2.45,o.x+.3,y0+TH,ZF+.05,"#1b2232");
  if(o.type==='exit'){ const p=pj(V(o.x+.12,y0+2.75,ZF+.04)); g.save(); g.fillStyle="#0b3a1c"; g.fillRect(p.x-.32*p.s,p.y-.14*p.s,.64*p.s,.28*p.s); g.globalCompositeOperation="lighter"; g.fillStyle="#4dff8a"; g.font=`700 ${Math.round(.17*p.s)}px SM`; g.textAlign="center"; g.textBaseline="middle"; g.fillText("EXIT",p.x,p.y+1); glow(o.x+.12,y0+2.75,ZF,.9,"80,255,140",.35); g.restore(); }
  if(t<o.burst){ const p=pj(V(o.x+.12+dx,y0+1.22,ZF+.03)); const w=.3*p.s, h=2.45*p.s; g.save(); g.translate(p.x,p.y);
    g.fillStyle=o.type==='exit'?"#3d4a5c":"#5a2b1a"; g.fillRect(-w/2,-h/2,w,h); g.strokeStyle="#07080c"; g.lineWidth=Math.max(1.5,.02*p.s); g.strokeRect(-w/2,-h/2,w,h);
    g.fillStyle="rgba(255,255,255,.12)"; g.fillRect(-w*.35,-h*.42,w*.7,h*.08); g.fillStyle="#c9c2b0"; g.fillRect(-w*.42,h*.02,w*.84,.05*p.s);
    const nk=o.kicks.filter(tk=>t>tk).length; if(nk>0){ g.strokeStyle="rgba(10,5,2,.95)"; g.lineWidth=Math.max(1.5,.012*p.s); g.beginPath(); g.moveTo(-w*.5,-h*.05); g.lineTo(-w*.1,h*.02); g.lineTo(w*.05,-h*.12); g.lineTo(w*.5,-h*.06); if(nk>1){ g.moveTo(-w*.5,h*.22); g.lineTo(0,h*.16); g.lineTo(w*.2,h*.3); g.lineTo(w*.5,h*.24);} g.stroke(); }
    g.restore(); }
  else { const f=doorFly(o,t,k); const p=pj(V(f.x,f.y,ZF+.2)); const w=.3*p.s, h=2.45*p.s; g.save(); g.translate(p.x,p.y); g.rotate(f.rot); g.fillStyle=o.type==='exit'?"#3d4a5c":"#5a2b1a"; g.fillRect(-w/2,-h/2,w,h); g.strokeStyle="#07080c"; g.lineWidth=2; g.strokeRect(-w/2,-h/2,w,h); g.restore();
    if(o.type==='exit'){ g.save(); g.globalCompositeOperation="lighter"; glow(o.x,y0+1.2,0,2.6,"120,175,255",.4*Pr(t,o.burst,o.burst+.3)); g.restore(); } } }
function drawChunk(k,t,o,big){ if(t<o.t-.6) return; const y0=Y[k]; const n=big?14:6; const hgt=big?TH:.75;
  for(let i=0;i<n;i++){ const hx=o.x+(hash(i*3.1+o.x)-.5)*(big?1.4:1.0), sz=.25+hash(i*1.7+o.x)*.3; const fy=big?lerp(.15,TH-.3,i/n)+(hash(i)-.5)*.2:.15+hash(i*5.5)*.4;
    const td=o.t+i*(big?.04:.03); const u=Pr(t,td,td+.3); const y=t<td?TH-.1:lerp(TH-.1,fy,u*u);
    const p=pj(V(hx,y0+y,-.1+(hash(i*2)-.5)*.5)); g.save(); g.translate(p.x,p.y); g.rotate(hash(i)*3+u*2); const r=sz*p.s;
    g.beginPath(); g.moveTo(-r,-r*.5); g.lineTo(-r*.2,-r); g.lineTo(r,-r*.4); g.lineTo(r*.7,r*.7); g.lineTo(-r*.8,r*.6); g.closePath(); g.fillStyle=["#2b2f3a","#353a46","#23262f"][i%3]; g.fill(); g.strokeStyle="#07080c"; g.lineWidth=2; g.stroke(); g.restore(); }
  if(t>o.t+.2){ g.save(); g.globalCompositeOperation="lighter"; fireBand(k,t,o.x-.7,o.x+.7,-.05,big?2.2:.6,.2,Math.round(o.x*3)); g.restore(); }
  // dust burst
  if(t>o.t&&t<o.t+1.2){ const u=Pr(t,o.t,o.t+1.2); for(let i=0;i<10;i++){ const p=pj(V(o.x+(hash(i)-.5)*2.4*u,y0+.3+hash(i+4)*1.2*u,-.2)); const R=(.3+u*.6)*p.s; const gg=g.createRadialGradient(p.x,p.y,0,p.x,p.y,R); gg.addColorStop(0,`rgba(60,55,60,${.45*(1-u)})`); gg.addColorStop(1,"rgba(60,55,60,0)"); g.fillStyle=gg; g.fillRect(p.x-R,p.y-R,2*R,2*R);} } }

/* ---------------- corridor set ---------------- */
const DOORSP=2.7;
function corridor(k,t,cx){ const y0=Y[k], y1=y0+TH, xa=cx-6, xb=cx+6, F=fireF(k,t);
  const endX=k===2?EXIT.x+.3:1e9;
  const xe=Math.min(xb,endX);
  // back wall
  rectZ(xa,y0,xe,y1,ZB,"#141b2c");
  rectZ(xa,y0,xe,y0+1.0,ZB-.005,"#0e1320"); seg3(V(xa,y0+1.0,ZB-.01),V(xe,y0+1.0,ZB-.01),2,"rgba(170,150,120,.25)");
  for(let x=Math.floor(xa/.4)*.4;x<xe;x+=.4) seg3(V(x,y0+1.05,ZB-.01),V(x,y1-.05,ZB-.01),1,"rgba(160,180,220,.05)");
  // hotel room doors with numbers, sconces between
  for(let n=Math.floor(xa/DOORSP);n*DOORSP<xe+1;n++){ const x=n*DOORSP+.6+k*.4; if(x>endX-.6) continue; const burning=hash(n*7.3+k*31)>.72;
    rectZ(x-.46,y0,x+.46,y0+2.2,ZB-.01,"#0a0d14"); rectZ(x-.4,y0,x+.4,y0+2.14,ZB-.015,burning?"#2a0f06":"#3a2a22");
    if(!burning){ rectZ(x-.32,y0+1.15,x+.32,y0+1.95,ZB-.02,"#43322a"); rectZ(x-.32,y0+.15,x+.32,y0+1.0,ZB-.02,"#43322a"); }
    const hp=pj(V(x+.28,y0+1.05,ZB-.03)); g.fillStyle="#c9a86a"; g.beginPath(); g.arc(hp.x,hp.y,.035*hp.s,0,7); g.fill();
    const np=pj(V(x,y0+2.42,ZB-.03)); g.save(); g.fillStyle="#b89a5e"; g.font=`700 ${Math.round(.15*np.s)}px SM`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(String((3-k)*100+((n%40)+40)%40+1),np.x,np.y); g.restore();
    if(burning){ g.save(); g.globalCompositeOperation="lighter"; glow(x,y0+1.1,ZB-.1,1.1,"255,100,30",.35); fireColumn(x,y0,ZB-.2,1.2+.5*hash(n),.55,t,n*5+k); g.restore(); }
    const sx=x+DOORSP/2; if(sx<endX-.3){ const sp=pj(V(sx,y0+1.85,ZB-.03)); const on=hash(n*3.3+k)>.25&&!(hash(Math.floor(t*12)+n)>.9); g.fillStyle="#1d1712"; g.fillRect(sp.x-.06*sp.s,sp.y-.12*sp.s,.12*sp.s,.2*sp.s);
      if(on){ g.save(); g.globalCompositeOperation="lighter"; glow(sx,y0+1.9,ZB-.1,.7,"255,190,120",.35); g.restore(); } } }
  // fire extinguisher boxes + framed art occasionally
  for(let n=Math.floor(xa/9);n*9<xe;n++){ const x=n*9+5.25+k; if(x>endX-.5) continue; rectZ(x-.15,y0+.9,x+.15,y0+1.5,ZB-.03,"#6a1010"); rectZ(x-.12,y0+.94,x+.12,y0+1.46,ZB-.035,"#2a0c0c"); }
  // ceiling + carpet floor
  quad(V(xa,y1,ZF),V(xe,y1,ZF),V(xe,y1,ZB),V(xa,y1,ZB),"#070910");
  quad(V(xa,y0,ZF),V(xe,y0,ZF),V(xe,y0,ZB),V(xa,y0,ZB),"#2a0f14");
  quad(V(xa,y0+.002,-.3),V(xe,y0+.002,-.3),V(xe,y0+.002,.55),V(xa,y0+.002,.55),"#3a141a");
  for(let x=Math.floor(xa/.6)*.6;x<xe;x+=.6){ quad(V(x,y0+.004,-.3),V(x+.05,y0+.004,-.3),V(x+.05,y0+.004,.55),V(x,y0+.004,.55),"rgba(200,150,80,.18)"); }
  // ceiling lights + EXIT signs
  for(let n=Math.floor(xa/3.2);n*3.2<xe;n++){ const x=n*3.2+1.3; if(x>endX) continue; const lp=pj(V(x,y1-.03,.2)); g.fillStyle="#22262f"; g.fillRect(lp.x-.25*lp.s,lp.y-.03*lp.s,.5*lp.s,.06*lp.s);
    const on=hash(n*5.1+k*7)>.3&&!(hash(Math.floor(t*15)+n*3)>.85); if(on){ g.save(); g.globalCompositeOperation="lighter"; glow(x,y1-.2,.2,1.1,"200,215,255",.18); g.restore(); } }
  for(let n=Math.floor(xa/12);n*12<xe;n++){ const x=n*12+8+k*2; if(x>endX-1) continue; const p=pj(V(x,y1-.28,.3)); g.save(); g.fillStyle="#0b3a1c"; g.fillRect(p.x-.3*p.s,p.y-.11*p.s,.6*p.s,.22*p.s); g.globalCompositeOperation="lighter"; g.fillStyle="#4dff8a"; g.font=`700 ${Math.round(.13*p.s)}px SM`; g.textAlign="center"; g.textBaseline="middle"; g.fillText("EXIT →",p.x,p.y+1); glow(x,y1-.28,.3,.7,"80,255,140",.22); g.restore(); }
  // heat on the wall near the chasing fire
  g.save(); g.globalCompositeOperation="lighter"; glow(F+.4,y0+1.4,ZB-.2,3.4,"255,100,25",.4); glow(F+1.6,y1-.4,.4,2.6,"255,120,40",.22); g.restore();
  // outside beyond the exit
  if(k===2&&xb>endX){ const a=pj(V(endX,y0-.3,ZB+1)), b=pj(V(xb+3,y1+.4,ZB+1)); const gr=g.createLinearGradient(0,b.y,0,a.y); gr.addColorStop(0,"#050a18"); gr.addColorStop(1,"#14305a"); g.fillStyle=gr; g.fillRect(a.x,b.y,b.x-a.x+200,a.y-b.y);
    for(let i=0;i<8;i++){ const x=endX+.6+i*.7, h=1.2+hash(i*3.1)*2.2; rectZ(x-.25,y0-.3,x+.25,y0+h,ZB+.9,"#070c1a"); for(let j=0;j<Math.floor(h/.4);j++) if(hash(i*11+j)>.55) rectZ(x-.06,y0+.2+j*.4,x+.04,y0+.3+j*.4,ZB+.85,"rgba(255,190,110,.5)"); }
    for(let i=0;i<14;i++){ const p=pj(V(endX+hash(i*7.1)*6,y0+1.5+hash(i*3.9)*1.8,ZB+1)); g.fillStyle=`rgba(220,230,255,${.25+.35*Math.abs(Math.sin(t*1.3+i))})`; g.fillRect(p.x,p.y,2,2); }
    quad(V(endX,y0,ZF),V(xb+3,y0,ZF),V(xb+3,y0,ZB+1),V(endX,y0,ZB+1),"#101a2e");
    seg3(V(endX,y0+1.0,ZB-.1),V(xb+3,y0+1.0,ZB-.1),3,"#2a3448"); for(let i=0;i<10;i++) seg3(V(endX+.3+i*.6,y0,ZB-.1),V(endX+.3+i*.6,y0+1.0,ZB-.1),2,"#222b3c");
    rectZ(endX-.3,y0,endX,y1,ZF+.04,"#1b2232"); // end wall section
    g.save(); g.globalCompositeOperation="lighter"; glow(endX+2,y0+1.4,0,3.2,"90,140,255",.2); g.restore(); }
}
function drawSmoke(k,t,cx){ const y0=Y[k], lv=smokeLv(k,t);
  const top=pj(V(cx,y0+TH,ZF)), bot=pj(V(cx,y0+lv,ZF));
  const gr=g.createLinearGradient(0,top.y,0,bot.y+40); gr.addColorStop(0,"rgba(14,12,14,.9)"); gr.addColorStop(.7,"rgba(24,20,22,.55)"); gr.addColorStop(1,"rgba(24,20,22,0)");
  g.fillStyle=gr; g.fillRect(0,top.y-40,W,bot.y-top.y+80);
  for(let i=0;i<16;i++){ const xw=cx-6+((hash(i*3.3+k)*12+t*.6*(.5+hash(i+k*20)))%12); const y=y0+lerp(lv,TH,.2+.6*hash(i*1.7+k))+Math.sin(t*.8+i)*.08; const p=pj(V(xw,y,0)); const R=(.5+.5*hash(i*2.9))*p.s;
    const gg=g.createRadialGradient(p.x,p.y,0,p.x,p.y,R); gg.addColorStop(0,"rgba(30,25,28,.5)"); gg.addColorStop(1,"rgba(30,25,28,0)"); g.fillStyle=gg; g.fillRect(p.x-R,p.y-R,2*R,2*R); } }
const smokeLv=(k,t)=>[lerp(TH-.8,TH-1.5,Pr(t,0,T_END0))-Math.max(0,t-T_END0)*.35, lerp(TH-.8,TH-1.45,Pr(t,0,T_END1))-Math.max(0,t-T_END1)*.35, TH-.85-.4*Pr(t,0,T_OUT)][k];
function fireWall(k,t){ const F=fireF(k,t), y0=Y[k];
  // solid hot core behind the front
  const a=pj(V(F-9,y0,0)), b=pj(V(F-.3,y0+TH,0)); const gr=g.createLinearGradient(a.x,0,b.x,0); gr.addColorStop(0,"rgba(255,120,30,.75)"); gr.addColorStop(.85,"rgba(255,90,20,.55)"); gr.addColorStop(1,"rgba(255,80,20,0)");
  g.save(); g.globalCompositeOperation="lighter"; g.fillStyle=gr; g.fillRect(a.x,b.y,b.x-a.x,a.y-b.y);
  fireBand(k,t,F-6,F,ZB-.2,3.1,.24,k*3+1);
  fireBand(k,t,F-6,F+.2,.2,2.6,.26,k*3+4);
  fireBand(k,t,F-6,F+1.8,ZB-.3,1.0,.3,k*3+2,180,TH);
  glow(F,y0+1.4,0,3,"255,130,40",.35); g.restore(); }
function fireWallFront(k,t){ const F=fireF(k,t); g.save(); g.globalCompositeOperation="lighter"; fireBand(k,t,F-5,F-.25,ZF+.25,1.7,.28,k*3+3); g.restore(); }

/* ---------------- embers / sparks ---------------- */
const SPK=[];
function addSparks(k,t0,x,y,n,sd,dir=0){ for(let q=0;q<n;q++){const s=sd+q*5.3; SPK.push({k,t0,x,y,vx:(hash(s)-.5)*5+dir*2,vy:hash(s+1)*4.5,zz:(hash(s+2)-.5)*.8,life:.35+hash(s+3)*.45});} }
COURSE.forEach(c=>c.obs.forEach((o,i)=>{ const sd=c.k*1000+i*37;
  if(o.type==='beam'){ addSparks(c.k,o.t,o.hx-.6,TH-.1,10,sd); addSparks(c.k,o.t+.24,o.hx-1.22,1.0,22,sd+9); }
  if(o.type==='hole') addSparks(c.k,o.t,(o.x0+o.x1)/2,.05,20,sd);
  if(o.type==='door'||o.type==='exit'){ o.kicks.forEach((tk,j)=>addSparks(c.k,tk,o.x,1.2,j===o.kicks.length-1?28:10,sd+j*50,1)); }
  if(o.type==='chunk'||o.type==='pile') addSparks(c.k,o.t+.25,o.x,.3,26,sd); }));
function drawSparks(k,t){ g.save(); g.globalCompositeOperation="lighter";
  SPK.forEach(s=>{ if(s.k!==k) return; const u=t-s.t0; if(u<0||u>s.life) return; const x=s.x+s.vx*u, y=Math.max(.02,s.y+s.vy*u-6*u*u); const p=pj(V(x,Y[k]+y,s.zz)), q=pj(V(x-s.vx*.03,Y[k]+y-(s.vy-12*u)*.03,s.zz));
    g.strokeStyle=`rgba(255,${Math.round(170+70*(1-u/s.life))},90,${1-u/s.life})`; g.lineWidth=Math.max(1.5,.013*p.s); g.beginPath(); g.moveTo(q.x,q.y); g.lineTo(p.x,p.y); g.stroke(); });
  g.restore(); }
function embers(k,t,cx){ g.save(); g.globalCompositeOperation="lighter"; const F=fireF(k,t);
  for(let i=0;i<26;i++){ const u=(t*(.25+hash(i*3.3+k)*.3)+hash(i*2.3+k))%1; const x=F-3+hash(i*1.1+k)*5+u*2.2+Math.sin(t*3+i)*.08, y=Y[k]+u*TH*.95; const p=pj(V(x,y,(hash(i*5.5)-.5)*1.2)); const a=Math.sin(u*Math.PI)*(.6+.4*Math.sin(t*20+i));
    g.fillStyle=`rgba(255,${Math.round(150+80*hash(i))},60,${a})`; g.beginPath(); g.arc(p.x,p.y,Math.max(1.2,.018*p.s),0,7); g.fill(); } g.restore(); }

/*__PUP__*/
/*__TEXT__*/

function label(S,R,t){ const strikeT=[P_STRIKE,F_STRIKE,1e9][S.k]; const struck=t>strikeT;
  const col=struck?"rgba(160,165,180,.85)":(S.k===2&&t>T_OUT?"#cfe6ff":"#eef2fb");
  const lx=R.hc.x, ly=R.hc.y-R.hr*2.3, sz=34;
  tx(NAME[S.k],lx,ly,sz,col,{label:1});
  if(struck){ const q=eo(Pr(t,strikeT,strikeT+.2)); g.save(); g.strokeStyle="#eef2fb"; g.lineWidth=4; g.lineCap="round"; g.beginPath(); const w=sz*NAME[S.k].length*.36; g.moveTo(lx-w,ly); g.lineTo(lx-w+2*w*q,ly); g.stroke(); g.restore(); }
  return ly; }
function speech(ly,x0,parts,a,b,t,col,instant=false){ if(t<a||t>b) return; const o=1-Pr(t,b-.25,b); const x=clamp(x0,250,830);
  g.save(); g.globalAlpha=o; const sz=38, y=ly-48;
  if(instant) txRich(parts,x,y,sz); else { const full=parts.map(p=>p[0]).join(""); tx(typeText(full,a,22,t),x,y,sz,col); }
  g.restore(); }

/* ---------------- shake (translation only, never zoom) ---------------- */
const JOLTS=[]; COURSE.forEach(c=>c.obs.forEach(o=>{
  if(o.type==='beam') JOLTS.push([o.t+.24,.3,9]); if(o.type==='hole') JOLTS.push([o.t,.3,o.big?16:8]);
  if(o.type==='chunk') JOLTS.push([o.t+.25,.35,11]); if(o.type==='pile') JOLTS.push([o.t+.2,.6,20]);
  if(o.type==='door'||o.type==='exit') o.kicks.forEach((tk,j)=>JOLTS.push([tk,j===o.kicks.length-1?(o.type==='exit'?.6:.3):.15,j===o.kicks.length-1?(o.type==='exit'?22:10):5])); }));
function shakeAt(t){ let m=0; JOLTS.forEach(([a,d,M])=>{const u=t-a; if(u>=0&&u<d) m=Math.max(m,M*(1-u/d)**1.5);}); return m; }

/* ---------------- frame ---------------- */
const stripRect=k=>{ const a=pj(V(0,Y[k]+TH,ZF)), b=pj(V(0,Y[k],ZF)); return [a.y,b.y]; };
function render(tr){
  const t=tsOf(tr);
  const m=shakeAt(t);
  g.setTransform(1,0,0,1,0,0); g.fillStyle="#04060b"; g.fillRect(0,0,W,H);
  const sx=(Math.sin(tr*91)+Math.sin(tr*57)*.6)*m+Math.sin(tr*.9)*3, sy=(Math.cos(tr*79)+Math.cos(tr*43)*.6)*m+Math.cos(tr*.7)*3;
  const roll=(Math.sin(tr*.6)*.2+sx*.012)*D;
  g.translate(W/2+sx,H/2+sy); g.rotate(roll); g.scale(1.02,1.02); g.translate(-W/2,-H/2);
  const S=[0,1,2].map(k=>stateOf(k,t)), R={}, CX=[0,1,2].map(k=>camX(k,t));
  [0,1,2].forEach(k=>{
    camAtX(CX[k]); const [ya,yb]=stripRect(k);
    g.save(); g.beginPath(); g.rect(-30,ya,W+60,yb-ya); g.clip();
    corridor(k,t,CX[k]);
    fireWall(k,t);
    const obs=COURSE[k].obs;
    obs.forEach(o=>{ if(o.type==='hole') drawHole(k,t,o); if(o.type==='jet') drawJet(k,t,o); });
    obs.forEach(o=>{ if(o.type==='cart') drawCart(k,t,o); if(o.type==='chunk') drawChunk(k,t,o,0); });
    const st=S[k]; const outside=k===2&&t>=T_OUT-.3;
    if(!outside){ shadowBlob(st.x+.1,Y[k],st.P.hipY<.5?1.5:1,st.y>Y[k]+.05?.3:.6); R[k]=drawPuppet(st,t); }
    obs.forEach(o=>{ if(o.type==='beam') drawBeam(k,t,o); if(o.type==='door'||o.type==='exit') drawDoor(k,t,o); if(o.type==='pile') drawChunk(k,t,o,1); });
    if(outside){ shadowBlob(st.x+.1,Y[k],1,.5); R[k]=drawPuppet(st,t); }
    fireWallFront(k,t);
    drawSparks(k,t); embers(k,t,CX[k]);
    drawSmoke(k,t,CX[k]);
    // emergency strobe
    const st2=Math.max(0,Math.sin(t*5.2+k))**8*.07; if(st2>0){ g.fillStyle=`rgba(255,30,20,${st2})`; g.fillRect(0,ya,W,yb-ya); }
    g.restore();
  });
  // building slabs between strips (static: the cut face)
  const RS=[0,1,2].map(stripRect);
  const band=(y0,y1)=>{ g.fillStyle="#05070d"; g.fillRect(-40,y0,W+80,y1-y0); };
  band(-200,RS[0][0]); band(RS[0][1],RS[1][0]); band(RS[1][1],RS[2][0]); band(RS[2][1],H+200);
  g.strokeStyle="rgba(90,110,150,.55)"; g.lineWidth=2; RS.forEach(([a,b])=>{ g.beginPath(); g.moveTo(-40,a); g.lineTo(W+40,a); g.moveTo(-40,b); g.lineTo(W+40,b); g.stroke(); });
  for(let i=0;i<70;i++){ const yy=[RS[0][1],RS[1][1]][i%2]+hash(i*2.1)*(RS[1][0]-RS[0][1]); const xx=hash(i*1.3)*W; g.fillStyle=hash(i*7)>.5?"#0b101b":"#080c14"; g.beginPath(); g.ellipse(xx,yy,6+hash(i*3)*18,4+hash(i*5)*8,hash(i)*3,0,7); g.fill(); }
  // floor tags
  ["3F","2F","1F"].forEach((s,k)=>{ g.save(); g.font='700 22px SM'; g.textAlign='left'; g.fillStyle='rgba(200,215,255,.35)'; g.fillText(s,22,RS[k][0]-14); g.restore(); });
  // hole sections in the cut face + labels (per-strip camera)
  [0,1,2].forEach(k=>{ camAtX(CX[k]); g.save(); g.beginPath(); g.rect(-30,RS[k][0],W+60,RS[k][1]-RS[k][0]+70); g.clip(); COURSE[k].obs.forEach(o=>{ if(o.type==='hole') holeSection(k,t,o); }); g.restore(); });
  const LY=[0,1,2].map(k=>label(S[k],R[k],t));
  speech(LY[0],R[0].hc.x,[["GET ME ","#ffffff"],["OUT","#ff2a2a"],["!!","#ffffff"]],0,2.2,t,"",true);
  speech(LY[2],R[2].hc.x,[["KEEP MOVING.","#8fcaff"]],2.4,4.0,t,"#8fcaff");
  { const h1=COURSE[1].segs.find(s=>s.mode==='hes'); speech(LY[1],R[1].hc.x,[["WHICH WAY?!","#d7e4ff"]],h1.t0,h1.t0+1.5,t,"#d7e4ff"); }
  speech(LY[0],R[0].hc.x,[["NO NO NO!","#d7e4ff"]],T_END0-1.5,T_END0-.3,t,"#d7e4ff");
  speech(LY[0],R[0].hc.x,[["I CAN'T...","#d7e4ff"]],T_END0+.1,T_END0+1.8,t,"#d7e4ff");
  speech(LY[1],R[1].hc.x,[["TOO LATE.","#d7e4ff"]],T_END1-.9,T_END1+.7,t,"#d7e4ff");
  g.setTransform(1,0,0,1,0,0);
  if(t<T_Q-.1){ g.save(); g.globalAlpha=1-Pr(t,T_Q-.4,T_Q-.1); tx("WHO ESCAPES",540,128,52,"#d7e4ff"); tx("THE FIRE?",540,196,58,"#ffb27a",{glow:"rgba(255,120,40,.7)"}); g.restore(); }
  else { tx(typeText("WHICH ONE",T_Q,22,t),540,128,58,"#d7e4ff"); if(t>T_Q+.5) tx(typeText("ARE YOU?",T_Q+.5,22,t),540,200,64,"#d7e4ff"); }
  g.save(); g.font='700 24px SM'; g.textAlign='center'; g.fillStyle='rgba(200,215,255,0.14)'; g.fillText('F E L A R E X',W/2,1728); g.restore();
  let fl=0; JOLTS.forEach(([a,d,M])=>{ if(M<15) return; const u=t-a; if(u>=0&&u<.12) fl=Math.max(fl,.14*(1-u/.12)); }); if(fl>0){g.fillStyle=`rgba(255,230,200,${fl})`; g.fillRect(0,0,W,H);}
  const fo=Pr(tr,DUR-.45,DUR); if(fo>0){g.fillStyle=`rgba(0,0,0,${fo})`; g.fillRect(0,0,W,H);}
  cv.style.filter=`contrast(1.06) saturate(1.05)`;
  document.getElementById("grain").style.backgroundPosition=`${Math.floor(hash(Math.floor(tr*30))*220)}px ${Math.floor(hash(Math.floor(tr*30)+7)*220)}px`;
}

/* ---------------- sfx ---------------- */
COURSE.forEach(c=>{ const gk=[.8,.7,1][c.k]; c.ev.forEach(([tt,kind,gn])=>{ if(tt>=0) sfx(tReal(tt),kind,0,gn*gk); });
  c.segs.forEach(s=>{ if((s.mode==='run'||s.mode==='dash')&&s.t1<90){ const n=Math.floor((s.x1-s.x0)/.85); for(let i=0;i<n;i++) sfx(tReal(lerp(s.t0,s.t1,i/n)),'step',0,.22*gk); } }); });
sfx(tReal(T_OUT+.6),'breath',0,.7); sfx(tReal(T_OUT+1.3),'breath',0,.6);
window.KEY={OUT:tReal(T_OUT),K3:tReal(T_BURST),Q:tReal(T_Q),END0:T_END0,END1:T_END1,DUR};
window.SFXEV=SFX; window.render=render; window.DUR=DUR;
document.fonts.load("700 40px SM").then(()=>render(+(new URLSearchParams(location.search).get("t")||0)));
