import json, numpy as np, wave
from scipy.signal import butter, sosfilt
SR=48000; DUR=20.0; N=int(SR*DUR)
L=np.zeros(N); R=np.zeros(N); rng=np.random.default_rng(7)
EV=json.load(open('sfx.json'))
T=lambda n: np.arange(n)/SR
def add(sig,t,pan=0.0,g=1.0):
    i=int(t*SR);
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

def swish(d=.28):
    n=int(d*SR); t=np.linspace(0,1,n); x=bp(noise(d),900,5000)
    return norm(x)*np.sin(np.pi*t)**2
def thud(d=.4,f0=120,f1=45,dec=10):
    t=T(int(d*SR)); fr=(f0-f1)*np.exp(-t*12)+f1
    return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*dec)+norm(lp(noise(d),2500))*np.exp(-t*60)*.6
def hit():
    t=T(int(.35*SR)); crack=norm(bp(noise(.35),1500,6000))*np.exp(-t*70)
    return thud(.35,160,60,14)*.9+crack*.7
def land():
    s=thud(.25,200,90,22)*.6; t=T(len(s))
    rattle=norm(bp(noise(.25),2000,7000))*np.exp(-t*30)*.35
    return s+rattle
def rumble(d=1.1):
    t=T(int(d*SR)); x=norm(lp(noise(d),180,4))*(.5+.5*np.sin(t*40))
    return x*np.minimum(1,t*4)*np.exp(-np.maximum(0,t-d+.3)*8)
def crush():
    d=1.6; t=T(int(d*SR)); b=np.sin(2*np.pi*np.cumsum(70*np.exp(-t*3)+28)/SR)*np.exp(-t*3.2)
    n=norm(lp(noise(d),1800))*np.exp(-t*9); cr=norm(bp(noise(d),800,6000))*np.exp(-t*20)
    return np.tanh((b*1.4+n*.8+cr*.6)*1.8)
def shatter():
    d=.9; t=T(int(d*SR)); s=np.zeros(len(t))
    for k in range(14):
        i=int(rng.uniform(0,.5)*SR); m=int(.08*SR); seg=norm(bp(noise(.08),1500,8000))*np.exp(-np.arange(m)/SR*50)
        s[i:i+m]+=seg[:len(s)-i]*rng.uniform(.3,1)
    return s*.7
def heart():
    s=np.zeros(int(.7*SR))
    for o,g in ((0,1),(.2,.7)):
        b=thud(.3,75,40,16)*g; i=int(o*SR); s[i:i+len(b)]+=b
    return lp(s,400)*1.6
def boom(d=2.5):
    t=T(int(d*SR)); b=np.sin(2*np.pi*np.cumsum(60*np.exp(-t*2)+30)/SR)*np.exp(-t*1.6)
    return np.tanh((b+norm(lp(noise(d),900))*np.exp(-t*5)*.6)*2)
def stab():
    d=.9; t=T(int(d*SR)); s=sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)*a for f,k,a in ((2310,6,.5),(3470,8,.35),(5120,10,.25),(1180,5,.3)))
    return s+norm(bp(noise(d),3000,9000))*np.exp(-t*80)*.8+thud(d,140,60,18)*.5
def squish():
    d=.3; t=T(int(d*SR)); x=norm(bp(noise(d),300,1500))*np.exp(-t*14)*(1+np.sin(t*90))
    return x*.8
def gasp():
    d=1.0; t=T(int(d*SR)); x=norm(bp(noise(d),500,2500))
    return x*np.sin(np.pi*np.minimum(1,t/.8))**2*.6
def riser(d=1.6):
    t=T(int(d*SR)); fr=120*np.exp(np.log(900/120)*t/d)
    return (np.sin(2*np.pi*np.cumsum(fr)/SR)*.5+norm(bp(noise(d),500,6000))*.5)*(t/d)**2.2
def laughs(t0,t1,g):
    # crowd "HA HA" bursts: formant-filtered noise pulses
    t=t0
    while t<t1:
        n=int(.11*SR); env=np.sin(np.linspace(0,np.pi,n))**1.5
        f=rng.uniform(550,900); x=norm(bp(noise(.11),f*.8,f*1.5))*env
        add(x,t,rng.uniform(-.6,.6),g*rng.uniform(.4,1)); t+=rng.uniform(.08,.17)
