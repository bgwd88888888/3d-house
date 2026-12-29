"""Articulate the two guardians. Bind metres and forward axes match the combat camera."""
import numpy as np
from mesh import Model, points
from skin import surface, falloff, implant, orient

SIDES=[(1,'R'),(-1,'L')]


def animal(name,depth):
    shape=surface(name,1)
    shape.apply_transform(np.diag([-1,1,-1,1]))
    shape.apply_translation([0,0,depth])
    return shape


def tail(m,w,pivot,controls,amount,param):
    chain=points(controls,7)
    for i,p in enumerate(chain):
        key="Fan"+str(i)
        m.bone(key,pivot,p)
        w[key]=amount*np.maximum(0,1-abs(param*6.-i))
        pivot=key


def luan():
    shape=animal("bird-fit",.272)
    x,y,z=shape.vertices.T
    w={}
    m=Model()
    m.bone("Breast",None,(0,.612,0))
    m.bone("Throat","Breast",(0,.694,-.037))
    m.bone("Crown","Throat",(0,.806,-.054))
    span=abs(x)
    wing=falloff(.031,.115,span)*falloff(.484,.546,y)*falloff(.253,.095,z)
    for s,side in SIDES:
        arm="Wing"+side
        hand="Flap"+side
        tips="Tips"+side
        m.bone(arm,"Breast",(.058*s,.635,-.014))
        m.bone(hand,arm,(.232*s,.689,.036))
        m.bone(tips,hand,(.403*s,.76,.091))
        cover=wing*falloff(-.001,.001,s*x)
        mid=falloff(.154,.312,span)
        last=falloff(.34,.475,span)
        w[arm]=cover*(1-mid)
        w[hand]=cover*(mid-last)
        w[tips]=cover*last
    neck=(1-wing)*falloff(.662,.758,y)
    head=neck*falloff(.77,.827,y)
    w["Throat"]=neck-head
    w["Crown"]=head
    rem=1.-wing-neck
    foot=rem*falloff(.523,.458,y)*falloff(.173,.073,z)
    for s,side in SIDES:
        m.bone("Claw"+side,"Breast",(s*.026,.505,.074))
        w["Claw"+side]=foot*falloff(-.005,.005,x*s)
    fan=(rem-foot)*np.maximum(falloff(.067,.228,z),falloff(.47,.37,y))
    path=[(0,.545,.062),(0,.473,.193),(0,.393,.402),(0,.251,.543),(0,.109,.568),(0,.028,.556)]
    p=np.clip((.56-y)*.94+(z-.051)*.94,0,1)
    tail(m,w,"Breast",path,fan,p)
    w["Breast"]=rem-foot-fan
    implant(m,shape,"luan_coat",w,steps=4)
    m.write("characters/luan.glb")


def qilin():
    shape=animal("qilin",.162)
    orient(shape)
    x,y,z=shape.vertices.T
    z=z-.162
    m=Model()
    w={}
    m.bone("Rump",None,(0,.399,.15))
    m.bone("Withers","Rump",(0,.402,-.109))
    m.bone("Neck","Withers",(0,.488,-.158))
    m.bone("Head","Neck",(0,.645,-.155))
    # The plume curls back on itself, so choose its nearest point on the arc.
    path=np.array([(0,.423,.055),(0,.39,.24),(0,.427,.384),(0,.55,.431),
                   (0,.655,.322),(0,.633,.148),(0,.698,.116),(0,.757,.295)])
    spline=points(path,80)
    index=np.argmin((z[:,None]-spline[None,:,2])**2+(y[:,None]-spline[None,:,1])**2,axis=1)
    plume=np.maximum(falloff(.097,.213,z)*falloff(.239,.338,y),falloff(.031,.098,z)*falloff(.472,.552,y))
    path[:,2]+=.162
    tail(m,w,"Rump",path,plume,index/79.)
    fore=falloff(-.106,-.213,z)
    foot=(1-plume)*falloff(.423,.239,y)*np.maximum(falloff(.059,.117,abs(x)),falloff(.271,.19,y))
    for s,side in SIDES:
        for end,is_front in [('Front',True),('Back',False)]:
            limb=end+side
            upper="Upper"+limb
            lower="Knee"+limb
            hoof="Hoof"+limb
            if is_front:
                root,mid,tip=(.144*s,.368,-.176),(.174*s,.207,-.184),(.197*s,.057,-.264)
            else:
                root,mid,tip=(.143*s,.385,.168),(.16*s,.19,.295),(.161*s,.059,.246)
            m.bone(upper,"Withers" if is_front else "Rump",root)
            m.bone(lower,upper,mid)
            m.bone(hoof,lower,tip)
            branch=foot*falloff(-.03,.03,x*s)*(fore if is_front else 1.-fore)
            h=falloff(.256,.149,y)
            d=falloff(.112,.031,y)
            w[upper]=branch*(1.-h)
            w[lower]=branch*(h-d)
            w[hoof]=branch*d
    body=1.-foot-plume
    neck=body*falloff(.423,.556,y)*falloff(.027,-.124,z)
    head=neck*falloff(.543,.729,y)
    chest=(body-neck)*falloff(-.046,-.249,z)
    w["Head"]=head
    w["Neck"]=neck-head
    w["Withers"]=chest
    w["Rump"]=body-neck-chest
    implant(m,shape,"qilin_coat",w,steps=2)
    m.write("characters/qilin.glb")


if __name__=="__main__":
    qilin()
    luan()
