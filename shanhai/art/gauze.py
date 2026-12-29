"""Water sleeves, trailing silk and a thin outer skirt. One metre per unit."""
from math import cos, sin, pi
import numpy as np
from drapery import chain, cloth, gathers, GILT, PEARL
from hero import smooth_binds
from mesh import mix, points, rgb


def trail(m, s, side, cold, cuff=False):
    # These patterns hang along -Y in the bind pose. Positions and twist are
    # solved from the moving shoulder or elbow, independently of the long skirt.
    if cuff:
        joint="Fore"+side
        origin=m.pivots[joint][1]*.669+m.pivots["Hand"+side][1]*.331
        tag,count="Sleeve",12
        length=(.754 if cold else .709)-s*.091
    else:
        joint="Chest"
        origin=np.array((.142*s,1.431,.018 if cold else .112))
        tag,count="Silk",19
        length=(1.931 if cold else 1.821)-s*(.151 if cold else .173)
    rows=4*(count-1)+1
    bind=chain(m,tag+side,joint,[origin,origin-[0,length,0]],count,rows)
    grid=[]
    for t in np.linspace(0,1,rows):
        if cuff:
            width=.043+.149*sin(t*pi*.883)**.793
        else:
            width=(.022+.048*sin(pi*t*.986)**.61+.011*t)*(.853 if s>0 else 1.)
        row=[]
        for u in np.linspace(-1,1,23):
            q=u*width*(1.+.024*sin(t*19+u*7))
            corrugation=.068*sin(7*t+u*5.2)+.037*sin(17*t-9*u)
            fold=width*(corrugation+(.415 if cuff else .186)*u*u+.053*sin(13.*u+6*t))
            rim=.125*(u*u+.184*sin(5*u)+.137*cos(9*u)) if cuff else .18*(u*.71+.175*cos(u*3.95))
            row.append(origin+[q,-length*t+t**7*rim,fold])
        grid.append(row)
    material="water_sleeve" if cuff else "cloud_ribbon"
    if cuff:
        start,end=("e8f7ff","7982f2") if cold else ("fff7e7","ff7650")
    else:
        start=("69c6ed" if s>0 else "8987f9") if cold else ("ee674d" if s>0 else "a41233")
        end=("d3ffff" if s>0 else "a7cfff") if cold else ("fff0b3" if s>0 else "ff9b66")
    tint=[mix(rgb(start),rgb(end),t*t) for t in np.linspace(.0,1.,rows)]
    cloth(m,grid,bind,tint,material,s<0)
    # A woven selvedge remains visible when a moving sheet is almost edge-on.
    for k in [0,-1]:
        edge=[row[k] for row in grid]
        r=.00084 if cuff else .0011
        m.tube(edge,np.linspace(r,r*.38,rows),PEARL if cold else GILT,"brass",4,bind)
    if cuff:
        for i in (-1,-3):
            m.tube(grid[i],.00119 if i==-1 else .00073,PEARL if cold else GILT,"brass",5,bind[i])
    if not cuff:
        for k in [1,-2]:
            path=[row[k] for row in grid]
            m.tube(path,.00071,"e7ddff" if cold else "fde1ac","silk",4,bind)


def overskirt(m,s,side,cold):
    """Pleated shot silk. Each sheer leaf is carried by the nearest sewn panel."""
    origin=-.077 if cold else -.014
    for rear in (False,True):
        tag,n=("Hem",8) if rear else ("Lap",6)
        rows=45
        bind=smooth_binds([tag+side+str(i) for i in range(n)],rows)
        for i in range(9):
            amount=(i/9)**2
            bind[i]={key:amount*value for key,value in bind[i].items()}
            bind[i]["Hips"]=1-amount
        layer=[]
        for t in np.linspace(0,1,rows):
            row=[]
            for u in np.linspace(0,1,26):
                angle=.91+u*1.266+(.186-u*.161)*t
                if not rear: angle=.141+u*1.092+t**1.84*.186
                fold=sin(18*u+1.33*t+s)+.317*sin(28*u-3.73*t)
                flare=.159+.071*(1.-(1.-t)**5)+.113*t+.017*fold*t
                length=.751+.188*sin(pi*u*.767) if rear else .803+.135*cos((u-.21)*pi)
                if cold: length-=.023+.037*cos(2*pi*u)
                x=flare*sin(angle)+.046*t*t
                y=(1.083 if cold else 1.091)-length*t+.042*t**3*sin(u*5.76+.47*s)+.011*fold*t
                z=origin-(flare*.892+.007*fold)*cos(angle)*gathers(t)
                z+=t*t*(.324 if rear else .062)
                row.append((s*x*gathers(t),y,z))
            layer.append(row)
        tone="b9e6ff" if cold else "ffd3bf"
        cloth(m,layer,bind,tone,"mist_skirt",s<0,s>0)
        for k in (0,-1):
            edge=[row[k] for row in layer]
            m.tube(edge,.00081,PEARL if cold else GILT,"brass",4,bind)
        m.tube(layer[-1],.00088,PEARL if cold else GILT,"brass",4,bind[-1])


