"""生成西式小院的可平铺石墙贴图（颜色 / 法线 / AO+粗糙度）。

用法：python3 scripts/prepare-cottage-stone.py
输入：public/textures/rock-023（ambientCG Rock023，CC0）。
输出：public/textures/cottage/stone_{color,normal,arm}.webp

石块为不等高的毛石分皮砌筑：每块石头单独取样岩面、单独着色和倾斜，
边缘由噪声扭曲后收圆，灰缝低于石面。全部运算首尾相接，四边可无缝平铺。
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parent.parent
ROCK = ROOT / "public/textures/rock-023"
OUT = ROOT / "public/textures/cottage"
SIZE = 2048
METERS = 3.2
rng = np.random.default_rng(41)


def tile_noise(cells, octaves=4, gain=0.5):
    """首尾相接的分形噪声，范围约 -1..1。"""
    total, amp, norm = np.zeros((SIZE, SIZE), np.float32), 1.0, 0.0
    for _ in range(octaves):
        grid = rng.standard_normal((cells, cells)).astype(np.float32)
        at = np.arange(SIZE) / SIZE * cells
        yy, xx = np.meshgrid(at, at, indexing="ij")
        total += amp * map_coordinates(grid, [yy, xx], order=3, mode="grid-wrap")
        norm += amp * amp
        amp *= gain
        cells *= 2
    return total / np.sqrt(norm) / 1.6


def blur(a, sigma):
    return gaussian_filter(a, sigma, mode="wrap")


def load(name):
    image = Image.open(ROCK / name)
    return np.asarray(image, np.float32) / 255


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


rock = load("Rock023_1K-JPG_Color.jpg")[..., :3]
rock_lum = rock.mean(-1)
rock_detail = rock / np.stack([gaussian_filter(rock[..., c], 60, mode="wrap") for c in range(3)], -1)
rock_height = rock_lum - gaussian_filter(rock_lum, 24, mode="wrap")

# —— 分皮：高低不一的皮数，累计恰好等于贴图高度 ——
rows = []
while sum(rows) < METERS - 0.1:
    rows.append(rng.choice([0.11, 0.14, 0.17, 0.2, 0.25], p=[0.2, 0.28, 0.27, 0.17, 0.08]) * rng.uniform(0.93, 1.07))
rows = np.array(rows) * METERS / sum(rows)
row_edges = np.concatenate([[0], np.cumsum(rows)])

warp_x = tile_noise(26, 4) * 0.011 + tile_noise(7, 2) * 0.012
warp_y = tile_noise(26, 4) * 0.009 + tile_noise(5, 2) * 0.014
axis = (np.arange(SIZE) + 0.5) / SIZE * METERS
yy, xx = np.meshgrid(axis, axis, indexing="ij")
wx, wy = (xx + warp_x) % METERS, (yy + warp_y) % METERS

height = np.zeros((SIZE, SIZE), np.float32)
stone_mask = np.zeros_like(height)
color = np.zeros((SIZE, SIZE, 3), np.float32)
detail_h = np.zeros_like(height)
round_noise = tile_noise(34, 3)

# 科茨沃尔德石灰岩：蜜色为主，夹少量灰、锈褐和近白的石块（线性前的 sRGB 值）。
PALETTE = np.array([
    [0.76, 0.67, 0.51], [0.71, 0.61, 0.45], [0.80, 0.73, 0.59], [0.66, 0.57, 0.43],
    [0.70, 0.65, 0.55], [0.62, 0.55, 0.45], [0.74, 0.62, 0.42], [0.58, 0.54, 0.47],
])
WEIGHTS = np.array([0.2, 0.17, 0.17, 0.13, 0.13, 0.08, 0.08, 0.04])

for r, row_h in enumerate(rows):
    widths = []
    while sum(widths) < METERS - 0.12:
        widths.append(np.clip(rng.lognormal(np.log(row_h * 2.0), 0.38), 0.12, 0.62))
    widths = np.array(widths) * METERS / sum(widths)
    offset = rng.uniform(0, METERS)
    y0 = row_edges[r]
    in_row = (wy >= y0) & (wy < y0 + row_h)
    x0 = offset
    for w in widths:
        lx = (wx - x0) % METERS
        sel = in_row & (lx < w)
        x0 += w
        if not sel.any():
            continue
        u, v = lx[sel], wy[sel] - y0
        # 圆角矩形距离：石块四角收圆，灰缝宽约 8–14 毫米。
        gap = rng.uniform(0.004, 0.008)
        radius = rng.uniform(0.018, 0.042)
        dx = np.abs(u - w / 2) - (w / 2 - gap - radius)
        dy = np.abs(v - row_h / 2) - (row_h / 2 - gap - radius)
        d = radius - (np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0))
        d = d + round_noise[sel] * 0.0035
        mask = smoothstep(0.0, 0.007, d)
        bulge = 1 - np.exp(-np.maximum(d, 0) / 0.016)
        tilt = (u / w - 0.5) * rng.normal(0, 0.007) + (v / row_h - 0.5) * rng.normal(0, 0.008)
        proud = np.clip(rng.normal(0.021, 0.005), 0.015, 0.032)

        scale = rng.uniform(0.8, 1.5) * 620
        ox, oy, flip = rng.uniform(0, 1024), rng.uniform(0, 1024), rng.choice([-1, 1])
        coords = [oy + v * scale, ox + flip * u * scale]
        grain = np.stack([map_coordinates(rock_detail[..., c], coords, order=1, mode="grid-wrap") for c in range(3)], -1)
        bump = map_coordinates(rock_height, coords, order=1, mode="grid-wrap")

        base = PALETTE[rng.choice(len(PALETTE), p=WEIGHTS)] * rng.uniform(0.86, 1.1)
        base = base * (1 + rng.normal(0, 0.008, 3))
        base = base * 0.62 + np.array([0.71, 0.63, 0.49]) * 0.38
        grain = grain * 0.45 + grain.mean(-1, keepdims=True) * 0.55
        color[sel] = base * np.power(np.clip(grain, 0.3, 1.7), 0.85)
        stone_mask[sel] = mask
        detail_h[sel] = bump * 0.02 * mask
        height[sel] = mask * (proud * (0.45 + 0.55 * bulge) + tilt)

# —— 灰缝：砂质石灰砂浆，略凹、颗粒明显 ——
sand = tile_noise(420, 2)
mortar_h = 0.007 + tile_noise(60, 3) * 0.0022 + sand * 0.0007
mortar_c = np.array([0.66, 0.60, 0.49]) * (1 + tile_noise(40, 3)[..., None] * 0.07 + sand[..., None] * 0.07)
height = np.maximum(height + detail_h, mortar_h)
blend = smoothstep(0.0, 0.004, height - mortar_h)[..., None] * stone_mask[..., None]
color = mortar_c * (1 - blend) + color * blend

# —— 风化：缝边积灰、整体水渍、稀疏地衣 ——
ao = np.clip(1 - np.maximum(blur(height, 9) - height, 0) * 42 - np.maximum(blur(height, 28) - height, 0) * 20, 0.3, 1)
stain = tile_noise(6, 5)
color *= (1 + stain * 0.055)[..., None]
color *= (0.72 + 0.28 * ao)[..., None]
lichen = smoothstep(0.92, 1.25, tile_noise(22, 5) + tile_noise(90, 2) * 0.35) * stone_mask * smoothstep(-0.1, 0.5, tile_noise(4, 2))
color = color * (1 - 0.55 * lichen[..., None]) + np.array([0.72, 0.71, 0.62]) * (0.55 * lichen[..., None])

px = METERS / SIZE
gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * px)
gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / (2 * px)
normal = np.stack([-gx, gy, np.ones_like(gx)], -1) * np.array([0.85, 0.85, 1.0])
normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
rough = np.clip(0.86 + 0.07 * sand * (1 - blend[..., 0]) + (0.5 - rock_lum.mean()) * 0.1 + stain * 0.03, 0.6, 1)
arm = np.stack([ao, rough, np.zeros_like(ao)], -1)

OUT.mkdir(parents=True, exist_ok=True)
for name, data, quality in (("color", color, 88), ("normal", normal * 0.5 + 0.5, 92), ("arm", arm, 84)):
    Image.fromarray((np.clip(data, 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUT / f"stone_{name}.webp", quality=quality, method=6)
print("rows", len(rows), "ao", ao.mean(), "color", color.reshape(-1, 3).mean(0))
