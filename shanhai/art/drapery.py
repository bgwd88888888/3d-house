"""Cut the rider's coat from separate, articulated panels in her standing pose."""
from math import pi, sin, cos
import numpy as np
from hero import smooth_binds
from finery import tassel
from mesh import points, palette

GILT="eac184"
PEARL="ccd9f3"
INK="192335"
RED="a50e22"


def chain(m,tag,parent,spine,count,rows):
    names=[]
    for i,p in enumerate(points(spine,count)):
        key=tag+str(i)
        m.bone(key,names[-1] if i else parent,p)
        names.append(key)
    binds=smooth_binds(names,rows)
    if parent=="Hips":
        # The top edge is sewn into the belt. Ease into the free joints over
        # the first few rows so bending a knee cannot pull the seam open.
        for i,binding in enumerate(binds):
            k=min(1,i/(.225*(rows-1)))
            w=k*k*(3-2*k)
            if w==1: break
            binds[i]={name:amount*w for name,amount in binding.items()}
            binds[i][parent]=1-w
    return binds


def gathers(t):
    """Conceal the sewn edges inside the obi, then open out over the hip."""
    u=min(1.,t/.113)
    return .793+.207*u*u*(3.-2.*u)


def feelers(m):
    """Sample the lower support envelope of every layered hem, including its lining."""
    for tag in ("LapL","LapR","HemL","HemR"):
        tip=tag+("5" if tag.startswith("Lap") else "7")
        points_at_edge=[]
        for parts in m.parts.values():
            for verts,*_,joints in parts:
                if verts[:,1].min()>.4: continue
                for v,b in zip(verts,joints):
                    if isinstance(b,dict) and b.get(tip,0.)>.999:
                        points_at_edge.append(v)
        edge=np.array(points_at_edge)
        axes=np.array([(0,1,0)]+[(.79*sin(a),1.,.79*cos(a)) for a in np.arange(8)*pi/4])
        indices=np.unique(np.einsum("ij,kj->ik",edge,axes).argmin(axis=0))
        for i,index in enumerate(indices):
            m.bone("Edge"+tag+str(i),tip,edge[index])


def cloth(m,rows,bind,dye,material,reverse=False,flip=False):
    # Row zero is at the waist. The embroidered border must end at the hem.
    h,w=len(rows),len(rows[0])
    uv=np.stack(np.meshgrid(np.linspace(int(reverse),int(not reverse),w),np.linspace(0,1,h)),-1)
    m.grid(rows,dye,material,tex=uv,flip=flip,bone=bind)


def seam(m,rows,bind,color,width=.002,edge=True):
    for column in (0,-1):
        m.tube([row[column] for row in rows],width,color,"brass",5,bind)
    if edge:
        m.tube(rows[-1],width,color,"brass",5,bind[-1])


def underdress(m,s,side):
    # The two leggings are independent volumes. The cloth crossing the knee has
    # a continuous weight gradient, with the high boot anchored on the shin.
    profile=[
        (.132,.053,.056,.191,.004),(.185,.049,.055,.186,.007),(.256,.052,.061,.176,.007),
        (.336,.064,.069,.163,.004),(.403,.058,.068,.153,-.008),(.453,.058,.063,.15,-.012),
        (.491,.059,.063,.144,-.019),(.528,.058,.071,.139,-.018),(.57,.063,.078,.134,-.019),
        (.657,.075,.096,.122,-.008),(.78,.086,.105,.103,-.003),(.866,.091,.114,.084,-.004),
        (.961,.087,.105,.075,-.013),(1.062,.069,.081,.069,-.014),(1.1,.063,.08,.059,-.01)]
    curve=points(profile,56)
    def fold(p,a,j):
        x,y,z=p
        phase=y*125+3.86*cos(a+.41)+.41*sin(a*4)
        k=.004*sum(np.exp(-((y-q)/.041)**2) for q in [.208,.418,.539,.62,.801])
        ease=.004*np.exp(-((y-.59)/.137)**2)*np.clip((y-.423)/.105,0,1)
        u=k*(sin(phase)+.43*sin(phase*1.53))+ease*(1+.157*cos(a*8+11*y)+.114*sin(phase*.53))
        return x+u*sin(a),y-.003*cos(2*a+.93*j),z-u*cos(a)
    weights=[]
    for y,rx,rz,x,z in curve:
        thigh=np.clip((y-.405)/.154,0,1)
        hip=np.clip((y-.853)/.17,0,1)
        weights.append({"Thigh"+side:thigh-hip,"Shin"+side:1-thigh,"Hips":hip})
    m.loft([(y,rx,rz,x*s,z) for y,rx,rz,x,z in curve],
           [palette("383345" if y>.394 else "3f2930",.94+.045*sin(80*y)) for y,*_ in curve],
           "twill",36,(1,2.1),bone=weights,warp=fold)
    m.binding="Shin"+side
    for y in [.334,.37,.405]:
        x=s*(.161-(y-.334)*.115)
        m.loft([(y,.066,.074,x,.0),(y+.02,.065,.072,x,-.002)],"402c34","hide",30)
        m.hoop((x,y+.018,0),(.065,.074),.0024,GILT,"brass",sides=29)


