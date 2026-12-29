"""Timber frames, swept tiled roofs and painted eave brackets."""
from math import pi, sin, cos, tau
from random import Random
import numpy as np
from mesh import Model, rgb, points

LAQUER = "9c3924"
DARK = "50261c"
SUN = "e6b26c"
JADE = "37645c"
GILT = "ad7340"
ROOF = "364550"
STONE = "b7b2a6"


def beam(m, start, end, r, c, material="lacquer", n=8):
    # Two cross sections for beams whose end grain is hidden under a joint.
    m.tube([start,end],r,c,material,n,uv=(.4,1.7))


def lantern(m,x,y,z,size):
    r = size
    beam(m,(x,y+r*1.52,z),(x,y+2.98*r,z),.064*r,DARK)
    m.loft([(y+r*h,r*w,r*w,x,z) for h,w in [(-1.33,.42),(-.985,.817),(-.58,1.02),(.58,1.02),(.985,.817),(1.33,.42)]],
           "ed3a17","lampion",16)
    for s in [-1,1]:
        m.loft([(y+r*(s*1.25+h),r*.65,r*.65,x,z) for h in (-.135,.135)],GILT,"brass",10)
    m.tube([(x,y-r,z),(x,y-r*1.61,z),(x+r*.14,y-1.94*r,z),(x+r*.223,y-2.85*r,z)],
           [.09*r,.143*r,.062*r,.184*r],"c43619","silk",7)
    if size>.2:
        for j in range(4):
            a=tau*j/4.
            dx,dz=cos(a)*r*.411,sin(a)*r*.411
            m.tube([(x+dx,y-r,z+dz),(x+dx,y-1.53*r,z+dz),(x+dx+.21*r,y-2.192*r,z+dz)],
                   [.028*r,.041*r,.008*r],SUN,"brass",4)


def pillar(m,x,z,y,h,r,decor=True):
    m.loft([(y,r*1.73,r*1.73,x,z),(y+.22,r*1.73,r*1.73,x,z),(y+.33,r*1.19,r*1.19,x,z)],STONE,"stone",12)
    m.loft([(y+.284,r,r,x,z),(y+h,r*.91,r*.91,x,z)],LAQUER,"lacquer",12,(.9,2.5))
    for a,b in [(.31,.46),(h-.49,h-.15)]:
        m.loft([(y+a,r*1.12,r*1.12,x,z),(y+b,r*1.12,r*1.12,x,z)],GILT,"brocade",12)
    if decor:
        for j in range(3):
            t = y+h-.37+.139*j
            m.box((x,t,z),(r*(2.5+j*1.335),.134,r*1.81),JADE if j%2 else DARK,"lacquer")
            m.box((x,t+.041,z),(r*1.69,.144,r*(2.5+j*1.22)),GILT if j==1 else LAQUER,"lacquer")


def cornice(m,y,a,b):
    for s in (-1,1):
        m.box((0,y,b*s),(2*a+.18,.297,.296),DARK,"lacquer",uv=(3,.3))
        m.box((a*s,y,0),(.294,.297,2*b+.18),DARK,"lacquer",uv=(3,.3))
        for off,c,h in [(-.14,SUN,.036),(.14,GILT,.061),(0,JADE,.193)]:
            m.box((0,y+off,(b+.152)*s),(2*a,h,.036),c,"brocade",uv=(max(1,a),.36))
            m.box(((a+.152)*s,y+off,0),(.044,h,2*b),c,"brocade",uv=(max(1,b),.36))


