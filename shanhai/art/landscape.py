"""Hand-built geology, pines, wildflowers and stonework for the cloud islands."""
from math import pi, sin, cos, tau, sqrt
from random import Random
import numpy as np
from mesh import Model, rgb, palette, points, mix
from architecture import lantern, SUN, GILT


def massif(m,name,seed,island):
    rng = Random(seed)
    count = 96 if island else 44
    wobble = [rng.uniform(-.12,.12) for _ in range(count)]
    p = rng.random()*pi
    grid=[]
    colors=[]
    prof = [(-1.88,.035),(-1.67,.167),(-1.192,.414),(-.838,.64),(-.696,.68),(-.47,.884),
            (-.24,.907),(-.175,.99),(-.084,1.027),(-.024,1.008),(.0001,1.)] if island else [
            (-.026,1.061),(.091,.883),(.28,.691),(.44,.655),(.512,.566),(.67,.555),(.81,.459),
            (.923,.395),(.96,.349),(.996,.19),(1,.003)]
    for i,(y,r) in enumerate(prof):
        row=[]
        tint=[]
        for k,a in enumerate(np.linspace(-pi,pi,count+1)):
            w=wobble[k%count]
            t=i/(len(prof)-1)
            amp = min(1,(1-t)*3.33) if island else 1
            h = (sin(9*a+p+.44*y)*.097+w+.073*cos(4*a+1.114*y)+.027*sin(a*17+p)+rng.uniform(-.039,.039))*amp
            d = r*(1+h)
            off = .095*cos(y*4+p)*amp
            height = y + (.083*amp if island else .037*(1-t*.69))*rng.uniform(-1,1)
            row.append((d*sin(a)+off,height,-d*cos(a)+amp*sin(y*4+p)*.078))
            tint.append(palette("d6d1be" if i<len(prof)-2 else "bac392",
                         .70+min(.34,h*.88)+rng.uniform(.04,.19)))
        row[-1]=row[0]
        grid.append(row)
        colors.append(tint)
    m.grid(grid,colors,name,(11,5),ring=True)
    if island:
        for _ in range(26):
            i=rng.randrange(count)
            x,y,z=grid[rng.randrange(3,9)][i]
            y-=.11
            d=rng.uniform(.022,.102)
            m.loft([(y-d*3,d*.15,d*.09,x,z),(y,d,d,x,z),(y+d,d*.5,d*.84,x,z)],"acaa9a",name,7)
    else:
        for k in range(15):
            a=k*2.4
            r=rng.uniform(.17,.6)
            x=r*sin(a)
            z=r*cos(a)
            d=rng.uniform(.098,.314)
            h=1.075-r*.455+rng.uniform(-.206,.12)
            m.loft([(0,d,d,x,z),(.544*h,d*1.21,d*.88,x,z),(.89*h,d*.74,d*.88,x-.044,z),
                    (.99*h,.34*d,d*.48,x-.062,z),(h,.01,.01,x-.034,z)],
                  "938e7a",name,11,(3.5,5))
    m.write("landscape/"+("island" if island else "peak")+str(seed)+".glb")


def tree(seed):
    m=Model()
    rng=Random(seed)
    stem=[(0,-.76,0),(.13,.74,.095),(.29,2.36,-.156),(-.177,3.96,-.031),
          (.656,5.783,.2),(1.51,6.72,.31),(2.47,7.376,-.25)]
    line=points(stem,28)
    m.tube(line,[.451*(1-t*.956)+.027*cos(23*t) for t in np.linspace(0,1,28)],
           "e9d6cd","wood",13,uv=(2,6))
    for k in range(9):
        a=tau*k/9
        m.tube([[sin(a)*r,y,-cos(a)*r] for r,y in [(1.621,-.25),(.832,.08),(.31,.149),(.24,.868)]],
                [.05,.118,.195,.093],"eedbc6","wood",7)
    def cluster(pos,rad,rot):
        for step in range(4):
            a=rot+step*1.242
            h=rng.uniform(.3,.92)
            c=rad*np.array([sin(a),rng.uniform(-.19,.19),-cos(a)])
            b=rad*.67*np.array([cos(a)*cos(h),sin(h),sin(a)*cos(h)])
            m.grid([[pos-c-b,pos+c-b],[pos-c+b,pos+c+b]],palette("e5f0e1",rng.uniform(.8,1.26)),"foliage")
    for i,t in enumerate(np.linspace(.39,.985,16)):
        x,y,z=line[int(t*27)]
        a=t*63+seed
        length=rng.uniform(2.5,4.35)*(1.38-.68*t)
        v=np.array([sin(a),.0,cos(a)])
        start=np.array([x,y,z])
        end=start+v*length
        line_b=points([start,start+.246*v*length+[0,.48,0],start+.557*v*length+[0,.53,.23],
                       end-v*.61+[0,.996,0],end+[0,1.021,0]],8)
        m.tube(line_b,np.linspace(.196*(1.5-t),.023,8),"ead2bb","wood",9,uv=(.46,2.3))
        for k in range(4):
            u=v*rng.uniform(.32,.76)+np.array([cos(a),0,-sin(a)])*rng.uniform(-1.19,1.19)
            b=line_b[3+k]
            tip=b+u+[0,rng.uniform(.55,.91),0]
            m.tube([b,b+u*.82+[0,.23,0],tip],[.073,.044,.017],"e6d0be","wood",6)
            cluster(tip,rng.uniform(1.1,1.81),a+.79*k)
    cluster(line[-1],1.77,.3)
    m.write("landscape/pine%d.glb"%seed)


