"""Original 48 kHz stems. Levels are linear peak before bus compression."""
from pathlib import Path
import json
import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d,uniform_filter1d

plan=json.load(open('film.json'))
SR=48000
END=SR*plan['frames']//plan['fps']
timing={k:f/plan['fps'] for k,f in plan['events'].items()}
rng=np.random.default_rng(93081)
TAU=np.pi*2

def seconds(n):
    return np.arange(round(n*SR))/SR

def curve(t,*a):
    return np.interp(t,a[0::2],a[1::2])

def band(x,lo,hi):
    coeff=signal.butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos')
    return signal.sosfilt(coeff,x)

def texture(t,lo,hi):
    x=band(rng.standard_normal(len(t)),lo,hi)
    return x/(np.std(x)+1e-8)

def ramp(t,a,b):
    return np.clip(t/a,0,1)*np.clip((t[-1]-t)/b,0,1)

def tone(f):
    return np.sin(TAU/SR*np.cumsum(f))

def track():
    return np.zeros((END,2),'f')

def place(y,start,x,pan=0):
    off=round(SR*start)
    a,b=max(-off,0),min(len(x),END-off)
    if b<=a:return
    for k in (0,1):
        p=pan[a:b] if np.ndim(pan)>0 else pan
        y[off+a:off+b,k]+=x[a:b]*np.sqrt(.5+(k-.5)*p)

def mixlevel(y,level):
    return y/max(np.max(np.abs(y)),.001)*level

def radio():
    out=track()
    sr,lines=wavfile.read('sound/dialogue.wav')
    assert sr==SR
    lines=np.asarray(lines,'f')/32768
    gate=np.zeros(END)
    for i,c in enumerate(plan['cues']):
        start=c['in']/plan['fps']
        a=int(start*SR)
        b=int(c['out']*SR/plan['fps'])
        line=lines[a:b]
        t=np.arange(b-a)/SR
        voiced=band(line,245,3700)
        voiced=np.tanh(5.5*voiced)+.24*np.tanh(9*band(line,1550,3100))
        voiced=band(voiced,247,3760)
        voiced+=.26*np.roll(voiced,649)+.067*np.roll(voiced,1600)
        noisy=texture(t,390,4650)
        pan=.098 if c['voice'] else -.116
        take=voiced*.32+.017*noisy+.009*texture(t,740,1140)
        take*=ramp(t,.006,.026)
        place(out,start,mixlevel(take,.58),pan)
        for offset in (start-.037,start+t[-1]-.02):
            n=seconds(.083)
            burst=(.072*texture(n,180,4100)+.092*texture(n,5400,8700))*np.exp(-57*n)
            place(out,offset,burst,pan)
        gate[max(0,a-900):b]=1
    return out,uniform_filter1d(gate,9661)

def blow(bus,at,amp,pan=0,long=1):
    t=seconds(long*2.35)
    a=t/long
    hammer=texture(t,550,7400)*np.exp(-a*39)*.38
    thud=tone(40+102*np.exp(-a*22))*np.exp(-a*4.4)
    body=texture(t,32,125)*np.exp(-a*2.83)
    stone=texture(t,87,617)*np.exp(-a*4.67)
    x=(hammer+.49*thud+.53*body+.44*stone)*ramp(t,.002,.12)
    place(bus,at,amp*x,pan)
    place(bus,at+.134,x*.23*amp,-pan)

def turbine(y,at,duration,amp,flip=1,near=.34):
    t=seconds(duration)
    d=t-duration*.41
    pos=d/np.sqrt(d*d+near*near)
    pan=flip*pos*.84
    u=1-.37*pos
    rumble=texture(t,41,139)*.34+texture(t,170,730)*.32
    burn=np.tanh(texture(t,31,271)*.59+texture(t,420,1510)*.35)
    whine=tone((695+25*np.sin(14*t))*u)*.059+tone(1314*u)*.034+tone(284*u)*.119
    air=texture(t,870,3455)*(.21-.13*pos)+.043*texture(t,2780,9700)
    motion=(.52*rumble+burn*.46+whine+air)*ramp(t,.22,.39)
    place(y,at-duration*.41,amp*motion*(1+pos*.19)*.85/(1+(d/near)**2)**.58,pan)

