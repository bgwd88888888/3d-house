"""Engraved fittings, embroidery and jewellery in the riders' bind poses."""
from math import cos, sin, pi
import numpy as np
from mesh import points, palette, axis_frame

GOLD="e9bd76"
BRONZE="966037"
INK="26232b"
TEAL="6dd5bc"


def torc(m,cold):
    m.binding="Neck"
    if cold:
        m.loft([(1.425,.081,.074,0,-.062),(1.455,.066,.065,0,-.06),
                (1.49,.055,.059,0,-.06),(1.503,.054,.055,0,-.059)],"202444","silk",34)
        for j in [0,1]:
            m.hoop((0,1.488-.011*j,-.06),(.056+j*.005,.061),.0021,GOLD,"brass",sides=28)
        m.oval((0,1.475,-.124),(.019,.02,.008),GOLD,"brass",12,7)
        m.oval((0,1.475,-.131),(.011,.015,.005),TEAL,"jade",10,6)
        return
    arc=np.linspace(-pi,pi,74)
    def wrap(t,a):
        r=.114-.034*t-.024*t**3+.004*sin(5.1*pi*t+.91*sin(a*2.))+.005*sin(t*pi)
        y=1.437+t*.062+(.011*t-.039)*max(0,cos(a))+.007*sin(a*2.+3.*t)
        return [r*sin(a),y,.019-.018*t-r*.979*cos(a)]
    rows=[[wrap(t,a) for a in arc] for t in np.linspace(0,1,38)]
    m.grid(rows,[palette("df2d33",.826+.121*sin(5.5*pi*t)+.081*t) for t in np.linspace(0,1,38)],
           "brocade_red",(3.38,.591),ring=True)
    for edge in [3,5,34]:
        m.tube(rows[edge],.0013 if edge!=3 else .002,GOLD if edge!=5 else "852614","brass",6)


def bracelet(m):
    # Cover the sleeve opening left by the extracted prop with a lapis armlet.
    m.binding="ArmL"
    arc=np.linspace(-pi,pi,37)
    def band(t,a):
        y=1.211+.089*t+.005*sin(a*3.)
        width=.076-.015*t+.003*sin(t*pi)
        width*=min(1.,.52+15*t,.47+11*(1-t))
        return [-.213+.033*t+width*sin(a),y,-.027-width*cos(a)]
    rows=[[band(t,a) for a in arc] for t in [0,.058,.113,.24,.41,.637,.878,.926,1.]]
    m.grid(rows,"303363","silk",(.9,.21),ring=True)
    for n in (1,2,6,7):
        m.tube(rows[n],.0025 if n in (1,7) else .0012,GOLD,"brass",6)
    m.oval((-.21,1.257,-.096),(.022,.024,.01),GOLD,"brass",14,8)
    m.oval((-.21,1.257,-.105),(.013,.015,.005),TEAL,"jade",12,6)


def bracer(m,side):
    m.binding="Fore"+side
    start=m.pivots[m.binding][1]
    end=m.pivots["Hand"+side][1]
    axis=end-start
    x,z=axis_frame(axis)
    def rim(t,a,r):
        return start+axis*t+(x*cos(a)+z*sin(a))*r
    def ring(t,r):
        return [rim(t,a,r) for a in np.linspace(-pi,pi,25)]
    rows=[(.0,.039),(.11,.058),(.19,.061),(.38,.054),(.62,.046),(.85,.039),(.97,.038),(1.041,.029)]
    m.grid([ring(t,r) for t,r in rows],"322e58","silk",(.6,.39),ring=True)
    for j in [2,4,5]:
        t,r=rows[j]
        m.tube(ring(t,r),.0024 if j==2 else .0017,GOLD,"brass",6)
    for i in range(6):
        a=i*pi/3
        path=[rim(t,a+.35*sin((t-.19)*9.52),r+.0016) for t,r in rows[2:6]]
        m.tube(points(path,12),.00113,"e6e1cc","brass",5)
        m.oval(rim(.38,a+.34,.055),(.004,.006,.004),TEAL,"jade",7,4)


