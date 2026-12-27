export const fighters = [
  {
    name: "赤霄", title: "焚天剑客", color: "#ff5326", speed: 6.3, reach: 205, power: 1,
    skill: "流火斩", art: "rush", hint: "向前突进，挥剑横斩", ultimate: "赤龙焚天",
  },
  {
    name: "凌霜", title: "雪域剑姬", color: "#49dafa", speed: 6, reach: 211, power: 1,
    skill: "凝霜诀", art: "ice", hint: "飞剑命中后短暂冻结对手", ultimate: "万里霜华",
  },
  {
    name: "夜翎", title: "无影刺客", color: "#b78aff", speed: 7.05, reach: 161, power: 0.95,
    skill: "移形刺", art: "blink", hint: "闪至对手身后突袭", ultimate: "千影归刃",
  },
  {
    name: "不动", title: "伏虎罗汉", color: "#ffb52e", speed: 5.25, reach: 178, power: 1.24,
    skill: "撼山震", art: "quake", hint: "震击地面，破除地面格挡", ultimate: "金刚伏魔",
  },
  {
    name: "青岚", title: "玉扇公子", color: "#48f1b1", speed: 6.5, reach: 187, power: 0.96,
    skill: "回风扇", art: "gale", hint: "连续打出两道远程风刃", ultimate: "风卷残云",
  },
  {
    name: "雷狩", title: "天罚鬼将", color: "#999aff", speed: 5.1, reach: 245, power: 1,
    skill: "引雷令", art: "bolt", hint: "召唤落雷，锁定出招时的位置", ultimate: "九霄雷劫",
  },
  {
    name: "绯虎", title: "破阵拳师", color: "#ff792d", speed: 7, reach: 156, power: 1.08,
    skill: "升龙拳", art: "upper", hint: "向前跃起，将近身对手挑飞", ultimate: "虎啸山林",
  },
  {
    name: "沧溟", title: "怒海狂刀", color: "#459fff", speed: 5.3, reach: 197, power: 1.13,
    skill: "缚浪锁", art: "pull", hint: "用锁链把远处的对手拉到身前", ultimate: "怒涛破岸",
  },
  {
    name: "桃夭", title: "花间伞客", color: "#ff80ba", speed: 6.5, reach: 207, power: 1,
    skill: "落花阵", art: "bloom", hint: "在前方布下花阵，触碰即绽放", ultimate: "十里芳菲",
  },
  {
    name: "归藏", title: "云游剑圣", color: "#ffe39b", speed: 5.6, reach: 203, power: .96,
    skill: "无相式", art: "counter", hint: "架势中受击会化解伤害并反击", ultimate: "万剑归宗",
  },
] as const;

export type Fighter = (typeof fighters)[number];
export type Art = Fighter["art"];
export type Side = 0 | 1;
export type Pair<T> = [T, T];
export type Mode = "versus" | "solo";
export interface Match {
  picks: Pair<number>;
  stage: number;
  mode: Mode;
}

export const stages = ["枫隐台", "寒月峰", "千佛崖"];
export const portrait = (id: number) => `/games/duel/hero${id}.webp`;
export const arena = (stage: number) => `/games/duel/stage${stage}.webp`;
export const poses = (id: number) => `/games/duel/sprite${id}.webp`;
export const player = (side: Side, mode: Mode) => side === 0 ? "1P" : mode === "solo" ? "CPU" : "2P";
export const sides = [0, 1] as const;
