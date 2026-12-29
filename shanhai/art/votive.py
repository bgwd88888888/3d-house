"""Temple astrolabe, suspended chimes, silk votives and the stone threshold."""
from math import pi, sin, cos, tau
from random import Random
import numpy as np
from mesh import Model, points, palette
from architecture import SUN, JADE, GILT, DARK, beam

BRONZE="835832"
CELADON="3e8882"


def astrolabe():
    # Sighting ring faces south. Its axis stays clear of the flying approach.
    m=Model()
    def at(a,r,z=0):
        return np.array([r*sin(a),r*cos(a),z])
    def arc(a,b,r,z,count=65):
        return [at(t,r,z) for t in np.linspace(a,b,count)]
    def disk(r,t,c,mat):
        m.tube(arc(0,tau,r,0,185),t,c,mat,12,uv=(1,16))
    disk(13.6,.53,"49716b","brocade")
    disk(12.9,.097,GILT,"brass")
    disk(14.19,.088,GILT,"brass")
    disk(12.25,.059,SUN,"brass")
    disk(11.698,.029,"e8ad62","tuning")
    disk(14.88,.071,SUN,"brass")
    for i in range(36):
        a=i*tau/36
        length=.069
        m.tube(arc(a-length,a+length,13.57,.497,13),.053,SUN,"brass",6)
        for u in (-1,1):
            m.tube(arc(a-length,a+length,13.57+u*.324,.399,13),.031,GILT,"brass",6)
        for j in range(5):
            t=a+j*tau/180
            beam(m,at(t,12.38),at(t,12.725 if j==0 else 12.551),.03,SUN,"brass",5)
        if i%3:
            m.bar(at(a,14.17),at(a,14.88),.039,SUN,"brass",7)
            m.oval(at(a,14.55),(.139,.139,.161),SUN,"brass",10,7)
            continue
        n=3.69 if i%9==0 else 1.41
        for u in (-1,1):
            curve=points([at(a+.12*u,14.22),at(a+.06*u,14.49,.16),
                     at(a+.03*u,14.67+n*.61,.065),at(a,14.88+n)],14)
            m.tube(curve,np.linspace(.238,.024,14),BRONZE,"brocade",9)
            m.tube(curve+[0,0,.135],np.linspace(.067,.013,14),SUN,"brass",6)
            m.tube(arc(a,a+.126*u,14.455,.069,9),.039,SUN,"brass",6)
        m.bar(at(a,13.27),at(a,14.9+n*.72),.17,JADE,"brocade",7)
        for k in range(2):
            m.tube([at(a+.044*u,13.602+.636*v,.58+k*.11) for u,v in [(1,0),(0,-1),(-1,0),(0,1),(1,0)]],
                   .088-k*.042,GILT if not k else SUN,"brass",8)
        m.oval(at(a,13.594,.514),(.406,.406,.182),CELADON,"tuning",14,8)
        beam(m,at(a,12.24,0),at(a,12.93,0),.118,BRONZE,"brass")
    m.write("landscape/astrolabe.glb")


def streamer(m,start,width,length,ink):
    rows=[]
    for t in np.linspace(0,1,37):
        row=[]
        for u in np.linspace(-1,1,10):
            point=[u*width*.5,-length*t+width*.39*t**10*abs(u),
                   width*(.069*cos(u*6+t*4)+.114*sin(u*1.51-t*4))]
            row.append(start+np.array(point))
        rows.append(row)
    m.grid(rows,ink,"votive",flip=True)


def gate_silks():
    m=Model()
    for sign in [-1,1]:
        x=sign*4.149
        base=(x,5.03,.016)
        beam(m,base,(x,5.73,.016),.052,DARK)
        for j in [-1,1]:
            beam(m,base,(x+.459*j,5.03,.016),.054,SUN,"brass")
            m.oval((x+.493*j,5.03,.016),(.083,.086,.083),GILT,"brass")
        streamer(m,np.array(base),.755,4.177,"8e2021")
        streamer(m,np.array([x+sign*.52,5.,.03]),.179,3.472,"c66c3d")
        streamer(m,np.array([x-sign*.529,4.928,.05]),.112,2.408,"bb291e")
    m.write("landscape/votives.glb")


def garland():
    m=Model()
    rng=Random(4129)
    for link in range(2):
        def sag(x):
            return 3.469-((.76 if link else .44)+.148*x)*cos(x*pi*.25)
        line=[(x,sag(x),1.944+link*.112) for x in np.linspace(-2,2,55)]
        m.tube(line,.013,DARK,"hide",6)
        m.tube(np.array(line)+[0,.021,0],.005,SUN,"brass",5)
        for i in range(1,12):
            x=4.*(i+rng.uniform(-.22,.22))/12.-2.
            start=np.array([x,sag(x),1.944+link*.112])
            m.oval(start,(.043,.036,.042),SUN,"brass",10,6)
            beam(m,start,start-[0,.143,0],.009,BRONZE,"brass")
            if (i+link)%3:
                streamer(m,start-[0,.115,0],rng.uniform(.055,.114),rng.uniform(.29,.76),
                         rng.choice(["cfa25c","aa2921","891e16","c09858"]))
            else:
                m.loft([(start[1]-height,w,w,x,start[2]) for height,w in
                       [(.289,.116),(.255,.093),(.165,.081),(.114,.036),(.106,.009)]],
                       GILT,"brocade",15)
                m.hoop(start-[0,.289,0],(.116,.116),.008,SUN,"brass",sides=16)
                beam(m,start-[0,.286,0],start-[0,.423,0],.007,DARK)
                m.oval(start-[0,.431,0],(.028,.036,.025),SUN,"brass",9,5)
    m.write("landscape/garland.glb")


if __name__=="__main__":
    astrolabe()
    gate_silks()
    garland()
