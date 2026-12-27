"""生成四进合院的可平铺贴图：青砖墙、方砖地、条砖地、剁斧石料，以及着色器共用的噪声图。

用法：python3 scripts/prepare-courtyard-textures.py [brick square strip stone noise]
输出：public/textures/courtyard/{brick,square,strip,stone}_{color,normal,arm}.webp 与 noise.webp

尺寸按清代停泥砖与尺二方砖取值：墙面露明 240×60 毫米，丝缝约 3 毫米；
方砖 400 毫米见方；条砖 240×120 毫米。每块砖单独烧色、单独倾斜和磕角，四边可无缝平铺。
大于一个平铺单元的斑驳、泛碱、苔痕都由 lib/courtyard/materials.ts 按世界坐标叠加，这里不画，免得远看重复。
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = Path(__file__).resolve().parent.parent / "public/textures/courtyard"
rng = np.random.default_rng(1750)
ONLY = set(sys.argv[1:])


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def tile_noise(size, cells, octaves=4, gain=0.5):
    """首尾相接的分形噪声，范围约 -1..1。"""
    total, amp, norm = np.zeros((size, size), np.float32), 1.0, 0.0
    for _ in range(octaves):
        grid = rng.standard_normal((cells, cells)).astype(np.float32)
        at = np.arange(size) / size * cells
        yy, xx = np.meshgrid(at, at, indexing="ij")
        total += amp * map_coordinates(grid, [yy, xx], order=3 if cells < size / 4 else 1, mode="grid-wrap")
        norm += amp * amp
        amp *= gain
        cells *= 2
    return total / np.sqrt(norm) / 1.6


def save(name, height, color, ao, rough, meters):
    """由高度求法线，写出颜色、法线、遮蔽+粗糙度三张图。"""
    px = meters / height.shape[0]
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * px)
    gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / (2 * px)
    normal = np.stack([-gx, gy, np.ones_like(gx)], -1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    arm = np.stack([ao, rough, np.zeros_like(ao)], -1)
    for kind, data, quality in (("color", color, 86), ("normal", normal * 0.5 + 0.5, 90), ("arm", arm, 80)):
        image = Image.fromarray((np.clip(data, 0, 1) * 255 + 0.5).astype(np.uint8))
        image.save(OUT / f"{name}_{kind}.webp", quality=quality, method=6)
    print(name, "color", color.reshape(-1, 3).mean(0).round(3), "ao", ao.mean().round(3))


def make(name, size, meters, brick_w, brick_h, joint, *, bond, chip, wear, palette, joint_color, relief):
    """bond：逐皮错缝比例；chip：缺角程度；wear：踩踏或风蚀的起伏。"""
    if ONLY and name not in ONLY:
        return
    axis = (np.arange(size) + 0.5) / size * meters
    yy, xx = np.meshgrid(axis, axis, indexing="ij")
    warp = tile_noise(size, 90, 3) * 0.0009
    wx, wy = (xx + warp) % meters, (yy + np.roll(warp, size // 3, 1)) % meters
    rows, cols = round(meters / brick_h), round(meters / brick_w)
    row = np.minimum((wy / brick_h).astype(int), rows - 1)
    shift = (row % 2) * bond * brick_w
    along = (wx + shift) % meters
    col = np.minimum((along / brick_w).astype(int), cols - 1)
    u, v = along - col * brick_w, wy - row * brick_h
    ident = row * cols + col

    def per(scale, count=rows * cols):
        return (rng.standard_normal(count) * scale).astype(np.float32)[ident]

    fine = tile_noise(size, 230, 3)
    grit = tile_noise(size, 620, 2)
    pits = smoothstep(0.95, 1.5, tile_noise(size, 150, 3)) * smoothstep(-0.3, 0.7, tile_noise(size, 9, 3))
    edge = np.minimum(np.minimum(u, brick_w - u), np.minimum(v, brick_h - v))
    corner = np.hypot(np.minimum(u, brick_w - u), np.minimum(v, brick_h - v))
    chipped = smoothstep(0.55, 1.4, tile_noise(size, 46, 4)) * chip
    d = edge - joint / 2 - chipped * 0.007 - smoothstep(0.018, 0.0, corner) * 0.002 * chip + fine * 0.0004
    body = smoothstep(0.0, 0.0022, d)
    rounded = 1 - np.exp(-np.maximum(d, 0) / (0.002 + 0.0018 * chip))

    tilt = (u / brick_w - 0.5) * per(0.0011) + (v / brick_h - 0.5) * per(0.0009)
    height = body * (0.0042 + 0.0022 * rounded + tilt + per(0.0006)) * relief
    height += body * (fine * 0.00035 + grit * 0.00016 - pits * 0.0016) * relief
    height -= wear * body * smoothstep(-0.2, 1.1, tile_noise(size, 7, 4)) * 0.002
    height += (1 - body) * (grit * 0.0003)

    palette = np.array(palette)
    pick = rng.choice(len(palette), rows * cols, p=[0.36, 0.26, 0.2, 0.12, 0.06])
    base = palette[pick][ident] * (1 + per(0.045))[..., None]
    # 窑变：同一块砖内深浅过渡。
    base *= (1 + tile_noise(size, 24, 3) * 0.035 + (u / brick_w - 0.5) * per(0.06))[..., None]
    base *= (1 + fine * 0.035 + grit * 0.04 - pits * 0.24)[..., None]
    mortar = np.array(joint_color) * (1 + grit * 0.08 + tile_noise(size, 30, 3) * 0.08)[..., None]
    color = mortar * (1 - body[..., None]) + base * body[..., None]

    ao = np.clip(1 - np.maximum(gaussian_filter(height, 5, mode="wrap") - height, 0) * 130
                 - np.maximum(gaussian_filter(height, 14, mode="wrap") - height, 0) * 60, 0.35, 1)
    # 踩踏：砖心磨得浅而光，四边存土发暗。
    center = smoothstep(0.0, 0.2 * min(brick_w, brick_h), edge) * wear
    color *= (1 + center * (0.045 + per(0.05)) - 0.03 * wear)[..., None] * (0.7 + 0.3 * ao)[..., None]
    rough = np.clip(0.88 + grit * 0.04 + (1 - body) * 0.08 - 0.12 * center * body, 0.5, 1)
    save(name, height, color, ao, rough, meters)


def make_stone(size, meters):
    """剁斧青白石：细晶粒、平行斧痕，踩踏处斧痕磨平。"""
    if ONLY and "stone" not in ONLY:
        return
    axis = (np.arange(size) + 0.5) / size * meters
    yy, xx = np.meshgrid(axis, axis, indexing="ij")
    worn = smoothstep(-0.35, 0.75, tile_noise(size, 6, 4))
    # 斧痕间距约 10 毫米，逐段深浅不一。
    lines = round(meters / 0.0107)
    phase = xx / meters * lines + tile_noise(size, 10, 3) * 0.35
    cut = np.abs(np.sin(phase * np.pi)) ** 0.7
    strength = (1 - 0.85 * worn) * smoothstep(-0.9, 0.5, tile_noise(size, 40, 2))
    grain = gaussian_filter(rng.standard_normal((size, size)).astype(np.float32), 0.9, mode="wrap") * 3.2
    coarse = gaussian_filter(rng.standard_normal((size, size)).astype(np.float32), 2.0, mode="wrap") * 7
    pits = smoothstep(1.1, 1.7, tile_noise(size, 120, 3))
    height = (cut * strength * 0.0011 + grain * 0.00009 + coarse * 0.00008 - pits * 0.0012
              + tile_noise(size, 14, 3) * 0.0007)
    base = np.array([0.6, 0.6, 0.585]) * (1 + tile_noise(size, 5, 5) * 0.045 + tile_noise(size, 40, 3) * 0.03)[..., None]
    mica = smoothstep(1.15, 1.9, grain)[..., None]
    feldspar = smoothstep(1.1, 2.0, -coarse)[..., None]
    base = base * (1 - 0.42 * mica) + np.array([0.14, 0.14, 0.15]) * 0.42 * mica
    base = base * (1 - 0.35 * feldspar) + np.array([0.76, 0.73, 0.69]) * 0.35 * feldspar
    ao = np.clip(1 - np.maximum(gaussian_filter(height, 4, mode="wrap") - height, 0) * 260, 0.45, 1)
    color = base * (0.72 + 0.28 * ao)[..., None] * (1 - 0.1 * strength * (1 - cut) - 0.18 * pits)[..., None]
    rough = np.clip(0.86 - 0.2 * worn + grain * 0.03, 0.45, 1)
    save("stone", height, color, ao, rough, meters)


def make_noise(size):
    """着色器取样用的三路噪声：R 大块云斑，G 细碎颗粒，B 圆斑地衣；各路都拉平成均匀分布，阈值即覆盖率。"""
    if ONLY and "noise" not in ONLY:
        return

    def equalize(x):
        rank = np.empty(x.size, np.float32)
        rank[np.argsort(x, axis=None)] = np.linspace(0, 1, x.size, dtype=np.float32)
        return rank.reshape(x.shape)

    cloud = tile_noise(size, 4, 7, 0.55)
    grain = tile_noise(size, 24, 5, 0.7)
    # 地衣：随机圆斑取最近距离，边缘再揉碎。
    axis = np.arange(size) / size
    yy, xx = np.meshgrid(axis, axis, indexing="ij")
    best = np.full((size, size), -9.0, np.float32)
    for x, y, r in zip(rng.random(420), rng.random(420), 0.004 + 0.022 * rng.random(420) ** 3):
        dx = np.abs(xx - x); dy = np.abs(yy - y)
        d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy))
        best = np.maximum(best, (r - d) / 0.02)
    spots = best + tile_noise(size, 60, 3) * 0.16
    data = np.stack([equalize(cloud), equalize(grain), equalize(spots)], -1)
    Image.fromarray((data * 255 + 0.5).astype(np.uint8)).save(OUT / "noise.webp", lossless=True, method=6)


OUT.mkdir(parents=True, exist_ok=True)
# 磨砖选料严格，墙面色差小于地面；整体偏冷，日光本身已带暖色。
GREY = [[0.492, 0.508, 0.516], [0.472, 0.488, 0.498], [0.514, 0.527, 0.53], [0.452, 0.466, 0.478], [0.51, 0.512, 0.505]]
make("brick", 2048, 1.92, 0.24, 0.06, 0.0032, bond=0.5, chip=0.6, wear=0.0, palette=GREY,
     joint_color=[0.58, 0.59, 0.58], relief=1.0)
make("square", 2048, 3.2, 0.4, 0.4, 0.004, bond=0.5, chip=1.0, wear=1.0,
     palette=[[0.486, 0.5, 0.503], [0.455, 0.468, 0.474], [0.52, 0.53, 0.526], [0.42, 0.434, 0.442], [0.494, 0.496, 0.486]],
     joint_color=[0.27, 0.275, 0.255], relief=1.15)
make("strip", 2048, 1.92, 0.24, 0.12, 0.005, bond=0.5, chip=1.0, wear=1.0,
     palette=[[0.464, 0.476, 0.48], [0.43, 0.442, 0.449], [0.496, 0.505, 0.5], [0.392, 0.404, 0.413], [0.468, 0.466, 0.454]],
     joint_color=[0.245, 0.25, 0.228], relief=1.25)
make_stone(1024, 1.6)
make_noise(512)
