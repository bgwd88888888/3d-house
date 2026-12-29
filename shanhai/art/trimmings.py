"""Fitted sleeve patterns, crossed facings, sash and jewelled fasteners."""
from math import pi, sin, cos
import numpy as np
from mesh import points, palette
from drapery import GILT, INK, PEARL, RED
from skin import falloff


def sleeve(m,s,side):
    # A cylindrical construction along the lowered arm avoids the texture seams
    # of the original T-pose. Leave ease in the fabric above the elbow.
    curve=points([(.158,.058,.071),(.2,.076,.084),(.275,.058,.062),(.379,.061,.058),
                  (.425,.065,.059),(.451,.056,.051),(.474,.048,.049),(.513,.046,.043)],50)
    rows=[]
    binds=[]
    for j,(x,ry,rz) in enumerate(curve):
        t=j/(len(curve)-1)
        w=falloff(.424,.515,x)
        binds.append({"Arm"+side:1-w,"Fore"+side:w})
        row=[]
        for a in np.linspace(-pi,pi,29):
            folds=(sin(t*32+4.1*sin(a)+s)+.38*cos(61*t-3.1*a))*(.0029+.004*t)
            edge=.022*sin(a*2+t*2.6)*sin(pi*t)
            row.append((s*(x+edge),1.405-.014*t+(ry+folds)*cos(a),.052+.008*t+(rz+folds)*sin(a)))
        rows.append(row)
    m.grid(rows,"eee4d4","damask",(.66,.73),ring=True,bone=binds,flip=s>0)
    m.grid(np.array(rows[35:41])+[0,.001,0],INK,"brocade_red",(.92,.16),ring=True,bone=binds[35:41],flip=s>0)
    for i in [35,37,40,44]:
        m.tube(rows[i],.0025,GILT if i!=37 else RED,"brass",6,binds[i])


def obi(m,cold):
    # The waistband blends to the pelvis where the pleats start.
    origin=-.088 if cold else -.015
    height=1.079 if cold else 1.087
    edge=PEARL if cold else GILT
    points_t=np.linspace(0,1,24)
    rings=[]
    bind=[]
    for t in points_t:
        ring=[]
        weight=falloff(.187,.924,t)
        bind.append({"Hips":1-weight,"Spine":weight})
        for a in np.linspace(-pi,pi,64):
            r=.169-.035*t-.015*sin(pi*t)+.003*cos(22*t+2.74*sin(2*a))
            z=.159-.018*t-.022*sin(pi*t)+.003*sin(t*27+2.7*sin(a))
            if cold:
                r-=.012*t
                z-=.02*t
            else:
                r-=.015*t*t
                z-=.019*t*t
            y=height-.024+(.194 if cold else .153)*t+.017*sin(a+1.27*t)-.021*max(0,cos(a))**5
            ring.append((r*sin(a),y,origin-z*cos(a)))
        rings.append(ring)
    m.grid(rings,"455d91" if cold else "962c3b","brocade_red",(2.26,.27),bone=bind,ring=True)
    for j in [0,2,18,22]:
        m.tube(rings[j],.0025 if j in [0,22] else .0011,edge,"brass",5,bind[j])
    if cold:
        for j in [4,6,16]:
            m.tube(rings[j],.0019,GILT if j==6 else INK,"brass",5,bind[j])
    # Framed oval closures held clear of the embroidered band on both sides.
    for back in [-1,1]:
        m.binding=bind[11]
        p=np.array(rings[11][0 if back==1 else 32])+[0,0,.003*back]
        m.oval(p,(.044,.042,.014),INK,"engraved",24,10)
        for r,depth,width in [(.042,.012,.0026),(.035,.017,.0014),(.023,.02,.002)]:
            m.hoop(p+[0,0,back*depth],(r,r*1.18),width,edge,"brass",sides=32,axis="z")
        m.oval(p+[0,0,back*.021],(.019,.019,.008),"22475e" if cold else "175457","brass",18,10)
        for j in range(8):
            a=pi*j/4
            m.oval(p+[sin(a)*.033,.026*cos(a),.018*back],(.004,.004,.005),edge,"brass",9,5)
        m.oval(p+[0,0,back*.028],(.008,.012,.005),"79c4df" if cold else "76ddcd","jade",12,6)


def facing(m):
    # Overlapping lapels and an inset border follow the changing chest depth.
    for s in [1,-1]:
        center=points([(s*.078,1.475,-.073),(s*.107,1.43,-.091),
                       (s*.047,1.351,-.136),(s*-.032,1.258,-.134),
                       (s*-.104,1.163,-.114),(s*-.116,1.122,-.103)],33)
        rows=[]
        binds=[]
        for j,c in enumerate(center):
            t=j/32
            w=falloff(1.139,1.28,c[1])
            binds.append({"Chest":w,"Spine":1-w})
            rows.append([c+np.array([s*u*.027,-u*.024,.004*u*u-(.009 if s<0 else .0)])
                         for u in np.linspace(-1,1,10)])
        if s>0:
            rows=rows[:16]
            binds=binds[:16]
        m.grid(rows,INK if s<0 else "8c3033","brocade_red",(.173,1.07),flip=s<0,bone=binds)
        for k in [0,2,-1]:
            m.tube([r[k] for r in rows],.0016 if k==2 else .0026,GILT,"brass",6,binds)
    m.binding="Chest"
    for i in range(4):
        p=(-.092+i*.013,1.403-i*.014,-.115-.012*i)
        m.oval(p,(.007,.008,.006),GILT,"brass",10,6)