def meadow():
    m=Model()
    r=Random(12343)
    for n in range(143):
        x=r.uniform(-1,1)
        z=r.uniform(-1,1)
        h=r.uniform(.08,.288)
        cl=r.choice(["9da840","66722d","74772c","a7ab48","898636"])
        for i in range(3):
            a=r.random()*tau
            w=r.uniform(.009,.023)
            flank=w*np.array([sin(a),0,-cos(a)])
            tip=h*np.array([.559*cos(a),1,.559*sin(a)])
            p=np.array([x,-.023,z])
            m.grid([[p-flank,p+flank],[p+tip*.41-flank,p+tip*.41+flank],
                    [p+tip-flank*.036,p+tip+flank*.036]],
                   [rgb("39442a"),rgb(cl),rgb("d7cc79")],"grass")
        if n%6==1:
            cen=np.array([x,h*1.394,z])
            m.tube([p,cen],.005,"516c27","grass",4)
            for a in np.linspace(0,tau,6)[:-1]:
                delta=np.array([.036*cos(a),.01,.036*sin(a)])
                width=np.array([.018*sin(a),0,-.018*cos(a)])
                m.grid([[cen,cen+width*.5],[cen+delta-width,cen+delta+width]],"fff9da" if n%4 else "e29d20","grass")
            m.oval(cen,(.013,.013,.013),"ffbd3d","grass",5,3)
    m.write("landscape/meadow.glb")


def bridge():
    m=Model()
    stone="c2b5a1"
    stairs=49
    height=lambda z: (-z-19)*8/41
    for i in range(stairs):
        z=-19-(i+.5)*41/stairs
        y=height(z)
        m.box((0,y-.312,z),(6.64,.708,41/stairs+.005),palette("d6c5ae",.94+.04*sin(i*123)),"slab",uv=(2.68,.39))
    for s in (-1,1):
        for i in range(4):
            z0=-19-i*10.25
            grid=[]
            for t in np.linspace(0,1,19):
                z=z0-t*10.25
                grid.append([(x,height(z)+h,z) for x,h in [(3.24*s,-.4),(3.24*s,-1.256-4.4*(1-sin(pi*t)**.5)),
                                                          (0,-1.256-4.4*(1-sin(pi*t)**.5))]])
            m.grid(grid,stone,"brick",(1.6,4))
            m.tube([row[1] for row in grid],.248,"a4957e","stone",6)
        for i in range(13):
            z=-19-i*41/12
            y=height(z)
            x=s*3.051
            m.box((x,y-.286,z),(.493,.65,41/12+.003),stone,"stone",uv=(1,3))
            if (i+int(s*3))%7==0:
                continue
            m.box((x,y+.511,z),(.449,1.15,.466),stone,"stone")
            for k in [.116,.914,1.175]:
                m.box((x,y+k,z),(.566,.114,.566),stone,"stone")
            m.oval((x,y+1.32,z),(.235,.166,.235),stone,"stone",7,4)
            if i%3==0:
                m.bar((x,y+1.292,z),(x,y+2.095,z),.063,GILT,"brass")
                lantern(m,x,y+1.89,z,.236)
    for i in range(1,4):
        z=-19-i*10.25
        m.loft([(height(z)+h,x,w,0,z) for x,w,h in [(.126,.176,-14),(2.6,1.189,-6),(3.951,1.544,-4),(4.15,1.786,-2)]],stone,"cliff",9,(3,3))
    m.write("landscape/bridge.glb")


def courtyard():
    m=Model()
    radial=np.linspace(-pi,pi,129)
    strip=[[np.array([r*sin(t),-.004,r*cos(t)]) for t in radial] for r in [.0001,12.04]]
    uv=[[(.5+p[0]/24.1,.5+p[2]/24.1) for p in row] for row in strip]
    m.grid(strip,"ffffff","disc",tex=uv,ring=True)
    for rad in [11.735,11.96,12.02]:
        m.hoop((0,.004,0),(rad,rad),.037 if rad<11.9 else .049,GILT,"brass",sides=96)
    for a in np.linspace(0,tau,65)[:-1]:
        m.grid([[(r*sin(u),.005,-r*cos(u)) for r in [11.746,11.94]] for u in [a-.039,a+.039]],SUN,"brocade")
    m.write("landscape/court.glb")


if __name__=="__main__":
    for k in range(2):
        massif(Model(),"cliff",k,True)
        massif(Model(),"granite",k,False)
        tree(k)
    bridge()
    courtyard()
    meadow()
