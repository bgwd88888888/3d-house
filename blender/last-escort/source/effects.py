"""Build depth-sorted world-space smoke, condensation, fire, sparks and tracers."""
from pathlib import Path
from random import Random
from math import sin,cos,pi,exp,sqrt
import sys,json,struct
import numpy as np

FIRE=(4.45,1.28,.164)
HOT=(8.5,4.9,1.6)
FLASH=(20,10.9,3.15)
SMOKE=(.072,.076,.08)

def sat(x):
    return min(1,max(0,x))

def between(p,q,t):
    return tuple(a+(b-a)*t for a,b in zip(p,q))

def translated(p,x=0,y=0,z=0):
    return p[0]+x,p[1]+y,p[2]+z

def matrices(path):
    with path.open('rb') as f:
        n,count=struct.unpack('II',f.read(8))
        for _ in range(n):
            f.seek(28*struct.unpack('I',f.read(4))[0],1)
        return np.fromfile(f,'f').reshape(count,20+n*16)[:,4:20].reshape(count,4,4).transpose(0,2,1)

class Optics:
    def __init__(self,camera):
        self.sprites=[]
        self.eye=camera[:3,3].tolist()
        self.back=camera[:3,2].tolist()
    def puff(self,p,r,color,alpha,kind=0,seed=0,drift=0,ratio=1):
        if alpha>.001 and r>.001:
            self.sprites.append((*p,r,ratio,seed,drift,kind,*color,alpha))
    def ray(self,p,q,r,color,a,kind=2):
        if a>.001:self.sprites.append((*p,r,*q,kind,*color,a))
    def bake(self,file):
        p=np.asarray(self.sprites,'f').reshape(-1,12)
        d=np.sum((p[:,:3]-self.eye)*self.back,axis=1)
        assert np.isfinite(d).all() and np.isfinite(p).all()
        mask=(d<p[:,3]*1.35)|(p[:,7]==2)|(p[:,7]==4)
        order=np.argsort(d[mask],kind='stable')
        file.write(struct.pack('I',order.size))
        p[mask][order].tofile(file)

def jet_exhaust(o,at,role,frame):
    blue=role==1
    intensity=.76+.2*cos(3.5*frame)
    for s in (-1,1):
        x=s*(1.39 if blue else 1.13)
        z=-.31 if blue else -.16
        y=-9.15 if blue else -8.98
        p=at(x,y,z)
        boost=1 if blue or frame>=399 else .55
        o.puff(p,1.81,(2.,.4,.078),(.067 if frame>1224 else .28)*intensity,1)
        if frame<1224:
            for j in range(5):
                p=at(x,y-.43-j*.69*boost,z)
                o.puff(p,.92-.09*j,(.44,.46,.91),(.43-.07*j)*intensity,1)
            o.ray(at(x,y+.41,z),at(x,y-6.3*boost,z),.82,(.31,.34,.59),.27*intensity)
        if frame<1224 and (401<frame<823 or 884<frame<1108):
            span=7.15 if blue else 6.42
            hi=.22+.18*sin(frame*.081)
            for j in range(6):
                a=j/6
                p=at(s*(span+.28*a),-4-a*17,.27-a*.56)
                q=at(s*(span+.28*a+.047),-4-(a+1/6)*17,.27-(a+1/6)*.56)
                o.ray(p,q,.16+.4*a,(.74,.794,.9),hi*(1.-a),4)
            for j in range(7):
                p=at(s*(2.58+j*.387),-.83-.57*j,.52)
                o.puff(p,1.62,(.87,.87,.89),hi*.59,0,.7*j,.004*frame,.46)

def smoke_trail(o,p,f,age,role):
    r=Random(role+55)
    for j in reversed(range(63)):
        y=(j+((f*.53)%1))**1.49*.46
        x,z=r.uniform(-1,1),r.uniform(-1,1)
        scale=.56+sqrt(y)*.48
        if age*7<y:continue
        drift=y*.043
        loc=translated(p,x*scale*.58+drift,-y,z*scale*.46+drift)
        alpha=(1-j/65)*(.18 if role==0 else .081 if 312<=f<362 else .45 if role==2 and f>396 else .76)
        if role==1 and j<11:
            o.puff(loc,scale*1.55,(2.14,1.36,.62),alpha,3,j*.23,f*.006)
        else:o.puff(loc,scale*1.68,SMOKE,alpha,0,j*.14,f*.001)
    o.puff(p,3.4,FIRE,.64 if role==1 else .074,1)

def flak(o,p,k,radius,seed,stars):
    r=Random(seed)
    for j in range(stars):
        angle=r.random()*pi*2
        speed=r.uniform(.25,1.2)*radius
        dx,dy,dz=cos(angle)*speed,r.uniform(-.57,.57)*speed,sin(angle)*speed
        def trajectory(a):return translated(p,dx*a,dy*a,dz*a-.35*a*a*radius)
        a=k*r.uniform(.54,1.51)
        o.ray(trajectory(a),trajectory(max(0.,a-.104)),radius*.0048,HOT,sat(1.25-a)*1.6)
        if j%6==0:o.puff(trajectory(a),radius*.049,FIRE,sat(1-a),1)
    o.puff(p,radius*.64,FLASH,exp(-k*7)*.83,1)