def crowd_bed(t0,t1,g):
    d=t1-t0; tt=T(int(d*SR)); x=norm(bp(noise(d),250,1800))*(.6+.4*np.sin(tt*2.3)*np.sin(tt*5.1))
    e=np.minimum(1,tt/.5)*np.minimum(1,(d-tt)/.5); add(x*e,t0,0,g)

# ---- synth helpers ----
def pad(t0,t1,freqs,g,cut=900):
    d=t1-t0; t=T(int(d*SR)); s=np.zeros(len(t))
    for f in freqs:
        for det in (-.25,0,.25):
            ph=2*np.pi*(f+det)*t; s+=(2*((ph/(2*np.pi))%1)-1)
    s=lp(s,cut,4); e=np.minimum(1,t/1.0)*np.minimum(1,(d-t)/.6)
    add(norm(s)*e,t0,0,g)
def drum(t,g,f0=90):
    add(thud(.5,f0*1.8,f0*.6,9),t,0,g)
def hat(t,g):
    x=norm(hp(noise(.06),6000))*np.exp(-T(int(.06*SR))*70); add(x,t,.2,g)

def clang():
    d=1.2; t=T(int(d*SR))
    ring=sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)*a for f,k,a in ((1870,7,.5),(2930,9,.35),(4410,12,.22),(1240,6,.3),(6020,16,.12)))
    click=norm(bp(noise(d),2500,9000))*np.exp(-t*90)
    return ring*.7+click*.8+thud(d,170,70,16)*.7
def crack():
    d=.5; t=T(int(d*SR)); s=np.zeros(len(t))
    for k in range(9):
        i=int(rng.uniform(0,.3)*SR); m=int(.03*SR); seg=norm(bp(noise(.03),600,4000))*np.exp(-np.arange(m)/SR*120)
        s[i:i+m]+=seg[:len(s)-i]*rng.uniform(.4,1)
    return s
def tick(): t=T(int(.08*SR)); return norm(bp(noise(.08),2500,8000))*np.exp(-t*70)
def tink():
    d=1.4; t=T(int(d*SR)); f0=rng.uniform(2600,4200)
    return sum(np.sin(2*np.pi*f0*m*t)*np.exp(-t*k)*a for m,k,a in ((1,4,.6),(2.76,6,.3),(5.4,9,.15)))
def chime():
    d=4.5; t=T(int(d*SR)); s=np.zeros(len(t))
    for j,f in enumerate((1318.5,1567.98,1975.5,2637,3136,3951)):
        o=int(j*.09*SR); tt=t[:len(t)-o]; s[o:]+=np.sin(2*np.pi*f*tt)*np.exp(-tt*1.4)*(.5-.05*j)
    return s+norm(hp(noise(d),7000))*np.exp(-t*2.5)*.15
def breath():
    d=1.1; t=T(int(d*SR)); x=norm(bp(noise(d),400,1800)); return x*np.sin(np.pi*np.minimum(1,t/1.0))**2*.5
# ---------- music ----------
pad(0,6.0,[55,82.4,110],.17,700)                       # tense start
pad(6.0,13.0,[55,65.4,82.4],.2,1000)                   # grind
for i,h in enumerate([6.2,6.85,7.5,8.15,8.8,9.45,10.1,10.75,11.4,12.05,12.7]):
    drum(h,.55,80); hat(h+.325,.1)
    if i%2: drum(h+.325,.3,120)
bt=T(int(6.9*SR)); bass=np.tanh(np.sin(2*np.pi*55*bt)*3)*.5*np.minimum(1,bt*2)*np.minimum(1,(6.9-bt)/.3); add(lp(bass,400),6.1,0,.28)
pad(13.0,14.6,[41.2,61.7],.13,300)                     # breath before the last hit
pad(14.65,DUR-.1,[55,82.4,110,164.8],.24,1600)         # release
pad(14.65,DUR-.1,[220,277.2,329.6],.06,2400)
M={'clang':clang,'crack':crack,'tick':tick,'tink':tink,'chime':chime,'breath':breath,'swish':lambda:swish(.3),
   'boom':boom,'shatter':shatter,'land':land,'heart':heart,'riser':lambda:riser(1.6),'thud':lambda:thud(.6,110,40,6)}
for t,k,pan,g in EV:
    if k in M: add(M[k](),t,pan,g)
add(crush(),14.6,0,.7)
mix=np.stack([L,R],1); mix=np.tanh(mix/(np.abs(mix).max()+1e-9)*1.3)*.9
w=wave.open('sfx.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix*32767).astype(np.int16).tobytes()); w.close(); print('ok')
