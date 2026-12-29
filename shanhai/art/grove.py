"""Old flowering trees, scarlet-leaf canopies and windswept mountainside vegetation."""
from math import sin, cos, pi, tau
from random import Random
import numpy as np
from mesh import Model, norm, palette, points, rgb


def bough(model, rng, start, radius, height, angle, kind, size):
    push=np.array([sin(angle),0,cos(angle)])*radius
    end=start+push+[0,height,0]
    curve=points([start,start+.185*push+[.039,.453*height,.189],start+push*.49+[.01,.49*height,.07],
                  end-push*.13+[.07,-.086,.1],end],11)
    model.tube(curve,np.linspace(size,.008,11),palette("a8998a",rng.uniform(.71,.95)),"wood",8,uv=(.63,1.2))
    for j in range(4):
        side=angle+(-1)**j*rng.uniform(.42,1.14)
        p=curve[5+j]
        axis=np.array([sin(side),rng.uniform(.05,.59),cos(side)])
        tip=p+axis*rng.uniform(.92,1.47)
        model.tube([p,(p+tip)*.5+[0,.129,.03],tip],[size*.48,size*.28,.005],"726058","wood",5)
        for k in range(3):
            a=rng.uniform(-pi,pi)
            h=rng.uniform(.33,1.29)
            w=rng.uniform(.92,1.485)
            xrad=w*np.array([sin(a),rng.uniform(-.23,.25),cos(a)])
            yrad=.64*w*np.array([cos(a)*sin(h),cos(h),-sin(a)*sin(h)])
            center=tip+axis*rng.uniform(-.54,.35)
            top=center+yrad
            bottom=center-yrad
            model.grid([[bottom-xrad,bottom+xrad],[top-xrad,top+xrad]],
                       [palette("efd4c9",rng.uniform(.61,.91)),rgb("fff5ec")],kind)


def tree(seed,kind):
    m=Model()
    rng=Random(seed)
    line=points([(0,-.49,0),(-.19,.386,.07),(.23,1.883,.194),(.18,2.483,-.291),
                 (.723,3.061,-.248),(1.35,4.612,.275),(.879,5.711,.66),(1.96,6.268,.59)],26)
    color="8a766a"
    m.tube(line,np.linspace(.452,.054,26),color,"wood",12,uv=(2,4.6))
    for n in range(11):
        a=tau*n/11
        m.tube([[sin(a)*r,y,-cos(a)*r] for r,y in [(1.54,-.096),(.866,.03),(.305,.15),(.19,.80)]],
                [.036,.084,.216,.111],color,"wood",7)
    for n in range(16):
        step=int(6.0+n*1.23)
        bough(m,rng,line[step],rng.uniform(3.45,5.05)*(1.-.55*step/25.),rng.uniform(1.33,2.4),n*2.4+seed,kind,.192*(1.-.6*step/25.))
    m.write("landscape/"+kind+".glb")


def bamboo():
    m=Model()
    rng=Random(783)
    for i in range(7):
        a=i*2.4
        v=np.array([sin(a),0,cos(a)])
        h=rng.uniform(3.6,7.32)
        start=v*rng.uniform(.29,.972)
        axis=np.array([0,1,0])+v*rng.uniform(.078,.231)
        steps=12
        for j in range(steps):
            p=start+axis*(j*h/steps)
            q=start+axis*((j+1)*h/steps)
            r=.065-.043*j/steps
            m.tube([p,p+axis*.042,p+axis*.069,q],[r*.88,r*1.24,r,.92*r],
                   [rgb("3b5543"),rgb("adac64"),rgb("466442"),rgb("647d4a")],"grass",6)
            if j<4 or rng.random()<.43: continue
            tip=q+np.array([rng.uniform(-.64,.64),.21,rng.uniform(-.83,.71)])
            m.tube([p,q,tip],[.024,.014,.003],"414428","grass",4)
            for k in range(16):
                rot=k*2.4
                normal=np.array([cos(rot),0,-sin(rot)])*.033
                leaf=np.array([sin(rot),rng.uniform(-1.,1.),cos(rot)])*rng.uniform(.22,.62)
                mid=tip+leaf*.44+[0,.047,0]
                m.grid([[tip-normal*.11,tip+normal*.11],[mid-normal,mid+normal],
                        [tip+leaf-normal*.013,tip+leaf+normal*.013]],
                       [rgb("374829"),rgb("638143"),rgb("9da54a")],"grass")
    m.write("landscape/bamboo.glb")


def ice():
    m=Model()
    rng=Random(118)
    for j in range(12):
        a=j*2.44
        h=rng.uniform(1.193,5.34)
        r=h*rng.uniform(.097,.19)
        k=rng.uniform(.0,2.1)
        m.loft([(-.52,r,r),(h*.62,.92*r,.92*r),(.89*h,.84*r,.84*r),(h,.001,.001)],
               [rgb("26496b"),rgb("368db9"),rgb("8accdb"),rgb("e2ffff")],"frost",5,
               warp=lambda p,t,i: (p[0]+sin(a)*(k+p[1]*.229),p[1]+.156*cos(2*t),p[2]+cos(a)*(k+p[1]*.229)))
    m.write("landscape/ice.glb")


def bamboo_scroll():
    m=Model()
    for s in (-1,1):
        x=s*.186
        m.bar((x,.414,0),(x,-.386,0),.049,"7c3927","lacquer",12)
        for j in (-1,1):
            m.oval((x,j*.378,0),(.058,.049,.058),"dfa755","brass",10,5)
    for i in range(15):
        x=(i-7)*.024
        m.box((x,0,.02*cos(i*.48)),(.023,.605,.027),"f3cca2","paper")
    for h in (-.231,.231):
        m.tube([(x,h,.043+.023*cos(7*.48+x*20)) for x in np.linspace(-.22,.22,15)],.018,"b8371c","silk",7)
    m.hoop((0,0,.057),(.099,.127),.013,"f2b968","brass",axis="z")
    m.oval((0,0,.076),(.058,.072,.031),"9bfff5","jade")
    m.write("landscape/manuscript.glb")


if __name__=="__main__":
    tree(9,"prunus")
    tree(5,"maple")
    bamboo()
    ice()
    bamboo_scroll()


def beacon():
    m=Model()
    m.loft([(-.18,.458,.458),(.121,.438,.438),(.232,.286,.286),(.315,.392,.392),
            (.362,.234,.234),(.758,.166,.166),(.839,.27,.27),(.902,.397,.397),(.981,.318,.318)],
           "beae9a","stone",8,uv=(1.73,1.46))
    m.loft([(.952,.223,.223),(1.081,.25,.25),(1.442,.224,.224)],"eea247","paper",8)
    for i in range(6):
        a=i*tau/6
        x,z=sin(a)*.253,cos(a)*.253
        m.bar((x,.908,z),(x,1.478,z),.029,"3f423b","brass",5)
    m.loft([(1.37,.408,.408),(1.431,.559,.559),(1.451,.472,.472),(1.619,.157,.157),(1.757,.036,.036)],
           "7e887a","stone",8,uv=(1.36,.72),warp=lambda p,a,i:(p[0],p[1]+.026*cos(a*4),p[2]))
    m.oval((0,1.729,0),(.084,.112,.084),"dfa55f","brass",8,5)
    m.write("landscape/beacon.glb")


if __name__=="__main__":
    beacon()
