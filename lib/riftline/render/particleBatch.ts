import * as T from "three"

// All sparks and flashes share one transparent pass. The alpha-blended smoke
// uses the same geometry layout in a second pass.
const vertexShader=`
  attribute vec3 center;
  attribute vec3 tail;
  attribute vec2 shape;
  attribute vec4 ink;
  varying vec3 panel;
  varying vec4 tint;
  void main() {
    vec3 p=(modelViewMatrix*vec4(center,1.)).xyz;
    vec3 delta=mat3(modelViewMatrix)*tail;
    bool line=dot(delta,delta)>.0000001;
    panel=vec3(position.xy*.5+.5,line?1.:0.);
    if (line) {
      // Project the actual endpoints, including their depth difference.
      vec2 tangent=delta.xy*(-p.z)+delta.z*p.xy;
      float d=length(tangent);
      tangent=d>.00001?tangent/d:vec2(1.,0.);
      p+=delta*panel.y;
      float width=max(shape.x,min(.028,-p.z*.00155));
      p.xy+=width*(vec2(-tangent.y,tangent.x)*position.x*mix(1.,.43,panel.y)+tangent*position.y);
    } else {
      float a=cos(shape.y), b=sin(shape.y);
      p.xy+=mat2(a,b,-b,a)*position.xy*shape.x;
    }
    tint=ink;
    tint.a*=smoothstep(.17,.62,-p.z);
    gl_Position=projectionMatrix*vec4(p,1.);
  }
`
const fragmentShader=`
  uniform sampler2D sprite;
  varying vec3 panel;
  varying vec4 tint;
  void main() {
    if(panel.z>.5) {
      float x=abs(2.*panel.x-1.);
      float core=1.-smoothstep(.08,.52,x);
      float halo=1.-smoothstep(.15,1.,x);
      float falloff=smoothstep(.0,.12,panel.y)*(1.-smoothstep(.16,1.,panel.y));
      gl_FragColor=vec4(mix(tint.rgb,vec3(1.,.91,.59),core*(1.-panel.y)*.71),
        tint.a*falloff*(.71*core+.29*halo));
    } else {
      gl_FragColor=tint*texture2D(sprite,panel.xy);
    }
    #include <colorspace_fragment>
  }
`

export function particleBatch(scene:T.Scene,map:T.Texture,capacity:number,additive:boolean) {
  const quad=new T.PlaneGeometry(2,2)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(quad.index)
  geometry.setAttribute("position",quad.getAttribute("position"))
  const data=new T.InstancedInterleavedBuffer(new Float32Array(capacity*12),12)
  data.setUsage(T.DynamicDrawUsage)
  for(const [name,width,offset] of [["center",3,0],["tail",3,3],["shape",2,6],["ink",4,8]] as const) {
    geometry.setAttribute(name,new T.InterleavedBufferAttribute(data,width,offset))
  }
  const material=new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms:{sprite:{value:map}},transparent:true,depthWrite:false,
    blending:additive ? T.AdditiveBlending : T.NormalBlending,
    side:T.DoubleSide,forceSinglePass:true
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=additive?3:2
  scene.add(mesh)
  function clear() {
    geometry.instanceCount=0
    mesh.visible=false
  }
  clear()
  function put(center:T.Vector3,tail:T.Vector3,radius:number,rotation:number,color:T.Color,opacity:number) {
    if(geometry.instanceCount===capacity) return
    const offset=geometry.instanceCount++*data.stride
    center.toArray(data.array,offset)
    tail.toArray(data.array,offset+3)
    data.array[offset+6]=radius
    data.array[offset+7]=rotation
    color.toArray(data.array,offset+8)
    data.array[offset+11]=opacity
    if(!mesh.visible) {
      data.needsUpdate=true
      mesh.visible=true
    }
  }
  function dispose() {
    mesh.removeFromParent()
    material.dispose()
    geometry.dispose()
  }
  return {put,clear,dispose}
}
