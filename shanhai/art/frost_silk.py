"""Fitted inner silk, from the neckline to the wrist, with an eased elbow seam."""
from math import sin, cos, pi
import numpy as np
from scipy.interpolate import PchipInterpolator
from mesh import points, axis_frame
from skin import falloff
from drapery import PEARL, GILT
from finery import TEAL

INK="20274c"
BLUE="405da1"
MOON="dadef4"

# Height, half width, centre Z, depth. Pattern placement is independent of the
# source mesh UVs so both sides of the crossed collar stay at the same depth.
SECTIONS=np.array([
    (1.089,.126,-.085,.099),(1.186,.109,-.088,.098),(1.221,.111,-.088,.108),
    (1.25,.118,-.091,.121),(1.293,.131,-.094,.132),(1.317,.14,-.093,.134),
    (1.359,.151,-.081,.119),(1.408,.165,-.064,.091),(1.427,.156,-.061,.079),
    (1.448,.104,-.059,.067),(1.46,.067,-.062,.056),(1.474,.04,-.065,.041)])
CUT=PchipInterpolator(SECTIONS[:,0],SECTIONS[:,1:])


def surface(y,a,over,cold):
    width,z,depth=CUT(y)
    x=(width+over)*sin(a)
    # Slight gathers where the wide sleeve meets the chest and sash.
    fold=.0029*cos(53*y+5.27*sin(a*2.1))+.0018*sin(139*y+3.6*a)
    fold*=.4+.6*abs(sin(a))**.5
    z-=cos(a)*(depth+over+fold)
    z-=.008*sin(a*2.8)**2*np.exp(-((y-1.318)*19)**2)*max(0,cos(a))
    return np.array((x,y,z+(.0 if cold else .069)))


def lining(y):
    t=falloff(1.106,1.25,y)
    return {"Spine":1-t,"Chest":t}


def collar(m,s,cold):
    left=s<0
    start=1.169 if left else 1.271
    end=1.464
    ys=np.linspace(start,end,47)
    pattern=points([(-1.143 if left else -.115,),(-.472 if left else .056,),
                    (-.089 if left else .176,),(.181 if left else .324,),
                    (.364 if left else .422,),(1.31,)],len(ys))
    rows=[]
    for j,y in enumerate(ys):
        width=.132+.206*falloff(1.404,1.461,y)
        rows.append([surface(y,s*(pattern[j,0]+u*width),(.012 if left else .007)+.002*(1-abs(u)),cold)
                     for u in np.linspace(-1.,1.,11)])
    bind=[lining(y) for y in ys]
    dye=(INK if left else BLUE) if cold else ("912036" if left else "c9423e")
    m.grid(rows,dye,"brocade_red",(.16,.74),flip=s<0,bone=bind)
    for i in [0,2,-1]:
        m.tube([r[i] for r in rows],.0011 if i==2 else .0019,GILT if i!=2 else MOON,"brass",6,bind)


def blouse(m,cold):
    heights=np.linspace(1.09,1.474,61)
    arc=np.linspace(-pi,pi,75)
    m.grid([[surface(y,a,0.,cold) for a in arc] for y in heights],MOON if cold else "fff0da","satin",(2.1,1.21),
           bone=[lining(y) for y in heights],ring=True)
    if cold:
        m.binding="Neck"
        m.loft([(1.435,.055,.056,0,-.065),(1.51,.042,.047,0,-.067),
                (1.566,.053,.052,0,-.084)],"d9aaa0","plain",27)
    for s in [1,-1]:
        collar(m,s,cold)
        p=points([(1.243,.84),(1.315,.67),(1.378,.655),(1.431,.686)],24)
        line=[surface(y,s*a,.0019,cold) for y,a in p]
        m.tube(line,.0013,GILT,"brass",5,[lining(y) for y,_ in p])
        m.binding="Chest"
        pin=line[17]
        m.oval(pin,(.012,.014,.005),GILT,"brass",12,6)
        m.oval(pin+[0,0,-.005],(.006,.009,.004),TEAL,"jade",10,6)


