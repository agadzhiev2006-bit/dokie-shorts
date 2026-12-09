
/* ---------------- extra poses ---------------- */
const ASTRIDE={hipY:.5,lean:50,tilt:-8,legs:[{a:-2,b:96},{a:10,b:104}],arms:[{u:0,e:0},{u:0,e:0}],free:1};
const KNEELD={hipY:.5,lean:30,tilt:34,legs:[{a:2,b:92},{a:-6,b:88}],arms:[{u:16,e:12},{u:26,e:14}]};
const BENT={hipY:.93,lean:46,tilt:-18,legs:[{a:16,b:26},{a:-8,b:20}],arms:[{T:[.27,.6]},{T:[.2,.62]}]};
const FLY={hipY:1.05,lean:74,tilt:-12,legs:[{a:-50,b:40},{a:-70,b:30}],arms:[{u:100,e:4},{u:88,e:8}],free:1};
const PUN=[]; for(let i=0;i<7;i++) PUN.push(TK+1.05+i*.44);
function punchArm(t){ // near arm: strike toward EGO's head, then wind back up
  let T=[.22,1.08];
  for(const p of PUN){ const u=t-p; if(u>=-.3&&u<.44){ if(u<0) T=[lerp(.45,.2,eio(Pr(u,-.3,0))),lerp(.7,1.1,eio(Pr(u,-.3,0)))]; else if(u<.1) T=[lerp(.2,.74,eo(u/.1)),lerp(1.1,.3,eo(u/.1))]; else T=[lerp(.74,.45,eio(Pr(u,.1,.44))),lerp(.3,.7,eio(Pr(u,.1,.44)))]; } }
  return {T};
}

