# 四进合院贴图

全部由 `scripts/prepare-courtyard-textures.py` 在本地计算生成，没有外部下载；改参数后重新运行即可，可只生成指定项，例如 `python3 scripts/prepare-courtyard-textures.py stone noise`。

| 文件 | 平铺单元 | 说明 |
| --- | --- | --- |
| `brick_{color,normal,arm}.webp` | 1.92 米 | 丝缝青砖墙，露明 240×60 毫米，灰缝约 3 毫米 |
| `square_{color,normal,arm}.webp` | 3.2 米 | 尺二方砖地，400 毫米见方，砖心磨光 |
| `strip_{color,normal,arm}.webp` | 1.92 米 | 条砖地，240×120 毫米 |
| `stone_{color,normal,arm}.webp` | 1.6 米 | 剁斧青白石，斧痕间距约 10 毫米，踩踏处磨平 |
| `noise.webp` | 由着色器决定 | 三路噪声：R 云斑、G 颗粒、B 圆斑；各路拉平为均匀分布，阈值等于覆盖率，须保持无损压缩 |

- `arm` 的 R 为遮蔽、G 为粗糙度。
- 比平铺单元更大的斑驳、泛碱、雨痕、苔藓都在 `lib/courtyard/materials.ts` 里按世界坐标叠加，不要画进贴图，否则远看会重复。
- 砖的行列数与错缝方式和 `materials.ts` 的 `perBrick` 对应，改砖尺寸时两处一起改。
- 屋瓦与梁枋彩画没有贴图文件：瓦片由着色器按垄号与坡长绘制，彩画由 `lib/courtyard/decoration.ts` 在画布上绘制。
