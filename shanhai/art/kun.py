"""The mountain-bearer. Skeleton, ridged belly, ribbon fins and gold inlay."""
from math import sin, cos, pi, tau, exp
from scipy.interpolate import PchipInterpolator
import numpy as np
from mesh import Model, rgb, norm, points, palette

m = Model()
# distance along backbone, half-beam, upper and lower outline
shape = np.array([
    [-87,.12,2,1.6],[-86.55,4,4,.7],[-85,8,6,-1],[-80,13,8.9,-4.8],
    [-70,17,11.9,-9.2],[-52,21.6,14.5,-15],[-35,23,15.95,-17.2],
    [-14,22.7,16.9,-16.35],[4,21.3,16.2,-14.4],[21,17.05,14,-10.23],
    [41,10.6,8.21,-8.31],[58,6.13,4,-5.32],[68,3.15,3.96,-2.23],
    [81,2.56,6.82,3.85],[88,.15,7.22,7.06]])
outline = PchipInterpolator(shape[:,0],shape[:,1:])
DEEP = "0e1723"
OLD = "876749"
GOLD = "ddb879"


def shell(a, z, d=0.):
    w,h,b = outline(z)
    r = (h-b)*.5
    return np.array([sin(a)*(w+d),(h+b)*.5+cos(a)*(r+d),z])


def axial(z):
    t = np.interp(z,[8,33,55,72,83],[0,1,2,3,4])
    i = min(3,int(t))
    return {"Ray"+str(i):1-t+i,"Ray"+str(i+1):t-i}


def core():
    for i,z in enumerate([0,33,55,72,83]):
        m.bone("Ray"+str(i),"Ray"+str(i-1) if i else None,(0,0,z))
    for s in [-1,1]:
        bank, colors = [], []
        zz=np.linspace(-87,88,93)
        for z in zz:
            row,c = [],[]
            for a in np.linspace(-.01,1.875,38):
                f = max(0,min(1,(z+87)/7,(88-z)/4))
                h = .12*sin(11*a+z*.09)+.046*cos(34*a-abs(z)*.27)
                row.append(shell(a*s,z,h*f))
                c.append(palette("f5f9ff",.69+.29*cos(a-.32)))
            bank.append(row)
            colors.append(c)
        m.grid(bank,colors,"scales",(2.15,8.5),s<0,[axial(z) for z in zz])
        belly = []
        for z in zz:
            row = []
            for a in np.linspace(1.865,pi+.012,81):
                f = max(0,min(1,(z+87)/10,(72-z)/42))
                h = .19*cos(a*45+z*.028)*f
                row.append(shell(a*s,z,h))
            belly.append(row)
        m.grid(belly,[[palette("9ca89f",.86+.12*cos(a*45+z*.028)) for a in np.linspace(1.865,pi+.012,81)] for z in zz],
               "hide",(4,25),s<0,[axial(z) for z in zz])
        for j in range(6):
            zs = np.linspace(-86.92,38+j*3,57)
            line = [shell(s*(1.47+j*.175+.13*sin(z*.071+j*.45)),z,.106) for z in zs]
            m.tube(line,.025 if j else .129, GOLD if not j else "cfc5b1","brass",6,[axial(z) for z in zs])
        for j in range(5):
            zs = np.linspace(-79+j,59,80)
            line = [shell(s*(1.05-.15*j+.109*sin(z*.083+j)),z,.15) for z in zs]
            m.tube(line,.061,GOLD if j%2 else "346d71","brass",6,[axial(z) for z in zs])
        eye(s)
        fin(s)
        fluke(s)
        feelers(s)


