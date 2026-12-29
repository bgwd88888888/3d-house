"""The rider's sword and the smooth joint chains used for hair and cloth."""
from math import sin, cos, pi
import numpy as np
from mesh import Model, points, rgb

HIDE = "21233c"
OLD = "865128"
GOLD = "f1c782"
JADITE = "399d94"


def smooth_binds(names, steps):
    result = []
    for t in np.linspace(0,len(names)-1,steps):
        i = min(len(names)-2,int(t))
        result.append({names[i]:1-(t-i), names[i+1]:t-i})
    return result


def hilt(m):
    m.bar((0,0,.195),(0,0,-.111),.0188,HIDE,"hide",18)
    for hand in (-1,1):
        line=[(.0188*sin(a),.0188*cos(a),.168+hand*a*.036/(2*pi)) for a in np.linspace(0,-14*pi*hand,126)]
        m.tube(line,.00175,"c48943" if hand==1 else "8e4735","brass",5)
    for d,h,r in ((.146,.006,.021),(.16,.009,.024),(-.068,.007,.022),(-.082,.013,.026)):
        m.bar((0,0,d),(0,0,d-h),r,GOLD,"brass",18)
    # Fluted pommel with a dark recess and a jade bead on its axis.
    for z,r,depth,color in [(.177,.033,.031,OLD),(.169,.031,.007,GOLD),(.188,.032,.006,GOLD)]:
        m.bar((0,0,z+depth*.5),(0,0,z-depth*.5),r,color,"brass",20)
    for j in range(10):
        a=j*pi*.2
        m.oval((.032*cos(a),.032*sin(a),.176),(.0023,.0023,.0041),GOLD,"brass",6,4)
    m.oval((0,0,.192),(.017,.017,.009),JADITE,"jade",16,7)
    m.hoop((0,0,.193),(.019,.019),.0028,GOLD,"brass",sides=22,axis="z")


def quillons(m):
    # Paired swallow wings frame a turquoise eye. The face and the back are both
    # finished because the sword turns over when the player mounts the blade.
    for sign in [-1,1]:
        def wing(t,a):
            height=.022+.008*cos(pi*t)-.012*t**4
            z=-.113-.022*sin(pi*t)+.036*t**1.4
            return (sign*(.009+.103*t+.018*t*cos(a)),(.019-.012*t)*sin(a),z+height*cos(a))
        steps=np.linspace(0,1,15)
        arcs=np.linspace(-pi,pi,21)
        m.grid([[wing(t,a) for a in arcs] for t in steps],"555d6f","steel",ring=True,flip=sign<0)
        for a in [-pi,-1.24,0,1.24]:
            m.tube([wing(t,a) for t in steps],np.linspace(.0037,.0018,15),GOLD,"brass",6)
        m.tube([wing(1,a) for a in arcs],.0021,GOLD,"brass",6)
        for face in (-1,1):
            scroll=points([(.021,-.14),(.055,-.15),(.089,-.123),(.086,-.111),
                           (.072,-.109),(.069,-.12),(.077,-.119)],23)
            path=[(sign*x,face*(.022-.11*x),z) for x,z in scroll]
            m.tube(path,np.linspace(.0033,.0009,len(path)),GOLD,"brass",6)
    m.oval((0,0,-.123),(.036,.025,.045),OLD,"brass",20,11)
    for face in (-1,1):
        diamond=[(0,-.083),(.039,-.119),(.015,-.16),(0,-.193),(-.015,-.16),(-.039,-.119),(0,-.083)]
        m.tube([(x,face*.018,z) for x,z in diamond],.0027,GOLD,"brass",7)
        centre=(0,face*.023,-.122)
        m.oval(centre,(.021,.011,.024),GOLD,"brass",16,8)
        m.oval((0,face*.029,-.122),(.015,.009,.018),JADITE,"jade",14,8)
        m.hoop((0,face*.032,-.122),(.015,.018),.0018,GOLD,"brass",sides=22)


def fuller(m):
    # Separate the sharpened bevels from the hollow grind to retain a narrow
    # specular edge at a grazing angle, even at the normal gameplay distance.
    shape=[(-.109,.027),(-.16,.041),(-.217,.037),(-1.045,.024),(-1.174,.018),(-1.29,.0001)]
    ribs=[(.0,.011,"e2f9ff"),(.081,.009,"618d9f"),(.192,.007,"1c475a"),
          (.284,.007,"477389"),(.626,.006,"aacbd6"),(.78,.006,"688a97"),
          (.815,.0059,"ddf6ff"),(1.,.0001,"ffffff")]
    for face in [-1,1]:
        for side in [-1,1]:
            for part in (ribs[:4],ribs[3:6],ribs[5:]):
                grid=[[(side*u*r,face*v*min(1.,r/.034),z) for u,v,c in part] for z,r in shape]
                m.grid(grid,[[rgb(c) for u,v,c in part]]*len(shape),"steel",flip=face==side)
            edge=[(side*.256*r,face*.0073*min(1.,r/.034),z) for z,r in shape[1:-1]]
            m.tube(edge,[.0015,.0014,.0009,.00012],GOLD,"brass",5)
            for i in range(3):
                z=-.208-.042*i
                m.tube([(.006*side,.009*face,z-.04),(.022*side,.007*face,z),
                        (.024*side,.007*face,z-.03)], [.0004,.0019,.0005],GOLD,"brass",5)
        m.tube([(0,face*.011*min(1,r/.034),z) for z,r in shape[1:-1]],
               [.0012,.0021,.0016,.0001],"63eddb","jade",6)


def blade():
    m = Model()
    hilt(m)
    quillons(m)
    fuller(m)
    m.write("characters/sword.glb")


if __name__ == "__main__":
    blade()
