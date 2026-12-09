
function drawFace(){ }

/* ---------------- labels / text ---------------- */
const HS=String.fromCharCode(8202);
function tx(txt,x,y,sz,col,o={}){ g.save(); g.font=`700 ${Math.round(sz)}px SM`; g.textAlign=o.a||"center"; g.textBaseline="middle";
  const sp=txt.split('').join(HS);
  if(o.label){g.shadowColor="rgba(0,0,0,0.95)"; g.shadowBlur=10;} else {g.shadowColor=o.glow||"rgba(120,170,255,0.6)"; g.shadowBlur=14;}
  g.fillStyle=col; g.fillText(sp,x,y); g.shadowBlur=0; g.restore();}
function txRich(parts,x,y,sz){
  g.save(); g.font=`700 ${Math.round(sz)}px SM`; g.textBaseline="middle"; g.textAlign="left";
  const sps=parts.map(([s])=>s.split('').join(HS)); const ws=sps.map(s=>g.measureText(s).width); const tot=ws.reduce((a,b)=>a+b,0)+(parts.length-1)*g.measureText(HS).width;
  let cx=x-tot/2; parts.forEach(([s,c],i)=>{ g.shadowColor=c==="#ff2a2a"?"rgba(255,40,30,.8)":"rgba(0,0,0,.9)"; g.shadowBlur=14; g.fillStyle=c; g.fillText(sps[i],cx,y); cx+=ws[i]+g.measureText(HS).width; }); g.restore(); }
const typeText=(str,t0,cps,t)=>str.slice(0,Math.floor(clamp((t-t0)*cps,0,str.length)));
const OUT=[1e9,TK+.7,GAS1];
function label(S,R,t){
  const sz=clamp(R.s*.15,26,50), out=t>OUT[S.k];
  let lx=R.hc.x, ly=R.hc.y-R.hr*2.3;
  if(S.P.lean>60&&S.P.hipY<.4){ lx=R.hc.x+R.hr*1.6+sz*NAME[S.k].length*.42; ly=R.hc.y-R.hr*.6; }
  lx=clamp(lx,170,910);
  tx(NAME[S.k],lx,ly,sz,out?"rgba(160,165,180,.85)":"#eef2fb",{label:1});
  if(out){const q=eo(Pr(t,OUT[S.k],OUT[S.k]+.25)); const w=sz*NAME[S.k].length*.36; g.save(); g.strokeStyle="#eef2fb"; g.lineWidth=sz*.1; g.lineCap="round"; g.beginPath(); g.moveTo(lx-w,ly); g.lineTo(lx-w+2*w*q,ly); g.stroke(); g.restore();}
  return {lx,ly,sz};
}
function speech(L,parts,a,b,t,col,instant=false){ if(!L||t<a||t>b) return; const o=1-Pr(t,b-.25,b);
  g.save(); g.globalAlpha=o; const sz=clamp(L.sz*1.02,30,50), y=L.ly-sz*1.5; const x=clamp(L.lx,280,800);
  if(instant) txRich(parts,x,y,sz); else { const full=parts.map(p=>p[0]).join(""); tx(typeText(full,a,22,t),x,y,sz,col,{glow:col==="#8fcaff"?"rgba(80,160,255,.7)":"rgba(0,0,0,.9)"}); }
  g.restore(); }