def train(m,s,side,cold):
    # Avoid a single rigid cape. The lining and outer silk share a seam at the
    # waist, then diverge in both length and curvature as the fabric descends.
    z0=-.063 if cold else -.008
    height=1.083 if cold else 1.091
    name="winter_weave" if cold else "summer_weave"
    edge=PEARL if cold else GILT
    length=(.893 if cold else .938)-.024*s
    cross=np.linspace(0,1,39)
    def pattern(t,u,inner):
        fullness=1.-(1.-t)**5
        opening=.012+.239*t+.079*sin(pi*t)
        a=1.11+.154*t+opening*(1.-u)+u*2.118-.172*t*t
        a+=.07*sin(2.7*t+.6*s)*t
        if inner:
            a-=.146*(1-u)
        pleat=sin(16.1*u+1.55*t+s*.59)+.45*cos(u*31.2-t*3.8)
        taper=.166+.065*fullness+.031*t+.028*t*t
        side=taper+(.006+.017*t)*pleat+.023*t*t*sin(5.41*u)
        back=.139+.054*fullness+.021*t+.014*sin(t*3.1+u*15.)
        if inner:
            side-=.026
            back-=.049
        x=sin(a)*side+t**1.8*(.045+.013*s+.034*sin(u*7))
        z=-cos(a)*back+.228*t*t+.023*pleat*fullness+.028*t*sin(t*5.04+u*10)
        arc=.723+.253*sin(pi*u*.752)+.042*sin(7.56*u+t)
        y=height-length*arc*t+.013*pleat*t+.022*sin(4.67*u+t*3.2)*t**3
        if inner:
            y-=(.041+.013*sin(pi*u))*t
            z-=.055*t*t
        return s*x*gathers(t),y,z*gathers(t)+z0
    rows=47
    steps=np.linspace(0,1,rows)
    binds=chain(m,"Hem"+side,"Hips",[pattern(t,.46,False) for t in np.linspace(0,1,9)],8,rows)
    for inner in [True,False]:
        skirt=[[pattern(t,u,inner) for u in cross] for t in steps]
        if inner:
            dye="9abde7" if cold else "ce6864"
            m.grid(skirt,dye,"brocade_red",(.76,1.52),bone=binds,flip=s==1)
        else:
            cloth(m,skirt,binds,"ffffff",name,s==1,s==1)
        seam(m,skirt,binds,edge,.0011 if inner else .00155)
        if inner: continue
        if s>0: tassel(m,skirt,binds,cold,True)
        for k in [1,-2]:
            m.tube([row[k] for row in skirt],.0022,"90abe3" if cold else "bd6357","silk",5,binds)
            m.tube([row[2 if k==1 else -3] for row in skirt],.00125,edge,"brass",5,binds)
        m.tube(skirt[-2],.0016,edge,"brass",6,binds[-2])


