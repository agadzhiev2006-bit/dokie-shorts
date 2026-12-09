/* =====================================================================
   FELAREX "VS" ENGINE — night stadium, DISCIPLINE vs EGO vs ANGER
   race already running at frame 0: EGO shoulders ANGER out of his lane,
   taunts him; ANGER goes red, chases EGO down and tackles him; while they
   brawl on the track DISCIPLINE runs past at the same pace and wins.
   ===================================================================== */
const W=1080,H=1920, cv=document.getElementById('c'), g0=cv.getContext('2d');
const off=document.createElement('canvas'); off.width=W; off.height=H; const gOff=off.getContext('2d');
let g=g0;
const D=Math.PI/180;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), Pr=(t,a,b)=>clamp((t-a)/(b-a)), lerp=(a,b,p)=>a+(b-a)*p;
const eio=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}, eo=x=>1-Math.pow(1-clamp(x),3), ei=x=>clamp(x)**3;
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const V=(x,y,z)=>({x,y,z}), vadd=(a,b)=>V(a.x+b.x,a.y+b.y,a.z+b.z), vsub=(a,b)=>V(a.x-b.x,a.y-b.y,a.z-b.z), vmul=(a,k)=>V(a.x*k,a.y*k,a.z*k), vlerp=(a,b,k)=>V(lerp(a.x,b.x,k),lerp(a.y,b.y,k),lerp(a.z,b.z,k));
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z, cross=(a,b)=>V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x), norm=a=>vmul(a,1/Math.hypot(a.x,a.y,a.z));
const SFX=[]; const sfx=(t,k,pan=0,gn=1)=>SFX.push([+t.toFixed(3),k,pan,gn]);

/* ---------------- camera ---------------- */
let C={p:V(0,4,-10),r:V(1,0,0),u:V(0,1,0),f:V(0,0,1),F:1500};
function setCam(pos,tgt,fov){const f=norm(vsub(tgt,pos)); const r=norm(cross(V(0,1,0),f)); const u=cross(f,r); C={p:pos,r,u,f,F:W/2/Math.tan(fov*D/2)};}
function pj(P){const d=vsub(P,C.p); let zc=dot(d,C.f); const cl=zc<.35; zc=Math.max(zc,.05); const s=C.F/zc; return {x:W/2+dot(d,C.r)*s,y:H/2-dot(d,C.u)*s,s,cl};}

/* ---------------- world layout ---------------- */
const LANE=[2.8,1.4,0];            // DISCIPLINE far, EGO mid, ANGER near
const LANEB=[-.7,.7,2.1,3.5];
const ACC=["#4aa8ff","#d9dde8","#ff7a1a"], NAME=["DISCIPLINE","EGO","ANGER"];
const TIERS=5, TZ0=4.7, TDZ=1.0, TDY=.62;
const FIN=96, DUR=21.0;

/* ---------------- race timeline ---------------- */
const TAUNT0=3.45, TAUNT1=5.35, RAGE=5.35, A_UP=10.95, E_UP=11.7, GAS0=12.9, GAS1=14.2;
const dt=1/240, NS=Math.ceil(DUR/dt)+2;
function vDr(t){ return 6.0; }
function vEr(t){ return lerp(6.7,5.5,eio(Pr(t,TAUNT0-.2,TAUNT0+.4))*(1-eio(Pr(t,TAUNT1-.3,TAUNT1+.3)))); }
function vAr(t){ let v=lerp(3.4,6.2,eo(Pr(t,.15,1.4))); v=lerp(v,8.3,eo(Pr(t,RAGE,RAGE+.9))); return v; }
const RAW=[[],[],[]]; {let x=[0,1.25,.55]; const vs=[vDr,vEr,vAr]; for(let i=0;i<NS;i++){const t=i*dt; for(let k=0;k<3;k++){RAW[k].push(x[k]); x[k]+=vs[k](t)*dt;}}}
const rawAt=(k,t)=>{const i=clamp(t/dt,0,NS-2), i0=Math.floor(i); return lerp(RAW[k][i0],RAW[k][i0+1],i-i0);};
const TK=(()=>{for(let i=Math.floor(RAGE/dt);i<NS;i++) if(RAW[2][i]>=RAW[1][i]-.85) return i*dt; return 99;})();
const XE_T=rawAt(1,TK), XA_T=rawAt(2,TK), XEF=XE_T+1.9, XAF=XEF-.12;
// DISCIPLINE: steady, eases off after the tape
const FINT=FIN/6.0;
function xD(t){ if(t<FINT) return 6*t; const u=t-FINT, L=2.4; const k=Math.min(u,L); return FIN+6*(k-k*k/(2*L)); }
function vD(t){ return t<FINT?6:6*Math.max(0,1-(t-FINT)/2.4); }
// ANGER sprint after getting up
function vAs(t){ return 9.6*eo(Pr(t,A_UP+.35,A_UP+.95))*(1-eio(Pr(t,GAS0,GAS1))); }
const AS=[]; {let x=0; for(let i=0;i<NS;i++){const t=A_UP+i*dt; AS.push(x); x+=vAs(t)*dt;}}
const asAt=t=>{const i=clamp((t-A_UP)/dt,0,NS-2), i0=Math.floor(i); return lerp(AS[i0],AS[i0+1],i-i0);};
function xAt(k,t){
  if(k===0) return xD(t);
  if(k===1) return t<TK?rawAt(1,t):lerp(XE_T,XEF,eo(Pr(t,TK,TK+.8)));
  if(t<TK) return rawAt(2,t);
  if(t<A_UP) return lerp(XA_T,XAF,eo(Pr(t,TK,TK+.95)));
  return XAF+asAt(t);
}
function vAt(k,t){ if(k===0) return vD(t); if(k===1) return t<TK?vEr(t):0; if(t<TK) return vAr(t); return t<A_UP?0:vAs(t); }
function zOf(k,t){
  if(k===0) return LANE[0];
  if(k===1){ let z=lerp(.78,LANE[1],eio(Pr(t,0,1.05))); if(t>=TK) z=lerp(LANE[1],.86,eo(Pr(t,TK,TK+.8))); return z; }
  let z=-.42*Math.sin(Math.PI*Pr(t,-.15,1.5))*(1-Pr(t,.9,1.5)*0); z=t<1.5?z:0;
  if(t>=TK) z=lerp(rawZA(TK),.62,eo(Pr(t,TK,TK+.9)));
  if(t>=A_UP) z=lerp(.62,LANE[2],eio(Pr(t,A_UP+.2,A_UP+1.4)));
  return z;
}
function rawZA(t){ return t<1.5?-.42*Math.sin(Math.PI*Pr(t,-.15,1.5)):0; }
