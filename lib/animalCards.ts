export type Animal = {
  id: string;
  name: string;
  pinyin: string;
  fact: string;
};

export type Habitat = {
  id: "land" | "sea" | "sky";
  label: string;
  animals: Animal[];
};

export const habitats: Habitat[] = [
  {
    id: "land",
    label: "陆地",
    animals: [
      { id: "lion", name: "狮子", pinyin: "shī zi", fact: "我有一圈蓬松的鬃毛，像个大太阳！" },
      { id: "elephant", name: "大象", pinyin: "dà xiàng", fact: "我的长鼻子能卷起树叶送进嘴里。" },
      { id: "dog", name: "小狗", pinyin: "xiǎo gǒu", fact: "天气热的时候，我会吐舌头散热。" },
      { id: "cat", name: "小猫", pinyin: "xiǎo māo", fact: "我的脚底有肉垫，走起路来静悄悄。" },
      { id: "cow", name: "奶牛", pinyin: "nǎi niú", fact: "我吃下的草，还会回到嘴里慢慢嚼。" },
      { id: "horse", name: "小马", pinyin: "xiǎo mǎ", fact: "我甩一甩长尾巴，赶走小飞虫。" },
    ],
  },
  {
    id: "sea",
    label: "海洋",
    animals: [
      { id: "dolphin", name: "海豚", pinyin: "hǎi tún", fact: "我会跳出水面，还会吹口哨！" },
      { id: "penguin", name: "企鹅", pinyin: "qǐ é", fact: "我的翅膀像船桨，帮我在水里游泳。" },
      { id: "seal", name: "海豹", pinyin: "hǎi bào", fact: "我的胡须能感觉到小鱼游过的水波。" },
      { id: "humpback", name: "座头鲸", pinyin: "zuò tóu jīng", fact: "我有一对长长的胸鳍，像两只大翅膀。" },
      { id: "walrus", name: "海象", pinyin: "hǎi xiàng", fact: "我用两颗长牙勾住冰面，爬上浮冰。" },
      { id: "orca", name: "虎鲸", pinyin: "hǔ jīng", fact: "找找看，我的眼睛在白斑的前面。" },
    ],
  },
  {
    id: "sky",
    label: "天空",
    animals: [
      { id: "parrot", name: "鹦鹉", pinyin: "yīng wǔ", fact: "我用弯弯的嘴巴咬开坚果壳。" },
      { id: "owl", name: "猫头鹰", pinyin: "māo tóu yīng", fact: "夜里，我能听见小老鼠的脚步声。" },
      { id: "sparrow", name: "麻雀", pinyin: "má què", fact: "我喜欢蹦蹦跳跳地找草籽吃。" },
      { id: "pigeon", name: "鸽子", pinyin: "gē zi", fact: "我走起路来，脑袋一点一点的。" },
      { id: "eagle", name: "老鹰", pinyin: "lǎo yīng", fact: "我张开大翅膀，乘着风在天上盘旋。" },
      { id: "gull", name: "海鸥", pinyin: "hǎi ōu", fact: "我脚趾中间有蹼，能在海面上划水。" },
    ],
  },
];
