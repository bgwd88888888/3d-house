"""取出扫描树的叶片 / 树皮照片，并把 Blender 渲染的植物拼成一张图集。

用法见 prepare-cottage-foliage.py。
素材来自 public/models/polyhaven-trees/island-tree-01.glb（Poly Haven，CC0）。
"""
import io
import json
from pathlib import Path
import struct
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parent.parent
GLB = ROOT / "public/models/polyhaven-trees/island-tree-01.glb"
OUT = ROOT / "public/textures/cottage"
CELL, GRID = 512, 4
# 顺序即格子编号（从左到右、从上到下），与 lib/cottage/foliage.ts 的 CELL 保持一致。
CELLS = [
    "sprig-0", "sprig-1", "sprig-2", "ivy",
    "rose-pink", "rose-white", "lavender", "hydrangea",
    "foxglove", "daisy", "meadow", "twig-0",
    "twig-1", "twig-2",
]


def extract(work):
    data = GLB.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + length])
    blob = data[28 + length:]
    def image(name):
        entry = next(i for i in doc["images"] if name in i["name"])
        view = doc["bufferViews"][entry["bufferView"]]
        start = view.get("byteOffset", 0)
        return Image.open(io.BytesIO(blob[start:start + view["byteLength"]]))
    work.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    image("leaves_diff").save(work / "leaf.png")
    image("branches_diff").convert("RGB").resize((512, 512), Image.LANCZOS).save(OUT / "bark_color.webp", quality=88)
    image("branches_nor_gl").convert("RGB").resize((512, 512), Image.LANCZOS).save(OUT / "bark_normal.webp", quality=90)


# 与 lib/cottage/trees.ts 的 IMPOSTORS 顺序一致。
TREES = ["oak", "ash", "beech", "elm", "field-maple", "hawthorn", "hedge-a", "hedge-b"]


def sheet(folder, names, columns, rows, target):
    """把逐张渲染拼成图集；底边贴地，不留空。"""
    color = np.zeros((CELL * rows, CELL * columns, 4), np.uint8)
    normal = np.full((CELL * rows, CELL * columns, 3), (128, 128, 255), np.uint8)
    for index, name in enumerate(names):
        rgba = np.asarray(Image.open(folder / f"{name}_color.png").convert("RGBA").resize((CELL, CELL), Image.LANCZOS)).copy()
        bump = np.asarray(Image.open(folder / f"{name}_normal.png").convert("RGBA").resize((CELL, CELL), Image.LANCZOS))[..., :3].copy()
        # 边缘留空，避免 mip 把相邻格子的叶子带进来。
        rgba[:6, :, 3] = 0
        rgba[:, :6, 3] = 0
        rgba[:, -6:, 3] = 0
        # 透明区填入最近的叶色，缩小采样后不会出现黑边。
        near = distance_transform_edt(rgba[..., 3] < 160, return_distances=False, return_indices=True)
        rgba[..., :3] = rgba[near[0], near[1], :3]
        bump = bump[near[0], near[1]]
        y, x = divmod(index, columns)
        window = (slice(y * CELL, (y + 1) * CELL), slice(x * CELL, (x + 1) * CELL))
        color[window], normal[window] = rgba, bump
    Image.fromarray(color).save(OUT / f"{target}_color.webp", quality=86, alpha_quality=90, method=6, exact=True)
    Image.fromarray(normal).save(OUT / f"{target}_normal.webp", quality=84, method=6)


def pack(work):
    sheet(work / "plants", CELLS, GRID, GRID, "foliage")


def trees(work):
    sheet(work / "trees", TREES, 4, 2, "trees")


if __name__ == "__main__":
    {"extract": extract, "pack": pack, "trees": trees}[sys.argv[1]](Path(sys.argv[2]))
