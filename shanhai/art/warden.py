"""Ritual bronze wardens. Shared articulation, distinct profiles and weapons."""
from math import pi, sin, cos, tau
import numpy as np
from mesh import Model, points, palette, rgb

import regalia

m = Model()
BRONZE = "7b693e"
G = "d0a560"
DARK = "25232a"
JADE = "36544d"
RUST = "8d211f"


def ridge(y,x,r,d,h,color,arc=(-pi,pi), tilt=.0):
    p = [(y,r-.019,d-.019,x),(y+.014,r+.01,d+.01,x),(y+.042,r,d,x),(y+h,r*.9,d*.9,x)]
    fac=max(.24,(arc[1]-arc[0])/tau)
    m.loft(p,palette("bad3ce" if color==JADE else "f3d6af",.951),"engraved",20,uv=(4*fac,.35),arc=arc,warp=lambda v,a,i:(v[0],v[1]+tilt*cos(a),v[2]))
    m.tube([(x+(r+.012)*sin(a),y+.021+tilt*cos(a),-(d+.01)*cos(a)) for a in np.linspace(*arc,23)],.018,G,"brass",6)


def trunk():
    m.bone("Base",None,(0,1.93,0))
    m.loft([(1.38,.39,.27),(1.71,.726,.49),(2.23,.689,.46)],DARK,"iron",22)
    for j in range(-4,5):
        for s in [1]:
            a=j*.7*s
            for k in range(3):
                ridge(1.062+k*.245,0,.897-k*.04,.77-k*.072,.269,JADE if k%2==0 else BRONZE,(a-.34,a+.34))
    for i in range(3):
        ridge(1.809+i*.09,0,.747,.545,.129,G if i==1 else DARK)
    regalia.badge(m,(0,1.954,-.542),.213,G)
    for s in [-1,1]:
        for j in range(2):
            m.tube(points([(s*.66,1.96,-.226+j*.18),(s*.863,1.632,-.267+j*.21),(s*1.166,1.227,.144),
                   (s*1.297,.862,.766+j*.417)],16),np.linspace(.123,.014,16),RUST,"silk",6,aspect=.18)
    m.bone("Chest","Base",(0,2.19,0))
    m.loft([(2,.59,.471),(2.374,.716,.486),(2.982,1,.611),
            (3.271,1.066,.561),(3.527,.738,.413),(3.68,.429,.301)],DARK,"iron",23)
    for i in range(5):
        ridge(2.118+i*.176,0,.712+i*.093,.503+i*.045,.231,JADE if i!=3 else BRONZE,tilt=-.076)
    for a in np.linspace(-1.4,1.4,11):
        m.oval((.903*sin(a),2.523,-.626*cos(a)),(.036,.038,.037),G,"brass",8,5)
    m.loft([(2.22,.729,.577),(2.673,.947,.681),(3.09,1.128,.741),(3.287,1.039,.652)],
           "f6f2e3","lamellar",40,(2.38,.62),warp=lambda p,a,k: (p[0],p[1]-.163*cos(a),p[2]))
    for s in (-1,1):
        cord=points([(.207*s,2.516,-.718),(.606*s,2.682,-.648),(.888*s,2.951,-.541),(.808*s,3.44,-.442)],12)
        m.tube(cord,.064,RUST,"hide",9)
        for pt in cord[::2]:
            m.oval(pt-[0,0,.052],(.031,.034,.025),G,"brass",8,4)
    regalia.badge(m,(0,2.903,-.698),.519,BRONZE)
    m.hoop((0,2.901,-.688),(.539,.522),.031,G,"brass",sides=39,axis="z")
    for i in range(3):
        m.loft([(3.076+i*.118,1.052-i*.113,.66-i*.093),
                (3.236+i*.118,.973-i*.113,.657-i*.093),
                (3.336+i*.118,.939-i*.121,.578-i*.093)],RUST,"silk",32,
               warp=lambda p,a,j:(p[0],p[1]+.088*sin(a*2+i),p[2]))


