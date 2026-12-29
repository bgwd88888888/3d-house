"""Head sculpt and tied hair for Lin. Feature coordinates follow the portrait UV."""
from math import sin, cos, pi
from random import Random
import numpy as np
from scipy.interpolate import PchipInterpolator
from mesh import points, palette, mix
from hero import smooth_binds

INK = "201b21"
GOLD = "efc47e"
JADE = "6ed3bd"
SKIN = "db9c81"


def sculpt(m,cold=False):
    # Measured silhouette, depth and sag of the jaw. One unit on the sculpt is 1 mm.
    sections = np.array([
        # texture row, width, near plane, rear plane, lateral texture boundary
        [178,   12,  -12,  45,  31],
        [217,   54,  -64,  74, 159],
        [287,   68,  -85,  92, 222],
        [386,   74,  -96, 102, 261],
        [509,   74, -100, 104, 312],
        [598,   73,  -99, 105, 341],
        [692,   72,  -95, 102, 350],
        [798,   72,  -93,  96, 353],
        [915,   66,  -92,  87, 318],
        [991,   63,  -94,  72, 306],
        [1080,  57,  -93,  50, 266],
        [1165,  48,  -89,  21, 208],
        [1240,  33,  -88, -16, 131],
        [1278,  22,  -85, -36,  65],
        [1292,  11,  -80, -51,  48],
        [1298,  .2,  -69, -66,   2]])
    rows = np.linspace(178,1298,87)
    w,front,back,edge = PchipInterpolator(sections[:,0],sections[:,1:],axis=0)(rows).T
    a=np.linspace(-pi,pi,121)
    x=w[:,None]*np.sin(a)
    c=np.maximum(0,np.cos(a))
    z=(back+front)[:,None]*.5-(back-front)[:,None]*.5*np.cos(a)
    # Cheek volume, orbital sockets, nose root, tip, alae and the two lip pads.
    y=rows[:,None]
    def oval(sx,cy,dx,dy):
        return np.exp(-((abs(x)-sx)/dx)**2-((y-cy)/dy)**2)*c
    z-=8.1*oval(40,805,27,177)+5.1*oval(40,615,26,86)
    z+=3.8*oval(32,706,21,74)-2.6*oval(32,709,15,46)
    z-=10.5*oval(0,819,9.7,156)+14.6*oval(0,914,10,56)+7.1*oval(11,936,6,36)
    z+=2.5*oval(8,948,4,12)+1.3*oval(0,1018,3.4,44)
    z-=3.4*oval(0,1075,26,72)+2.65*oval(7,1058,11,24)+2.92*oval(0,1106,14,23)
    z+=1.52*oval(0,1082,20,10)+1.52*oval(21,1083,5,20)
    # Front projection is preserved at the eyes and the lateral UVs turn into the temples.
    u=np.minimum(abs(x)/.192,edge[:,None])*np.sign(x)
    v=y+np.zeros_like(x)
    verts=np.stack([x*.001,1.614+(704-v)*.000187,z*.001],-1)
    uv=np.stack([(515-u)/1024,v/1536],-1)
    if cold:
        verts[:,:,0]=verts[:,:,0]*(.975-.21*np.clip((abs(a)-1.11)/.59,0,1))+.003
        verts[:,:,1]=1.606+(verts[:,:,1]-1.614)*.92
        verts[:,:,2]=verts[:,:,2]*.79-.099
    tag="frost_portrait" if cold else "lin_portrait"
    m.grid(verts,"ffffff",tag,tex=uv,flip=True,ring=True)
    # Overlapping falloffs leave the temples and bridge of the nose anchored.
    m.bone("Blink","Head",(0,1.614,-.086))
    m.bone("Jaw","Head",(0,1.571,-.025))
    for sign,side in [(-1,"L"),(1,"R")]:
        m.bone("Brow"+side,"Head",(sign*.029,1.632,-.091))
        m.bone("Lip"+side,"Head",(sign*.019,1.543,-.096))
    lid=oval(31.9,687,16.2,38.).ravel()
    brow=oval(26,603,19,55).ravel()
    jaw=(np.clip((y-1068.)/63.,0.,1.)*c**1.8).ravel()
    corner=oval(20.7,1081,12,51).ravel()
    binding=m.parts[tag][-1][-1]
    for i,lateral in enumerate(x.ravel()):
        side="R" if lateral>0 else "L"
        weights={"Blink":lid[i],"Brow"+side:brow[i],"Lip"+side:corner[i],"Jaw":jaw[i]*(1.-corner[i])}
        active={key:value for key,value in weights.items() if value>.001}
        if active:
            active["Head"]=max(0.,1.-sum(active.values()))
            total=sum(active.values())
            binding[i]={key:value/total for key,value in active.items()}
    m.binding="Head"
    if cold:
        return
    for s in [-1,1]:
        m.oval((s*.071,1.587,-.009),(.0106,.025,.013),"c88b76","plain",20,12)
        curve=points([(s*.079,1.592,-.016),(s*.081,1.606,-.018),(s*.083,1.611,-.007),
                      (s*.082,1.608,.003),(s*.081,1.589,.002),(s*.078,1.57,-.011)],22)
        m.tube(curve,.0032,"e8ae95","plain",9)
        ridge=points([(s*.082,1.574,-.011),(s*.083,1.584,-.004),(s*.083,1.595,-.004),
                      (s*.082,1.601,-.013)],13)
        m.tube(ridge,.00186,"db9d87","plain",8)
        m.oval((s*.078,1.572,-.012),(.0058,.008,.007),"dca289","plain")
        m.oval((s*.078,1.567,-.014),(.0043,.0048,.0043),GOLD,"brass",10,6)


