export const heroes = [
  {
    name: '狂狱拳皇', code: 'BLAZE', role: '近战 · 霸体', color: '#ff7845', weapon: '灭世龙拳',
    perk: '重拳震爆周围敌人。出拳时抵抗普通硬直，攻击额外吸血。',
    moves: ['狂拳','烈焰冲拳','地裂爆破','百式狂袭','狱炎升龙','诸神黄昏'],
    tips: ['七段拳击，末击重爆','突进并将敌人推向前方','引爆脚下，岩浆向两侧喷发','对前方连续打出高速拳影','将周围目标挑至空中追击','天拳连续轰击，震裂整片战场']
  },
  {
    name: '影刃剑圣', code: 'SHADE', role: '瞬杀 · 追击', color: '#c698ff', weapon: '永夜双刃',
    perk: '暴击迸发剑气，击杀刷新瞬影闪。穿过敌人后可立即回身追击。',
    moves: ['流光','瞬影闪','旋刃风暴','千影杀','雷霆拔刀','万象归寂'],
    tips: ['九段快斩，末击释放剑气','瞬间穿透，收刀引爆刀痕','旋风吸入周围目标并挑飞','六道分身连续扑杀目标','短暂蓄力，剑气贯穿前方','停滞时空，全屏切割后拔刀终结']
  },
  {
    name: '末日枪神', code: 'HAVOC', role: '远程 · 压制', color: '#ffd353', weapon: '弑神武装',
    perk: '双机协同射击。弹药无限，子弹可穿透敌人。拉开距离持续压制。',
    moves: ['火神','集束榴弹','电磁重炮','死亡弹幕','武装降临','天基审判'],
    tips: ['按住持续扫射','投射三枚范围爆弹','高能光束连续贯穿前方','发射跟踪导弹轮番轰炸','部署两座自动火炮，持续 7 秒','轨道光束扫射，触发连环爆炸']
  },
  {
    name: '虚空女皇', code: 'NOVA', role: '控场 · 聚怪', color: '#63f5ff', weapon: '创世魔典',
    perk: '施法后追加元素弹。受伤时激活星光护盾，短时间内抵御追击。',
    moves: ['星芒','极寒领域','虚空黑洞','雷神之怒','天火陨落','星辰湮灭'],
    tips: ['魔弹自动追踪最近的敌人','凝结周围敌人，随后冰爆','将远处敌人吸入黑洞中心','持续追踪目标，降下连环雷击','多枚陨石分散撞击','星体坠落，将战场卷入爆炸']
  }
] as const

export const stages = [
  { name:'霓虹废都', boss:'暴走屠夫', area:'NEON DOCKS', color:'#5ee4ff', foes:[0,1], hazard:'电弧', hint:'闪过电锯冲锋，回身打碎他的护甲。' },
  { name:'熔岩兵工厂', boss:'战争熔炉', area:'SMELTER', color:'#ff894c', foes:[1,0], hazard:'熔岩', hint:'避开喷发的熔岩，趁机甲砸地后反击。' },
  { name:'极寒禁区', boss:'极地魔狼', area:'FROSTLINE', color:'#71ffea', foes:[2,4], hazard:'冰刺', hint:'闪开三连扑，魔狼半血时会召唤幻影。' },
  { name:'雷鸣神社', boss:'雷狱鬼王', area:'ONI SHRINE', color:'#ff9db0', foes:[6,5], hazard:'雷击', hint:'看准棒击落点，跳过地面雷波。' },
  { name:'深渊魔城', boss:'堕落双生', area:'BLOOD MOON', color:'#ff648a', foes:[3,5], hazard:'血咒', hint:'骑士和术士共生，消灭一方会激怒另一方。' },
  { name:'沉没王都', boss:'沧海暴君', area:'ABYSSAL CITY', color:'#35fbd4', foes:[7,2], hazard:'暗流', hint:'抵抗涡流吸引，向暴君身后闪避三叉戟。' },
  { name:'天空要塞', boss:'苍穹裁决者', area:'SKYFALL', color:'#ffcc65', foes:[4,1], hazard:'空袭', hint:'注意光剑方向，甲板崩解后轰炸会更密集。' },
  { name:'时间尽头', boss:'零界之神', area:'ZERO HOUR', color:'#cf9bff', foes:[5,3], hazard:'时裂', hint:'击破三重形态，提防时空分身复制你的招式。' }
] as const

export const artwork = [0,1,2,6,3,7,4,5]
export const mobs = ['电棍卫兵','火炮机兵','冰原异兽','深渊术士','飞翼尖兵','影武者','狐面武士','深海潜兵']
export function comboRank(n:number){
  return n>=500?'SSS+':n>=300?'SSS':n>=200?'SS':n>=100?'S':n>=50?'A':'B'
}
export const ranks = ['新手','普通','高手','大师','极限']
export const modes = {story:'闯关', duel:'决斗场', rush:'首领连战', endless:'无限怪潮', practice:'自由训练'}
export const assistLabels = {god:'我方无敌', instant:'技能零冷却', infinite:'无限觉醒', lethal:'一击必杀'}
export type Mode = keyof typeof modes
export type Assists = Record<keyof typeof assistLabels, boolean> & {speed:number}
export const clean = (): Assists => ({god:false, instant:false, infinite:false, lethal:false, speed:1})
export const boosted = (a:Assists) => a.god || a.instant || a.infinite || a.lethal || a.speed !== 1
export type GameSetup = {
  mode:Mode, hero:number, stage:number, rival:number, rank:number, bestOf:number,
  count:number, dummy:number, passive:boolean, immortal:boolean, single:boolean,
  density:number, assist:Assists
}
export const defaultSetup = (): GameSetup => ({
  mode:'story', hero:1, stage:0, rival:0, rank:1, bestOf:3, count:5, dummy:0,
  passive:true, immortal:false, single:false, density:1, assist:clean()
})