def sleeve(m,s,side,cold):
    arm="Arm"+side
    elbow="Fore"+side
    top=m.pivots[arm][1]
    axis=m.pivots[elbow][1]-top
    x,z=axis_frame(axis)
    rows=[]
    binds=[]
    for t in np.linspace(-.142,1.112,43):
        w=falloff(.79,1.23,t)
        binds.append({arm:1-w,elbow:w})
        row=[]
        cap=np.sqrt(max(.0001,1.-(min(t,0.)/.142)**2))
        radius=.055+.008*cos((t+.095)*pi)-.006*falloff(.947,1.1,t)+.011*falloff(.46,.942,t)
        for a in np.linspace(-pi,pi,33):
            crimp=.0036*sin(24*t+2*sin(2*a))+.0025*sin(16*t+2*a)
            r=cap*(radius+.003*sin(a*7+2.*t)+crimp*falloff(.27,.9,t))
            row.append(top+axis*t+(x*cos(a)+z*sin(a))*r)
        rows.append(row)
    m.grid(rows,MOON if cold else "fff0da","satin",(.9,.46),ring=True,bone=binds)
    for j in [19,36,38,41]:
        m.tube(rows[j],.0036 if j==38 else .0017,GILT,"brass",6,binds[j])


def pauldron(m,s,side):
    # The inside lip remains under the collar. A second overlapping scale
    # takes most of the shoulder movement, like feathers on the folded wing.
    arm="Arm"+side
    for j in [1,0]:
        def feather(t,a):
            u=.37*j+t*(1-.29*j)
            angle=.18+(u-.31)*1.99
            r=.078+.023*sin(pi*t)-.014*j
            x=.084+.144*u+.014*sin(u*pi)+(.02-.011*j)*t**3*cos(a*2)
            y=1.461+.026*sin(u*pi)-.091*u**3-.028*j-.021*t**3*cos(2*a)
            z=-.061-.013*s*u+.006*sin(3*t)
            fall=r*.786*(1-cos(a))
            return (s*(x-fall*sin(angle)),y-fall*cos(angle),z+r*sin(a))
        ts=np.linspace(0,1,25)
        arc=np.linspace(-1.557,1.557,35)
        weights=(.077+.73*ts**1.4 if not j else .52+.48*ts)
        bind=[{arm:k,"Chest":1-k} for k in weights]
        rows=[[feather(t,a) for a in arc] for t in ts]
        m.grid(rows,"414c7c" if j else "93b5d8","enamel",(.87,.44),bone=bind,flip=s>0)
        for k in [0,3,21,24]:
            m.tube(rows[k],.0031 if k==24 else .0016,GILT if k in (3,21) else PEARL,"brass",6,bind[k])
        for i in [0,-1]:
            m.tube([r[i] for r in rows],.0023,PEARL,"steel",6,bind)
        if not j:
            for a in [-1.13,-.79,-.456,.0,.456,.79,1.13]:
                spine=[feather(t,a*(.51+.49*t)) for t in ts]
                m.tube(spine,np.linspace(.0025,.00064,len(ts)),PEARL,"brass",5,bind)
                m.oval(spine[17],(.0037,.0032,.0037),TEAL,"jade",8,4,bind[17])
            for a in [-1.,1.]:
                pin=feather(.234,a)
                m.oval(pin,(.014,.012,.012),GILT,"brass",14,7,bind[6])
                m.oval((pin[0],pin[1]+.003,pin[2]+a*.006),(.01,.01,.011),TEAL,"jade",12,7,bind[6])


def leggings(m,s,side):
    # Match the high boots at the top of their retained leather shaft.
    right=s>0
    profile=points([(.506,.036,.041,.228 if right else .083,-.037),
                    (.551,.062,.081 if right else .071,.222 if right else .085,-.047),
                    (.603,.07,.093 if right else .073,.201 if right else .085,-.058),
                    (.72,.078,.096,.164 if right else .084,-.079),
                    (.85,.089,.109,.121 if right else .082,-.094),
                    (.972,.097,.116,.081,-.093),(1.103,.075,.091,.066,-.086)],36)
    bind=[]
    for y,*_ in profile:
        knee=1.-falloff(.406,.592,y)
        belt=falloff(.845,1.031,y)
        bind.append({"Shin"+side:knee,"Thigh"+side:1-belt-knee,"Hips":belt})
    m.loft([(y,rx,rz,s*x,z) for y,rx,rz,x,z in profile],INK,"twill",26,(.84,1.33),bone=bind)
    for i in [5,7,10]:
        y,rx,rz,x,z=profile[i]
        m.hoop((s*x,y,z),(rx+.002,rz+.003),.0021,PEARL if i!=7 else GILT,"brass",bind[i],24)
