"""Finger joints, nail beds and silk wrist bindings. All joint centres are in metres."""
from math import cos, pi, sin
import numpy as np
from mesh import norm, points

GOLD="ebbe72"
PEARL="d2e1f9"


def bracelet(m,base,s,cold):
    trim=PEARL if cold else GOLD
    dye="283766" if cold else "882b34"
    shape=[(-.036,.022,.029),(-.022,.027,.034),(-.004,.033,.04),(.021,.032,.037),(.027,.028,.033)]
    m.loft([(base[1]+dy,w,d,base[0],base[2]) for dy,w,d in shape],dye,"brocade_red",27)
    for dy,w,d in [(-.022,.027,.034),(-.012,.031,.038),(.014,.034,.039)]:
        m.hoop(base+[0,dy,0],(w,d),.0019,trim,"brass",sides=24)
    pin=base+[s*.032,-.005,0]
    for j in range(5):
        a=2*pi*j/5.
        p=[pin+[s*.002,t*.017*cos(a),t*.014*sin(a)] for t in [0.,.58,1.]]
        m.tube(p,[.0013,.0048,.00032],trim,"brass",7)
    m.oval(pin+[s*.004,0,0],(.004,.009,.007),"73d7ea" if cold else "32afa1","jade",11,7)


def finger(m,base,hand,s,j,skin,cold):
    lateral=.026-j*.0173
    length=[.128,.146,.152,.142][j]
    if s>0:
        # Grip is the rest pose. At takeoff each phalanx unfurls independently.
        p=[(.008,-.059),(.012,-.083),(.001,-.102),(-.027,-.105),(-.041,-.091),(-.034,-.074)]
    else:
        p=[(-.011,-.058),(-.012,-.085),(-.007,-length+.027),(.003,-length+.009),(.012,-length)]
    path=points([base+[x,y,lateral] for x,y in p],12)
    path[:,2]+=(1.5-j)*np.linspace(0,.0018 if s<0 else .0004,len(path))
    root=("Grip" if s>0 else "Finger")+str(j)
    m.bone(root,hand,path[2])
    m.bone(root+"Mid",root,path[5])
    m.bone(root+"Tip",root+"Mid",path[8])
    bind=[hand]*2+[root]*3+[root+"Mid"]*3+[root+"Tip"]*4
    scale=[.862,.967,1.,.954][j]
    r=np.asarray([.0104,.0108,.0107,.0098,.009,.00925,.00872,.0081,.0084,.00795,.00745,.00691])*scale
    m.tube(path,r,skin,"skin",11,bind)
    m.binding=bind[-1]
    m.oval(path[-1],(.0069*scale,)*3,skin,"skin",10,6)
    tangent=norm(path[-1]-path[-3])
    normal=norm(np.cross([.0,.0,s],tangent))
    surface=[]
    for t in np.linspace(-.2,1.,7):
        width=scale*(.0034+.0013*sin(pi*t))
        bed=path[-1]+tangent*(.0112*t-.0076)+normal*(r[-1]+.0003-.00094*t*t)
        surface.append([bed+[0,0,width*u]-normal*.0015*u*u for u in np.linspace(-1.,1.,7)])
    m.grid(surface,"efc6cd" if cold else "ecc1ae","skin")
    m.binding=hand


def hand(m,s,side,cold):
    name="Hand"+side
    base=m.pivots[name][1]
    m.binding=name
    skin="e1b9b3" if cold else "dfae94"
    bracelet(m,base,s,cold)
    profile=[(-.079,.012,.031),(-.07,.018,.035),(-.057,.021,.036),
             (-.036,.0205,.033),(-.014,.021,.029),(.007,.023,.03)]
    m.loft([(base[1]+y,w,d,base[0],base[2]) for y,w,d in profile],skin,"skin",24)
    for j in range(4): finger(m,base,name,s,j,skin,cold)
    path=points([base+[-s*.003,-.026,-.017],base+[-s*.014,-.041,-.03],
                 base+[-s*.032,-.059,-.033],base+[-s*.037,-.078,-.015]],12)
    thumb="Thumb"+side
    m.bone(thumb,name,path[4])
    m.tube(path,np.linspace(.016,.0087,len(path)),skin,"skin",11,[name]*4+[thumb]*8)
    m.oval(path[-1],(.0087,.0087,.0087),skin,"skin",10,6)
    m.binding=name
