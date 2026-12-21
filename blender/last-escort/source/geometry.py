"""Airframe construction in metres, nose along +Y, Z up."""
import bpy
from math import sin, cos, pi, tau, radians
from mathutils import Vector
from functools import lru_cache

BLACK='101419'
SEAM='30373a'
STEEL='706d66'
PANEL='818a8d'
IVORY='dedcc9'
AMBER='ffc24d:6'
RED='ff3820:6'
GREEN='6fffd0:6'
GLASS='203541:3'
FAN='282725:2'
DIAL='5be6bf:6'

@lru_cache(None)
def paint(key):
    code,_,kind=key.partition(':')
    rgb=[int(code[j:j+2],16)/255 for j in (0,2,4)]
    m=bpy.data.materials.new('LE '+key)
    m['finish']=int(kind or 0)
    m.diffuse_color=(*(v**2.2 for v in rgb),1)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=m.diffuse_color
    p.inputs['Metallic'].default_value=.7 if kind in ['2','3'] else .22
    p.inputs['Roughness'].default_value=.105 if kind=='3' else .46
    if kind in ['5','6']:
        p.inputs['Emission Color'].default_value=m.diffuse_color
        p.inputs['Emission Strength'].default_value=5
    return m

def item(name,data=None,parent=None,at=(0,0,0)):
    ob=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(ob)
    ob.parent=parent
    ob.location=at
    if not data: ob.empty_display_size=.35
    return ob

class Hull:
    def __init__(self):
        self.vert=[]
        self.faces=[]
        self.colors={}
        self.mat=[]
        self.smooth=[]
    def face(self,vs,col,smooth=False):
        self.faces.append(vs)
        self.mat.append(self.colors.setdefault(col,len(self.colors)))
        self.smooth.append(smooth)
    def create(self,name,parent=None,at=(0,0,0)):
        m=bpy.data.meshes.new(name)
        m.from_pydata(self.vert,[],self.faces)
        for c in self.colors: m.materials.append(paint(c))
        m.polygons.foreach_set('material_index',self.mat)
        m.polygons.foreach_set('use_smooth',self.smooth)
        m.update()
        return item(name,m,parent,at)
    def rings(self,slices,col,soft=True,end=True):
        n=len(slices[0])
        a=len(self.vert)
        for ring in slices: self.vert.extend(ring)
        if end: self.face(tuple(range(a+n-1,a-1,-1)),col)
        for i in range(len(slices)-1):
            for j in range(n):
                k=a+j
                l=a+(j+1)%n
                self.face((k,l,l+n,k+n),col,soft)
            a+=n
        if end: self.face(tuple(range(a,a+n)),col)
    def box(self,p,size,c):
        x,y,z=p
        w,d,h=[i/2 for i in size]
        self.rings([[(x+i*w,y+j*d,z+k*h) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))] for k in (-1,1)],c,False)
    def pipe(self,p,q,r,c,n=10,r2=None):
        a,b=Vector(p),Vector(q)
        axis=(b-a).normalized()
        e=axis.orthogonal().normalized()
        f=axis.cross(e)
        ring=[e*cos(i*tau/n)+f*sin(i*tau/n) for i in range(n)]
        self.rings([[tuple(t+v*s) for v in ring] for t,s in ((a,r),(b,r if r2 is None else r2))],c)
    def line(self,pts,r,c,n=6):
        for p,q in zip(pts,pts[1:]): self.pipe(p,q,r,c,n)
    def ball(self,p,s,c,n=20):
        x,y,z=p
        w,d,h=s
        self.rings([[(x+w*cos(t)*cos(a),y+d*sin(t)*cos(a),z+h*sin(a)) for t in (i*tau/n for i in range(n))] for a in (pi*(i/(n//2)-.5) for i in range(n//2+1))],c,True,False)
    def loft(self,sections,c,x=0,n=36,power=1):
        def curve(k): return (1 if k>=0 else -1)*abs(k)**power
        self.rings([[(x+w*curve(cos(t)),y,z-h*curve(sin(t))) for t in (i*tau/n for i in range(n))] for y,w,h,z in sections],c)
    def slab(self,pts,axis,c):
        a=Vector(axis)/2
        coords=[Vector(t) for t in pts]
        if (coords[1]-coords[0]).cross(coords[2]-coords[0]).dot(a)<0: coords.reverse()
        self.rings([[tuple(v+a*s) for v in coords] for s in (-1,1)],c,False)
    def aero(self,start,end,c,seams=True):
        # Each station has leading point, chord length, thickness and orientation.
        p,q=Vector(start[:3]),Vector(end[:3])
        v=q-p
        u=Vector((v.x,0,v.z)).normalized()
        norm=Vector((-u.z,0,u.x))
        if norm.z<0: norm=-norm
        aft=Vector((0,-1,0))
        def surface(i,t,side):
            thick=start[4]*(1-i)+end[4]*i
            return p+i*v+aft*t*(start[3]*(1-i)+end[3]*i)+norm*(side*thick*(.055+.95*(sin(pi*t)**.52)*(1-.42*t)))
        T=(0,.015,.05,.14,.3,.52,.72,.88,.97,1)
        loop=[(t,k) for k in (1,-1) for t in (T if k==1 else T[::-1])]
        if norm.cross(aft).dot(u)<0: loop.reverse()
        self.rings([[tuple(surface(i,t,s)) for t,s in loop] for i in (0,.28,.66,1)],c,True)
        if seams:
            for s in (1,-1):
                for t in (.14,.72,.97):
                    self.line([surface(i,t,s) for i in (0,.28,.66,1)],.014 if t==.72 else .008,SEAM)
                for i in (.28,.66,.94):
                    self.line([surface(i,t,s) for t in (.72,.88,.97)],.011,SEAM)