def roof(m,a,b,y,h,ornate):
    """Four rising eaves; ceramic channels and individual bronze ridge beasts."""
    for edge in range(4):
        front=edge%2==0
        sign=1 if edge<2 else -1
        half=a if front else b
        step=22 if ornate else 10
        def at(t,u,offset=0):
            d=t*(2-t)
            rx=b*t+max(0,a-b)
            ry=b*t
            lift=abs(u)**3*t**1.7
            height=y+h*((1-t)**1.72+.305*lift+.028*cos(u*3)*t)+offset
            return np.array([rx*u,height,ry*sign] if front else [rx*sign,height,ry*u])
        ts=np.linspace(.001,1,10 if ornate else 6)
        for below in [False,True]:
            grid = [[at(t,u,-.18 if below else 0) for u in np.linspace(-1,1,step+1)] for t in ts]
            colors=[[rgb(DARK if below else ROOF)*(.72+.28*t) for _ in row] for t,row in zip(ts,grid)]
            m.grid(grid,colors,"lacquer" if below else "tile",(half*.63,b*.44),flip=(front!=(sign>0))!=below)
        edge_line = [at(1,u,-.068) for u in np.linspace(-1,1,step+1)]
        m.tube(edge_line,.126,DARK,"lacquer",6)
        m.tube(np.array(edge_line)+[0,.057,0],.061,GILT,"brass",6)
        if ornate:
            for u in np.linspace(-.981,.981,max(7,int(half*6.5))):
                m.tube([at(t,u,.024) for t in ts],np.linspace(.025,.056,len(ts)),"41505a","iron",5)
                beam(m,at(.827,u,-.203),at(1,u,-.17),.052,SUN,"lacquer",5)
        if front:
            for s in [-1,1]:
                corner=[at(t,s,.067) for t in ts]
                p=corner[-1]
                corner.extend([p+[s*.19,.18,sign*.22],p+[s*.31,.51,sign*.32]])
                m.tube(corner,[.145]*len(ts)+[.121,.009],ROOF,"iron",8)
                m.tube(np.array(corner)+[0,.133,0],.034,GILT,"brass",6)
                if ornate:
                    lantern(m,*(at(.952,s,-.609)),.159)
                    for t in (.59,.72,.82,.91):
                        q=at(t,s,.229)
                        m.tube([q,q+[0,.166,0],q+[.102*s,.329,.102*sign]],[.102,.089,.014],GILT,"brass",6)
    length=a-b
    if length>.05:
        beam(m,(-length,y+h,0),(length,y+h,0),.202,ROOF)
        for s in (-1,1):
            p=np.array([s*length,y+h,0])
            m.tube([p-s*np.array([.49,0,0]),p,p+[.134*s,.293,0],p+[.29*s,.51,0]],[.175,.219,.156,.055],GILT,"brass")
    else:
        m.loft([(y+h+z,r,r) for z,r in [(0,.47),(.14,.51),(.36,.313),(.48,.042),(.69,.262),(.91,.225),(1.8,.008)]],GILT,"brass",10)


def windows(m,x,z,y,h,width,along_x):
    def bar(u,t,w,height,color,mat,off):
        s=1 if (z if along_x else x)>0 else -1
        pos=(x+u,y+t,z+s*off) if along_x else (x+s*off,y+t,z+u)
        dims=(w,height,.093) if along_x else (.093,height,w)
        m.box(pos,dims,color,mat)
    bar(0,h*.5,width,h,DARK,"lacquer",0)
    bar(0,h*.589,width*.89,h*.567,"d98d43","lattice",.061)
    for u in np.linspace(-width*.445,width*.445,9):
        bar(u,h*.589,.05,h*.62,DARK,"lacquer",.118)
    for t in (.303,.413,.729,.866):
        bar(0,t*h,width*.94,.043,GILT if t>.85 else DARK,"lacquer",.123)
    if h>3.8:
        for t in [.065,.249]:
            bar(0,t*h,width*.83,.051,GILT,"brocade",.065)
        bar(0,.156*h,width*.77,h*.156,JADE,"brocade",.052)


def deck(m,y,a,b,h,bays,side_bays,closed,ornate):
    for i,x in enumerate(np.linspace(-a,a,bays+1)):
        for j,z in enumerate(np.linspace(-b,b,side_bays+1)):
            if i not in [0,bays] and j not in [0,side_bays]:
                continue
            pillar(m,x,z,y,h,.155 if bays<3 else .202,ornate)
    if closed:
        for s in (-1,1):
            for i in range(bays):
                windows(m,-a+a/bays*(2*i+1),s*b,y,h,2*a/bays,True)
            for j in range(side_bays):
                windows(m,s*a,-b+b/side_bays*(2*j+1),y,h,2*b/side_bays,False)
    cornice(m,y+h-.38,a,b)
    cornice(m,y+h+.11,a+.448,b+.448)
    roof(m,a+1.455,b+1.455,y+h+.18,h*.595,ornate)