/* ---------------- camera shots: [t0,t1,fn,transition,td,featured] ---------------- */
const mid=t=>(xAt(0,t)+xAt(1,t)+xAt(2,t))/3;
const SHOTS=[
 // HOOK: snap-zoom onto ANGER being shouldered, slight roll, pull back to wide by 2.4s
 [0,2.45,t=>{const xa=xAt(2,t), k=eio(Pr(t,.35,2.4)), z=eo(Pr(t,0,.35)); const xm=mid(t);
   const pos=vlerp(V(xa+2.2,1.3,-3.0),V(xm+1.6,1.6,-5.4),k), tgt=vlerp(V(xa+.15,1.15,.1),V(xm+.9,1.3,1.3),k);
   return {pos,tgt,fov:k>0?lerp(40,44,k):lerp(54,40,z),roll:lerp(-4,0,z)};},"none",0,[0,1,2]],
 [2.45,3.5,t=>{const x=xAt(0,t); return {pos:V(x+2.2,1.7,.2),tgt:V(x+.2,1.15,2.8),fov:42};},"whip",.22,[0]],
 [3.5,5.35,t=>{const x=xAt(1,t); const k=eio(Pr(t,3.5,5.35)); return {pos:V(x+lerp(4.2,3.4,k),1.05,lerp(-1.2,-1.8,k)),tgt:V(x-1.4,1.05,.8),fov:44};},"whip",.22,[1,2]],
 [5.35,6.1,t=>{const x=xAt(2,t); const k=eio(Pr(t,5.35,6.1)); return {pos:V(x+lerp(2.6,1.7,k),lerp(.55,.75,k),lerp(-2.4,-1.9,k)),tgt:V(x+.1,1.35,.1),fov:44};},"zoom",.3,[2]],
 [6.1,TK+.95,t=>{const x=(xAt(1,t)+xAt(2,t))/2; return {pos:V(x+.6,2.0,-6.2),tgt:V(x+.6,.9,.9),fov:42};},"whip",.22,[1,2]],
 [TK+.95,10.05,t=>{const k=eio(Pr(t,TK+.95,10.05)); return {pos:V(XEF+lerp(2.9,2.0,k),lerp(.95,1.05,k),lerp(-2.8,-2.4,k)),tgt:V(XEF+lerp(.5,.8,k),.42,1.2),fov:48};},"cut",0,[0,1,2]],
 [10.05,A_UP+.3,t=>{const k=eio(Pr(t,10.05,A_UP+.3)); return {pos:V(XAF+lerp(1.8,1.3,k),lerp(.9,1.0,k),lerp(-2.1,-1.6,k)),tgt:V(XAF+.1,1.05,.6),fov:42};},"zoom",.3,[2]],
 [A_UP+.3,GAS0+.6,t=>{const x=xAt(2,t); const k=eio(Pr(t,A_UP+.3,GAS0+.6)); return {pos:V(x-lerp(4.8,4.2,k),1.75,-1.3),tgt:V(x+20,.4,2.6),fov:46};},"cut",0,[0,2]],
 [GAS0+.6,15.0,t=>{const x=xAt(2,t); const k=eio(Pr(t,GAS0+.6,15)); return {pos:V(x+lerp(2.8,2.3,k),lerp(1.2,1.05,k),lerp(-3.4,-3.0,k)),tgt:V(x+.1,.85,.4),fov:44};},"whip",.22,[2]],
 [15.0,FINT+1.6,t=>{const x=xAt(0,t); return {pos:V(x+3.3,.6,-.3),tgt:V(x+.1,1.2,2.8),fov:44};},"cut",0,[0]],
 [FINT+1.6,DUR,t=>{const k=eio(Pr(t,FINT+1.6,FINT+4.6)); const x=xAt(0,t); return {pos:vlerp(V(x+3.0,1.2,.2),V(x+4.8,1.9,2.05),k),tgt:vlerp(V(x,1.2,2.8),V(x-22,.5,1.6),k),fov:lerp(42,40,k)};},"cut",0,[0,1,2]],
];
function camAt(t){
  let i=SHOTS.findIndex(s=>t>=s[0]&&t<s[1]); if(i<0) i=SHOTS.length-1;
  let c=SHOTS[i][2](t); const [a,,,typ,td]=SHOTS[i]; let blur=0;
  if(i>0&&(typ==="whip"||typ==="zoom")&&t<a+td){const p=SHOTS[i-1][2](a-.001); const k=eio(Pr(t,a,a+td)); c={pos:vlerp(p.pos,c.pos,k),tgt:vlerp(p.tgt,c.tgt,k),fov:lerp(p.fov,c.fov,k)}; blur=Math.sin(k*Math.PI)*(typ==="whip"?10:5);}
  return {c,blur,i};}
// light shake: only short jolts on the key moments
const JOLTS=[[0,.35,16],[RAGE,.4,10],[TK+.05,.55,30],[TK+.45,.3,12],[A_UP+.4,.3,8],[FINT,.45,18]];
PUN.forEach(p=>JOLTS.push([p+.1,.18,7]));
function shakeAt(t){ let m=0; JOLTS.forEach(([a,d,M])=>{const u=t-a; if(u>=0&&u<d) m=Math.max(m,M*(1-u/d)**1.5);}); return m;}

