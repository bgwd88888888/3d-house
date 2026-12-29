"""Rig the lion-masked general and cast his solar nimbus in bronze."""
from math import sin, cos, pi
import numpy as np
from mesh import Model, points
from skin import falloff, implant, surface

BRASS = "efbf6d"
BRONZE = "a77339"


def armour(model):
    mesh=surface("bian-fit",4.96)
    mesh.apply_transform(np.diag([-1,1,-1,1]))
    x,y,z=mesh.vertices.T
    model.bone("Base",None,(0,2.28,.045))
    model.bone("Chest","Base",(-.024,2.806,.017))
    model.bone("Mask","Chest",(-.03,4.11,-.036))
    neck=falloff(3.931,4.176,y)*falloff(.506,.337,abs(x+.031))
    trunk=falloff(2.65,3.184,y)
    arm=falloff(.454,.753,abs(x+.027))*falloff(3.257,3.529,y)
    # The apron hangs free in front of two independently weighted legs.
    panel=falloff(.444,.20,abs(x))*falloff(.287,.44,abs(z))*falloff(1.145,1.534,y)
    leg=falloff(2.691,1.738,y)*(1.-panel*.95)
    weights={"Base":1.-trunk-leg,"Chest":trunk*(1.-neck)*(1.-arm),"Mask":neck}
    for side,s in [("R",1),("L",-1)]:
        model.bone("Thigh"+side,"Base",(s*.342,2.245,.03))
        model.bone("Shin"+side,"Thigh"+side,(s*.398,1.127,.036))
        model.bone("Foot"+side,"Shin"+side,(s*.458,.297,.123))
        model.bone("Arm"+side,"Chest",(s*.648-.031,3.765,.068))
        model.bone("Fore"+side,"Arm"+side,(s*1.224-.022,3.705,.02))
        model.bone("Hand"+side,"Fore"+side,(s*1.781,3.707,-.204))
        on_side=falloff(-.235,.235,x*s)
        knee=falloff(1.325,.928,y)
        ankle=falloff(.405,.206,y)
        elbow=falloff(1.018,1.435,x*s)
        wrist=falloff(1.72,1.872,x*s)
        weights.update({"Thigh"+side:on_side*leg*(1.-knee),
                        "Shin"+side:on_side*leg*knee*(1.-ankle),
                        "Foot"+side:on_side*leg*ankle,
                        "Arm"+side:on_side*arm*(1.-elbow),
                        "Fore"+side:on_side*arm*elbow*(1.-wrist),
                        "Hand"+side:on_side*arm*wrist})
    implant(model,mesh,"bian_coat",weights,steps=3)


def ornaments(model):
    for s in [-1,1]:
        model.oval((-.033+s*.119,4.557,-.39),(.044,.021,.04),"fff1a5","heat",12,7,bone="Mask")
        # A split red sash drifts behind the greaves.
        side="R" if s>0 else "L"
        model.bone("Sash"+side,"Base",(s*.4,2.81,.27))
        trail=points([(s*.39,2.82,.21),(s*.56,2.46,.47),(s*.65,2.29,.59),
                      (s*.784,1.85,.646),(s*.84,1.47,.712),(s*.92,1.08,.953)],25)
        rows=[]
        for i,p in enumerate(trail):
            rows.append([p+np.array([u*.094,.037*u*sin(i*.22),-.057*u+.021*u*u]) for u in [-1.,-.5,0,.5,1.]])
        model.grid(rows,"a01f12","silk",uv=(.8,3.))
        for line in (0,-1):
            model.tube(np.array(rows)[:,line],.008,BRASS,"brass",5)
    model.hoop((-.032,3.623,-.563),(.19,.19),.018,BRASS,"brass",bone="Chest",axis="z")
    model.oval((-.032,3.623,-.616),(.093,.093,.04),"ffd156","heat",16,8,bone="Chest")
    model.hoop((-.032,3.623,-.632),(.133,.133),.012,BRONZE,"brass",bone="Chest",axis="z")
    model.oval((-.036,2.913,-.579),(.072,.083,.033),"de6023","ember",14,7,bone="Base")


def nimbus(model):
    center=np.array([-.03,4.029,.652])
    model.bone("Sun","Chest",center)
    for radius,width,material in [(1.003,.024,"brass"),(1.088,.011,"ember"),(1.142,.038,"brass")]:
        model.hoop(center,(radius,radius),width,BRASS,material,sides=84,axis="z")
    for i in range(24):
        a=i*pi/12.
        ray=np.array([sin(a),cos(a),0])
        across=np.array([cos(a),-sin(a),0])
        if i%3==0:
            model.tube([center+ray*d for d in [.942,1.022,1.125,1.337,1.465]],
                       [.008,.064,.091,.05,.001],BRONZE,"brass",7)
            model.oval(center+1.119*ray-[0,0,.087],(.042,.042,.034),"ffaa3e","heat",9,6)
            for s in [-1,1]:
                model.tube([center+ray*d+s*across*w for d,w in [(.991,.084),(1.191,.112),(1.297,.076)]],
                           [.014,.032,.002],BRASS,"brass",6)
        else:
            model.bar(center+ray*.99,center+ray*1.19,.02,BRONZE,"brass",6)
            model.oval(center+ray*1.085,(.034,.034,.034),BRASS,"brass",8,5)


if __name__=="__main__":
    model=Model()
    armour(model)
    ornaments(model)
    nimbus(model)
    model.write("characters/bian.glb")