def front(m,s,side,cold):
    # A separate suspended tab on each leg keeps the skirt divided in a lunge.
    # The shorter palace tunic underneath catches the light between the panels.
    def point(t,u,inside):
        split=.018+(.29 if cold else .197)*t**1.6+.023*s
        a=split+u*(1.658-.081*t)
        if inside: a=-.074-.054*t+u*(.536+.534*t)
        fullness=1.-(1.-t)**6
        pleat=.009*sin(16*u+t*1.28)+.005*sin(8.*u-t)
        width=.148+.059*fullness+.082*t+pleat*.89
        depth=.124+.078*fullness+.038*t+pleat*.83
        if inside:
            width-=.037+pleat*.43
            depth-=.033+pleat*.57
        else:
            ease=.015*np.exp(-((t-.164)/.086)**2)
            width+=ease
            depth+=ease*.744
        x=sin(a)*width+t*(.048 if not inside else .022)
        length=.671+.207*sin(u*2.75-.31)+s*.023
        if cold: length+=.086*sin(u*pi*1.77)-.048
        if inside: length=.836+.091*sin(pi*u)+.016*s
        y=(1.083 if cold else 1.091)-t*length+.021*sin(13.*u+1)*t**4
        z=(-.088 if cold else -.014)-cos(a)*depth*gathers(t)+.053*t*t*u
        if inside: z+=s*.006
        return s*x*gathers(t),y,z
    steps=np.linspace(0,1,36)
    span=np.linspace(0,1,32)
    rows=[[point(t,u,False) for u in span] for t in steps]
    inside=[[point(t,u,True) for u in span] for t in steps]
    bind=chain(m,"Lap"+side,"Hips",[row[9] for row in rows],6,len(rows))
    edge=PEARL if cold else GILT
    m.grid(inside,"7894d0" if cold else "f4b99d","satin",
           (.59,1.24),flip=s>0,bone=bind)
    seam(m,inside,bind,edge,.0019)
    m.tube(inside[-3],.0023,"3a6cad" if cold else RED,"silk",6,bind[-3])
    cloth(m,rows,bind,"ffffff","winter_weave" if cold else "summer_weave",s<0,s==1)
    if s<0: tassel(m,rows,bind,cold,False)
    seam(m,rows,bind,edge,.0019)
    for i in [1,-2]:
        m.tube([row[i] for row in rows],.00183,"8ab4e8" if cold else "bb6051","silk",6,bind)
    for i in (0,2):
        m.tube(rows[-1-i],.0016,edge,"brass",5,bind[-1])


def streamers(m,cold):
    # The neck ribbons are modelled hanging under gravity. Unequal lengths,
    # taper, ripples across their width and a small fork at the trailing edge.
    for i in range(2):
        hand=1 if i else -1
        if cold:
            curve=[(hand*.034,1.731,-.013),(hand*.1,1.656,.058),
                   (hand*.124,1.417,.166),(hand*.157,1.192,.247),(hand*.26,.926+.12*i,.416)]
        else:
            curve=[(-.04,1.457,.095),(-.119+.055*i,1.405,.192),
                   (-.235+.136*i,1.173,.242+.069*i),(-.23+.118*i,.87+.09*i,.398+.08*i),
                   (-.396+.275*i,.449+i*.186,.529+.127*i)]
        count=63
        path=points(curve,count)
        binds=chain(m,"Scarf%d_"%i,"Head" if cold else "Chest",curve,12,count)
        rows=[]
        for j,p in enumerate(path):
            t=j/(count-1)
            width=(.021 if cold else .026-.006*i)*(.81+.24*sin(pi*t)-.23*t**3)
            alpha=.46+sin(6.4*t-.58*i)*.79
            line=[]
            for u in np.linspace(-1,1,17):
                fall=.009*sin(u*3.3+t*8)*t+.049*t**9*cos(u*4.5)
                ripple=.009*sin(u*4+t*11.6)*(.68+.4*t)
                line.append(p+np.array([u*width*cos(alpha),fall,u*width*sin(alpha)+ripple]))
            rows.append(line)
        dye="7dace6" if cold else ("c00c26" if not i else "8d0e1a")
        edge=PEARL if cold else GILT
        m.grid(rows,dye,"brocade_red",(.42,2.36),bone=binds)
        seam(m,rows,binds,edge,.0009,False)
        for r in (50,52,58):
            m.tube(rows[r],.0013,edge,"brass",5,binds[r])
        m.tube([row[2] for row in rows],.0009,edge,"brass",4,binds)
