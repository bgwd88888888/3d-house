export const PETS = [
  { id: "fox", name: "雪绒", species: "流光灵狐", color: "#ffae8e" },
  { id: "dragon", name: "霜麟", species: "碧海云龙", color: "#64efde" },
  { id: "phoenix", name: "丹翎", species: "赤焰朱雀", color: "#ff814d" },
  { id: "whale", name: "星澜", species: "银河独角鲸", color: "#7ecaff" },
  { id: "panda", name: "栗栗", species: "飞行小熊猫", color: "#ffbc67" },
  { id: "bunny", name: "月铃", species: "幻蝶月兔", color: "#d3a4ff" },
] as const;

export type PetId = typeof PETS[number]["id"];
export const NO_PET = PETS.length;
