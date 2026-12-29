"""Terraced basalt slabs with inlaid copper rails and dark volcanic edges."""
from math import pi, sin, cos
from random import Random
import numpy as np
from mesh import Model, palette

def build():
    rng=Random(723)
    m=Model()
    for j in range(12):
        z=10.51+j*.911
        for i in range(3):
            x=(i-1)*1.35
            h=rng.uniform(.146,.168)
            m.box((x,-.153+h*.5,z),(1.338,h,.897),palette("8e8c83",rng.uniform(.87,1.03)),"slab",uv=(.42,.27))
        for side in [-1,1]:
            m.box((side*2.057,-.046,z),(.087,.161,.906),"b78b55","brass")
            m.box((side*2.298,-.064,z),(.379,.191,.907),"64574a","stone")
            if j in [2,6,10]:
                x=side*2.289
                m.loft([(-.39,.26,.26,x,z),(.131,.228,.228,x,z),(.156,.162,.162,x,z),
                        (.403,.149,.149,x,z),(.473,.257,.257,x,z),(.594,.104,.104,x,z)],
                       "776e63","stone",8)
                m.oval((x,.59,z),(.067,.067,.067),"c79b37","brass",8,5)
    m.write("landscape/causeway.glb")

if __name__=="__main__":
    build()