def hair(m,rng):
    # Skull cap. The brow border follows the hairline, dipping behind the ears.
    def line(a,t):
        elevation = -.254+.966*cos(a)-.072*cos(3*a)
        f=elevation+(pi*.5-elevation)*t
        return [.083*sin(a)*cos(f),1.618+.116*sin(f),.009-.116*cos(a)*cos(f)]
    m.grid([[line(a,t) for a in np.linspace(-pi,pi,66)] for t in np.linspace(.0,.999,24)],INK,"hair",ring=True)
    clasp=(0,1.716,.076)
    for i,a in enumerate(np.linspace(-pi,pi,76,endpoint=False)):
        root=np.array(line(a,.02))
        samples=[root]
        for t in [.15,.34,.54,.74,1.]:
            ang=a+sin(a)*t*.74
            p=np.array(line(ang,t))+(np.array([sin(a),.6,-cos(a)])*(.002+.004*sin(t*pi)))
            samples.append(mix(p,clasp,t**(2.6 if cos(a)>.0 else 1.15)))
        radii=[.001+rng.uniform(.006,.009)*sin(t*pi)**.55 for t in np.linspace(.0,.987,12)]
        m.tube(points(samples,12),radii,palette(INK,rng.uniform(.78,1.16)),"hair",6,aspect=.53)
    for s in [-1,1]:
        for i in range(14):
            k=i/13.
            p=points([(s*.073,1.62,.035), (s*(.072-.013*k),1.577,.011+.036*k),
                      (s*(.058-.009*k),1.537,.013+.039*k),
                      (s*(.041+.009*k),1.49+.013*k,.026+.013*k)],15)
            m.tube(p,np.linspace(.009,.001,15),palette(INK,.76+.34*k),"hair",6)
        for i in range(12):
            k=i/11
            p=[(s*(.005+.021*k),1.697+.008*k,-.081+.012*k),
               (s*.054,1.673+.016*k,-.072+.018*k),
               (s*(.069+.008*k),1.617+.011*k,-.043+.015*k),
               (s*(.067+.006*k),1.568,-.045+.018*k),
               (s*(.075+.007*k),1.515+.011*k,-.053+.016*k),
               (s*(.081+.014*k),1.434+.045*k,-.045+.051*k)]
            r=rng.uniform(.0007,.0035)
            path=points(p,19)
            for j,t in enumerate(np.linspace(0,1,19)):
                path[j]+=[sin(11*t+i)*.0025*t,0,cos(4*t+i)*.005*t]
            m.tube(path,[.000065+r*sin(pi*(.03+.97*t))**.71 for t in np.linspace(0,1,19)],
                   palette(INK,rng.uniform(.7,1.23)),"hair",5)
    m.oval((0,1.721,.063),(.046,.042,.052),INK,"hair",21,11)
    # Two engraved bands and a pair of bronze phoenix feathers.
    for j in range(4):
        y=1.723+j*.007
        z=.07+j*.006
        m.bar((0,y,z),(0,y+.009,z+.008),.043+.003*cos(j*2),GOLD if j in [0,3] else "96542c","brass",23)
    m.bar((-.115,1.725,.081),(.113,1.754,.071),.0026,GOLD,"brass",8)
    for s in [-1,1]:
        for j in range(3):
            p=points([(0,1.739,.04),(s*.038,1.742,.049),
                      (s*(.064+.009*j),1.758-j*.009,.06),(s*(.082+j*.007),1.795-j*.02,.069)],12)
            m.tube(p,[.001+.005*sin(t*pi)**1.6 for t in np.linspace(0,1,12)],GOLD,"brass",6,aspect=.53)
        m.oval((s*.101,1.739+s*.013,.072),(.007,.007,.007),JADE,"jade",11,6)
    m.oval((0,1.745,.039),(.009,.013,.007),JADE,"jade",11,7)


