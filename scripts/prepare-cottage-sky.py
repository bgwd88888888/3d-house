"""离线步进体积云，输出西式小院三种天气的云层全景贴图。

用法：python3 scripts/prepare-cottage-sky.py [sunny|cloudy|dusk ...]
输出：public/textures/cottage/clouds_{sunny,cloudy,dusk}.webp

贴图覆盖地平线以上的半球：横向为方位角，纵向为仰角平方根（地平线处分辨率更高）。
RGB 为 sqrt(辐射亮度 / 9) 的直通颜色，A 为遮挡率。太阳参数须与
lib/cottage/atmosphere.ts 的 COTTAGE_WEATHER 保持一致，大气系数也相同。
"""
from multiprocessing import Pool
import os
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree

# Accelerate 的矩阵乘法会误报浮点警告，结果本身有限且正确。
np.seterr(all="ignore")
OUT = Path(__file__).resolve().parent.parent / "public/textures/cottage"
# 调参时可用环境变量 SKY_SCALE=0.25 快速预览。
SCALE = float(os.environ.get("SKY_SCALE", 1))
WIDTH, HEIGHT = int(8192 * SCALE), int(1024 * SCALE)
N = 128
EARTH, AIR = 6360.0, 6460.0
BASE = 1.35
SIGMA = 16.0
BETA_R = np.array([5.802e-3, 13.558e-3, 33.1e-3])
BETA_O = np.array([0.65e-3, 1.881e-3, 0.085e-3])

WEATHER = {
    "sunny": dict(elevation=37, azimuth=58, strength=13, haze=1.0, cover=0.45, density=1.0, stratus=0.0, seed=(0.0, 0.0)),
    "cloudy": dict(elevation=48, azimuth=40, strength=13, haze=3.2, cover=0.97, density=1.5, stratus=0.45, veil=0.9, seed=(9.0, 4.0)),
    "dusk": dict(elevation=7, azimuth=66, strength=13, haze=1.7, cover=0.5, density=0.85, stratus=0.15, seed=(21.0, 13.0)),
}


def make_noise():
    rng = np.random.default_rng(5)
    at = (np.arange(N) + 0.5) / N
    grid = np.stack(np.meshgrid(at, at, at, indexing="ij"), -1).reshape(-1, 3)

    def worley(freq):
        cell = np.stack(np.meshgrid(*[np.arange(freq)] * 3, indexing="ij"), -1).reshape(-1, 3)
        points = ((cell + rng.random(cell.shape)) / freq) % 1.0
        d, _ = cKDTree(points, boxsize=1.0).query(grid, workers=-1)
        return np.clip(1 - (d * freq) ** 2, 0, 1).reshape(N, N, N)

    def perlin(freq):
        g = rng.standard_normal((freq, freq, freq))
        c = (np.arange(N) + 0.5) / N * freq
        return map_coordinates(g, np.meshgrid(c, c, c, indexing="ij"), order=3, mode="grid-wrap")

    levels = {f: worley(f) for f in (4, 6, 8, 12, 16, 24, 32, 48)}
    fbm = lambda f: levels[f] * 0.625 + levels[f * 2] * 0.25 + levels[f * 4] * 0.125
    p = sum(perlin(f) * 0.55 ** i for i, f in enumerate((4, 8, 16, 32)))
    p = np.clip(p / (4 * p.std()) + 0.5, 0, 1)
    cell = fbm(4)
    shape = np.clip((0.5 + 0.5 * p - (1 - cell)) / np.maximum(cell, 1e-3), 0, 1)
    return np.stack([shape, fbm(6), fbm(12), cell], -1).astype(np.float32)


NOISE = None