def silver(m):
    m.binding="Head"
    for s in [-1,1]:
        for i in range(12):
            t=i/11.
            p=points([(s*.026,1.717,-.165),(s*(.026+.034*t),1.685,-.203+.021*t),
                      (s*(.039+.023*t),1.645,-.202+.016*t),
                      (s*(.056+.012*t),1.619,-.184+.014*t),
                      (s*(.062+.015*t),1.584,-.158+.019*t),
                      (s*(.068+.008*t),1.541+.035*t,-.112+.007*t)],16)
            m.tube(p,[.00011+(.0038+.001*sin(7*i))*sin(q*pi)**.61 for q in np.linspace(0,1,16)],
                   palette("dbe4ff",.81+.123*t+.058*sin(4*i)),"silver_hair",6,aspect=.59)
        x=.072*s
        m.oval((x,1.572,-.065),(.01,.017,.012),"9ba9ce","steel",13,8)
        m.oval((x*1.09,1.569,-.066),(.006,.009,.007),TEAL,"jade",11,5)
        # Loose temple strands and the two sides of a silver comb.
        for i in range(5):
            t=i/4.
            p=points([(s*(.03+t*.009),1.708,-.189),(s*(.062+.008*t),1.655,-.166),
                      (s*(.076+.004*t),1.583,-.122+.021*t),(s*(.069+.011*t),1.514,-.112+.02*t),
                      (s*(.081+.013*t),1.461+.024*t,-.077+.029*t)],18)
            m.tube(p,[.00012+(.003+i*.00064)*(1-q**2) for q in np.linspace(0,1,18)],
                   palette("c4d6fb",.9+.017*i),"silver_hair",6)
        for j in range(3):
            p=points([(0,1.732,-.117),(s*.033,1.74,-.101),(s*.066,1.755-j*.011,-.079),
                      (s*(.076+.011*j),1.803-j*.019,-.052)],11)
            m.tube(p,[.0003+.005*sin(t*pi)**.71 for t in np.linspace(.02,1,11)],
                   "f2da9c" if j==1 else "c7dce6","brass",7)
    m.oval((0,1.737,-.121),(.012,.018,.009),GOLD,"brass",12,8)
    m.oval((0,1.735,-.127),(.008,.013,.007),TEAL,"jade",11,7)


def pendant(m,tip,metal,stone):
    """A pierced cap, a tapered cut stone and a pearl below the last link."""
    y=np.array((0,1,0))
    m.oval(tip+.009*y,(.0037,.0039,.0037),metal,"brass",8,5)
    m.tube([tip+.009*y,tip+.0007*y,tip-.003*y,tip-.011*y],
           [.0013,.0049,.0046,.0006],stone,"brass",9)
    m.oval(tip-.012*y,(.00184,.002,.00184),"fff0c8","porcelain",8,5)
    m.oval(tip+[-.0014,.0007,-.0039],(.0012,.0021,.00085),TEAL,"jade",6,4)


def ornaments(m,cold):
    """Each earring and each hairpin hangs from its own pivot in the head."""
    metal="d9e5ed" if cold else GOLD
    stone="6ec5fc" if cold else TEAL
    down=np.array((0,-1,0))
    for s,side in [(1,"R"),(-1,"L")]:
        ear=np.array((s*.08,1.564,-.067 if cold else -.014))
        m.bone("Earring"+side,"Head",ear)
        m.hoop(ear+down*.011,(.0064,.011),.00123,metal,"brass",sides=17,axis="z")
        length=.046 if cold else .036
        m.tube([ear+down*.021,ear+down*length],.00108,GOLD,"brass",6)
        pendant(m,ear+down*length,metal,stone)
        anchor=np.array((s*.096,1.763,-.053) if cold else (s*.102,1.739+s*.013,.072))
        # The chains are asymmetric. On the far side just a single drop
        # clears the comb. The longer one hangs behind the ear.
        length=(.133 if cold else .122) if s>0 else .062
        m.bone("Hairpin"+side,"Head",anchor)
        m.tube([anchor,anchor+down*length],.00095,metal,"brass",6)
        for i in range(1,5 if s>0 else 3):
            p=anchor+down*(length*(i-.37)/(4 if s>0 else 2))
            m.oval(p,(.0026,.0037,.0026),"fff0da" if i%2 else metal,"brass",8,4)
        if s>0:
            rim=points([anchor,anchor+[.008,-.028,.004],anchor+[.014,-.061,.006],anchor+down*(length*.736)],15)
            m.tube(rim,.0008,metal,"brass",5)
            m.oval(rim[10],(.0036,.007,.0029),stone,"brass",8,6)
        pendant(m,anchor+down*length,metal,stone if cold else "d34734")