def ponytail(m,rng,cold=False):
    if cold:
        line=points([(.004,1.748,.022),(.003,1.767,.071),(.004,1.682,.116),
                     (.011,1.519,.161),(.024,1.336,.216),(.002,1.192,.28),(-.056,1.098,.33)],8)
        ink,material="d8e2fb","silver_hair"
        # Close the nape under the high knot and give the tie a silver raised rim.
        m.binding="Head"
        m.oval((.003,1.625,-.033),(.061,.107,.072),"bac8e8",material,32,20)
        for sign in [-1,1]:
            for i in range(14):
                t=i/13.
                arc=points([(sign*.042,1.532,-.042),(sign*(.034+.029*t),1.568,-.018-.029*t),
                            (sign*(.012+.054*t),1.615,.034-.054*t),
                            (sign*(.009+.051*t),1.678,.05-.025*t),
                            (sign*.038*t,1.733,.031)],18)
                radii=[.001+.0081*sin(a*pi)**.64 for a in np.linspace(.01,.98,len(arc))]
                m.tube(arc,radii,palette(ink,.76+.22*t),material,6,aspect=.88)
        for y,r in [(1.727,.065),(1.739,.066),(1.745,.065)]:
            m.hoop((.003,y,.013),(r,.058),.0027,"b7c4db","steel",sides=29)
    else:
        line=points([(0,1.741,.085),(.003,1.773,.135),(.009,1.726,.198),
                     (.018,1.549,.201),(.05,1.305,.237),(.021,1.153,.311),(-.046,1.086,.358)],8)
        ink,material=INK,"hair"
    def locks(prefix):
        names=[]
        for i,p in enumerate(line):
            names.append(prefix+str(i))
            m.bone(names[i],names[i-1] if i else "Head",p)
        return smooth_binds(names,24)
    bindings=locks("Hair")
    flyaways=[locks("LockR"),locks("LockL")]
    m.tube(points(line,24),[.0003+(.057 if cold else .043)*(1-t**1.8) for t in np.linspace(0,1,24)],
           "afc3df" if cold else "14131a",material,16,bindings)
    for i in range(62 if cold else 46):
        strand=bindings if i<(43 if cold else 31) else flyaways[i%2]
        a=i*2.39996
        r=rng.uniform(.022,.046)
        fly=rng.uniform(-.077,.071)
        end=rng.uniform(-.08,.1)
        path=points(line,24)
        for j,t in enumerate(np.linspace(0,1,24)):
            rad=(.66+.34*sin(t*pi))*r
            x=sin(a+1.4*t)*rad+fly*t**3
            z=cos(a+1.4*t)*rad*min(t*6,1)+.023*sin(9*t+i)*t
            if cold:
                x*=1.34+1.043*sin(t*pi)**2
                x+=.022*sin(6*t+1.1)*sin(t*pi)
                z*=1.21
            path[j]+=[x,cos(a)*rad*max(0,1-4*t)+end*t**3,z]
        if cold:
            width=.015 if i<45 else .0041
            tips=[.0002+width*(1.-t**2.23) for t in np.linspace(0,1,24)]
            m.tube(path,tips,palette(ink,rng.uniform(.8,1.068)),material,6,strand,aspect=.751)
        else:
            width=.008 if i<34 else .0032
            m.tube(path,[.0001+width*(1.-t**1.65) for t in np.linspace(0,1,24)],
                   palette(ink,rng.uniform(.64,1.24)),material,5,strand,aspect=.79)


def head(m):
    m.binding="Neck"
    rows=[]
    coords=[]
    for t in np.linspace(0.,1.,16):
        y=1.431+.16*t
        w=.044+.016*(2*t-1)**2
        rows.append([(w*sin(a),y,.008-.014*t-(w+.003)*cos(a)) for a in np.linspace(-pi,pi,53)])
        coords.append([(.5-.131*sin(a),.94-.057*t) for a in np.linspace(-pi,pi,53)])
    m.grid(rows,"ffffff","lin_portrait",tex=coords,ring=True)
    m.binding="Head"
    sculpt(m)
    rng=Random(76)
    hair(m,rng)
    ponytail(m,rng)