def eye(s):
    m.binding = "Ray0"
    z = -63
    origin = shell(1.398*s,z,.11)
    d = np.array([s*.963,.09,-.25])
    m.oval(origin,(2.25,2.33,4.62),DEEP,"hide",32,18)
    m.oval(origin+d*.83,(1.76,1.91,2.32),"b88637","brass",32,18)
    m.oval(origin+d*1.46,(1.21,1.478,1.69),"ffa533","heat",32,18)
    m.oval(origin+d*2.2,(.6,1.425,.61),"170e13","iron",22,13)
    m.oval(origin+d*2.66+(0,.61,-.47),(.22,.22,.25),"ffefaa","ember",16,10)
    for j in range(4):
        top = j%2==0
        path = points([shell((1.33 if top else 1.48)*s,-79,.054),
                    origin+[s*1.5,(1 if top else -1)*(1.45+.54*(j//2)),-2.5],
                    origin+[s*2.13,(1 if top else -1)*(2.01+.64*(j//2)),1],
                    shell((.98+j*.105)*s,-56,.76), shell((1.11+j*.108)*s,-39,.21)],28)
        m.tube(path,np.sin(np.linspace(.13,3.12,28))*(.59 if j<2 else .23),OLD if j<2 else GOLD,"brass",10)
    # Repeating archaic cloud motifs grow out of the natural contour.
    for i in range(9):
        z = -54+i*9.8
        ts=np.linspace(0,2.25*pi,38)
        a = 1.49-.09*(i%2)
        def scroll(t):
            return shell(s*(a+.18*(1-t/8)*sin(t)),z+4*(1-t/8)*cos(t),.215)
        m.tube([scroll(t) for t in ts], np.linspace(.165,.038,38), "6be6c3" if i%3==0 else GOLD,
               "jade" if i%3==0 else "brass",7,[axial(z)]*38)


def fin(s):
    root = "FinR" if s>0 else "FinL"
    m.bone(root,"Ray0",(s*19,-3,-36))
    m.bone(root+"B",root,(s*47,-11,-13))
    def wing(t,w,h=0.):
        x=19+55*t
        y=-4-20*t+14*t**4
        z=-28+26*t+29*t*t
        c=(3+14*max(0,sin(pi*(t**.69)))**.58)*(1-t**6)
        return np.array([s*x,y+w*3.2*(1-t)+1.58*(1-w*w)*(1-t)+h,z+w*c])
    ts = np.linspace(0,1,35)
    weights = [{root:1-t,root+"B":t} for t in np.clip((ts-.35)*3,0,1)]
    for side in [-1,1]:
        m.grid([[wing(t,w,side*(.11+2.38*(1-t))*(1-w*w)) for w in np.linspace(-1,1,21)] for t in ts],
               "ffffff" if side>0 else "a8b2b4","scales",(1.4,3.6),side*s>0,weights)
    for i in range(8):
        w = -1+.23*i
        line = [wing(t,w+.09*sin(t*6+i),2.58*(1-t)*(1-w*w)+.18) for t in ts]
        m.tube(line,np.linspace(.38,.019,len(line)) if i==0 else .073,GOLD if i%2==0 else "65bbac","brass",6,weights)


def fluke(s):
    m.binding="Ray4"
    ts = np.linspace(0,1,33)
    def point(t,w,dy):
        width = 11.7*(1-t**1.26)
        return [s*t*37,5+t*t*12+dy*(1.81-t)*(1-w*w),83+t*18+w*width+2.4*sin(t*pi)]
    for side in (-1,1):
        m.grid([[point(t,w,side) for w in np.linspace(-1,1,18)] for t in ts],"ffffff","scales",(1.4,2.8),s*side>0)
    for w in [-1,-.61,.335,.83]:
        m.tube([point(t,w,1.2) for t in ts],.112,GOLD,"brass",7)


def feelers(s):
    for i in range(2):
        start=shell(s*(1.811-.3*i),-81+8*i,.31)
        line = points([start, (s*19,-6-i*3,-71),(s*24,-13-i*4,-51),(s*34,-12+i*4,-32),
            (s*32,-16-i*5,-12),(s*39,-27+i*2,18+i*9)],43)
        names=[]
        for j in range(6):
            name="Whisk%s_%d_%d"%("R" if s>0 else "L",i,j)
            names.append(name)
            m.bone(name,names[j-1] if j else "Ray0",line[8*j])
        def bind(index):
            t = index/8
            a = min(4,int(t))
            t = min(1,t-a)
            return {names[a]:1-t,names[a+1]:t}
        m.tube(line,np.linspace(.54,.013,43),"e5d3b1","silk",9,[bind(j) for j in range(43)],(1,28))

if __name__=="__main__":
    core()
    m.write("characters/kun.glb")