/* ---------------- frame ---------------- */
function render(t){
  const {c,blur,i:si}=camAt(t); setCam(c.pos,c.tgt,c.fov);
  const m=shakeAt(t);
  g.setTransform(1,0,0,1,0,0); g.fillStyle="#000"; g.fillRect(0,0,W,H);
  const sx=(Math.sin(t*91)+Math.sin(t*57)*.6)*m+Math.sin(t*.9)*3, sy=(Math.cos(t*79)+Math.cos(t*43)*.6)*m+Math.cos(t*.7)*3;
  const roll=((c.roll||0)+Math.sin(t*.6)*.25+sx*.012)*D;
  g.translate(W/2+sx,H/2+sy); g.rotate(roll); g.scale(1.03,1.03); g.translate(-W/2,-H/2);
  const cheer=t>TK&&t<10.6||t>FINT, shock=t>=10.6&&t<FINT;
  gOff.setTransform(g0.getTransform()); gOff.save(); gOff.setTransform(1,0,0,1,0,0); gOff.fillStyle="#000"; gOff.fillRect(0,0,W,H); gOff.restore();
  g=gOff; drawCurtains(t); drawStands(t,cheer,shock); g=g0;
  g.save(); g.setTransform(1,0,0,1,0,0); g.filter="blur(1.6px)"; g.drawImage(off,0,0); g.restore();
  drawWall();
  const S=[0,1,2].map(k=>state(k,t));
  drawTrack(t,S);
  // reflections
  gOff.save(); gOff.setTransform(1,0,0,1,0,0); gOff.clearRect(0,0,W,H); gOff.restore(); gOff.setTransform(g0.getTransform());
  g=gOff; S.forEach(st=>drawPuppet(st,t,true)); g=g0;
  g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha=.13; g.filter="blur(4px)"; g.drawImage(off,0,0); g.restore();
  const objs=[], R={};
  objs.push({z:1.5,draw:()=>drawTape(t)});
  S.forEach(st=>objs.push({z:st.z+.001,draw:()=>{shadowBlob(st.x+.1,st.z,st.P.lean>50?1.6:1);
    if(st.extra.aura){const p=pj(V(st.x+.2,.9,st.z)); const r=p.s*2.2; const gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r); gr.addColorStop(0,`rgba(255,40,20,${.3*st.extra.aura})`); gr.addColorStop(1,"rgba(255,40,20,0)"); g.fillStyle=gr; g.fillRect(p.x-r,p.y-r,2*r,2*r);}
    R[st.k]=drawPuppet(st,t);}}));
  objs.sort((a,b)=>b.z-a.z).forEach(o=>o.draw());
  // impact sparks on the shoulder check, the tackle and the punches
  [[.02,2,1],[TK+.05,1,1.4]].concat(PUN.map(p=>[p+.1,1,.7])).forEach(([a,k,sc])=>{const u=t-a; if(u<-.06||u>.2) return; const S2=S[k]; const {J,w}=jointsW(S2); const P0=pj(w(k===1&&t>TK+.5?J.head:J.neck)); const q=clamp((u+.06)/.26);
    g.save(); g.strokeStyle=`rgba(255,255,255,${1-q})`; g.lineWidth=P0.s*.035; g.lineCap="round";
    for(let i=0;i<8;i++){const an=i/8*Math.PI*2+a; const r1=P0.s*(.1+q*.25)*sc, r2=P0.s*(.2+q*.45)*sc; g.beginPath(); g.moveTo(P0.x+Math.cos(an)*r1,P0.y+Math.sin(an)*r1); g.lineTo(P0.x+Math.cos(an)*r2,P0.y+Math.sin(an)*r2); g.stroke();} g.restore();});
  // labels + lines
  const FEAT=SHOTS[si][5], L={};
  S.forEach(st=>{ if(R[st.k]&&FEAT.includes(st.k)){ const p=pj(V(st.x,1,st.z)); if(p.x>-60&&p.x<W+60&&!p.cl&&R[st.k].s>55) L[st.k]=label(st,R[st.k],t);} });
  speech(L[2],[["HE ","#ffffff"],["PUSHED","#ff2a2a"],[" ME!!","#ffffff"]],0,2.3,t,"",true);
  speech(L[0],[["EYES FORWARD.","#8fcaff"]],2.55,3.5,t,"#8fcaff");
  speech(L[1],[["TOO SLOW!","#d7e4ff"]],TAUNT0+.15,TAUNT1-.1,t,"#d7e4ff");
  speech(L[2],[["YOU'RE ","#ffffff"],["DEAD","#ff2a2a"],["!!","#ffffff"]],RAGE+.05,6.1,t,"",true);
  speech(L[1],[["GET OFF ME!","#d7e4ff"]],TK+1.2,TK+2.4,t,"#d7e4ff");
  speech(L[2],[["WAIT...","#d7e4ff"]],10.35,A_UP+.25,t,"#d7e4ff");
  speech(L[2],[["NO NO NO...","#d7e4ff"]],GAS1-.2,15.0,t,"#d7e4ff");
  // screen space overlay
  g.setTransform(1,0,0,1,0,0);
  const TQ=FINT+2.6;
  if(t<TQ-.1){ g.save(); g.globalAlpha=1-Pr(t,TQ-.45,TQ-.1); tx("WHO WINS",540,128,54,"#d7e4ff"); tx("THE RACE?",540,198,60,"#d7e4ff"); g.restore(); }
  else { tx(typeText("WHICH ONE",TQ,22,t),540,128,58,"#d7e4ff"); if(t>TQ+.5) tx(typeText("ARE YOU?",TQ+.5,22,t),540,200,64,"#d7e4ff"); }
  g.save(); g.font='700 24px SM'; g.textAlign='center'; g.fillStyle='rgba(200,215,255,0.14)'; g.fillText('F E L A R E X',W/2,1728); g.restore();
  // flashes
  let fl=0; [[TK+.05,.25,.45],[FINT,.3,.5],[RAGE,.2,.18]].forEach(([a,d,M])=>{const u=t-a; if(u>=0&&u<d) fl=Math.max(fl,M*(1-u/d));});
  if(fl>0){g.fillStyle=`rgba(255,255,255,${fl})`; g.fillRect(0,0,W,H);}
  const ue=t-RAGE; if(ue>=0&&ue<.45){g.fillStyle=`rgba(255,20,10,${.4*(1-ue/.45)})`; g.fillRect(0,0,W,H);}
  const fo=Pr(t,DUR-.4,DUR); if(fo>0){g.fillStyle=`rgba(0,0,0,${fo})`; g.fillRect(0,0,W,H);}
  // grade: drains colour while ANGER realises he lost
  const des=t>10.1&&t<15.2?eio(Pr(t,10.1,10.6))*(1-eio(Pr(t,14.8,15.2)))*.6:0;
  cv.style.filter=`${blur>.3?`blur(${blur.toFixed(1)}px) `:""}saturate(${(1-des).toFixed(2)}) contrast(1.06)`;
  const red=t>=RAGE&&t<10.1?.5*(1-Pr(t,9.6,10.1)):0;
  document.getElementById("vig").style.background=`radial-gradient(110% 75% at 50% 52%,transparent 42%,rgba(${Math.round(45*red/.5)},0,0,${(.7).toFixed(2)}) 100%)`;
  document.getElementById("grain").style.backgroundPosition=`${Math.floor(hash(Math.floor(t*30))*220)}px ${Math.floor(hash(Math.floor(t*30)+7)*220)}px`;
}
function drawTape(t){
  const broke=t>=FINT; const y=1.15;
  const p1=pj(V(FIN,0,-.75)), p2=pj(V(FIN,0,3.55)), q1=pj(V(FIN,1.35,-.75)), q2=pj(V(FIN,1.35,3.55));
  if(p1.cl||p2.cl) return;
  g.lineWidth=Math.max(2,p1.s*.05); g.strokeStyle="#d9d9e0"; g.beginPath(); g.moveTo(p1.x,p1.y); g.lineTo(q1.x,q1.y); g.moveTo(p2.x,p2.y); g.lineTo(q2.x,q2.y); g.stroke();
  g.strokeStyle="#4aa8ff"; g.lineWidth=Math.max(2,pj(V(FIN,y,1)).s*.035);
  if(!broke){const a=pj(V(FIN,y,-.75)), b=pj(V(FIN,y,3.55)); g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.stroke();}
  else { const u=t-FINT; [[-.75],[3.55]].forEach(([z0],i)=>{ g.beginPath(); for(let j=0;j<=10;j++){const s=j/10; const z=lerp(z0,i?2.9:2.7,s); const x=FIN+s*u*2.5*(1-s*.3); const yy=y-s*s*Math.min(1.1,u*2.6)+Math.sin(s*8+t*10)*.05*s; const q=pj(V(x,Math.max(.02,yy),z)); j?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);} g.stroke(); }); }
}

/* scripted sfx */
sfx(0,"music",0,1); sfx(0,"hit",0,1); sfx(.05,"thud",0,.6); sfx(RAGE,"redhit",0,.8); sfx(RAGE-.6,"riser",0,.5);
sfx(TK,"whoosh",0,.8); sfx(TK+.05,"crush",0,1); sfx(TK+.75,"land",0,.8);
PUN.forEach((p,i)=>sfx(p+.1,"punch",(i%2?.2:-.2),.85));
sfx(TK+1.2,"silence",0,1); [10.25,11.0,13.9,14.6].forEach(t=>sfx(t,"heart",0,.9)); sfx(14.2,"gasp",0,.8);
sfx(FINT,"tape",0,1); sfx(FINT+.05,"boom",0,1);
window.SFXEV=SFX; window.render=render; window.DUR=DUR; window.FINT=FINT; window.TK=TK;
document.fonts.load("700 40px SM").then(()=>render(+(new URLSearchParams(location.search).get("t")||0)));
</script></body></html>