def cannons(y,start,count,step,pan):
    for i in range(count):
        d=start+step*i+rng.uniform(-.002,.002)
        t=seconds(.197)
        w=tone(92+278*np.exp(-t*90))
        x=texture(t,689,5307)*np.exp(-t*84)*.43+texture(t,107,603)*np.exp(-t*31)*.34+w*.58*np.exp(-t*42)
        x*=ramp(t,.00049,.023)*(.69+.34*rng.random())
        place(y,d,.43*x,pan)
        place(y,d+.096,.12*x,-pan)
    t=seconds(step*count+.12)
    place(y,start,texture(t,60,123)*.094*ramp(t,.023,.15),pan)

def sound_design():
    y=track()
    t=seconds(60)
    wind=curve(t,0,.021,1,.076,3,.11,5,.071,8,.072,13,.149,15,.04,16.3,.039,17,.14,20,.16,32,.143,34,.018,36.8,.012,37.3,.106,39,.028,41,.14,47,.13,49,.15,51,.02,55,.026,57.3,.059,60,0)
    for s in (-1,1):
        air=.58*texture(t,38,143)+.33*texture(t,160,832)+.11*texture(t,600,4010)
        phase=tone(1098+s*7+8*np.sin(t*2.1)+17*np.sin(t*4))
        place(y,0,(air+phase*.063)*wind*(.61+.11*np.cos(1.82*t)),s*.78)
    # Four slightly detuned propeller beats.
    for s in (-1,1):
        for hz in (72,73.4):
            v=tone(hz+.75*s+.34*np.sin(3*t))
            prop=curve(t,0,0,2,.033,3.2,.083,6,.055,7,0,11,.013,12,.048,13,.027,14,0,50,0,51,.025,57,.023,60,0)
            place(y,0,(v+.29*v**3+.17*v*texture(t,78,283))*prop,.46*s)
    for stamp,amp,p in ((.18,.22,-.57),(1.1,.114,.27),(4.8,.126,.6),(6.1,.085,-.7),(12.0,.21,-.5),(19,.19,.3),(22.1,.16,-.31),(26.9,.11,.65),(31.22,.23,-.43),(37.87,.22,.49),(46.25,.28,.43),(47.04,.25,-.45),(48.79,.87,.19),(49.83,.28,.76)):
        blow(y,stamp,amp,p,1.52 if stamp>48 else 1)
    for stamp,duration,gain,side,width in [(2.46,3.75,.34,1,.47),(8.4,4.9,.32,-1,.71),(13.96,3.74,.58,-1,.211),(16.91,3.61,.48,1,.65),(20,3.61,.342,-1,.46),(21.6,3.7,.26,1,.56),(23.92,2.3,.53,1,.151),(24.29,2.5,.56,1,.177),(26.84,4.8,.282,-1,.81),(29.17,2.32,.286,1,.33),(32.91,3.54,.37,1,.449),(37.78,2.7,.61,-1,.112),(41.7,4,.286,1,.62),(44.42,2.8,.26,-1,.47),(50.35,3.75,.36,-1,.29),(55.1,3.91,.091,-1,.73),(57.66,3.12,.24,1,.51)]:
        turbine(y,stamp,duration,gain,side,width)
    for k,n,d,p in [('first',19,.069,.36),('crossfire',16,.073,-.27),('last',18,.061,.21)]:
        cannons(y,timing[k],n,d,p)
    for k in [timing['strike'],timing['hit'],timing['breakup'],timing['eject']]:
        blow(y,k,.396,-.18,.56)
        for i in range(9):
            a=seconds(.35)
            pitch=rng.uniform(1200,4300)
            scratch=.51*tone(pitch*(1-.072*a))+texture(a,pitch*.62,1.34*pitch)
            place(y,k+i*.049,scratch*.072*ramp(a,.001,.14)*np.exp(-a*32),rng.uniform(-.94,.94))
    for at in (8.45,8.68,8.82,9.07,34.69,35.33,38.69,38.94,39.19,39.44,40.38):
        a=seconds(.142)
        place(y,at,(np.sin(TAU*931*a)+.38*np.sin(TAU*1862*a))*.047*ramp(a,.006,.024),.27)
    for at in (15.44,34.33,35.56,39.2,51.46):
        a=seconds(.86)
        x=(texture(a,330,510)+.28*texture(a,2431,3704))*np.sin(a/.86*np.pi)**1.42
        place(y,at,x*(.036 if at<40 else .023),-.18)
    return y

def strings(y,at,duration,freq,amp,pan):
    t=seconds(duration)
    v=0
    for cents in (-.0041,.0027,.0061):
        phi=TAU*np.cumsum(freq*(1+cents+.003*np.sin(t*31+freq)))/SR
        v+=sum((np.sin(phi*j+.1*j)/(j**1.44)) for j in range(1,7))/3
    place(y,at,amp*(v+.047*texture(t,371,2705))*ramp(t,min(.71,duration*.37),min(duration*.41,1.43)),pan)

