import * as T from "three"
import type { SceneFrame } from "../replay"
import { weapons } from "../catalog"
import { distance, origin } from "../battle/geometry"
import type { Match, Point } from "../battle/types"
import { buildArena } from "./arena"
import { disposeTree, Palette } from "./kit"
import { environment } from "./light"
import { fieldWeapons } from "./guns"
import { copyArm } from "./arms"
import { gait } from "./gait"
import { copyLeg } from "./legs"
import { pose, soldier } from "./soldier"
import { weather } from "./weather"
import { firstPerson } from "./viewmodel"
import { effects, flareTexture } from "./effects"

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference:"high-performance" })
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  return renderer
}

export function createWorld(renderer: T.WebGLRenderer, game: Match, quality: number, skin=0) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(70,1,.049,200)
  const palette = new Palette(), env = environment(), flare = flareTexture()
  scene.environment = env
  const { dome, key, wet } = buildArena(scene,game.map,palette,quality)
  const fp = firstPerson(env,flare,skin,game.map,key,quality)
  const templates = [soldier(palette,0),soldier(palette,1)]
  const guns = fieldWeapons(palette)
  const players = game.fighters.map(p=>{
    const template = templates[p.team]
    const root = template.root.clone(true)
    scene.add(root)
    const copy = (obj: T.Object3D) => root.children[template.root.children.indexOf(obj)] as T.Group
    const body = copy(template.body)
    const gun = body.children[template.body.children.indexOf(template.gun)] as T.Group
    for (const item of guns) gun.add(item.clone())
    if (quality) root.traverse(obj=>{
      if (obj instanceof T.Mesh && !obj.material.transparent) obj.castShadow=true
    })
    return { root, body, gun, support:copyArm(template.support,body), grip:copyArm(template.grip,body),
      shadow:copy(template.shadow) as unknown as typeof template.shadow, step:gait(p.id),
      left:copyLeg(template.left,copy(template.left.top)), right:copyLeg(template.right,copy(template.right.top)) }
  })
  const fx = effects(scene,flare,game.map)
  const particles = weather(scene,game.map,quality)
  const grenades = game.fighters.map(()=>{
    const obj = new T.Mesh(new T.SphereGeometry(.13,9,8),new T.MeshStandardMaterial({color:0x394638,emissive:0xff3600,emissiveIntensity:.44}))
    scene.add(obj)
    return obj
  })
  const vector = new T.Vector3()
  let tilt = 0, shake = 0, previousY = 0
  let width = 0, height = 0, zoom = 1
  let nextShadow = -1, viewer = -1
  function resize() {
    const w = innerWidth, h = innerHeight
    const density = quality===2 ? Math.max(2,devicePixelRatio) : devicePixelRatio
    const dpr = Math.min(density,[1,1.5,2.5][quality], Math.sqrt([1550000,3700000,8400000][quality]/(w*h)),renderer.capabilities.maxTextureSize/Math.max(w,h))
    width = w
    height = h
    renderer.setPixelRatio(dpr)
    renderer.setSize(width,height,false)
    camera.aspect = width/height
  }
  function draw(id: number, dt: number, frame:SceneFrame=game, inspecting=false) {
    if (viewer!==id) {
      viewer=id
      previousY=tilt=shake=0
      zoom=1
      if (quality) nextShadow=-1
      fx.clear()
      fp.reset()
    }
    if (width!==innerWidth || height!==innerHeight) resize()
    const p = frame.fighters[id], time = frame.time
    fx.update(dt)
    particles(time,dt)
    for(const e of frame.events) {
      fx.emit(e,frame.fighters[e.from],e.from===id)
      if (e.type==="hit" && e.target===id) shake = .037
      if (e.from!==id) continue
      if (e.type==="shot") {
        fp.fireGun(e.weapon!)
      }
      if (e.type==="slash") fp.strike(!!e.heavy)
      if (e.type==="throw") fp.lower(.5)
      if (e.type==="spawn") fp.reset()
      if (e.type==="swap" || e.type==="spawn") fp.lower(.25)
    }
    for(const q of frame.fighters) {
      const model = players[q.id]
      pose(model,q,dt)
      if (q.id === id || (q.team===p.team && distance(q,p)<.76)) model.root.visible = false
    }
    grenades.forEach((obj,i)=>{
      const g = frame.frags[i]
      obj.visible = !!g
      if (g) obj.position.copy(g)
    })
    const eye = origin(p)
    const f = Math.min(1,p.speed/6)
    const target = p.hp ? eye.y : p.y+.43
    previousY = !previousY || Math.abs(target-previousY)>1.6 ? target :
      previousY+(target-previousY)*(1-Math.exp(-(p.hp ? 27 : 5)*dt))
    camera.position.set(p.x,previousY+Math.sin(time*16)*.027*f,p.z)
    tilt += ((p.hp ? 0 : -.34)-tilt)*(1-Math.exp(-dt*4))
    camera.rotation.set(p.pitch+p.recoil+(Math.random()-.5)*shake,-p.yaw,tilt+shake*.55,"YXZ")
    const aim = p.aim && p.hp ? 1/weapons[p.gun].zoom : p.sprint ? 1.09 : 1
    zoom += (aim-zoom)*(1-Math.exp(-dt*24))
    camera.fov = (camera.aspect<1.2?79:68)*zoom
    camera.updateProjectionMatrix()
    dome.position.copy(camera.position)
    dome.material.uniforms.seconds.value=time
    shake *= Math.exp(-dt*12)
    wet?.render(renderer,camera)
    if (time>=nextShadow) {
      renderer.shadowMap.needsUpdate = true
      nextShadow = quality ? time+(quality===2?.014:.03) : Infinity
    }
    renderer.clear()
    renderer.render(scene,camera)
    fp.draw(renderer,p,dt,time,camera,inspecting)
  }
  function project(point: Point) {
    vector.copy(point).project(camera)
    if (vector.z>1 || vector.z<0) return null
    return { x: (vector.x+1)*width/2, y: (1-vector.y)*height/2 }
  }
  function dispose() {
    wet?.dispose()
    key.shadow.dispose()
    fp.dispose()
    fx.dispose()
    dome.material.uniforms.atlas.value.dispose()
    disposeTree(scene)
    disposeTree(fp.scene)
    env.dispose()
    flare.dispose()
    renderer.renderLists.dispose()
  }
  return { draw, project, dispose, ready: palette.ready() }
}
