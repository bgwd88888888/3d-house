"""Small meadow plants, lotus beds and the weathered paths at the shrines."""
from math import cos, sin, tau
from random import Random
import numpy as np
from mesh import Model, palette, rgb

UP=np.array([0.,1.,0.])


def radial(angle):
    return np.array([cos(angle),0,sin(angle)])


def corolla(model, center, size, hue, count, tilt, rotation=0.):
    for i in range(count):
        angle=rotation+i*tau/count
        axis=radial(angle)*size
        side=radial(angle-1.571)*size*3.61/count
        rows=[]
        for reach,width,lift in ((.06,.19,.03),(.52,1.02,.22),(.87,.68,.67),(1.,.045,1.)):
            mid=center+axis*reach+UP*size*tilt*lift
            curl=UP*width*size*.126
            rows.append([mid-side*width+curl,mid,mid+side*width+curl])
        model.grid(rows,[rgb("ffc863"),rgb("fff4de"),rgb(hue),palette(hue,.82)],"flora")
    model.oval(center+UP*.13*size,(.27*size,.17*size,.27*size),"ffb336","flora",7,4)


def lotus():
    m=Model()
    for index,(x,z,r,h) in enumerate([(-.17,.194,.361,.043),(.29,.08,.229,.065),
                                       (.31,-.379,.33,.038),(-.51,-.305,.212,.051)]):
        rows=[]
        for j in [.015,.31,.67,.92,1.]:
            row=[]
            for a in np.linspace(.04,tau-.16,23):
                ripple=(sin(a*6+1.)+cos(a*4))*.013*j
                wave=(r*.16*j**4+ripple+cos(a)*r*.095*j)
                row.append(np.array([x,h+wave,z])+radial(a+index*2.3)*j*(r+ripple))
            rows.append(row)
        colors=[rgb(c) for c in ("9fb85e","6a9746","3f7750","4d9152","91aa56")]
        m.grid(rows,np.array(colors)*(.92+.08*index),"flora")
    for i,(x,z,y,size) in enumerate(((.047,-.12,.43,.184),(-.24,-.26,.289,.106))):
        tip=np.array((x,y,z))
        m.tube([(x+.125,-.085,z+.11),(x+.03,.185,z-.028),tip],.012,"729e48","flora",6)
        corolla(m,tip,size,"fa7191",9,.39+i*.82)
        corolla(m,tip+UP*.012,size*.77,"ff9aa8",7,1.1+i*.96,.57)
    m.write("landscape/lotus.glb")


def tuft(autumn):
    m=Model()
    rng=Random(625 if autumn else 682)
    for cluster in range(17):
        center=radial(rng.random()*tau)*rng.uniform(.02,1.27)-UP*.058
        height=rng.uniform(.147,.325)
        for j in range(7):
            a=tau*j/7.+rng.random()
            p=center+radial(a)*rng.random()*.133
            side=radial(a+1.571)*rng.uniform(.006,.018)
            h=height*rng.uniform(.68,1.24)
            d=radial(a)*rng.uniform(.2,.71)*h
            mid=p+UP*h*.66+d*.26
            tip=p+UP*h+d
            color="b2933b" if autumn else "7a9d43"
            grad=[rgb("313c21"),palette(color,rng.uniform(.55,1.15)),rgb("ecd580" if autumn else "c3d36b")]
            m.grid([[p-side,p+side],[mid-side*.56,mid+side*.56],[tip-side*.032,tip+side*.032]],grad,"flora")
        if cluster%3: continue
        top=center+UP*height*1.74+radial(cluster)*height*.32
        m.bar(center,top,.006,"5f7128","flora",4)
        if autumn:
            for j in range(4):
                side=radial(1.71*j)*.015
                root=top-UP*.136
                mid=top+radial(j*1.71)*.033
                end=mid+radial(j*1.71)*.037+UP*.096
                m.grid([[root-side*.25,root+side*.25],[mid-side,mid+side],[end-side*.03,end+side*.03]],
                       [rgb("8c692c"),rgb("f3cf85"),rgb("ffeece")],"flora")
        else:
            corolla(m,top,.047,"eeeaff" if cluster%2 else "b690f7",5,.27)
    m.write("landscape/"+("reed" if autumn else "aster")+".glb")


def step():
    m=Model()
    rng=Random(738)
    base=np.array([[-.47,-.51],[-.51,.17],[-.39,.48],[.36,.501],[.49,.33],[.488,-.39],[.21,-.48]])
    for j in range(3):
        x=(j-1)*.926
        contour=np.array([(x+a*.903+rng.uniform(-.019,.019),.0,b*.752+rng.uniform(-.014,.014)) for a,b in base])
        n=len(contour)
        center=np.array([x,.0,0.])
        inner=center+(contour-center)*.89
        shade=palette("a6a498",rng.uniform(.74,1.17))
        for k in range(n):
            strip=[k-1,k]
            m.grid([contour[strip]-.076*UP,contour[strip]-.016*UP,inner[strip]+.014*UP],
                   [shade*.37,shade*.65,shade],"stone",uv=(.145,.041))
            v=np.array([inner[strip],center+(inner[strip]-center)*.001])+UP*.014
            m.grid(v,shade,"stone",tex=v[:,:,[0,2]]*.374)
    m.write("landscape/skipping.glb")


if __name__=="__main__":
    tuft(False)
    tuft(True)
    lotus()
    step()
