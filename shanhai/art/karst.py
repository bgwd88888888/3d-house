"""Weathered granite columns. Broad crests carry small pine forests above cloud level."""
from math import sin,cos,pi,tau
from random import Random
import numpy as np
from mesh import Model,palette


def spine(m,rng,x,z,radius,height,main=False):
    steps=63 if main else 23
    angles=np.linspace(-pi,pi,steps+1)
    phase=rng.random()*tau
    strata=[(-.076,1.37),(.18,1.14),(.302,1.01),(.522,.82),(.575,.85),(.633,.69),
            (.75,.655),(.794,.682),(.798,.648),(.891,.553),(.94,.435),(.966,.383),
            (.971,.293),(.987,.24),(.991,.169),(1.,.037),(1.001,.001)]
    noise=[rng.uniform(-.081,.085) for n in angles]
    grid,colors=[],[]
    for i,(y,w) in enumerate(strata):
        row,tints=[],[]
        factor=max(0.,min(1.,(1.-y)*5.))
        for n,a in enumerate(angles):
            crest=.092*cos(a*3.6+phase+y)+.086*sin(a*5.1+phase+.29*y)
            crack=noise[n]+.052*cos(a*11+phase-.43*y)
            etch=.035*sin(a*17+phase+.4*y)+.032*cos(a*14+phase-2*y)
            d=radius*w*(1.+crest+crack+etch+rng.uniform(-.028,.022))
            q=y+.032*factor*sin(a*4.+phase)+rng.uniform(-.011,.011)*factor
            dx=(.18*cos(y*6.+phase)+.068*sin(a*3.5+phase))*factor
            dz=.199*sin(y*3.4+phase)*factor
            row.append((x+d*sin(a)+dx*radius,q*height,z-d*cos(a)+dz*radius))
            moss=i in [6,7,10,11,12] or i>13
            tint=palette("93a16a" if moss else "dbe0ec",.823+.96*(crack+etch)+rng.uniform(-.141,.152))
            tints.append(tint)
        row[-1]=row[0]
        grid.append(row)
        colors.append(tints)
    m.grid(grid,colors,"granite",(5,9),ring=True)


def karst(k):
    m=Model()
    rng=Random(19044+k)
    spine(m,rng,0,0,1.18,1,True)
    for i in range(13):
        a=2.4*i+k*.314
        d=rng.uniform(.46,.92)
        r=rng.uniform(.154,.392)
        h=rng.uniform(.59,.973)
        spine(m,rng,d*sin(a),d*cos(a),r,h)
    m.write("landscape/karst%d.glb"%k)


if __name__=="__main__":
    for i in range(3):
        karst(i)