def detonation(o,p,f):
    k=max(.01,f/31)
    r=Random(632)
    flak(o,p,k,47,71,116)
    for j in range(49):
        x=r.uniform(-1,1)
        y=r.uniform(-.8,.8)
        z=r.uniform(-.81,1)
        s=r.uniform(.48,1.16)
        radius=(.57+16*sqrt(k))*s
        center=translated(p,x*21*k,y*19*k,z*16*k+9*k*k)
        kind=3 if k+.34*z<r.uniform(.75,1.5) else 0
        o.puff(center,radius,(2.,1.52,.875) if kind==3 else SMOKE,.92,kind,j*.243,f*.0018)
    o.puff(p,(8+56*k),FIRE,.48*sat(1.38-k),1)

def columns(o,sites,f):
    for i,(x,y) in enumerate(sites):
        distance=sqrt((o.eye[1]-y)**2+(o.eye[0]-x)**2)
        if distance>2600:continue
        density=.18+.82*sat((distance-110)/170)
        if 716<=f<768 or 312<=f<362: density*=.45
        z=18.2 if i<11 else 9
        size=.84+.31*cos(i*2.61)
        for j in range(20):
            t=(j+f*.012+3*i)%20
            radius=(15+t*2.6)*size
            p=(x+sin(t*2.3+i)*radius*.241-t**1.43*(1.24+.69*cos(i)),y+cos(i+t)*radius*.414,z+10.6*t*size)
            c=.019+.0046*t+.037*(i%3)
            o.puff(p,radius,(c,c*1.01,c*1.05),.831*density*sat((20-t)/6),0,t*.107+i,f*.00062,1.21)
        for j in range(7):
            p=(x+cos(i+j*1.6)*14,y+sin(i+j)*13,z+5+5*sin(f*.073+i+j))
            o.puff(p,11.6+3*sin(f*.151+i+j),(.96,.81,.56),.98,3,j*.721+i,f*.004,1.42)
        o.puff((x,y,z+5),56,FIRE,.417+.106*sin(f*.3+i),1)
        for j in range(3):
            k=((f+7*i+j*2)%83)/20
            angle=i*2.98
            if k<1:
                p=(x+66,y+22,z)
                q=(p[0]+sin(angle)*166,p[1]+cos(angle)*180,331)
                o.ray(between(p,q,k),between(p,q,k+.056),.72,HOT,.787)

def banks(o,f):
    r=Random(720)
    for i in range(192):
        x=r.uniform(-2500,2500)
        y=r.uniform(-1300,7000)
        z=r.uniform(779,927)
        scale=r.uniform(164,546)
        c=r.uniform(.25,.51)
        if i%4==0 and f<984: z+=51
        o.puff((x,y,z),scale,(c*1.16,c*1.13,c*1.08),.823,0,i*.292,f*.0002,r.uniform(.29,.63))

def effects(f,poses,cam,events,sites):
    o=Optics(cam)
    def actor(m):
        a,b,c=m[:3,:].tolist()
        def point(x=0,y=0,z=0):
            return tuple(v[0]*x+v[1]*y+v[2]*z+v[3] for v in (a,b,c))
        return point
    falcon,enemy,raven=P=[actor(m) for m in poses]
    if f<927: columns(o,sites,f)
    if f>=768:banks(o,f)
    if f<823 or 885<=f<927 or f>=984:
        for j in range(2):
            if poses[j,2,3]>0 and not(j==1 and f>1177) and not(362<=f<394 or 1350<=f<1373):
                jet_exhaust(o,P[j],j,f)
    if poses[2,2,3]>0 and f>=events['strike']:
        p=raven(-4.75,.8,1.7)
        smoke_trail(o,p,f,f-events['strike'],2)
        if f<303:flak(o,p,(f-283)/13,11.1,37,51)
    if poses[0,2,3]>0 and 984<=f<1350:
        smoke_trail(o,falcon(-3.02,-3,.17),f,f-events['hit'],0)
    if 1108<=f<1193:
        point=enemy(3.28,-2,.2)
        smoke_trail(o,point,f,f-1108,1)
        if f<1132:flak(o,point,(f-1107)/19,17,66,69)
        if f>=1129 and f<1151:
            a=(f-1129)/24
            o.ray(enemy(0,4.77,1.9),enemy(0,4.77-a*1.8,1.8+23*a-4.9*a*a),.58,HOT,.69)
    for name,limit,src,dst in [('first',282,1,2),('crossfire',756,0,1),('last',1108,0,1)]:
        if not events[name]<=f<limit:continue
        r=Random(f+84)
        p=P[src](1.23,3.91,.19)
        target=P[dst](-4.75 if dst==2 else 2.6,1.,1.64 if dst==2 else .11)
        for j in range(7):
            k=((f*.134+j*.1889)%1.)
            w=r.uniform(-1,1)
            x=(w*5.7+1 if name!='last' else w*2.8)
            z=r.uniform(-1,1)*2.75
            q=translated(target,x,0,z)
            a,b=between(p,q,k),between(p,q,k+.079)
            o.ray(a,b,.084,HOT,1.63)
            o.ray(a,b,.287,FIRE,.234)
        o.puff(p,1.64,FLASH,.26+.34*sin(5.34*f)**2,1)
        if name=='last' and f>=1096: flak(o,target,(f-1095)/14,7,73,38)
    if 908<=f<927:
        flak(o,falcon(-3.43,-1,.24),(f-907)/15,9,35,47)
    if events["blast"]<=f<1224:detonation(o,enemy(),f-events["blast"]+1)
    return o

if __name__=='__main__':
    cache=Path(sys.argv[1])
    plan=json.load(open('film.json'))
    views=matrices(cache/'scene')
    positions=np.load(cache/'actors.npy')
    sites=json.loads((cache/'fires.json').read_text())
    with open(cache/'fx','wb') as file:
        for f in range(plan['frames']):
            effects(f,positions[f],views[f],plan['events'],sites).bake(file)
