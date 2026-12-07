import json, numpy as np, wave, sys
from scipy.signal import butter, sosfilt
OUT=sys.argv[2]; J=json.load(open(sys.argv[1])); EV=J['ev']; K=J['key']
SR=48000; DUR=K['DUR']; N=int(SR*DUR)
L=np.zeros(N); R=np.zeros(N); rng=np.random.default_rng(11)
T=lambda n: np.arange(n)/SR
def add(sig,t,pan=0.0,g=1.0):
    i=int(t*SR)
    if i<0: sig=sig[-i:]; i=0
    n=min(len(sig),N-i)
    if n<=0: return
    l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
    L[i:i+n]+=sig[:n]*g*l*1.41; R[i:i+n]+=sig[:n]*g*r*1.41
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'bandpass',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'lowpass',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'highpass',fs=SR,output='sos'),x)
def noise(d): return rng.standard_normal(int(d*SR))
def norm(x): return x/(np.abs(x).max()+1e-9)
def thud(d=.4,f0=120,f1=45,dec=10):
    t=T(int(d*SR)); fr=(f0-f1)*np.exp(-t*12)+f1
    return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*dec)+norm(lp(noise(d),2500))*np.exp(-t*60)*.6
def swish(d=.4):
    n=int(d*SR); t=np.linspace(0,1,n); return norm(bp(noise(d),700,5000))*np.sin(np.pi*t)**2
def crackles(d,rate,g=.5):
    s=np.zeros(int(d*SR)); n=int(d*rate)
    for _ in range(n):
        i=rng.integers(0,len(s)-800); m=int(rng.uniform(.002,.012)*SR); x=norm(bp(noise(m/SR+.001),1500,9000))[:m]*np.exp(-np.arange(m)/m*5)
        s[i:i+m]+=x*rng.uniform(.2,1)
    return s*g
def roar(d,lo=60,hi=700):
    t=T(int(d*SR)); x=norm(bp(noise(d),lo,hi,2))*(.75+.25*np.sin(t*2.1)*np.sin(t*.7+1)); return x
def flare(d=1.0):
    t=T(int(d*SR)); e=np.minimum(1,t/.08)*np.exp(-np.maximum(0,t-.1)*3.2)
    return (norm(bp(noise(d),120,2500))*e*1.1+crackles(d,60,.5)*e)
def crash():
    d=1.4; t=T(int(d*SR)); w=np.zeros(len(t))
    for q in range(10):
        i=int(rng.uniform(0,.35)*SR); m=int(.1*SR); seg=norm(bp(noise(.1),300,3500))*np.exp(-np.arange(m)/SR*35); w[i:i+m]+=seg[:len(w)-i]*rng.uniform(.3,1)
    return np.tanh((thud(d,110,38,5)*1.3+w*.8+norm(lp(noise(d),900))*np.exp(-t*4)*.5)*1.5)
def creak():
    d=.7; t=T(int(d*SR)); f=180+60*np.sin(t*9)+40*t
    return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.25*bp(np.ones(len(t)),100,2000)*0+lp(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)),1400)*np.sin(np.pi*t/d)*.5
def collapse():
    d=1.6; t=T(int(d*SR)); w=np.zeros(len(t))
    for q in range(26):
        i=int(rng.uniform(0,.7)*SR); m=int(.07*SR); seg=norm(bp(noise(.07),250,3000))*np.exp(-np.arange(m)/SR*45); w[i:i+m]+=seg[:len(w)-i]*rng.uniform(.2,1)
    return np.tanh((thud(d,90,35,4)+w*.9+norm(lp(noise(d),500))*np.exp(-t*2.5)*.6)*1.4)
def kick():
    d=.6; t=T(int(d*SR)); wood=norm(bp(noise(d),200,1800))*np.exp(-t*28)
    return np.tanh((thud(d,150,55,12)*1.3+wood*.7)*1.6)
def doorburst():
    d=2.2; t=T(int(d*SR)); w=np.zeros(len(t))
    for q in range(30):
        i=int(rng.uniform(0,.5)*SR); m=int(.06*SR); seg=norm(bp(noise(.06),600,6000))*np.exp(-np.arange(m)/SR*50); w[i:i+m]+=seg[:len(w)-i]*rng.uniform(.2,1)
    boom=np.sin(2*np.pi*np.cumsum(60*np.exp(-t*2)+28)/SR)*np.exp(-t*1.5)
    return np.tanh((boom*1.3+w*.8+norm(lp(noise(d),1200))*np.exp(-t*5)*.7)*1.8)
def flashover():
    d=1.6; t=T(int(d*SR)); e=np.minimum(1,t/.12)*np.exp(-np.maximum(0,t-.2)*2.2)
    return norm(bp(noise(d),60,1800))*e*1.3+crackles(d,120,.6)*e
def slide():
    d=.75; t=T(int(d*SR)); return norm(bp(noise(d),400,3500))*np.sin(np.pi*t/d)**.6*.7
def land():
    d=.4; t=T(int(d*SR)); return thud(d,140,60,16)*.9+norm(bp(noise(d),300,2500))*np.exp(-t*30)*.4
def step(): return thud(.12,150,70,40)
def breath():
    d=.9; t=T(int(d*SR)); return norm(bp(noise(d),400,2200))*np.sin(np.pi*np.minimum(1,t/.85))**2*.35
def flinch(): return swish(.3)
M={'creak':creak,'crash':crash,'flare':flare,'thud':lambda:thud(.5,100,40,8),'collapse':collapse,'whoosh':lambda:swish(.45),'slide':slide,'land':land,
   'kick':kick,'flashover':flashover,'doorburst':doorburst,'breath':breath,'step':step,'flinch':flinch}
# ---- fire bed (whole video), loud while inside, opens up outside ----
OUTT=K['OUT']
bed=roar(DUR)*.55+crackles(DUR,90,.55)+norm(lp(noise(DUR),120))*.35
tt=T(N); env=np.minimum(1,tt/.05)*(1-.45*np.clip((tt-OUTT)/1.0,0,1))*np.clip((DUR-tt)/.5,0,1)
L+=bed*env*.32; R+=bed*env*.32
# ---- tense pulse (music) until the door breaks, then a wide pad ----
def drum(t,g,f0=80): add(thud(.5,f0*1.8,f0*.6,9),t,0,g)
def hat(t,g): add(norm(hp(noise(.05),6000))*np.exp(-T(int(.05*SR))*70),t,.2,g)
def pad(t0,t1,freqs,g,cut=900):
    d=t1-t0; t=T(int(d*SR)); s=np.zeros(len(t))
    for f in freqs:
        for det in (-.3,0,.3): s+=(2*((f+det)*t%1)-1)
    s=lp(s,cut,4); e=np.minimum(1,t/.8)*np.minimum(1,(d-t)/.6); add(norm(s)*e,t0,0,g)
K3=K['K3']; b=60/112; t=.0; i=0
while t<K3-.2:
    drum(t,.5 if t<6 else .6,78)
    if i%2: hat(t+b*.5,.07)
    if t>5.5: drum(t+b*.5,.25,110)
    t+=b; i+=1
pad(0,K3,[46.2,69.3],.14,600)
pad(OUTT-.3,DUR,[46.2,69.3,92.5,116.5,138.6],.2,1400)
for t,k,pan,g in EV:
    if k in M and g>0: add(M[k](),t,pan,g)
mix=np.stack([L,R],1); mix=np.tanh(mix/(np.abs(mix).max()+1e-9)*1.4)*.9
w=wave.open(OUT,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix*32767).astype(np.int16).tobytes()); w.close(); print('ok')
