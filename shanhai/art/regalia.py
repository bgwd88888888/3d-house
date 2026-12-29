"""Guardian helmets, sleeves, embossed armor, ritual objects and weapons."""
from math import sin, cos, tau, pi
import numpy as np
from mesh import Model, points, rgb, palette

GOLD="dfb76a"
DARK="231c22"
MOSS="37514c"
HEAT="ffbc52"


def badge(m, pos, r, color):
    x,y,z=pos
    m.oval(pos,(r,r,.47*r),"bfb0a5","engraved",18,8)
    for size in (1., .81):
        m.hoop((x,y,z-r*(.176 if size==1 else .308)),(size*r,size*r),r*.047,GOLD,"brass",sides=26,axis="z")
    for i in range(8):
        line=[]
        for a in np.linspace(.0,1.,6):
            v=i*tau/8+.32*sin(a*pi)-.18
            d=r*(.32+a*.53)
            line.append((x+d*sin(v),y+d*cos(v),z-r*(.55-d/r*.26)))
        m.tube(line,[.016,.019,.023,.017,.015,.006],color,"brass",6)
    m.oval((x,y,z-.478*r),(.191*r,.284*r,.155*r),HEAT,"heat",10,6)


def helm(m, monk, elite):
    m.bone("Mask","Chest",(0,3.47,-.19))
    m.oval((0,3.856,-.247),(.491,.62,.487),DARK,"iron",20,13)
    for i in range(4):
        y=3.506+i*.095
        m.loft([(y,.414,.513,0,-.274),(y+.061,.421,.555,0,-.266),(y+.168,.433,.491,0,-.266)],
               "e2d7bf","engraved",20,arc=(-1.4,1.4),warp=lambda p,a,k:(p[0],p[1]+.183*abs(a),p[2]))
    for sign in (-1,1):
        m.bar((.048*sign,3.956,-.754),(.316*sign,4.015,-.675),.032,HEAT,"heat",7)
        for j in range(3):
            m.bar((.24*sign,3.72+.05*j,-.761),(.38*sign,3.939+.05*j,-.55),.028,GOLD,"brass",6)
    if monk:
        for r,y in ((1.322,4.02),(1.24,4.169)):
            m.loft([(y-.09,r,r,0,-.23),(y,r+.057,r+.057,0,-.23),(y+.572,.202,.202,0,-.23)],
                   "e6cca9","engraved",38,uv=(3,.6))
            m.hoop((0,y,-.23),(r,r),.032,GOLD,"brass")
        m.bar((0,4.556,-.23),(0,5.02,-.23),.061,GOLD,"brass")
        for i in range(12):
            a=i*tau/12
            x,z=sin(a)*1.29,cos(a)*1.29-.23
            m.tube([(x,4.03,z),(x,3.56,z),(x,3.27,z+.04)],[.015,.024,.036],GOLD,"brass",5)
            m.oval((x,3.49,z),(.035,.102,.035),MOSS,"jade",8,4)
    else:
        m.loft([(4,.562,.625,0,-.228),(4.118,.541,.604,0,-.228),(4.417,.36,.358,0,-.196),(4.556,.092,.082,0,-.194)],
               "ebd7b9","lamellar",20,uv=(2.,.35),warp=lambda p,a,k:(p[0],p[1]+.17*abs(sin(a)),p[2]))
        for i in range(4):
            y=4.022+i*.115
            r=.604-.091*i
            m.tube([(r*sin(a),y+.157*abs(sin(a)),-r*cos(a)-.228) for a in np.linspace(-pi,pi,23)],.022,GOLD,"brass",6)
        for s in (-1,1):
            if elite:
                m.tube(points([(s*.398,4.16,-.21),(.746*s,4.306,-.08),(.94*s,4.76,.118),(.738*s,5.459,.24)],16),
                       np.linspace(.227,.005,16),GOLD,"brass",10)
            for i in range(5):
                arc=(.91,pi) if s>0 else (-pi,-.91)
                r=.656-i*.026
                y=3.48+i*.126
                m.loft([(y,r,r,0,-.188),(y+.161,r-.095,r-.095,0,-.188)],"eee1cb","lamellar",13,(1.,.31),arc=arc)
        for i in range(7):
            line=points([(0,4.47,-.21),(.058*sin(i),4.908,-.104),(.224*cos(i),4.76,.568),(.126*cos(i),4.198-.038*i,1.574+i*.056)],13)
            m.tube(line,[.04+.042*sin(u*pi) if u<.81 else (1-u)*.36 for u in np.linspace(0,1,13)],
                   palette("ad3125",.77+.066*i),"silk",6)


def tabard(m, shade, monk):
    for sign in (-1,1):
        m.binding="Base"
        rows=[]
        for t in np.linspace(0,1,16):
            row=[]
            for u in np.linspace(-1,1,8):
                x=sign*(.413+.153*u+.35*t+.131*sin(t*2))
                y=1.938-t*(1.407+.112*sin(2.61*u))
                z=-.683+.281*t+.321*sin(t*2.64)*u*.52+.063*cos(t*11+u*4)
                row.append([x,y,z])
            rows.append(row)
        m.grid(rows,shade,"silk",(.88,1.57))
        for i in (0,7):
            m.tube([row[i] for row in rows],.009,GOLD,"brass",5)
        m.binding="Chest"
        if monk:
            rows=[]
            for t in np.linspace(0,1,18):
                row=[]
                for u in np.linspace(0,1,14):
                    a=sign*(.482+u*2.6)
                    r=.787+.462*t+.101*cos(a*14+t*3)
                    row.append([r*sin(a),3.36-t*(3.19-.89*abs(cos(a)))+.133*sin(4*u),-r*cos(a)+.48*t])
                rows.append(row)
            m.grid(rows,"bad5cf","silk",(2,2),flip=sign>0)
            m.tube([row[0] for row in rows],.031,GOLD,"brass",6)


def pole(staff):
    a=Model()
    a.bar((0,0,1.447),(0,0,-2.84),.069,"562c21","hide",12)
    for i in range(8):
        z=1.39-i*.559
        a.bar((0,0,z),(0,0,z-.104),.082,GOLD,"brass")
    if staff:
        for i in range(2):
            a.hoop((0,0,-2.996),(.635-i*.111,.838-i*.127),.043,GOLD,"brass",sides=33,axis="y")
        a.oval((0,0,-3.018),(.232,.232,.232),"d6ffff","jade")
        for j in range(5):
            b=j*1.25
            a.oval((.411*sin(b),0,-3+.617*cos(b)),(.069,.071,.069),GOLD,"brass",8,6)
        a.write("characters/staff.glb")
    else:
        a.oval((0,0,-2.1),(.165,.164,.171),GOLD,"brass")
        for i in range(8):
            t=i*pi/4
            a.tube([(sin(t)*r,cos(t)*r,z) for r,z in [(.048,-2.17),(.117,-1.973),(.214,-1.428)]],
                   [.07,.082,.016],"b11d1e","silk",7)
        a.tube([(0,0,z) for z in (-2.17,-2.661,-2.838,-3.749)],
               [.084,.111,.21,.001],"baeee2","steel",8,aspect=.482)
        a.bar((0,0,-2.32),(0,0,-3.679),.043,GOLD,"brass")
        a.write("characters/spear.glb")
