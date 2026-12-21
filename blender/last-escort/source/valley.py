"""A river corridor, industrial valley and fractured distant ridgelines."""
import numpy as np
from math import sin,cos,pi
from geometry import Hull,item,paint,Vector
from random import Random
import bpy

def river(y):
    return 88*np.sin(y*.0034)+np.sin(y*.0061)*29

def height(x,y):
    d=np.abs(x-river(y))
    def ramp(a,b,v):
        k=np.clip((v-a)/(b-a),0,1)
        return k*k*(3-2*k)
    def ridges(p,q):
        f=np.floor(p)
        g=np.floor(q)
        u=ramp(0,1,p-f)
        v=ramp(0,1,q-g)
        def noise(i,j):
            return np.mod(np.sin((f+i)*91.7+(g+j)*182.8)*43758.5453,1)
        val=(1-v)*((1-u)*noise(0,0)+u*noise(1,0))+v*((1-u)*noise(0,1)+u*noise(1,1))
        return 1-np.abs(2*val-1)
    m=0
    for i in range(8):
        k=1.98**i/817
        m+=.51*(.55**i)*ridges(x*k+.27*y*k+9,y*k-.46*x*k+42)
    canyon=ramp(80,720,y)
    w=980*(1-canyon)+131*canyon
    return -11+15*ramp(22,50,d)+ramp(w-18,2.8*w+210,d+60*m)*(44+481*m*m)+ramp(920,4100,d)*(111+453*m)+ramp(3600,7600,np.abs(y))*(53+184*m)

def mountains():
    east=np.r_[np.arange(0,720,6),np.arange(720,2000,19),np.geomspace(2000,18500,84)]
    north=np.r_[np.linspace(-16000,-3000,74),np.arange(-2975,200,25),np.arange(200,4200,10),np.geomspace(4200,18000,83)]
    x,y=np.meshgrid(np.r_[-east[:0:-1],east],north)
    x+=river(y)
    rng=np.random.default_rng(41)
    x+=rng.uniform(-1.92,1.92,x.shape)
    y+=rng.uniform(-3.4,3.4,y.shape)
    z=height(x,y)
    verts=np.stack((x,y,z),axis=-1).astype('f')
    m=bpy.data.meshes.new('Watershed')
    a=np.arange(x.size).reshape(x.shape)[:-1,:-1].flatten()
    w=x.shape[1]
    m.from_pydata(verts.reshape(-1,3).tolist(),[],np.stack((a,a+1,a+w+1,a+w),axis=1).tolist())
    m.materials.append(paint('625f51:8'))
    m.polygons.foreach_set('use_smooth',np.ones(len(a),dtype=bool))
    m.update()
    item('Valley | folded strata',m)
    riverbed=Hull()
    riverbed.box((0,0,-1),(44000,44000,1.9),'29404b:9')
    for i in range(-180,181):
        def xy(j): return (float(river(j*18))+87,j*18,4.3)
        riverbed.pipe(xy(i),xy(i+1),6,'373c3d',8)
        for s in (-1,1):
            a,b=Vector(xy(i)),Vector(xy(i+1))
            riverbed.pipe(a+Vector((s*3,0,5.25)),b+Vector((s*3,0,5.25)),.13,'d2ceac',6)
    riverbed.create('River | highway')

FIRES=[(-196,-1180),(178,-954),(-343,-580),(437,-136),(147,-1896),(-612,-856),(721,-1328),(241,-424),(-418,15),(-760,-1760),(307,-738),(195,510),(-166,750),(184,1720),(-204,2070),(316,2535)]
def city():
    r=Random(712)
    h=Hull()
    for s in (-1,1):
        for i in range(16):
            x=s*(181+i*51)
            h.box((x,-1150,4.15),(8,2590,.21),'333638')
            for j in range(38):
                if r.random()<.31: continue
                y=j*69-2400+r.randint(-8,8)
                x1=x+s*(23+r.randint(-4,4))
                w=r.uniform(17,36)
                d=r.uniform(22,44)
                top=r.uniform(12,63)*(1.1 if i<7 else .67)
                c=r.choice(['6a6860:10','787369:10','685d50:10','615e55:10','565755:10','7a7e78:10'])
                h.box((x1,y,4+top/2),(w,d,top),c)
                h.box((x1,y,4.1+top),(w+1,d+1,.8),r.choice(['383837','474641','595c5b']))
                h.box((x1+1,y-3,top+5.5),(w*.32,d*.27,3.2),'454443')
                if r.random()<.39:
                    for n in range(3):
                        h.box((x1+r.uniform(-.37,.37)*w,y+r.uniform(-.4,.4)*d,5+top),(2,3,r.random()*9+1),'2d2c2a')
                if r.random()<.015:
                    h.pipe((x1,y,top+4),(x1,y,top+58),3.52,'673f35',12,2.28)
                    for k in range(3):
                        h.pipe((x1,y,top+55-8*k),(x1,y,top+58-8*k),2.46+.21*k,'aaa49a',12)
    for i,y in enumerate((-1697,-805,-245,492,1640,2170)):
        x=float(river(y))
        for s in (-1,1):
            cut=22 if i==1 else 0
            h.box((x+s*(79+cut/2),y,19),(158-cut,15,3),'57544c')
            for j in range(4):
                h.box((x+s*(34+j*34),y,8),(5,11,21),'595756')
            if i==1:
                h.slab([(x+s*j,y+k,z) for j,k,z in [(24,-7,18),(8,-7,2),(8,7,2),(24,7,18)]],(0,0,1.85),'646364')
    for x,y in FIRES[:11]:
        for k in range(4):
            h.pipe((x+k*14,y,3.8),(x+k*14,y,17.5),6,'868480',16)
        for k in range(8): h.box((x+r.uniform(-24,24),y+r.uniform(-27,27),12),(11,7,r.uniform(11,20)),'292723')
    h.create('Foundry | streets, mills and viaducts')

def convoy():
    h=Hull()
    for i in range(7):
        y=i*22
        h.box((0,y,1.5),(3.44,6.7,2.2),'4d513f')
        h.box((0,y-1,3),(2.7,3.45,1.5),'444335')
        for s in (-1,1):
            h.box((s*1.6,y,.75),(.6,6.7,1.44),'222424')
            h.ball((s*1.17,y+3.42,1.94),(.17,.16,.19),'ffb05e:6',8)
    return h.create('Evacuation convoy')

def forest():
    rng=np.random.default_rng(56)
    length=32000
    y=rng.uniform(-1860,4250,length)
    delta=rng.uniform(48,490,length)*rng.choice([-1,1],length)
    x=river(y)+delta
    z=height(x,y)
    sizes=rng.uniform(2.5,13.6,length)
    h=Hull()
    for a,b,c,d,e in zip(x,y,z,delta,sizes):
        if (b<150 and abs(d)>134) or abs(d-87)<14 or sin(a*.029)*cos(b*.024)>.44: continue
        start=len(h.vert)
        h.vert.extend([(a+cos(t)*e*.221,b+sin(t)*e*.22,c-1.5) for t in (0,1.57,3.14,4.71)])
        h.vert.append((a,b,c+e))
        shade='30372a' if e>7 else '484936'
        for j in range(4):
            h.face((start+j,start+(j+1)%4,start+4),shade)
    h.create('Forest | conifers')
