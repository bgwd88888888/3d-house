"""Red-crowned cranes. Jointed wing wrists, individual primaries and trailing legs."""
from math import sin,cos,pi
import numpy as np
from mesh import Model,points,rgb,palette

IVORY="f5f1e7"
BLACK="182127"
NECK="303740"


def wing(m,s,side):
    arm="Arm"+side
    wrist="Tip"+side
    m.bone(arm,"Keel",(.122*s,.057,0))
    m.bone(wrist,arm,(.787*s,.071,-.261))
    line=[(.091,-.084,.066,.183),(.27,-.157,.098,.257),(.41,-.121,.119,.319),
          (.625,-.203,.1,.288),(.786,-.261,.072,.264),(.98,-.231,.048,.246),
          (1.19,-.174,.029,.149),(1.42,-.039,.03,.032)]
    mantle=[]
    bones=[]
    for x,z,h,w in line:
        mantle.append([(x*s,h+.054*sin(t*pi),z+t*w*1.47) for t in np.linspace(-.29,1.12,9)])
        bones.append(arm if x<.756 else wrist)
    m.grid(mantle,IVORY,"plume",bone=bones,flip=s>0)
    for i,t in enumerate(np.linspace(0,1,18)):
        x=np.interp(t,np.linspace(0,1,len(line)),np.array(line)[:,0])
        z=np.interp(t,np.linspace(0,1,len(line)),np.array(line)[:,1])
        h=np.interp(t,np.linspace(0,1,len(line)),np.array(line)[:,2])
        origin=np.array([x*s,h+.019,z+.081])
        span=np.array([s*(.036+t*t*.319),-.042*t,.44+.17*sin(t*pi)-.381*t**4])
        chord=np.array([span[2],0,-s*span[0]])
        chord*=.117/np.linalg.norm(chord)
        rows=[]
        for k,w in [(0,.26),(.23,.87),(.68,.918),(.94,.47),(1,.045)]:
            mid=origin+k*span+[0,sin(k*pi)*.043,0]
            rows.append([mid-w*chord,mid+[0,.014,0],mid+w*chord])
        m.grid(rows,[rgb(IVORY),rgb(IVORY),rgb("363d44" if i<5 or i>10 else "ddd9ce"),
                     rgb(BLACK if i<5 or i>10 else IVORY),rgb(BLACK if i<5 or i>10 else IVORY)],
               "plume",bone=arm if x<.763 else wrist)


def build():
    m=Model()
    m.bone("Keel",None,(0,0,0))
    m.oval((0,0,0),(.183,.156,.444),IVORY,"plume",15,8)
    for i in range(-4,5):
        x=i*.029
        m.tube([(x*.52,.013,.171),(x,.018,.396),(x*1.19,.008,.595-abs(i)*.013)],[.041,.047,.006],IVORY,"plume",5,aspect=.58)
    for s in [-1,1]:
        m.tube([(s*.064,-.07,.17),(s*.072,-.123,.352),(s*.079,-.104,.61),(s*.106,-.09,1.1)],
               [.044,.02,.014,.008],BLACK,"plume",6)
        for k in [-1,1]:
            m.bar((s*.106,-.09,1.1),(s*.108+k*.037,-.104,1.23),.007,NECK,"plume",5)
    m.bone("Neck","Keel",(0,.02,-.24))
    line=points([(0,.029,-.24),(0,.076,-.39),(0,.085,-.571),(0,.096,-.835),(0,.199,-1.034)],19)
    m.tube(line,np.geomspace(.092,.049,19),[rgb(IVORY) if i<7 else rgb(NECK) for i in range(19)],"plume",10)
    m.oval((0,.198,-1.063),(.073,.071,.102),BLACK,"plume",10,6)
    m.oval((0,.247,-1.061),(.052,.031,.069),"f1270b","plume",10,5)
    m.bar((0,.188,-1.107),(0,.169,-1.386),.028,"ceae74","plume",7,aspect=.72)
    for s in [-1,1]:
        m.tube(line[7:]+[s*.038,.03,.0],np.linspace(.021,.015,12),IVORY,"plume",6)
        m.oval((s*.064,.211,-1.095),(.009,.011,.011),"dfad4b","plume",6,4)
        wing(m,s,"R" if s>0 else "L")
        m.binding="Neck"
    m.write("characters/crane.glb")


if __name__=="__main__":
    build()