def make_hall():
    m=Model()
    m.box((0,.031,0),(13.9,.29,8.4),STONE,"stone",uv=(7.5,3.4))
    deck(m,.15,5.7,3.35,4.05,5,3,True,True)
    deck(m,5.02,4.35,2.29,2.574,3,2,True,True)
    for x in (-4,-1.36,1.36,4):
        lantern(m,x,2.926,3.886,.284)
    for sign in [-1,1]:
        x=.53*sign
        m.box((x,1.756,3.56),(1.042,3.176,.094),LAQUER,"lacquer",uv=(.72,2.31))
        for i in range(3):
            m.box((x+sign*(i-1)*.434,1.755,3.621),(.048,3.156,.065),DARK,"lacquer")
        for i in range(5):
            y=.35+.715*i
            m.box((x,y,3.632),(.94,.047,.072),GILT,"brocade")
            for j in [-1,0,1]:
                m.oval((x+j*.327,y,3.677),(.037,.037,.024),SUN,"brass",6,4)
        m.oval((.193*sign,1.796,3.68),(.112,.143,.065),GILT,"brass",12,6)
        m.hoop((.193*sign,1.681,3.762),(.073,.096),.015,SUN,"brass",sides=18,axis="z")
    for j in range(3):
        m.box((0,.128-.054*j,3.98+.35*j),(3.2+.127*j,.088,.345),STONE,"stone",uv=(1.79,.193))
    m.write("landscape/hall.glb")


def make_pavilion():
    m=Model()
    deck(m,-.085,1.99,1.99,3.934,1,1,False,True)
    m.write("landscape/pavilion.glb")


def make_tower():
    m=Model()
    m.loft([(-.66,5.31,5.31),(.48,5.31,5.31),(1.272,4.572,4.572)],STONE,"stone",8,(6,1))
    y=1.254
    for i in range(7):
        w=3.061-.239*i
        h=3.42-.176*i
        deck(m,y,w,w,h,2,2,True,i in (0,1,6))
        y+=h+.981
    m.loft([(y+z,r,r) for z,r in [(0,.37),(1.2,.41),(2.2,.233),(5.26,.008)]],SUN,"brass")
    for i in range(7):
        m.oval((0,y+1.67+i*.36,0),(.598-i*.056,.092,.598-i*.056),GILT,"brass",10,5)
    m.write("landscape/tower.glb")


def make_gate():
    m=Model()
    for x in (-3.4,3.4):
        pillar(m,x,0,0,5.6,.302)
        lantern(m,x*.80,4.16,0,.292)
    cornice(m,5.43,3.8,.125)
    roof(m,5.469,1.755,5.82,1.89,True)
    for s in (-1,1):
        beam(m,(-4.325,4.95,s*.035),(4.325,4.95,s*.035),.14,LAQUER)
        m.box((0,5.065,s*.227),(2.365,.875,.097),GILT,"brocade",uv=(2,1))
        m.box((0,5.065,s*.315),(2.231,.758,.112),JADE,"lacquer")
        for j in [-1,1]:
            m.box((0,5.065+j*.355,s*.383),(2.23,.025,.03),SUN,"brass")
            m.box((j*1.085,5.065,s*.383),(.028,.714,.03),SUN,"brass")
            for k in [-1,1]:
                m.oval((j,5.065+k*.275,s*.384),(.029,.029,.014),SUN,"brass",6,4)
            start=np.array([3.41*j,3.92,.137*s])
            arch=points([start,start+[-.49*j,.54,.07*s],start+[-1.05*j,.611,.0],
                         start+[-1.536*j,1.02,.0]],12)
            m.tube(arch,np.linspace(.129,.086,12),JADE,"brocade",8)
            m.tube(arch-[0,.088,0],.029,SUN,"brass",6)
    m.write("landscape/gate.glb")


def make_bell():
    m=Model()
    m.loft([(y,r,r) for y,r in [(0,.619),(.113,.673),(.244,.521),(.304,.489),(.333,.531),
              (.422,.524),(.492,.481),(1.115,.421),(1.211,.401),(1.321,.288),(1.36,.031)]],
           "88744c","brocade",42,(3.4,1))
    for y,r in [(.104,.673),(.294,.526),(.406,.529),(1.096,.461),(1.183,.433)]:
        m.hoop((0,y,0),(r,r),.027,SUN,"brass")
    for i in range(12):
        a=i*tau/12
        for y in [.553,.801,1.014]:
            r=.51-y*.06
            m.oval((sin(a)*r,y,cos(a)*r),(.036,.036,.036),GILT,"brass",9,5)
    m.hoop((0,1.436,0),(.16,.196),.049,GILT,"brass",sides=18,axis="z")
    m.bar((0,1.55,0),(0,3.032,0),.049,DARK,"iron")
    m.bar((0,-.34,0),(0,.677,0),.045,GILT,"brass")
    for i in range(7):
        a=i*tau/7
        m.tube([(0,-.305,0),(.066*sin(a),-.469,.066*cos(a)),(.094*sin(a),-.731,.094*cos(a))],[.024,.04,.017],"c42716","silk",6)
    m.write("landscape/bell.glb")


if __name__=="__main__":
    make_hall()
    make_gate()
    make_pavilion()
    make_tower()
    make_bell()
