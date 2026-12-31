import * as T from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { addGrain } from "./surface"
import { asset } from "../assets"

type Paint = number | T.Color
export type Vec = [number, number, number]
export const pi = Math.PI
export const half = pi/2
const materials = {
  matte: [.82,.04], steel: [.39,.56], chrome: [.24,.72], lacquer: [.23,.18],
  glass: [.16,.38], cloth: [.96,0], uniform: [.81,.04], visor: [.14,.42], lit: [1,0]
} as const
type Finish = keyof typeof materials
export type Surface = T.Material | Finish
export function seeded(n: number) {
  return () => (n = Math.imul(1664525,n)+1013904223 >>> 0) / 4294967296
}

export function bitmap(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext("2d")!)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export class Palette {
  readonly mats = new Map<string,T.Material>()
  readonly textures = new Map<string,T.Texture>()
  private loader = new T.TextureLoader()
  private pending: Promise<void>[] = []
  material(key: string, create: () => T.Material) {
    if (!this.mats.has(key)) this.mats.set(key, create())
    return this.mats.get(key)!
  }
  finish(value: Surface) {
    if (typeof value !== "string") return value
    return this.material(value, () => {
      if (value === "lit") return new T.MeshBasicMaterial({ vertexColors: true })
      const [roughness, metalness] = materials[value]
      const mat = new T.MeshStandardMaterial({ roughness, metalness, vertexColors: true })
      return value==="steel" || value==="cloth" || value==="matte" || value==="uniform" ? addGrain(mat,value) : mat
    })
  }
  image(file: string, data = false) {
    if (!this.textures.has(file)) {
      let end!: () => void
      this.pending.push(new Promise(resolve => { end = resolve }))
      const texture = this.loader.load(asset(file+".webp"), end, undefined, end)
      if (!data) texture.colorSpace = T.SRGBColorSpace
      texture.wrapS = texture.wrapT = T.RepeatWrapping
      texture.anisotropy = 8
      this.textures.set(file, texture)
    }
    return this.textures.get(file)!
  }
  surface(name: string, normal = false) {
    return this.material(name, () => new T.MeshStandardMaterial({
      map: this.image(name), normalMap: normal ? this.image(name+"-n",true) : null,
      normalScale: new T.Vector2(.65,.65), vertexColors: true, roughness: .84
    }))
  }
  ready() { return Promise.all(this.pending) }
}

export class Kit {
  private groups = new Map<T.Material, T.BufferGeometry[]>()
  constructor(readonly palette: Palette) {}
  add(g: T.BufferGeometry, xyz: Vec, color: Paint, surface: Surface, rotation: Vec = [0,0,0]) {
    const material = this.palette.finish(surface)
    g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation,"YXZ")))
    g.translate(...xyz)
    const position = g.getAttribute("position")
    // Keep shared vertices on dense curved surfaces. Only flat, unindexed
    // pieces need a sequential index to merge into the same material batch.
    if (!g.index) {
      const indices=position.count>65535 ? new Uint32Array(position.count) : new Uint16Array(position.count)
      for (let i=0;i<indices.length;i++) indices[i]=i
      g.setIndex(new T.BufferAttribute(indices,1))
    }
    const tint = new T.Color(color)
    const rgb = new Float32Array(position.count*3)
    for (let i=0; i<position.count; i++) tint.toArray(rgb, i*3)
    g.setAttribute("color",new T.BufferAttribute(rgb,3))
    if (!this.groups.has(material)) this.groups.set(material,[])
    this.groups.get(material)!.push(g)
    return g
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Paint, surface: Surface = "matte", radius = 0, rotation?: Vec) {
    const g = radius ? new RoundedBoxGeometry(w,h,d,1,radius) : new T.BoxGeometry(w,h,d)
    return this.add(g, [x,y,z], color, surface, rotation)
  }
  tube(x: number, y: number, z: number, r: number, length: number, color: Paint, surface: Surface = "steel", rotation?: Vec, bottom = r, sides = 12) {
    return this.add(new T.CylinderGeometry(r, bottom, length, sides), [x,y,z], color, surface, rotation)
  }
  oval(x: number, y: number, z: number, w: number, h: number, d: number, color: Paint, surface: Surface = "matte", rotation?: Vec) {
    return this.add(new T.SphereGeometry(1,16,10).scale(w/2,h/2,d/2),[x,y,z],color,surface,rotation)
  }
  beam(a: Vec, b: Vec, r: number, color: Paint, surface: Surface = "matte", end = r) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const g = new T.CylinderGeometry(end,r,v.length(),8)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), v.normalize()))
    this.add(g, [(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2], color, surface)
  }
  tile(g: T.BufferGeometry, w: number, h: number, d: number, scale: number) {
    const uv = g.getAttribute("uv"), normal = g.getAttribute("normal")
    for (let i=0; i<uv.count; i++) {
      uv.setXY(i, uv.getX(i)*(Math.abs(normal.getX(i))>.7 ? d : w)/scale,
        uv.getY(i)*(Math.abs(normal.getY(i))>.7 ? d : h)/scale)
    }
  }
  plane(x:number,y:number,z:number,w:number,h:number,yaw:number,mat:T.Material) {
    return this.add(new T.PlaneGeometry(w,h),[x,y,z],0xffffff,mat,[0,yaw,0])
  }
  panel(x: number, y: number, z: number, w: number, h: number, yaw: number, atlas: "props"|"sides"|"fronts"|"facades"|"quarters"|"arcades", index: number, light = false) {
    const mat = this.palette.material(atlas+light, () => {
      const map = this.palette.image(atlas)
      const detail = this.palette.image("concrete")
      const panel = light ? new T.MeshBasicMaterial({map}) : new T.MeshStandardMaterial({
        map,bumpMap:map,bumpScale:.013,roughness:.67
      })
      return addGrain(panel,"panel",detail)
    })
    const g = this.plane(x,y,z,w,h,yaw,mat)
    const uv = g.getAttribute("uv"), cols = atlas === "props" ? 3 : 2, rows = atlas === "props" || atlas==="sides" ? 3 : 4
    for (let i=0; i<uv.count; i++) uv.setXY(i,(index%cols+.012+.976*uv.getX(i))/cols, (rows-1-Math.floor(index/cols)+.016+.968*uv.getY(i))/rows)
  }
  finish(parent: T.Object3D, shadow = true) {
    const group = new T.Group()
    for (const [mat, shapes] of this.groups) {
      const mesh = new T.Mesh(mergeGeometries(shapes), mat)
      mesh.castShadow = shadow && !mat.transparent && !(mat instanceof T.MeshBasicMaterial)
      mesh.receiveShadow = true
      group.add(mesh)
    }
    parent.add(group)
    this.groups.clear()
    return group
  }
}

export function disposeTree(root: T.Object3D) {
  const resources = new Set<T.BufferGeometry | T.Material | T.Texture>()
  root.traverse(obj => {
    if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Sprite) {
      resources.add(obj.geometry)
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        resources.add(mat)
        for (const val of Object.values(mat)) if (val instanceof T.Texture) resources.add(val)
      }
    }
  })
  resources.forEach(r => r.dispose())
}
