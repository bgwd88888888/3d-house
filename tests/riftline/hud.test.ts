import assert from "node:assert/strict"
import test from "node:test"
import { margins, overAmmo } from "../../lib/riftline/ui/hudLayout"
import { openingTips } from "../../lib/riftline/ui/instruments"

test("横竖屏、工具栏和窄窗口下血量与弹药栏保持间隔，检视触区不侵入画面中央",()=>{
  for(const [w,h] of [[320,640],[390,844],[667,375],[896,414],[740,600],[1024,768],[1920,1080]]) {
    for(const toolbar of [false,true]) {
      const layout=margins(w,h,true,toolbar)
      const {left,right,bottom,scale}=layout
      assert.ok(scale>0 && scale<=1)
      assert.ok(bottom+35*scale<=h)
      assert.ok(left+220*scale<right-244*scale)
      assert.ok(right<=w && left>=0)
      assert.ok(overAmmo(right-124*scale,bottom,layout))
      assert.ok(!overAmmo(w*.5,h*.5,layout))
      assert.ok(!overAmmo(left+68*scale,bottom,layout))
    }
  }
  assert.ok(margins(740,600,false,false).space<180)
  assert.ok(margins(1024,768,false,false).space>180)
})

test("操作提示按输入方式和玩法选择，刀战不展示换弹、手雷与检视",()=>{
  for(const touch of [false,true]) {
    for (let i=0;i<8;i++) assert.doesNotMatch(openingTips(i,2,touch),/换弹|手雷|检视/)
    assert.equal(openingTips(8,0,touch),"")
  }
  assert.match(openingTips(4,0,false),/4\/G 手雷/)
  assert.match(openingTips(4,0,false),/H 检视/)
  assert.match(openingTips(7,1,true),/长按弹药栏/)
})