def mantle(m,s,side):
    # The inner tab stays under the collar as the outer tab follows the sword arm.
    joint="Arm"+side
    def tab(t,a):
        x=.092+t*.108-.014*sin(a)
        radius=.071+.013*sin(pi*t)
        drop=.034*max(0,abs(a)-1.29)
        return (s*x,1.404+radius*cos(a)-drop,.038+(.129-.027*t)*sin(a))
    ts=np.linspace(0,1,19)
    arc=np.linspace(-1.927,1.75,38)
    binds=[{joint:t*t*.856,"Chest":1-t*t*.856} for t in ts]
    rows=[[tab(t,a) for a in arc] for t in ts]
    m.grid(rows,"cb995e","engraved",(.71,.84),ring=False,bone=binds,flip=s<0)
    for i in [0,-1]:
        m.tube(rows[i],.0037,GOLD,"brass",6,binds[i])
        j=1 if i==0 else -2
        m.tube(rows[j],.0021,BRONZE,"brass",5,binds[j])
    for i in [0,2,-1]:
        m.tube([row[i] for row in rows],.00275,GOLD,"brass",6,binds)
    for i in (5,9,13):
        m.oval(rows[i][4],(.0043,.0045,.0046),GOLD,"brass",9,5,binds[i])


def shoulder(m,s):
    m.binding="ArmR" if s==1 else "ArmL"
    # Overlapping pauldrons. The upper ridge points outwards after the T-pose is lowered.
    for j in reversed(range(3 if s==1 else 1)):
        x=.141+.042*j
        scale=.927-.067*j
        def shell(t,a,extra=0):
            shape=.9+.12*sin(pi*t)+.059*t
            r=scale*shape
            return [s*(x+.089*t+.025*t*cos(a*1.4)),
                    1.401+(.079*r+extra)*cos(a)+.008-.009*j,
                    .048+(.11*r+extra)*sin(a)]
        arc=np.linspace(-1.498,1.498,27)
        m.grid([[shell(q,a) for a in arc] for q in [.0,.14,.42,.73,.919,1.]],
               "edcb96" if s==1 else "9a866a","lamellar" if j%2 else "engraved",(1.4,.58),flip=s<0)
        for t,r in [(1.,.005),(.925,.002),(.05,.003)]:
            m.tube([shell(t,a,.002) for a in arc],r,GOLD if t!=.925 else BRONZE,"brass",6)
        for a in (-1.47,-1.197,-.83,-.457,0,.457,.83,1.197,1.47):
            m.oval(shell(.83,a,.003),(.004,.005,.005),GOLD,"brass",7,4)
        if j==0:
            # Fold the metal lip back towards the clavicle instead of leaving an open cylinder.
            cap=[]
            for q in [1.,.85,.52,.06]:
                line=[]
                for a in arc:
                    px,py,pz=shell(0.,a)
                    line.append((px+.009*s*(1-q),1.404+(py-1.404)*q,.052+(pz-.052)*q))
                cap.append(line)
            m.grid(cap,"b28457","engraved",(.84,.43),flip=s>0)
            m.tube(cap[0],.0053,GOLD,"brass",7)
            for k in [-1,1]:
                path=[shell(.43+.207*sin(u*6.283),k*u*1.38,.004) for u in np.linspace(0,1,17)]
                m.tube(path,.0023,GOLD,"brass",5)
    m.oval((s*.182,1.487,.048),(.033,.011,.044),"c09a65","engraved",17,8)
    m.hoop((s*.182,1.494,.048),(.03,.038),.0034,GOLD,"brass",sides=20)
    m.oval((s*.182,1.498,.048),(.017,.008,.025),"497d7d","brass",12,8)
    m.oval((s*.182,1.504,.048),(.006,.005,.012),TEAL,"jade",12,7)
    m.binding="ForeR" if s==1 else "ForeL"
    m.tube([(s*.484,1.395,.067),(s*.534,1.397,.064),(s*.602,1.397,.057),(s*.694,1.402,.047)],
           [.06,.06,.052,.041],"a68064","engraved",20,uv=(1.21,.65))
    for j in range(3):
        x=.498+j*.075
        r=.061-.0069*j
        z=.067-.007*j
        m.tube([(s*x,1.398,z),(s*(x+.022),1.398,z)],r,"74483a","hide",18)
        for h in [.0,.02]:
            m.tube([(s*(x+h),1.398,z),(s*(x+h+.004),1.398,z)],r+.001,GOLD,"brass",18)


