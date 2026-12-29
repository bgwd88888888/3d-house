export const W = 480, TAU = Math.PI * 2
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
export const rand = (a, b) => a + Math.random() * (b - a)
export const pick = list => list[Math.floor(Math.random() * list.length)]
export const mod = (n, m) => ((n % m) + m) % m
export const pad = n => String(n).padStart(2, '0')
export const difficulties = [
  {id:'easy', name:'简单', rate:.9, color:'#65f3cd', record:'best'},
  {id:'hard', name:'困难', rate:1.05, color:'#ffca53', record:'best-hard'},
  {id:'inferno', name:'炼狱', rate:1.2, color:'#ff8473', record:'best-inferno'}
]
export const items = {
  life:   ['生命补给','#ff4669',5],
  speed:  ['极速射击','#ffb41b',5],
  power:  ['火力强化','#ff6730',5],
  multi:  ['多重射击','#2abcff',4],
  rocket: ['追踪导弹','#fe6856',3],
  shield: ['能量护盾','#00e1cc',3],
  wing:   ['僚机支援','#9684ff',2],
  magnet: ['磁力吸附','#fb69ed',15],
  bomb:   ['全屏轰炸','#ffb921',1]
}
export const guns = ['speed','power','multi']
export const specialDuration=15
export const specialInterval=90
export const specials={
  laser:{name:'超级激光',mark:'L',color:'#46faff',interval:.09},
  snake:{name:'密集 S 弹',mark:'S',color:'#ff71ec',interval:.1},
  chain:{name:'连锁闪电',color:'#ac9bff',interval:.24},
  nova:{name:'彩虹星雨',mark:'★',color:'#ffdc50',interval:.17}
}
export const spectrum=['#ff6b91','#ff9856','#ffe458','#69ffad','#57eaff','#8ba4ff','#ef91ff']
export const specialIds=Object.keys(specials)
export const isSpecial=id=>Object.hasOwn(specials,id)
export function newSpecial() {
  return {id:null,remaining:0,cooldown:0,wait:rand(16,21),misses:0,arcs:[]}
}
export const equipment = [...guns,'rocket','wing']
export const loadout = [...equipment,'shield']
export const sizes = [49,57,58,96,110,211]
export const hp = [2,5,8,25,50]
export const points = [100,250,400,1000,2000,10000]
export const stages=['热带海洋','海岛基地','沙漠峡谷','暴风云层','夜间城市']
export const chiefs=['深海霸主','双子猎手','沙漠巨蝎','雷霆领主','末日要塞']
export const frames=['天穹圣翼','碧霄龙骑','冰晶天刃','紫电幻影','黑曜日冕','赤金神凰']
export const tiers=[0,1,4,8,13,17]
export const bossY=203
export const clearTime=3.2
export const stageIndex=wave=>Math.floor((wave-1)/5)%stages.length
export const bossIndex=wave=>wave%5===0?stageIndex(wave):-1
export const bossName=wave=>chiefs[bossIndex(wave)]??'空中堡垒'
export const comboFactor=count=>Math.min(5,1+Math.floor(count/5))
export const durationText=seconds=>pad(Math.floor(seconds/60))+':'+pad(Math.floor(seconds%60))
export const equipmentScore=state=>equipment.reduce((sum,id)=>sum+state[id],0)
export function tierOf(state) {
  const score=equipmentScore(state)
  let tier=0
  while(tiers[tier+1]<=score) tier++
  return tier
}
export const clampPilot=x=>clamp(x,26,W-26)
export const strikeDamage=enemy=>85+(enemy.type===5?Math.ceil(enemy.max*.08):0)
export const inRange=enemy=>enemy.health>0 && enemy.y>=(enemy.type===5?113:enemy.w*.35)
export const wingX=(x,i)=>clamp(x+(i===0?-1:1)*72,15,W-15)
export const beamRadius=multi=>21+multi*4
export const planeLine=height=>height-159
// Calibrate to first contact with the leading edge of the fortress, not the canvas height.
export const rangeScale=height=>(planeLine(height)-bossY-88)/(planeLine(820)-bossY-88)
export const bossWing=.32

export function waveRules(wave,rank,rush=false) {
  const progress=wave-1
  const late=Math.max(0,wave-3)
  const pace=1+rank*.05+progress*.5/(progress+16)+late*.42/(late+12)
  return {
    spawnRate:difficulties[rank].rate+Math.min(progress*.03,.45),
    armor:1+rank*.04+progress*.045+late*.105+late*late*.0018,
    bossHP:Math.round((rush ? 1300+stageIndex(wave)*365 : 110+progress*69+progress*progress*2.3)*(1+rank*.14)),
    flight:1+rank*.025+progress*.42/(progress+18),
    attack:pace,
    warning:.58/Math.sqrt(pace),
    eliteChance:Math.min(.8,.3+rank*.1+progress*.012),
    chargeScale:Math.max(1.3,1.85/(1+progress*.02))
  }
}
