# 西式小院贴图

全部由 `scripts/prepare-cottage-*.py` 在本地生成，没有新增外部下载。

| 文件 | 生成脚本 | 说明 |
| --- | --- | --- |
| `stone_{color,normal,arm}.webp` | `prepare-cottage-stone.py` | 蜜色石灰岩毛石墙，平铺单元 3.2 米；arm 的 R 为遮蔽、G 为粗糙度 |
| `foliage_{color,normal}.webp` | `prepare-cottage-foliage.py`（Blender）→ `prepare-cottage-atlas.py pack` | 4×4 枝叶与花卉图集，格子顺序见 `lib/cottage/foliage.ts` 的 `CELL` |
| `trees_{color,normal}.webp` | `prepare-cottage-trees.py`（Blender）→ `prepare-cottage-atlas.py trees` | 4×2 整树与灌木，供远景公告板使用；顺序见 `lib/cottage/trees.ts` |
| `bark_{color,normal}.webp` | `prepare-cottage-atlas.py extract` | 取自 Poly Haven island-tree-01（CC0） |
| `clouds_{sunny,cloudy,dusk}.webp` | `prepare-cottage-sky.py` | 离线步进的体积云全景；太阳角度与雾度须和 `lib/cottage/atmosphere.ts` 一致 |

枝叶与整树图集中的叶片照片同样来自 Poly Haven island-tree-01（CC0）。
