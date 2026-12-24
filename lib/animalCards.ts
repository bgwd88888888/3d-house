export type Animal = {
  id: string;
  name: string;
  pinyin: string;
  fact: string;
  audio: "calls" | "facts";
  mobilePicture?: boolean;
};

export type AnimalGroup = {
  label: string;
  animals: Animal[];
};

export const animalGroups: AnimalGroup[] = [
  {
    label: "农场动物",
    animals: [
      { id: "cow", name: "奶牛", pinyin: "nǎi niú", fact: "我吃下的草，还会回到嘴里慢慢嚼。", audio: "calls" },
      { id: "horse", name: "小马", pinyin: "xiǎo mǎ", fact: "我甩一甩长尾巴，赶走小飞虫。", audio: "calls" },
      { id: "sheep", name: "绵羊", pinyin: "mián yáng", fact: "我身上的毛卷卷的，像一朵白云。", audio: "calls" },
      { id: "pig", name: "小猪", pinyin: "xiǎo zhū", fact: "我用圆圆的鼻子拱开泥土找吃的。", audio: "calls" },
      { id: "rooster", name: "公鸡", pinyin: "gōng jī", fact: "我头上有红鸡冠，清早会打鸣。", audio: "calls" },
      { id: "duck", name: "鸭子", pinyin: "yā zi", fact: "我用扁扁的嘴巴在水里找吃的。", audio: "calls" },
    ],
  },
  {
    label: "家庭宠物",
    animals: [
      { id: "dog", name: "小狗", pinyin: "xiǎo gǒu", fact: "天气热的时候，我会吐舌头散热。", audio: "calls" },
      { id: "cat", name: "小猫", pinyin: "xiǎo māo", fact: "我的脚底有肉垫，走起路来静悄悄。", audio: "calls" },
      { id: "rabbit", name: "兔子", pinyin: "tù zi", fact: "我的耳朵长长的，尾巴短短的。", audio: "facts" },
      { id: "hamster", name: "仓鼠", pinyin: "cāng shǔ", fact: "我把食物藏在脸颊两边的小口袋里。", audio: "facts" },
      { id: "goldfish", name: "金鱼", pinyin: "jīn yú", fact: "我摇一摇大尾巴，在水里游来游去。", audio: "facts" },
      { id: "parrot", name: "鹦鹉", pinyin: "yīng wǔ", fact: "我用弯弯的嘴巴咬开坚果壳。", audio: "calls" },
    ],
  },
  {
    label: "户外动物",
    animals: [
      { id: "sparrow", name: "麻雀", pinyin: "má què", fact: "我喜欢蹦蹦跳跳地找草籽吃。", audio: "calls" },
      { id: "pigeon", name: "鸽子", pinyin: "gē zi", fact: "我走起路来，脑袋一点一点的。", audio: "calls" },
      { id: "squirrel", name: "松鼠", pinyin: "sōng shǔ", fact: "我用两只小爪子抱着松果吃。", audio: "facts" },
      { id: "magpie", name: "喜鹊", pinyin: "xǐ què", fact: "我有黑白两色的羽毛，尾巴长长的。", audio: "calls" },
      { id: "swallow", name: "燕子", pinyin: "yàn zi", fact: "我的尾巴像一把小剪刀。", audio: "calls" },
      { id: "snail", name: "蜗牛", pinyin: "wō niú", fact: "我背着圆圆的壳，慢慢往前爬。", audio: "facts" },
    ],
  },
  {
    label: "昆虫世界",
    animals: [
      { id: "butterfly", name: "蝴蝶", pinyin: "hú dié", fact: "我展开漂亮的翅膀，在花丛里飞。", audio: "facts" },
      { id: "bee", name: "蜜蜂", pinyin: "mì fēng", fact: "我飞到花朵上，忙着采花蜜。", audio: "facts" },
      { id: "ladybug", name: "瓢虫", pinyin: "piáo chóng", fact: "我的红外衣上有黑色的小圆点。", audio: "facts" },
      { id: "ant", name: "蚂蚁", pinyin: "mǎ yǐ", fact: "我和伙伴们一起把食物搬回家。", audio: "facts" },
      { id: "grasshopper", name: "蚱蜢", pinyin: "zhà měng", fact: "我用有力的后腿一蹬，就跳起来啦！", audio: "calls" },
      { id: "dragonfly", name: "蜻蜓", pinyin: "qīng tíng", fact: "我有两对翅膀，还能停在半空中。", audio: "facts" },
    ],
  },
  {
    label: "河流池塘",
    animals: [
      { id: "frog", name: "青蛙", pinyin: "qīng wā", fact: "我伸出长舌头，粘住小飞虫。", audio: "calls" },
      { id: "turtle", name: "乌龟", pinyin: "wū guī", fact: "遇到危险，我会把头缩进硬壳里。", audio: "facts" },
      { id: "carp", name: "鲤鱼", pinyin: "lǐ yú", fact: "我的嘴巴旁边有细细的小胡须。", audio: "facts" },
      { id: "goose", name: "白鹅", pinyin: "bái é", fact: "我伸直脖子，迈开大脚丫。", audio: "calls" },
      { id: "swan", name: "天鹅", pinyin: "tiān é", fact: "我弯着长脖子，在湖面上游。", audio: "calls" },
      { id: "egret", name: "白鹭", pinyin: "bái lù", fact: "我站在浅水里，用尖尖的嘴巴捉鱼。", audio: "facts" },
    ],
  },
  {
    label: "森林动物",
    animals: [
      { id: "bear", name: "棕熊", pinyin: "zōng xióng", fact: "我有圆圆的小耳朵和厚厚的大脚掌。", audio: "calls" },
      { id: "fox", name: "狐狸", pinyin: "hú li", fact: "我有尖尖的耳朵和毛茸茸的大尾巴。", audio: "calls" },
      { id: "deer", name: "梅花鹿", pinyin: "méi huā lù", fact: "我身上的白斑，像一朵朵小梅花。", audio: "facts" },
      { id: "boar", name: "野猪", pinyin: "yě zhū", fact: "我用长鼻子翻开落叶，寻找橡果。", audio: "calls" },
      { id: "owl", name: "猫头鹰", pinyin: "māo tóu yīng", fact: "夜里，我能听见小老鼠的脚步声。", audio: "calls" },
      { id: "eagle", name: "老鹰", pinyin: "lǎo yīng", fact: "我张开大翅膀，乘着风在天上盘旋。", audio: "calls", mobilePicture: true },
    ],
  },
  {
    label: "动物园明星",
    animals: [
      { id: "panda", name: "大熊猫", pinyin: "dà xióng māo", fact: "我有黑眼圈，最爱吃竹子。", audio: "facts" },
      { id: "monkey", name: "猴子", pinyin: "hóu zi", fact: "我用手抓住树枝，在树上荡来荡去。", audio: "facts" },
      { id: "tiger", name: "老虎", pinyin: "lǎo hǔ", fact: "我穿着一件黑条纹的橘色外衣。", audio: "calls" },
      { id: "peacock", name: "孔雀", pinyin: "kǒng què", fact: "我展开的尾羽像一把彩色的大扇子。", audio: "calls" },
      { id: "kangaroo", name: "袋鼠", pinyin: "dài shǔ", fact: "小时候，我住在妈妈肚子上的口袋里。", audio: "facts" },
      { id: "koala", name: "考拉", pinyin: "kǎo lā", fact: "我抱着树干，爱吃桉树叶。", audio: "facts" },
    ],
  },
  {
    label: "草原动物",
    animals: [
      { id: "lion", name: "狮子", pinyin: "shī zi", fact: "我有一圈蓬松的鬃毛，像个大太阳！", audio: "calls" },
      { id: "elephant", name: "大象", pinyin: "dà xiàng", fact: "我的长鼻子能卷起树叶送进嘴里。", audio: "calls" },
      { id: "giraffe", name: "长颈鹿", pinyin: "cháng jǐng lù", fact: "我的脖子很长，能吃到高处的树叶。", audio: "calls" },
      { id: "zebra", name: "斑马", pinyin: "bān mǎ", fact: "我身上有黑白相间的条纹。", audio: "facts" },
      { id: "rhino", name: "犀牛", pinyin: "xī niú", fact: "我的鼻子上有尖尖的角。", audio: "facts" },
      { id: "cheetah", name: "猎豹", pinyin: "liè bào", fact: "我脸上有两道黑线，跑起来特别快！", audio: "facts" },
    ],
  },
  {
    label: "海岸动物",
    animals: [
      { id: "gull", name: "海鸥", pinyin: "hǎi ōu", fact: "我脚趾中间有蹼，能在海面上划水。", audio: "calls", mobilePicture: true },
      { id: "crab", name: "螃蟹", pinyin: "páng xiè", fact: "我举着两把大钳子，横着走。", audio: "facts" },
      { id: "starfish", name: "海星", pinyin: "hǎi xīng", fact: "我像一颗小星星，趴在海底。", audio: "facts" },
      { id: "seal", name: "海豹", pinyin: "hǎi bào", fact: "我的胡须能感觉到小鱼游过的水波。", audio: "calls" },
      { id: "walrus", name: "海象", pinyin: "hǎi xiàng", fact: "我用两颗长牙勾住冰面，爬上浮冰。", audio: "calls" },
      { id: "penguin", name: "企鹅", pinyin: "qǐ é", fact: "我的翅膀像船桨，帮我在水里游泳。", audio: "calls" },
    ],
  },
  {
    label: "海洋动物",
    animals: [
      { id: "dolphin", name: "海豚", pinyin: "hǎi tún", fact: "我会跳出水面，还会吹口哨！", audio: "calls" },
      { id: "orca", name: "虎鲸", pinyin: "hǔ jīng", fact: "找找看，我的眼睛在白斑的前面。", audio: "calls", mobilePicture: true },
      { id: "humpback", name: "座头鲸", pinyin: "zuò tóu jīng", fact: "我有一对长长的胸鳍，像两只大翅膀。", audio: "calls", mobilePicture: true },
      { id: "shark", name: "鲨鱼", pinyin: "shā yú", fact: "我露出一排尖尖的牙齿。", audio: "facts" },
      { id: "octopus", name: "章鱼", pinyin: "zhāng yú", fact: "我有八条腕，上面有许多小吸盘。", audio: "facts" },
      { id: "sea-turtle", name: "海龟", pinyin: "hǎi guī", fact: "我的前肢像船桨，帮我在海里游泳。", audio: "facts" },
    ],
  },
];

export const animals = animalGroups.flatMap((group) => group.animals);
