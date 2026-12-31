export const zones = [
  { name: "远洋货港", code: "PORT 09", hint: "穿过货柜夹道，从吊机侧翼包抄中央货场。", theme: "port", w: 38, d: 52, fog: 0xb8dcf1, sky: 0x1675ca, sun: 0xffebce },
  { name: "流沙古城", code: "KASBAH", hint: "争夺拱门两端，在庭院与集市间迂回。", theme: "sand", w: 44, d: 56, fog: 0xffdfb8, sky: 0x2f80c6, sun: 0xffe0b9 },
  { name: "极地哨站", code: "SUMMIT", hint: "利用雪地机库挡住长线狙击，从侧路登高。", theme: "snow", w: 42, d: 64, fog: 0xd0e3fc, sky: 0x365d9f, sun: 0xf4faff },
  { name: "霓虹暗巷", code: "AFTERGLOW", hint: "街巷狭窄，贴着店铺转角抢占先手。", theme: "neon", w: 34, d: 44, fog: 0x3d4278, sky: 0x121933, sun: 0xb9bfff },
  { name: "枫隐别院", code: "RED MAPLE", hint: "穿过中央亭，在回廊两侧交叉掩护。", theme: "garden", w: 44, d: 50, fog: 0xf8e2c8, sky: 0x5590b7, sun: 0xffdaaa },
  { name: "日落海崖", code: "SOLSTICE", hint: "控制中庭露台，留意两翼海景长廊。", theme: "villa", w: 46, d: 54, fog: 0xffbb93, sky: 0x665589, sun: 0xffb277 }
] as const

export const weapons = [
  { name: "VX-4", title: "先锋", type: "突击步枪", desc: "中距离点射稳定，适合连续推进。", cap: 30, delay: .094, damage: 31, head: 3.4, reach: 30, pellets: 1, spread: .004, kick: .024, reload: 1.75, zoom: 1.5, color: 0xea6933 },
  { name: "K-72", title: "烬麟", type: "重型步枪", desc: "连射时麟目和角纹逐渐亮起。中远距离用两三发短点射压住枪口。", cap: 27, delay: .119, damage: 39, head: 3.2, reach: 38, pellets: 1, spread: .005, kick: .041, reload: 2.05, zoom: 1.65, color: 0xffae43 },
  { name: "M9S", title: "疾风", type: "冲锋枪", desc: "移动快，射速高，抢占近距离先手。", cap: 38, delay: .065, damage: 24, head: 2.8, reach: 13, pellets: 1, spread: .009, kick: .016, reload: 1.38, zoom: 1.35, color: 0x15c7de },
  { name: "LR-90", title: "霜狼", type: "栓动狙击枪", desc: "开镜击中躯干即可淘汰，开火后需要拉栓。", cap: 6, delay: 1.23, damage: 112, head: 2, reach: 68, pellets: 1, spread: .046, kick: .091, reload: 2.55, zoom: 4.8, color: 0xd2e2eb },
  { name: "SG-8", title: "裂地", type: "霰弹枪", desc: "一枪九枚弹丸，适合守住狭窄转角。", cap: 8, delay: .69, damage: 18, head: 1.6, reach: 8, pellets: 9, spread: .062, kick: .074, reload: 2.15, zoom: 1.2, color: 0xc32b32 },
  { name: "P-12", title: "蜂刺", type: "手枪", desc: "备用武器", cap: 12, delay: .187, damage: 34, head: 3, reach: 19, pellets: 1, spread: .008, kick: .033, reload: 1.16, zoom: 1.35, color: 0x92a3b3 },
  { name: "锋刃", title: "余烬", type: "战术刀", desc: "移动迅捷，左键轻击，右键重击。", cap: 0, delay: 20/60, damage: 56, head: 1, reach: 2.2, pellets: 1, spread: 0, kick: 0, reload: 0, zoom: 1, color: 0xef6128 }
] as const
export const blade = weapons.length - 1
export const secondary = blade - 1
export const equipped = (slot:number,primary:number) => slot===2 ? blade : slot===1 ? secondary : primary
export const modes = [
  { name:"常规战", hint:"自选主武器和近战武器，携带手枪和一枚破片手雷。" },
  { name:"狙击战", hint:"全员使用 LR-90，开镜远射。射后自动拉栓，每 6 发换弹，备弹不限。" },
  { name:"刀战", hint:"四种近战武器自由选用。正面格挡后可反击，贴近背后轻击可一击制敌。" }
]
export const levels = ["新兵", "精锐", "王牌"]
export const goals = [20, 40, 60, 100]
export const teamNames = ["蓝锋", "赤焰"]
export const roleCount = 3
export const names = ["先锋", "山雀", "回声", "游隼", "脉冲", "灰狼", "猎影", "扳机", "北风", "雷鸣"]
export const duration = (goal: number) => Math.min(900, 240 + goal * 6)

export type Rules = { map: number; goal: number; level: number; mode: number }
export type Setup = Rules & { gun: number; melee: number; skin: number; role: number; nickname: string; sensitivity: number; volume: number; music: boolean; ambient: boolean; voice: boolean; replay: boolean; quality: number; color: number }
export const defaultSetup: Setup = {
  map: 0, mode: 0, goal: 40, level: 1, gun: 1, melee: 0, skin: 0, role: 0, nickname: "先锋", sensitivity: 45,
  volume: 58, music: true, ambient: true, voice: true, replay: true, quality: 1, color: 0
}
export function clockText(seconds: number) {
  const n = Math.max(0, Math.ceil(seconds))
  return String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0")
}