/* ---------------- runner states ---------------- */
const HITS={0:[],1:[TK+.05],2:[.02,TK+.1]};
function hitImp(k,t){let m=0;for(const h of HITS[k]){const u=t-h; if(u>=-.06&&u<.45) m=Math.max(m,Math.exp(-Math.max(0,u)*8)*Math.sin(Math.min((u+.06)*22,Math.PI)));} return m;}
function state(k,t){
  const x=xAt(k,t), v=vAt(k,t), ph=x/2.3*Math.PI*2, im=hitImp(k,t);
  let P, extra={};
  if(k===0){ // DISCIPLINE: same pace, start to finish
    P=runPose(ph,1,13);
    if(t>FINT){ const wk=walkPose(x/1.25*Math.PI*2,6); P=mixPose(P,wk,eio(Pr(t,FINT+.6,FINT+2.0)));
      const st=Object.assign({},STAND); st.hipY=1+Math.sin(t*4)*.008; st.lean=4+Math.sin(t*4)*1.5; P=mixPose(P,st,eio(Pr(t,FINT+2.0,FINT+2.5)));
      const fist=eio(Pr(t,FINT+2.4,FINT+3.0)); if(fist>0){P=Object.assign({},P); P.arms=[{u:lerp(P.arms[0].u||0,168,fist),e:lerp(P.arms[0].e||0,4,fist)},P.arms[1]];} }
  }
  if(k===1){ // EGO
    P=runPose(ph,1,10);
    // taunt: leans back, near arm thrown back pointing at ANGER
    const tk=eio(Pr(t,TAUNT0-.15,TAUNT0+.3))*(1-eio(Pr(t,TAUNT1-.35,TAUNT1)));
    if(tk>0){ const base=runPose(ph,.8,2); const tp=Object.assign({},base,{tilt:-26,lean:0,arms:[{u:-122+Math.sin(t*9)*6,e:6},base.arms[1]]}); P=mixPose(P,tp,tk); }
    // shoulder check at frame 0: leaning into ANGER's lane
    if(t<.9){ const c=1-eio(Pr(t,.25,.9)); P=Object.assign({},P); P.lean=P.lean+8*c; P.tilt=(P.tilt||0)+10*c; }
    if(t>=TK){ // driven into the track face-first
      const PR=Object.assign({},PRONE);
      P=t<TK+.4?mixPose(P,Object.assign({},FLY,{hipY:.9,lean:60}),eio(Pr(t,TK,TK+.4))):mixPose(FLY,PR,eio(Pr(t,TK+.4,TK+.8)));
      if(t<TK+.4) P.hipY=lerp(1,1.1,Math.sin(Pr(t,TK,TK+.4)*Math.PI));
      if(t>TK+.8){ // struggling under him
        P=Object.assign({},PRONE); const w=t<E_UP?1:0;
        P.arms=[{u:132+Math.sin(t*11)*16*w,e:24+Math.sin(t*13)*10*w},{u:70+Math.sin(t*9+1)*14*w,e:30}];
        P.legs=[{a:-86,b:4+Math.max(0,Math.sin(t*7))*34*w},{a:-92,b:10+Math.max(0,Math.sin(t*7+2))*30*w}];
      }
      if(t>=E_UP){ const kd=Object.assign({},KNEELD); kd.hipY=.5+Math.sin(t*3.4)*.012; kd.lean=30+Math.sin(t*3.4)*3;
        P=mixPose(mixPose(P,PUSH,eio(Pr(t,E_UP,E_UP+.6))),kd,eio(Pr(t,E_UP+.6,E_UP+1.2))); }
    }
  }
  if(k===2){ // ANGER
    const runK=clamp(v/6.2,.5,1.25);
    P=runPose(ph,runK,lerp(14,24,Pr(t,RAGE,RAGE+.6)));
    // knocked off balance at frame 0: flailing arms, recovering
    const fl=1-eio(Pr(t,.5,1.35));
    if(fl>0){ const sp=Object.assign({},P,{tilt:(P.tilt||0)+22*Math.sin(t*9),lean:P.lean-14,arms:[{u:128+Math.sin(t*14)*22,e:20},{u:-64+Math.sin(t*12)*20,e:30}]}); P=mixPose(P,sp,fl); }
    if(t>=RAGE) extra.aura=Pr(t,RAGE,RAGE+.4)*(1-Pr(t,10.1,10.9));
    if(t>=TK){ // dive onto EGO, then astride, punching
      const as=Object.assign({},ASTRIDE); as.arms=[punchArm(t),{T:[.62,.42]}]; as.lean=50+Math.sin(t*14)*2;
      P=t<TK+.45?mixPose(P,FLY,eio(Pr(t,TK,TK+.35))):mixPose(FLY,as,eio(Pr(t,TK+.45,TK+.95)));
      if(t<TK+.45) P.hipY=lerp(1,1.2,Math.sin(Pr(t,TK,TK+.45)*Math.PI));
      // stops, sits up, looks up the track
      if(t>10.05){ const lk=Object.assign({},ASTRIDE,{lean:6+Math.sin(t*4)*1.5,tilt:-16,arms:[{T:[.22,.62]},{T:[.3,.58]}]}); P=mixPose(P,lk,eio(Pr(t,10.05,10.55))); }
      if(t>=A_UP){ const run=runPose(ph,clamp(v/6.2,.35,1.25),24); P=mixPose(P,run,eio(Pr(t,A_UP,A_UP+.55))); P.free=0; }
      if(t>=GAS0){ const bt=Object.assign({},BENT); bt.hipY=.93+Math.sin(t*5.5)*.02; bt.lean=46+Math.sin(t*5.5)*4;
        const wk=walkPose(x/1.1*Math.PI*2,30); P=mixPose(P,mixPose(wk,bt,eio(Pr(t,GAS1-.4,GAS1+.2))),eio(Pr(t,GAS0+.6,GAS1-.4))); }
    }
  }
  if(im>0){P=Object.assign({},P); P.tilt=(P.tilt||0)-im*22; P.lean=P.lean-im*6;}
  return {k,x,z:zOf(k,t),P,face:{},extra,v};}

/* world joint helper */
function jointsW(S){const J=ground(skel(S.P),S.P); const w=(p,dz=0)=>V(S.x+p[0],p[1],S.z+dz); return {J,w};}
