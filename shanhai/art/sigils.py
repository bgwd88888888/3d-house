"""Carved attachments for the shackles in the chase."""
from math import pi, sin, cos, tau
import numpy as np
from mesh import Model, points

GILT = "efbf66"
IRON = "525c65"
COPPER = "994324"
RED = "ff4221"


def wheel():
    m = Model()
    for i in range(3):
        r=1.65+.21*i
        m.hoop((0,0,0),(r,r),.193 if i==1 else .074,
               "f2d8af" if i==1 else GILT,"engraved" if i==1 else "brass",sides=64,axis="z")
    for k in range(12):
        a=tau*k/12
        n=np.array([sin(a),cos(a),0])
        t=np.array([cos(a),-sin(a),0])
        m.bar(n*1.29,n*2.24,.103,COPPER,"brass")
        m.oval(n*1.848+[0,0,.139],(.092,.096,.131),RED,"cinder",9,5)
        if k%3==0:
            m.hoop(n*2.234,(.39,.39),.126,IRON,"iron",sides=16,axis="z")
        for side in (-1,1):
            path=points([n*1.92+t*.25*side,n*1.44+t*.329*side,n*1.161+t*.392*side,
                        n*.674+t*.219*side,n*.448],10)
            m.tube(path,[.035,.08,.1,.115,.068,.083,.098,.063,.021,.011],GILT,"brass",6)
            if k%3!=0:
                m.tube([n*1.811+t*.281*side,n*2.22+t*.124*side,n*2.94],
                       [.22,.163,.008],"fdcc86","engraved",7,aspect=.72)
    m.write("characters/seal.glb")


def core():
    m=Model()
    m.oval((0,0,.031),(.924,.924,.725),"f6e1c4","engraved",18,12)
    for i in range(2):
        radius=.745-.217*i
        m.hoop((0,0,.47+.23*i),(radius,radius),.11 if not i else .043,GILT if not i else RED,
               "brass" if not i else "cinder",sides=32,axis="z")
    m.oval((0,0,.667),(.466,.466,.346),RED,"cinder",20,12)
    m.oval((0,0,.962),(.112,.348,.074),IRON,"iron",13,8)
    m.oval((.054,.103,1.033),(.033,.094,.048),GILT,"heat")
    m.write("characters/iris.glb")


def link():
    m=Model()
    frame=[]
    for k in (-1,1):
        for a in np.linspace(-pi/2,pi/2,9):
            frame.append((.27*k*sin(a),0,k*(.27*cos(a)+.216)))
    m.tube(frame+[frame[0]],.088,"c9b090","brass",6)
    m.write("characters/link.glb")


def shard():
    m=Model()
    for s in (-1,1):
        wave=[(s*.364*sin(i*pi/9),.0,-.22+.11*i) for i in range(10)]
        m.tube(wave,[.013,.022,.054,.076,.079,.071,.052,.044,.023,.004],"e49743","brass",6,aspect=.61)
    m.tube([(0,0,-1.473),(0,0,-.344),(0,0,.167),(0,0,1.265)],[.011,.211,.145,.016],RED,"cinder",8)
    m.write("characters/shard.glb")


if __name__=="__main__":
    wheel()
    core()
    link()
    shard()