def limbs(s,side):
    x=.419*s
    m.bone("Thigh"+side,"Base",(x,1.887,0))
    m.loft([(.931,.236,.248,x),(1.126,.281,.31,x),(1.675,.303,.336,x)],DARK,"iron")
    m.bone("Shin"+side,"Thigh"+side,(x,.953,0))
    m.loft([(.192,.187,.246,x),(.6,.221,.267,x),(.911,.261,.312,x),(1.1,.257,.264,x)],DARK,"iron")
    for i in range(3):
        ridge(.263+.159*i,x,.214+.031*i,.26+.045*i,.227,JADE)
    regalia.badge(m,(x,.903,-.253),.229,BRONZE)
    m.bone("Foot"+side,"Shin"+side,(x,.214,0))
    m.loft([(.015,.243,.414,x,-.138),(.108,.273,.472,x,-.139),
            (.216,.252,.454,x,-.116),(.312,.207,.293,x)],BRONZE,"iron",16)
    for j in [-1,0,1]:
        m.tube([[x+.158*j,.184,-.354],[x+.188*j,.14,-.543],[x+.195*j,.021,-.700]],
               [.068,.086,.01],G,"brass")
    x=1.061*s
    m.bone("Arm"+side,"Chest",(x,3.136,0))
    m.loft([(2.147,.249,.277,x),(2.729,.328,.36,x),(3.232,.418,.449,x)],DARK,"iron",18)
    for i in range(4):
        ridge(2.476+i*.209,x,.459+i*.065,.49+.065*i,.27,JADE if i%2==0 else BRONZE,
             (0,pi) if s==1 else (-pi,0),-.07)
    m.oval((x,3.261,0),(.606,.411,.686),JADE,"brass")
    regalia.badge(m,(x,3.199,-.631),.284,G)
    for i in range(3):
        m.tube([(x+.213*s,3.293,.041*i),(x+.668*s,3.491,.026),
                (x+(.743+.104*i)*s,3.814-.156*i,.214*i-.172)],
               [.261,.123,.006],BRONZE,"brass",10)
    m.bone("Fore"+side,"Arm"+side,(x,2.153,.012))
    m.loft([(1.143,.191,.194,x),(1.83,.341,.363,x),(2.21,.243,.23,x)],DARK,"iron")
    for i in range(4):
        ridge(1.301+i*.195,x,.281+i*.036,.28+i*.046,.258,BRONZE if i%2==0 else JADE)
    m.bone("Hand"+side,"Fore"+side,(x,1.261,0))
    m.oval((x,1.081,.0),(.259,.231,.276),DARK,"iron")
    for j in range(4):
        m.tube(points([(x+.151*s,1.128,.156-j*.112),(x+s*.168,.936,.156-j*.112),
                       (x-s*.066,.839,.156-j*.112),(x-s*.159,1.019,.156-j*.112)],6),.061,BRONZE,"brass",8)
    m.oval((x-s*.147,1.121,-.171),(.125,.14,.074),BRONZE,"brass")


def axe():
    a=Model()
    a.bar((0,0,1.448),(0,0,-2.74),.089,DARK,"hide",14)
    for i in range(13):
        z=1.366-i*.327
        a.bar((0,0,z),(0,0,z+.066),.099,G,"brass",12)
    a.oval((0,0,1.429),(.15,.15,.205),BRONZE,"brass")
    a.tube([(0,0,-2.521),(0,0,-2.856),(0,0,-3.455)],[.171,.113,.004],G,"brass",9)
    for s in (-1,1):
        for d in (-1,1):
            rows=[]
            for t in np.linspace(0,1,9):
                row=[]
                for u in np.linspace(-1,1,16):
                    y=t*(.911-u*u*.266)+.04
                    z=-2.31+(u-.127)*(.318+.602*t**1.41)
                    row.append((d*(.019+.127*(1-t*t)),s*y,z))
                rows.append(row)
            a.grid(rows,[rgb("1c2931"),rgb("a88663"),rgb("eac786"),rgb("f0ffff"),rgb("b9ceba"),
                         rgb("fae7cc"),rgb("dddddd"),rgb(G),rgb("ffe8a5")],"engraved",flip=d*s<0)
            for j in [1,6]:
                a.tube(rows[j],.017,G,"brass",6)
            for pos in rows[5][2:-2:3]:
                a.oval(pos,(.029,.041,.041),G,"brass",7,5)
            a.tube([v for v in rows[-1]],.024,"ffb86e","ember",6)
    a.write("characters/axe.glb")

if __name__=="__main__":
    for role in ("priest","elite","guard"):
        m=Model()
        trunk()
        regalia.helm(m,role=="priest",role=="elite")
        regalia.tabard(m,"2a776e" if role=="priest" else "ae2c1f",role=="priest")
        limbs(1,"R")
        limbs(-1,"L")
        m.write(f"characters/{role}.glb")
    axe()
    regalia.pole(True)
    regalia.pole(False)