def grand(y,at,freq,amp):
    t=seconds(4.)
    x=sum(np.sin(TAU*freq*j*t*(1+.000144*j*j))*np.exp(-(1.22+j*.44)*t)/(j**1.33) for j in range(1,8))
    x+=.129*texture(t,400,3700)*np.exp(-70*t)
    place(y,at,amp*ramp(t,.004,.17)*x,-.21)
    place(y,at+.195,amp*.28*ramp(t,.01,.29)*x,.64)

def music():
    y=track()
    # D minor, borrowed flat second before the intercept, major sixth over the final pedal.
    chords=[(0,6.2,(36.71,55,110,146.83)),(5.2,4.3,(38.89,58.27,116.54,155.56)),(8.5,5.5,(36.71,73.42,87.31,130.81)),(13,4.4,(29.14,58.27,116.54,174.61)),(16.5,4.3,(32.7,65.41,98,146.83)),(20,4.4,(36.71,73.42,110,174.61)),(24,4.7,(29.14,58.27,116.54,155.56)),(28,4.4,(32.7,65.41,98,146.83)),(32,2.25,(36.71,73.42,110)),(37.56,4,(38.89,77.78,116.54)),(40.4,4.6,(36.71,73.42,110,174.61)),(44.48,4.39,(27.5,55,110,164.81,207.65)),(48.73,3.02,(36.71,73.42,146.83)),(53.95,6.4,(36.71,55,73.42,110,146.83,246.94))]
    for stamp,length,notes in chords:
        for i,note in enumerate(notes):
            strings(y,stamp,length,note,(.136 if not i else .087)*(.79 if stamp<9 or stamp>52 else 1),(.14 if i==0 else (-1)**i*.55))
    for left,right in ((5.5,33.91),(37.89,48.74)):
        for i,at in enumerate(np.arange(left,right,.25)):
            if at<12.7 and i%4!=0:continue
            if i%8 in (0,3,6):
                t=seconds(.84)
                impact=tone(45+86*np.exp(-t*23))*.88*np.exp(-t*5)+texture(t,160,820)*np.exp(-t*31)*.42
                place(y,at,impact*ramp(t,.002,.123)*(.33 if i%8==0 else .167))
            if at>13:
                note=[146.83,110,146.83,174.61,146.83,130.81,110,130.81][i%8]
                strings(y,at,.254,note*(2 if at>20 else 1),.168,(-1)**i*.57)
    for at in (13.13,20.01,28.05,41.06,44.61):
        for i,h in enumerate((146.83,174.61,220,196)):
            strings(y,at+i*.87,1.5,h,.166,(-1)**i*.27)
    for at in (19.96,28.92,41.22,47.18):
        strings(y,at,1.91,293.66,.104,-.23)
        strings(y,at+.57,1.87,349.23,.087,.31)
    for at,h,a in [(51.24,293.66,.119),(52.88,440,.084),(54.38,349.23,.127),(55.72,329.63,.09),(56.81,293.66,.127),(57.44,146.83,.164),(57.52,220,.119),(57.64,369.99,.114),(57.72,587.33,.077)]:
        grand(y,at,h,a)
    for i in range(2):
        t=seconds(2.34)
        ir=texture(t,160,5190)*np.exp(-2.82*t)
        ir/=np.linalg.norm(ir)
        y[:,i]+=signal.oaconvolve(y[:,1-i],ir)[:END]*.297
    return y

def write(name,y):
    wavfile.write('sound/'+name+'.wav',SR,np.int16(np.clip(y,-.999,.999)*32767))

def master():
    voice,gate=radio()
    score=music()
    design=sound_design()
    t=seconds(60)
    fade=ramp(t,.17,1.61)
    score*=((1-.59*gate)*fade)[:,None]
    design*=((1-.63*gate)*fade)[:,None]
    mix=voice+.76*design+1.035*score
    peak=maximum_filter1d(np.max(abs(mix),axis=1),size=4320)
    level=uniform_filter1d(np.maximum(1,peak*1.61),2211)
    rendered=.804*np.tanh(mix/level[:,None]*2.23)
    write('radio',voice)
    write('score',score)
    write('effects',design)
    write('mix',rendered)
    print('peak',float(abs(rendered).max()),'rms',float(np.std(rendered)))

if __name__=='__main__':master()
