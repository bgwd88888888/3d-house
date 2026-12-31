import { blade, weapons } from "./catalog"

// Frame counts use the same 60 Hz clock as contact, animation and replay.
function stroke(label:string,windup:number,recovery:number,reach:number,arc:number,damage:number) {
  return {label,windup:windup/60,recovery:recovery/60,reach,cosine:Math.cos(arc*Math.PI/360),damage}
}

export const kukri=1, axe=2, shovel=3
const tactical=weapons[blade]
export const meleeWeapons=[
  {
    name:"战术刀",short:"战术刀",style:"快攻",speed:1.18,drive:4.6,impact:.007,accent:"#ff9252",
    light:stroke("轻斩",5,15,tactical.reach,107,tactical.damage),heavy:stroke("重刺",12,32,2.45,64,110),
    hint:"按住轻斩左右连挥，前进重刺突进最快。"
  },
  {
    name:"尼泊尔弯刀",short:"尼泊尔",style:"横扫",speed:1.12,drive:1.85,impact:.012,accent:"#5be1ce",
    light:stroke("横斩",8,19,2.38,131,62),heavy:stroke("斜扫",16,34,2.64,114,110),
    hint:"大幅横斩或斜扫，一次能砍中两个并肩的敌人。"
  },
  {
    name:"战斧",short:"战斧",style:"精准",speed:1.13,drive:2.95,impact:.021,accent:"#ff6861",
    light:stroke("快劈",7,17,2.12,81,76),heavy:stroke("重劈",14,36,2.32,58,115),
    hint:"贴身快劈瞄准头部可一击击倒，重劈瞄准躯干即可。"
  },
  {
    name:"工兵铲",short:"工兵铲",style:"控距",speed:1.065,drive:1.25,impact:.016,accent:"#e0c172",
    light:stroke("拍击",11,21,2.59,97,52),heavy:stroke("直铲",19,39,3.14,47,110),
    hint:"拍击推开敌人，直铲距离最远，出手前要预判走位。"
  }
] as const

export function validMelee(value:unknown):value is number {
  return typeof value==="number" && Number.isInteger(value) && value>=0 && value<meleeWeapons.length
}

export const meleeWeapon=(id=0)=>meleeWeapons[id]??meleeWeapons[0]