def sample(p, channels):
    """三线性、三向循环取样；p 的一个单位对应整张噪声。"""
    q = (p * N - 0.5) % N
    i = np.floor(q).astype(np.int32)
    f = (q - i).astype(np.float32)
    i %= N
    j = (i + 1) % N
    flat = NOISE.reshape(-1, NOISE.shape[-1])
    out = 0
    for cx, wx in ((i[:, 0], 1 - f[:, 0]), (j[:, 0], f[:, 0])):
        for cy, wy in ((i[:, 1], 1 - f[:, 1]), (j[:, 1], f[:, 1])):
            for cz, wz in ((i[:, 2], 1 - f[:, 2]), (j[:, 2], f[:, 2])):
                out = out + flat[(cx * N + cy) * N + cz][:, channels] * (wx * wy * wz)[:, None]
    return out


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def density(p, w, fine):
    alt = np.linalg.norm(p + [0, EARTH, 0], axis=1) - EARTH
    top_alt = 3.5 + (2.4 - 3.5) * w["stratus"]
    h = (alt - BASE) / (top_alt - BASE)
    out = np.zeros(len(p), np.float32)
    live = np.flatnonzero((h > 0) & (h < 1))
    if not len(live):
        return out
    q, h = p[live], h[live]
    xz = q[:, [0, 2]] + w["seed"]
    flat = lambda s, o, k: np.column_stack([xz * s + o, np.full(len(q), k)])
    broad = sample(flat(0.03, 0, 0.37), [0])[:, 0]
    local = sample(flat(0.098, 0.31, 0.72), [0, 1])
    # 用秩归一后的天气图，cover 就近似等于天空的覆盖比例。
    weather = broad * 0.55 + local[:, 0] * 0.45
    cover = np.clip((weather - np.quantile(WEATHER_MAP, 1 - w["cover"])) / 0.22, 0, 1)
    top = 0.22 + 0.78 * cover * (0.55 + 0.6 * local[:, 1])
    top = top + (0.75 - top) * w["stratus"]
    profile = smooth(0, 0.07, h) * (1 - smooth(top * 0.45, top, h))
    keep = np.flatnonzero(cover * profile > 1e-3)
    if not len(keep):
        return out
    live, q, h, cover, profile = live[keep], q[keep], h[keep], cover[keep], profile[keep]
    offset = q + [w["seed"][0], 0, w["seed"][1]]
    shape = sample(offset * [0.2, 0.24, 0.2], [0, 1])
    edge = 1 - cover * profile * (0.92 + 0.08 * w["stratus"])
    value = np.clip((shape[:, 0] * 0.75 + shape[:, 1] * 0.25 - edge) / np.maximum(1 - edge, 1e-3), 0, 1) * cover
    if fine:
        hit = np.flatnonzero(value > 0)
        if len(hit):
            o, hh = offset[hit], np.clip(h[hit] * 5, 0, 1)
            a = sample(o * 0.42, [1])[:, 0]
            b = sample(o * 0.95 + 0.2, [2])[:, 0]
            c = sample(o * 2.6, [2])[:, 0]
            # 底部成絮，顶部翻卷成花椰菜状。
            puff = np.clip((a * 0.5 + b * 0.34 + c * 0.16 - 0.32) * 1.9, 0, 1)
            erosion = (puff * (1 - hh) + (1 - puff) * hh) * 0.86 * (1 - 0.72 * w["stratus"])
            value[hit] = np.clip((value[hit] - erosion) / (1 - erosion), 0, 1)
    out[live] = value * w["density"]
    return out


def air(alt, haze):
    return np.stack([np.exp(-alt / 8), np.exp(-alt / 1.2) * haze, np.maximum(0, 1 - np.abs(alt - 25) / 15)], -1)


def extinction(depth):
    return np.exp(-(depth[..., :1] * BETA_R + depth[..., 1:2] * 4.44e-3 + depth[..., 2:] * BETA_O))


def sky_radiance(rd, w, sun):
    """与 atmosphere.ts 中的 skyRadiance 相同。"""
    rd = rd.copy()
    rd[:, 1] = np.maximum(rd[:, 1], 0.004)
    rd /= np.linalg.norm(rd, axis=1, keepdims=True)
    p = np.array([0, EARTH + 0.2, 0])
    b = rd @ p
    length = -b + np.sqrt(b * b + AIR * AIR - p @ p)
    mu = rd @ sun
    g = 0.78
    pr = 3 / (16 * np.pi) * (1 + mu * mu)
    pm = 3 / (8 * np.pi) * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * (1 + g * g - 2 * g * mu) ** 1.5)
    depth = np.zeros((len(rd), 3))
    r = np.zeros_like(depth)
    m = np.zeros_like(depth)
    multi = np.zeros_like(depth)
    previous = np.zeros(len(rd))
    for i in range(36):
        nxt = length * ((i + 1) / 36) ** 2
        seg = (nxt - previous)[:, None]
        q = p + rd * (previous[:, None] + 0.5 * seg)
        d = air(np.linalg.norm(q, axis=1) - EARTH, w["haze"])
        depth += d * seg
        qb = q @ sun
        ql = -qb + np.sqrt(np.maximum(0, qb * qb + AIR * AIR - (q * q).sum(1)))
        shade = np.zeros_like(depth)
        for k in range(10):
            s = q + sun * ((k + 0.5) / 10 * ql)[:, None]
            shade += air(np.linalg.norm(s, axis=1) - EARTH, w["haze"]) * (ql / 10)[:, None]
        light = extinction(depth + shade)
        r += light * d[:, :1] * seg
        m += light * d[:, 1:2] * seg
        multi += extinction(depth * 0.6) * (d[:, :1] * BETA_R + d[:, 1:2] * 3e-3) * seg
        previous = nxt
    day = smooth(-0.08, 0.5, sun[1])
    scatter = multi * (0.012 + 0.022 * day) * (np.array([0.9, 0.85, 1.1]) * (1 - day) + day)
    return w["strength"] * (r * BETA_R * pr[:, None] + m * 3.996e-3 * pm[:, None] + scatter)