def flower(m,s,cold):
    """A pierced shoulder brooch with enamel petals and two draped seed-pearl chains."""
    m.binding="Chest"
    origin=np.array((s*.117,1.407,-.183 if cold else -.114))
    trim=PEARL if cold else GILT
    for j in range(7):
        a=j*(pi*2/7)+.123
        centre=origin+[s*.015*cos(a),.014*sin(a),-.004]
        tip=origin+[s*.026*cos(a),.024*sin(a),-.004]
        m.tube([origin,centre,tip],[.0019,.0073,.00041],trim,"brass",8,aspect=.77)
    for r,z,dye,mat in [(.013,-.007,"674352","brass"),(.0096,-.014,"58b0d9" if cold else "b2243b","brass")]:
        m.oval(origin+[0,0,z],(r,1.123*r,.007),dye,mat,12,7)
    m.oval(origin+[-.002*s,.004,-.02],(.003,.003,.002),"f6d5ab","porcelain",8,5)
    for j in [0,1]:
        edge=origin+[-s*.071,.034+.017*j,.009]
        curve=points([origin,origin+[-s*.032,-.018+.007*j,-.016],
                      origin+[-s*.049,-.009+.011*j,-.015],edge],24)
        m.tube(curve,.00085,trim,"brass",5)
        for i in (5,10,15):
            m.oval(curve[i],(.0027,.0031,.0029),"f5eacf","porcelain",8,4)


def capelet(m,s,side,cold):
    """Small overlapping cloud lapels, wrapped onto the shoulder rather than rigid armour."""
    arc=np.linspace(-1.593,1.769,43)
    joint="Arm"+side
    for lower in (1,0):
        span=np.linspace(0.,1.,23)
        bindings=[]
        surface=[]
        for t in span:
            w=(.16+.45*t if lower else .05+.34*t)*t
            bindings.append({"Chest":1-w,joint:w})
            row=[]
            for a in arc:
                petal=.013*sin(a*4.31+.216)*t*t
                x=.059+.147*t+.018*t*lower+.021*sin(t*pi)+petal
                height=1.461+.011*sin(pi*t)-.013*lower+.002*sin(7*a+3*t)-.028*t**3
                y=height-(.072+.024*sin(t*pi))*(1-cos(a))+.601*petal
                z=(-.061 if cold else .008)+(.091+.022*sin(t*pi))*sin(a)
                row.append((s*(x-.047*t*(1-cos(a))),y,z))
            surface.append(row)
        dye=("5d75b5" if lower else "b9dfff") if cold else ("c64f46" if lower else "ffccb1")
        m.grid(surface,dye,"satin",(.75,.27),flip=s<0,bone=bindings)
        edge=PEARL if cold else GILT
        for i in (-1,-3):
            m.tube(surface[i],.00164 if i==-1 else .00077,edge,"brass",5,bindings[i])
        for k in (0,-1):
            m.tube([line[k] for line in surface],.00149,edge,"brass",5,bindings)
    flower(m,s,cold)


def cuff(m,side,cold):
    """Soft gathered sleeve over the frogged wrist binding."""
    from mesh import axis_frame
    arm="Fore"+side
    start=m.pivots[arm][1]
    vector=m.pivots["Hand"+side][1]-start
    axis,lateral=axis_frame(vector)
    rings=[]
    for t in np.linspace(-.076,1.056,41):
        line=[]
        width=.047+.018*sin(pi*min(1.,max(0.,t/.741))**.791)**.74
        cinch=np.clip((t-.579)/.164,0,1)
        for a in np.linspace(-pi,pi,35):
            r=width+(1.-cinch)*(.0036*cos(7*a+1.614*t)+.0029*sin(24*t+2*a))
            r-=.013*cinch
            r+=.002*sin(49*t)*cinch
            line.append(start+t*vector+r*(cos(a)*axis+sin(a)*lateral))
        rings.append(line)
    m.binding=arm
    m.grid(rings,"c0dafb" if cold else "fae7d1","satin",(.71,.48),ring=True)
    for k in (26,33):
        strip=np.array(rings[k:k+5])
        strip=start+(strip-start)*1.019
        m.grid(strip,"717bc7" if cold else "ba4541","brocade_red",(.49,.13),ring=True)
        for i in [0,-1]: m.tube(strip[i],.00194,PEARL if cold else GILT,"brass",5)


def dress(m,s,side,cold):
    capelet(m,s,side,cold)
    cuff(m,side,cold)
    overskirt(m,s,side,cold)
    for short in (False,True):
        trail(m,s,side,cold,short)
