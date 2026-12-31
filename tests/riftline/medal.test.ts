import assert from "node:assert/strict"
import test from "node:test"
import type { Event } from "../../lib/riftline/battle/types"
import { blade } from "../../lib/riftline/catalog"
import { axe, kukri, shovel } from "../../lib/riftline/meleeCatalog"
import { margins, medalLayout } from "../../lib/riftline/ui/hudLayout"
import { killMedal } from "../../lib/riftline/ui/killMedal"
import { crests } from "../../lib/riftline/ui/medalArt"

const kill:Event={type:"kill",from:0,target:6,weapon:1}
const knife={...kill,weapon:blade}

test("单杀按击杀方式授勋，刀战和常规战沿用对应武器的招式",()=>{
  assert.equal(killMedal(kill,1,"猎影").icon,"skull")
  assert.equal(killMedal({...kill,head:true},1,"猎影").icon,"scope")
  assert.equal(killMedal({...kill,weapon:-1},1,"猎影").icon,"frag")
  for (const [melee,light,heavy] of [[0,"轻斩","重刺"],[kukri,"横斩","斜扫"],[axe,"快劈","重劈"],[shovel,"拍击","直铲"]] as const) {
    const event={...knife,melee}
    assert.equal(killMedal(event,1,"猎影").icon,"blades")
    assert.equal(killMedal(event,1,"猎影").title,light)
    assert.equal(killMedal(event,1,"猎影",true).title,heavy)
  }
  assert.equal(killMedal({...knife,backstab:true,head:true},1,"猎影").title,"背刺")
})

test("二到六连逐级换章，此后保留实际连杀数、击杀方式和目标",()=>{
  for (const [i,icon] of ["wolf","eagle","oni","phoenix","dragon"].entries()) {
    const award=killMedal({...kill,head:true},i+2,"猎影")
    assert.equal(award.icon,icon)
    assert.ok(crests[award.icon])
    assert.equal(award.caption,"爆头  ·  猎影")
  }
  const run=killMedal({...knife,backstab:true},12,"北风")
  assert.equal(run.icon,"dragon")
  assert.equal(run.title,"12 连杀")
  assert.equal(run.caption,"背刺  ·  北风")
  assert.match(killMedal({...kill,weapon:-1},3,"山雀").caption,/爆破/)
})

test("横屏徽章避开换弹和弹匣，竖屏徽章避开操作区，均保留准星空间",()=>{
  for (const [w,h] of [[320,568],[390,844],[568,320],[844,390],[740,600],[1280,720],[1920,1080]]) {
    for (const toolbar of [true,false]) {
      const layout=margins(w,h,true,toolbar)
      const {scale,y,raiseStatus,captionSize}=medalLayout(w,h,layout)
      const top=y-84*scale,bottom=y+(70+captionSize)*scale
      assert.ok(captionSize*scale>=10.99)
      assert.ok(320*scale<w)
      if (w<h) {
        assert.ok(top>=125 && bottom<=h/2-42)
      } else {
        assert.ok(top>=h/2+(raiseStatus?30:93))
        assert.ok(bottom<=layout.bottom-26*layout.scale+.01)
      }
    }
  }
})