def phase(mu, g):
    return (1 - g * g) / (4 * np.pi * (1 + g * g - 2 * g * mu) ** 1.5)


def sun_vector(w):
    e, a = np.radians(w["elevation"]), np.radians(w["azimuth"])
    return np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])


def layer_hit(y, altitude):
    b = EARTH * y
    return -b + np.sqrt(b * b + 2 * EARTH * altitude + altitude * altitude)


def march(job):
    name, y0, y1, ambient = job
    w = WEATHER[name]
    sun = sun_vector(w)
    rng = np.random.default_rng(y0)
    v = (np.arange(y0, y1) + 0.5) / HEIGHT
    u = (np.arange(WIDTH) + 0.5) / WIDTH
    vv, uu = np.meshgrid(v, u, indexing="ij")
    el, az = (vv * vv * np.pi / 2).ravel(), ((uu - 0.5) * 2 * np.pi).ravel()
    rd = np.stack([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)], -1)
    count = len(rd)
    top_alt = 3.5 + (2.4 - 3.5) * w["stratus"]
    t0 = layer_hit(rd[:, 1], BASE)
    reach = np.minimum(layer_hit(rd[:, 1], top_alt), t0 + 20)
    dt = np.clip((reach - t0) / 110, 0.022, 0.1)
    t = t0 + dt * rng.random(count)
    mu = rd @ sun
    sun_color = ambient["sun"]
    side = ambient["side"][(uu.ravel() * len(ambient["side"])).astype(int) % len(ambient["side"])]
    ground = np.array([0.10, 0.115, 0.07]) * sun_color * max(sun[1], 0.05) * 0.32
    total = np.zeros((count, 3))
    through = np.ones(count)
    weighted, weight = np.zeros(count), np.zeros(count)
    lobes = []
    c = 1.0
    for _ in range(4):
        lobes.append(phase(mu, 0.72 * c) * 0.58 + phase(mu, -0.22 * c) * 0.42)
        c *= 0.55
    alive = np.arange(count)
    while len(alive):
        p = rd[alive] * t[alive, None]
        # 空处用大步跨过，进入云体后细采。
        d = density(p, w, True)
        hit = np.flatnonzero(d > 0.001)
        if len(hit):
            ids, ph, dh = alive[hit], p[hit], d[hit]
            shade = np.zeros(len(hit))
            step = 0.045
            for j in range(7):
                shade += density(ph + sun * step * (j + 0.6), w, j < 4)[:] * step
                step *= 1.55
            light = np.zeros(len(hit))
            a = b = 1.0
            # 四个八度近似多次散射：厚云中心仍透出亮度，边缘带银边。
            for k in range(4):
                light += b * lobes[k][ids] * np.exp(-shade * SIGMA * a)
                a *= 0.3
                b *= 0.62
            alt = (np.linalg.norm(ph + [0, EARTH, 0], axis=1) - EARTH - BASE) / (top_alt - BASE)
            lift = np.clip(alt * 1.5 + 0.18, 0, 1)[:, None]
            amb = (ground + side[ids] * 0.42) * (1 - lift) + (ambient["up"] * 0.85 + side[ids] * 0.35) * lift
            atten = np.exp(-dh * SIGMA * dt[ids])
            gain = through[ids] * (1 - atten)
            total[ids] += gain[:, None] * (sun_color * light[:, None] * 2.35 + amb * 0.72)
            weighted[ids] += t[ids] * gain
            weight[ids] += gain
            through[ids] *= atten
        t[alive] += dt[alive]
        alive = alive[(t[alive] < reach[alive]) & (through[alive] > 0.01)]
    alpha = 1 - through
    dist = np.where(weight > 0, weighted / np.maximum(weight, 1e-6), t0)
    color = total / np.maximum(alpha, 1e-4)[:, None]
    haze = 1 - np.exp(-dist / (26 - 13 * w["stratus"]))
    color = color + (sky_radiance(rd, w, sun) - color) * haze[:, None]
    alpha = alpha * smooth(0, 0.035, rd[:, 1])
    if w.get("veil"):
        # 高空还有一层均匀的高层云，积云的缝隙里透出的是灰白而不是蓝天。
        flat = rd * layer_hit(rd[:, 1], 5.0)[:, None]
        streaks = sample(np.column_stack([flat[:, 0] * 0.035, flat[:, 2] * 0.07, np.full(count, 0.55)]), [0])[:, 0]
        cover = w["veil"] * (0.86 + 0.14 * smooth(0.2, 0.7, streaks)) * smooth(0, 0.05, rd[:, 1])
        glow = 1 + 1.1 * np.clip(mu, 0, 1)[:, None] ** 6
        veil = np.array([1.62, 1.72, 1.86]) * (0.72 + 0.45 * streaks[:, None]) * glow
        both = alpha + (1 - alpha) * cover
        color = (color * alpha[:, None] + veil * ((1 - alpha) * cover)[:, None]) / np.maximum(both, 1e-4)[:, None]
        alpha = both
    encoded = np.sqrt(np.clip(color / 9, 0, 1))
    rgba = np.concatenate([encoded, alpha[:, None]], -1) * 255 + rng.random((count, 4)) * 0.98
    return y0, np.clip(rgba, 0, 255).astype(np.uint8).reshape(y1 - y0, WIDTH, 4)


