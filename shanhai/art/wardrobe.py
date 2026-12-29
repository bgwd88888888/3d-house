"""Bind imported garments to the same articulated rider and her interchangeable sword."""
from random import Random
import numpy as np
from mesh import Model
import drapery
import finery
import trimmings
import frost_silk
import gauze
from skin import surface, falloff, implant, connected
from portrait import head, sculpt, ponytail
from hands import hand

SIDES = [(1,"R"),(-1,"L")]


def form(name,height,dx=0):
    obj=surface(name,height)
    obj.apply_transform(np.diag([-1,1,-1,1]))
    obj.apply_translation([dx,0,0])
    return obj


def bones(m,base,arm,leg):
    m.bone("Hips",None,(0,.96,base))
    m.bone("Spine","Hips",(0,1.074,base))
    m.bone("Chest","Spine",(0,1.249,base))
    m.bone("Neck","Chest",(0,1.454,base))
    m.bone("Head","Neck",(0,1.533,base))
    for s,side in SIDES:
        for parent,names,anchors in [("Chest",["Arm","Fore","Hand"],arm[s]),("Hips",["Thigh","Shin","Foot"],leg[s])]:
            for name,pivot in zip(names,anchors):
                m.bone(name+side,parent,pivot)
                parent=name+side


def relaxed_arms(z):
    return {s:[(.159*s,1.4,z+.016),(.224*s,1.125,z+.003),(.261*s,.902,z-.06)]
            for s,_ in SIDES}


def weights(v,arm,fore,front,back,divider,neck):
    x,y,z=v.T
    handoff=falloff(.502+.096,.502-.092,y)
    foot=falloff(.177,.075,y)
    chest=falloff(1.106,1.25,y)
    waist=falloff(1.01,1.16,y)
    legs=falloff(.997,.79,y)*(1-arm)
    legs*=1-np.maximum(front,back)
    core=1-arm-legs
    skull=falloff(1.47,1.53,y)*neck
    out={"Hips":core*(1-waist),"Spine":core*waist*(1-chest),
         "Chest":core*chest*(1-neck),"Neck":core*(neck-skull),"Head":core*skull}
    for s,side in SIDES:
        factor=legs*falloff(-.065,.065,(x-divider)*s)
        branch=arm*(s*x>0)
        out.update({"Arm"+side:branch*(1-fore),"Fore"+side:branch*fore,
                    "Thigh"+side:factor*(1-handoff),"Shin"+side:factor*(handoff-foot),
                    "Foot"+side:factor*foot})
    return out


def cloud():
    m=Model()
    bones(m,0,relaxed_arms(0.),
          {s:[(.085*s,.953,-.008),(.144*s,.484,-.018),(.196*s,.091,.003)] for s,_ in SIDES})
    frost_silk.blouse(m,False)
    head(m)
    finery.ornaments(m,False)
    finery.torc(m,False)
    trimmings.obi(m,False)
    drapery.streamers(m,False)
    for s,side in SIDES:
        hand(m,s,side,False)
        frost_silk.sleeve(m,s,side,False)
        drapery.underdress(m,s,side)
        drapery.train(m,s,side,False)
        drapery.front(m,s,side,False)
        gauze.dress(m,s,side,False)
        finery.boot(m,side)
    drapery.feelers(m)
    m.write("characters/cloud.glb")


def frost_mask(obj):
    x,y,z=obj.triangles_center.T
    face=(y>1.499)&(y<1.638)&(z<-.106)&(abs(x-.003)<.066)&((z>-.18)|(y<1.591))
    hair=(y>1.552)&(z<.001+.043*falloff(1.673,1.777,y))
    keep=connected(obj,hair&~face)
    for s,_ in SIDES:
        keep|=connected(obj,(y<.628)&(x*s>0))
    return keep


def frost():
    m=Model()
    obj=form("frost",1.84,.16)
    v=obj.vertices.copy()
    bones(m,-.069,relaxed_arms(-.069),
          {1:[(.093,.952,-.061),(.23,.508,-.026),(.319,.123,.072)],
           -1:[(-.082,.952,-.067),(-.079,.508,-.054),(-.061,.123,.014)]})
    y=v[:,1]
    zero=np.zeros_like(y)
    w=weights(v,zero,zero,zero,zero,0,falloff(1.437,1.507,y))
    ponytail(m,Random(161),True)
    implant(m,obj,"frost_coat",w,frost_mask(obj),2)
    frost_silk.blouse(m,True)
    m.binding="Head"
    sculpt(m,True)
    finery.torc(m,True)
    finery.silver(m)
    finery.ornaments(m,True)
    drapery.streamers(m,True)
    trimmings.obi(m,True)
    for s,side in SIDES:
        frost_silk.leggings(m,s,side)
        frost_silk.sleeve(m,s,side,True)
        hand(m,s,side,True)
        drapery.train(m,s,side,True)
        drapery.front(m,s,side,True)
        gauze.dress(m,s,side,True)
    drapery.feelers(m)
    m.write("characters/frost.glb")


if __name__=="__main__":
    cloud()
    frost()
