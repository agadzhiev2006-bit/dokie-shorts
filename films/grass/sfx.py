import os; os.environ['SFX_DUR']='27.8'
from sfx_lib import *

def note(f,dur=1.6,g=1.0):
    n=int(dur*SR); t=np.arange(n)/SR
    s=sum(a*np.sin(2*np.pi*f*h*t)*np.exp(-t*(2.2+h*1.3)) for h,a in [(1,1),(2,.45),(3,.18),(4,.08)])
    s*=np.minimum(1,t/0.006)*np.minimum(1,(dur-t)/0.15)
    return s*g
def lp(x,a=.12):
    y=np.zeros_like(x); v=0.0
    for i in range(len(x)): v+=a*(x[i]-v); y[i]=v
    return y
def kick():
    n=int(.35*SR); t=np.arange(n)/SR; fr=55+90*np.exp(-t*30)
    return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*9)
def hat():
    n=int(.06*SR); return rng.standard_normal(n)*np.exp(-np.arange(n)/SR*90)*.3
hz=lambda m:440*2**((m-69)/12)

# ---- music: lofi keys 84 bpm, cuts at the twist (19.35)
B=60/84
CH=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]]   # Fmaj7 Em7 Dm7 Cmaj7
MEL=[72,69,67,64, 71,67,64,62, 69,65,64,60, 67,64,62,59]
t=0.0; i=0
while t<19.3:
    ch=CH[(i//4)%4]
    if i%4==0:
        for k,m in enumerate(ch): add(note(hz(m),B*4,.12),t+k*.012,(k-1.5)*.2,1)
        add(note(hz(ch[0]-12),B*4,.22),t,0,1)
    add(note(hz(MEL[i%16]),B*1.4,.07),t+B*.5,.3,1)
    if t>4.9:
        add(kick(),t,0,.35 if i%2==0 else .2)
        add(hat(),t+B*.5,.4,.5)
    t+=B; i+=1
# tail chord ringing out under the twist bubble
for k,m in enumerate([50,53,57,60]): add(note(hz(m),4.5,.10),19.35+k*.02,0,1)
# ending: sparse piano over black text
for tt,m in [(21.7,60),(22.3,64),(22.9,67),(24.1,62),(24.7,65),(25.3,69),(26.0,67)]: add(note(hz(m),2.4,.16),tt,0,1)
add(note(hz(48),5,.25),21.7,0,1); add(note(hz(50),4,.2),24.1,0,1)

# ---- city ambience
amb=lp(rng.standard_normal(N),.02)*.6
fade=np.ones(N); i0=int(20.8*SR); i1=int(21.6*SR); fade[i0:i1]=np.linspace(1,0,i1-i0); fade[i1:]=0
L+=amb*fade*.25; R+=amb*fade*.25
def chirp(t0):
    for k in range(3): add(glide(3200,4200,.07),t0+k*.11,.6,.06)
for tt in [0.6,6.2,13.6,15.4,18.0]: chirp(tt)

# ---- sfx
step=lambda g=.35: thud(.18)*g
for tt in np.arange(0.2,2.2,0.72): add(step(.25),tt,-.2,1)            # tired steps
add(ding(2400,.5),1.15,.5,.18); add(ding(2400,.5),1.3,.5,.14)           # bike bell
add(whoosh(.7,400,3000,.45),1.25,0,.6)
add(pop(700,.15),3.3,.2,.35); add(pop(900,.1),3.45,.2,.25)              # bubble
add(riser(.6),4.3,0,.4); add(whoosh(.5,600,5000,.6),4.6,0,.5)           # zoom through bubble
for tt in np.arange(5.0,6.9,.18): add(tick(3000,.02),tt,.2,.06)         # freewheel
add(glide(2600,1900,.35),6.75,0,.08)                                     # brake squeak
eng=int(1.4*SR); te=np.arange(eng)/SR; e=np.sign(np.sin(2*np.pi*(48+30*np.exp(-te*2))*te))*np.minimum(1,te*4)*np.exp(-te*1.2)
add(lp(e,.08),7.55,-.3,.5); add(whoosh(1.0,200,1400,.5),7.6,-.3,.5)    # lambo arrives
add(ding(1760,1.0),8.8,.3,.25)                                           # glint
add(pop(700,.15),9.1,.2,.35)
add(whoosh(.45,300,5000,.7),9.85,0,.8)                                   # whip pan
def buzz(d=.25):
    n=int(d*SR); tt=np.arange(n)/SR; return np.sign(np.sin(2*np.pi*170*tt))*.4*(np.sin(2*np.pi*12*tt)>0)
for tt in [10.5,11.0]: add(buzz(),tt,.2,.35)
for tt in [10.55,11.05,11.25]: add(pop(1200,.1),tt,.3,.3)
hn=int(.5*SR); th=np.arange(hn)/SR; honk=(np.sign(np.sin(2*np.pi*410*th))+np.sign(np.sin(2*np.pi*520*th)))*.3*np.minimum(1,(.5-th)*20)
add(honk,11.45,-.6,.5); add(honk[:int(.25*SR)],11.75,-.6,.4)
add(whoosh(.7,2000,300,.4),12.75,0,.35)                                  # rack focus
add(pop(600,.15),14.3,-.2,.35)
add(ding(3200,.3),15.7,.4,.06)
add(lp(e,.08),15.95,.3,.45); add(whoosh(1.2,1400,200,.3),16.0,.4,.6)    # lambo leaves
add(tick(2200,.04),17.4,0,.3)                                            # mug on table
for tt in np.arange(17.0,20.6,.42): add(step(.22),tt,.1,1)              # walker passes
add(bp_noise(int(.7*SR),200,500,2)*.25,18.6,0,1)                         # wheels roll
add(pop(500,.18),19.4,0,.4)
add(thud(1.2)*.5,21.65,0,1)                                              # text hit
save('sfx.wav')
