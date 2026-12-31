import assert from "node:assert/strict"
import test from "node:test"
import * as T from "three"
import { weapons } from "../../lib/riftline/catalog"
import { emberRifle } from "../../lib/riftline/render/ember"
import { disposeTree, Kit, Palette } from "../../lib/riftline/render/kit"
import { settings } from "../../lib/riftline/storage"

test("新玩家默认装备烬麟，已保存的主武器不被覆盖",()=>{
  const saved=Object.getOwnPropertyDescriptor(globalThis,"localStorage")
  let stored="{}"
  try {
    Object.defineProperty(globalThis,"localStorage",{value:{getItem:()=>stored},configurable:true})
    assert.equal(weapons[settings().gun].title,"烬麟")
    stored=JSON.stringify({gun:0})
    assert.equal(settings().gun,0)
    stored=JSON.stringify({gun:3})
    assert.equal(settings().gun,3)
  } finally {
    if (saved) Object.defineProperty(globalThis,"localStorage",saved)
    else Reflect.deleteProperty(globalThis,"localStorage")
  }
})

test("烬麟的金属件不穿过瞄准轴，开镜收起流焰，退镜恢复",()=>{
  const palette=new Palette()
  palette.textures.set("ember",new T.Texture())
  const root=new T.Group(), kit=new Kit(palette)
  const pulse=emberRifle(kit,root)
  const details=kit.finish(root,false)
  root.updateMatrixWorld()
  const sight=new T.Raycaster(new T.Vector3(0,.115,.3),new T.Vector3(0,0,-1))
  assert.equal(sight.intersectObject(details).length,0)
  const mask=root.children.find(m=>m instanceof T.Mesh && !m.material.colorWrite)!
  const flame=details.children.find(m=>m instanceof T.Mesh && m.material instanceof T.ShaderMaterial) as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  assert.ok(flame && mask)
  for(const obj of details.children) {
    const geometry=(obj as T.Mesh).geometry
    geometry.computeBoundingSphere()
    assert.ok(Number.isFinite(geometry.boundingSphere!.radius))
  }
  pulse(1,.9,.03,4,1)
  assert.ok(mask.visible)
  assert.equal(flame.material.uniforms.visibility.value,0)
  assert.equal(flame.material.uniforms.power.value,1)
  pulse(2)
  assert.ok(!mask.visible)
  assert.equal(flame.material.uniforms.visibility.value,1)
  assert.equal(flame.material.uniforms.power.value,0)
  disposeTree(root)
})