def setup(noise, weather_map):
    global NOISE, WEATHER_MAP
    NOISE, WEATHER_MAP = noise, weather_map


def main():
    names = sys.argv[1:] or list(WEATHER)
    noise = make_noise()
    setup(noise, None)
    rng = np.random.default_rng(1)
    xz = rng.uniform(-60, 60, (200000, 2))
    a = sample(np.column_stack([xz * 0.03, np.full(len(xz), 0.37)]), [0])[:, 0]
    b = sample(np.column_stack([xz * 0.098 + 0.31, np.full(len(xz), 0.72)]), [0])[:, 0]
    weather_map = np.sort(a * 0.55 + b * 0.45)[::50]
    with Pool(initializer=setup, initargs=(noise, weather_map)) as pool:
        for name in names:
            w = WEATHER[name]
            sun = sun_vector(w)
            p = np.array([0, EARTH + 1.5, 0])
            b = p @ sun
            far = -b + np.sqrt(b * b + AIR * AIR - p @ p)
            ts = (np.arange(64) + 0.5) / 64 * far
            depth = (air(np.linalg.norm(p + sun * ts[:, None], axis=1) - EARTH, w["haze"]) * far / 64).sum(0)
            az = (np.arange(256) / 256 - 0.5) * 2 * np.pi
            ring = np.stack([np.sin(az), np.full(256, 0.12), np.cos(az)], -1)
            ambient = {
                "sun": extinction(depth[None])[0] * w["strength"],
                "up": sky_radiance(np.array([[0.15, 1.0, 0.1]]), w, sun)[0],
                "side": sky_radiance(ring, w, sun),
            }
            image = np.zeros((HEIGHT, WIDTH, 4), np.uint8)
            rows = 8
            for y0, block in pool.imap_unordered(march, [(name, y, y + rows, ambient) for y in range(0, HEIGHT, rows)]):
                image[y0:y0 + rows] = block
            # 透明处补上最近的云色，缩放和压缩时不会渗入黑边。
            near = distance_transform_edt(image[..., 3] < 6, return_distances=False, return_indices=True)
            image[..., :3] = image[near[0], near[1], :3]
            path = OUT / f"clouds_{name}.webp"
            Image.fromarray(image[::-1]).save(path, quality=88, alpha_quality=92, method=5, exact=True)
            print(name, "cover", (image[..., 3] > 40).mean().round(3), path.stat().st_size // 1024, "KB", flush=True)


if __name__ == "__main__":
    main()