def tassel(m,skirt,bind,cold,rear):
    """A jade drop and a braided knot follow the pleat they are stitched to."""
    trim="d9ebff" if cold else GOLD
    color="5265ae" if cold else "b52b38"
    at=.796 if rear else .267
    column=round((len(skirt[0])-1)*at)
    hub=round((len(skirt)-1)*.17)
    end=round((len(skirt)-1)*.362)
    normal=np.array((.359,.0,.934))*(1 if rear else -1)
    across=np.array((.934,.0,-.359))
    line=np.array([skirt[i][column]+normal*(.01+.004*cos(i*.57)) for i in range(end+1)])
    for side in (-1,1):
        cord=[p+side*across*.0051*sin(j*pi/hub) for j,p in enumerate(line[:hub+1])]
        m.tube(cord,.00173,trim,"brass",6,bind[:hub+1])
    pin=line[hub]+normal*.013
    m.binding=bind[hub]
    for k in range(4):
        a=.5*pi*k
        stem=across*sin(a)+np.array((0,cos(a),0))
        m.tube([pin,pin+stem*.013,pin+stem*.027],[.0027,.0069,.00084],trim,"brass",7)
    m.oval(pin+normal*.003,(.014,.018,.009),"32656b" if cold else "246762","brass",13,8)
    m.oval(pin+normal*.011,(.009,.011,.004),TEAL,"jade",12,7)
    m.hoop(pin+normal*.009,(.016,.02),.002,trim,"brass",sides=20,axis="z")
    for i in range(7):
        size=end-(i%3)
        thread=[]
        for j in range(hub,size+1):
            t=(j-hub)/(end-hub)
            thread.append(line[j]+normal*(.006+.008*(1.-t)**3)+across*((i-3)*(.0018+.003*t)+.011*sin(4.6*t)*t))
        m.tube(thread,np.linspace(.0028,.00078,len(thread)),trim if i==2 else color,"silk",5,bind[hub:size+1])
    for j in (2,3):
        m.oval(line[hub+j]+normal*.005,(.011,.004,.01),trim,"brass",11,6,bind[hub+j])


def boot(m,side):
    m.binding="Foot"+side
    center=m.pivots[m.binding][1]
    def edge(a,r,w,height,off):
        # Shift the forefoot out slightly and lift the last two centimetres of the toe.
        toe=max(0,cos(a))
        x=center[0]+sin(a)*w*(1+.194*toe)
        return (x,height+.009*toe**10,off-r*cos(a))
    arc=np.linspace(-pi,pi,29)
    profile=[(.111,.042,.003,-.047),(.117,.046,.012,-.047),(.116,.046,.022,-.047),
             (.117,.048,.029,-.047),(.115,.049,.045,-.045),(.098,.049,.069,-.034),
             (.082,.046,.089,-.019),(.063,.044,.112,-.001),(.062,.042,.157,.003)]
    rows=[[edge(a,*args) for a in arc] for args in profile]
    m.grid(rows[:3],"191a23","hide",(.9,.07),ring=True)
    m.grid(rows[2:],"493133","hide",(.82,.29),ring=True)
    m.grid([rows[0],[[center[0]+(p[0]-center[0])*.001,.003,-.047] for p in rows[0]]],
           "241d22","hide",ring=True,flip=True)
    for i in [2,4,7]:
        m.tube(rows[i],.0022,GOLD if i!=7 else BRONZE,"brass",5)
    tip=[[edge(a,*args) for a in np.linspace(-1.,1.,15)] for args in profile[3:7]]
    m.grid(np.array(tip)+[0,.002,-.002],"ad794b","engraved",(.57,.42))
    m.tube(np.array(tip[-1])+[0,.003,-.004],.0025,GOLD,"brass",5)


def greaves(m,s):
    m.binding="ShinR" if s==1 else "ShinL"
    arc=np.linspace(-1.49,1.49,18)
    def band(t,a):
        return (s*(.19-t*.038)+(.053+t*.016)*sin(a),.139+.236*t+.03*cos(2*a)*t,
                -.012-(.06+.018*t)*cos(a))
    m.grid([[band(t,a) for a in arc] for t in np.linspace(0,1,7)],"a7764b","engraved",(.53,.76))
    for t in (.0,.91,1.):
        m.tube([band(t,a) for a in arc],.0033,GOLD,"brass",6)
    for j in [-1,1]:
        m.tube([band(t,j*t*.83) for t in np.linspace(.03,.94,9)],.0027,GOLD,"brass",5)
