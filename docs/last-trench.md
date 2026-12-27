# 烽火防线

[打开游戏](https://fenghuo1938.netlify.app/) · [Netlify 项目](https://app.netlify.com/projects/fenghuo1938)

这是一个虚构的 1938 年江南村落防守战。玩家在战壕内左右移动，保护石桥村，阻止日军突入防线。游戏在支持 WebGL 2 的浏览器里运行，设置和最高分保存在当前设备。电脑推荐使用鼠标和键盘，手机推荐横屏。

## 玩法

六波战役有明确的胜利条件，无尽坚守会在第六波后继续。可选新兵、老兵、精锐三档难度，战友人数为 0～8 人。战友会优先朝距离自己较近的敌人射击。

| 操作 | 电脑 | 手机 |
| --- | --- | --- |
| 移动准星 | 移动鼠标 | 滑动战场或拖动开火键 |
| 开火 | 按住左键 | 按住开火 |
| 瞄准 | 按住右键或 Q | 点按瞄准切换 |
| 左右移动 | A、D 或左右方向键 | 左右箭头 |
| 选择机枪、步枪、狙击枪 | 1、2、3 或滚轮 | 点按切枪 |
| 换弹 | R，也会自动换弹 | 换弹 |
| 蹲下掩护 | 按住空格或 C | 按住掩护 |
| 手榴弹 | G | 投弹 |
| 空中支援 | F | 空袭 |
| 暂停 | Esc 或 P | 右上角暂停 |

每名突破的敌军扣除 20 点防线。防线或生命归零就会失守。蹲下后可躲避射击并恢复生命，此时无法射击或呼叫支援。每波结束后休整 7 秒，下一波开始时补满弹匣、增加两枚手榴弹、恢复 40 点生命和 20 点防线。

对准目标投弹，手榴弹最远可投 29 米。呼叫空袭会以红烟标记轰炸区域，飞机随后横向投下 9 枚炸弹，支援冷却 36 秒。两侧的箭头提示视野外的敌人，变红时优先处理近敌。

## 交付与复现

- 单文件版在 `html/last-trench.html`，可直接用浏览器打开。静态部署包为 `out/trench.zip`，根目录含 `index.html`。两种版本均包含运行需要的模型、图片、声音和 Three.js，无需访问游戏后端。
- 使用 Node.js 22 和 npm，系统需要 `zip` 与 `unzip`。在源码包根目录运行 `npm ci`，然后运行 `npm test`、`npm run typecheck` 和 `npm run build`。在原仓库中可运行 `node scripts/pack-trench.mjs` 单独打包。设置 `BALANCE=1` 运行战役模拟。
- `lib/trench/battle` 负责规则和模拟，`ui` 负责菜单、操作与战斗界面，`view` 负责渲染调度、飞机和特效。`arms`、`troops`、`terrain` 分别生成武器、人物和场景。音效在 `sound.ts` 内处理。
- 三维模型由程序生成，远山和天空使用静态背景贴图。封面属于单独的宣传美术。纹理来源参见 `public/games/trench/terrain/sources.txt`，Three.js 授权见部署包的 `licenses.txt`。
- `public/games/trench/` 内的 `field.mp3`、`plane.mp3`、`blast.mp3`、`shot.mp3` 由 Sound 生成，经剪辑压缩后在游戏中播放。没有背景音乐。

## 美术素材与生成提示词

以下三项均使用内置 imagegen 生成，导出为 WebP。路径相对于项目根目录。

### public/games/trench/cover.webp

Generate an original landscape ultra-wide 16:9 key art for a Chinese historical WW2 trench defense game. Live action cinematic war epic film still, no typography, no copy, no logos. Richly textured, visceral photorealism. Strict composition for main menu: the LEFT 42% of the whole picture is deeply shadowed teal charcoal smoke with drifting dust, wispy backlit clouds and just a few sharp warm airborne embers, subdued and low detail for negative space. A single heroic adult Chinese infantryman from 1938 in the right 55% of the frame, detailed expressive face in three quarter view looking toward the right into the distance alert and resolute, weathered skin with grime, wearing a very worn dark blue-grey rough cotton military jacket, brown leather straps and pouches, a battered dark olive M35 steel helmet. Upper body and hands in frame, he is leaning low behind wet burlap sandbags aiming a period dark steel belt-fed heavy machine gun on a tripod toward the right edge, detailed brass cartridges, dramatic amber rim light on his face. Two small indistinct Chinese defenders and distant tiny 1930s prop aircraft silhouettes by destroyed Jiangnan village tiled rooftops in deep background, explosion throwing debris and warm firelight on the far right through dense smoke, dramatic moody late afternoon backlighting. Sharp detailed tactile realism, anamorphic 35mm war cinematography, high contrast dark cyan black shadows vs fiery orange highlights, natural skin, fine grain. Face must be at 67% x and 35% y. No emblems, flags, text, lettering or watermark anywhere, no gore, no contemporary weaponry, no UI, no borders. Full bleed.

### public/games/trench/horizon.webp

An ultra wide panoramic full bleed photorealistic matte painting, 3:1 landscape aspect, for the distant sky backdrop in an original 1938 war game set in the hilly countryside of eastern China. 83 percent of the image is a vast layered atmospheric sky. The entire bottom 17% is distant smoky undulating Chinese mountains seen at ground level with many receding layers like an old ink wash painting, but fully photographic, mist obscuring far silhouettes of forest ridges. A few wisps and plumes of dark grey battle smoke rising near the base behind the hills. No near foreground, no structures or people, no ground in frame. The endless sky above the low mountain horizon is the main focus: a dramatic luminous pale golden late afternoon sun partially obscured behind voluminous dark storm clouds on right of center (at 64% of width, 65% of height), luminous crepuscular rays bathing the valley in dusty warm golden haze. Scattered dirty gray blue slate cumulus clouds gather at the edges overhead, contrast, depth and subtle cool petrol blue shadows. Photographed like a live action epic war movie, very realistic, subdued desaturated film palette, fine cloud details. No text, no UI, no logos, no airplanes, no people, no borders.

### public/games/trench/title.webp

A wide (3:1) single line of large, very legible, authentic Chinese calligraphy with a powerful aggressive brushstroke for the title logo of a serious historical war video game. Exact text in four simplified Chinese characters “烽火防线”, written left to right horizontally once, all on the same baseline, balanced spacing, filling the canvas, entirely opaque warm ivory white ink on TRANSPARENT BACKGROUND. Bold dynamic angular broad brush calligraphy like a master hand, spontaneous texture, expressive thick and thin strokes with dry-brush bristle streaks and strong movement, some slight rising diagonal slant, readable characters, minimal splatter, crisp. Pure off-white only, no gold, no dark strokes, no drop shadow or outlines, no background or gradients, no backdrop, no other text, no stamp, no flourishes or underline. Keep all four characters in frame.
