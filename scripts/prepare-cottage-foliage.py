"""用 Blender 离线渲染西式小院的植物贴图集（颜色+透明度、法线）。

用法：
  python3 scripts/prepare-cottage-atlas.py extract WORK_DIR   # 从扫描树 GLB 取出叶片照片
  blender -b --python scripts/prepare-cottage-foliage.py -- WORK_DIR/leaf.png WORK_DIR/plants
  python3 scripts/prepare-cottage-atlas.py pack WORK_DIR      # 拼成图集并写入 public

叶片照片来自 public/models/polyhaven-trees/island-tree-01.glb（Poly Haven，CC0）；
花、茎、穗均为程序化几何。每格先摆出真实的立体枝条，再用正交相机渲染成卡片贴图。
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector

LEAF_PATH, OUT_DIR = sys.argv[sys.argv.index("--") + 1:][:2]
OUT = Path(OUT_DIR)
OUT.mkdir(parents=True, exist_ok=True)

# 叶片在扫描贴图中的 UV 包围盒（左、下、右、上），叶尖统一朝上。
LEAVES = [
    (0.015, 0.60, 0.150, 0.985), (0.165, 0.605, 0.340, 0.985), (0.360, 0.605, 0.485, 0.970),
    (0.515, 0.640, 0.655, 0.965), (0.690, 0.585, 0.825, 0.985),
    (0.015, 0.02, 0.180, 0.375), (0.215, 0.0, 0.355, 0.420), (0.415, 0.02, 0.565, 0.390),
]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.cycles.transparent_max_bounces = 48
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.view_transform = "Standard"
    scene.world = bpy.data.worlds.new("w")
    return scene


class Plant:
    """收集带顶点色的三角形；leaf=True 的面使用扫描叶贴图。"""

    def __init__(self, seed):
        self.rng = random.Random(seed)
        self.verts, self.faces, self.uvs, self.cols, self.mats = [], [], [], [], []

    def face(self, points, uvs, color, leaf):
        base = len(self.verts)
        self.verts.extend(points)
        self.faces.append(tuple(range(base, base + len(points))))
        self.uvs.extend(uvs)
        self.cols.extend([color] * len(points) if not isinstance(color, list) else color)
        self.mats.append(0 if leaf else 1)

    def leaf(self, origin, direction, normal, length, tint, kind=None, camber=0.18):
        """一片沿中脉弯曲、左右对折的扫描叶。"""
        kind = self.rng.choice([0, 1, 1, 3, 5, 5, 2]) if kind is None else kind
        u0, v0, u1, v1 = LEAVES[kind]
        width = length * (u1 - u0) / (v1 - v0)
        d = direction.normalized()
        side = d.cross(normal).normalized()
        up = side.cross(d).normalized()
        steps = 4
        for i in range(steps):
            a, b = i / steps, (i + 1) / steps
            for s in (-1, 1):
                pts, uvs = [], []
                for t, e in ((a, 0), (b, 0), (b, 1), (a, 1)):
                    curve = -camber * length * t * t
                    fold = 0.12 * width * e
                    pts.append(origin + d * (t * length) + side * (s * e * width * 0.5) + up * (curve + fold))
                    uvs.append((u0 + (u1 - u0) * (0.5 + 0.5 * s * e), v0 + (v1 - v0) * t))
                if s < 0:
                    pts.reverse()
                    uvs.reverse()
                self.face(pts, uvs, tint, True)

    def tube(self, points, r0, r1, color, sides=6):
        rings = []
        for i, p in enumerate(points):
            t = i / max(1, len(points) - 1)
            ahead = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
            frame = ahead.to_track_quat("Z", "Y").to_matrix()
            r = r0 + (r1 - r0) * t
            rings.append([p + frame @ Vector((math.cos(k / sides * math.tau) * r, math.sin(k / sides * math.tau) * r, 0)) for k in range(sides)])
        for a, b in zip(rings, rings[1:]):
            for k in range(sides):
                n = (k + 1) % sides
                self.face([a[k], a[n], b[n], b[k]], [(0, 0)] * 4, color, False)

    def petal(self, origin, direction, normal, length, width, color, tip=None, cup=0.25, steps=4):
        """椭圆花瓣，基部到边缘渐变。"""
        d = direction.normalized()
        side = d.cross(normal).normalized()
        up = side.cross(d).normalized()
        tip = tip or color
        def at(t, e):
            w = width * 0.5 * math.sin(math.pi * min(0.97, 0.12 + 0.8 * t)) ** 0.7
            return origin + d * (t * length) + side * (e * w) + up * (cup * length * t * t + abs(e) * w * 0.25)
        def shade(t):
            return tuple(color[c] + (tip[c] - color[c]) * t for c in range(3))
        for i in range(steps):
            a, b = i / steps, (i + 1) / steps
            for s in (-1, 1):
                pts = [at(a, 0), at(b, 0), at(b, s), at(a, s)]
                cols = [shade(a), shade(b), shade(b), shade(a)]
                if s < 0:
                    pts.reverse()
                    cols.reverse()
                self.face(pts, [(0, 0)] * 4, cols, False)

    def build(self):
        mesh = bpy.data.meshes.new("plant")
        mesh.from_pydata([tuple(v) for v in self.verts], [], self.faces)
        uv = mesh.uv_layers.new(name="uv")
        col = mesh.color_attributes.new("col", "FLOAT_COLOR", "CORNER")
        for i, (u, c) in enumerate(zip(self.uvs, self.cols)):
            uv.data[i].uv = u
            col.data[i].color = (*c[:3], 1)
        for poly, mat in zip(mesh.polygons, self.mats):
            poly.material_index = mat
            poly.use_smooth = False
        obj = bpy.data.objects.new("plant", mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj


def material(leaf, mode, image):
    mat = bpy.data.materials.new(f"{mode}-{leaf}")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    emit = nodes.new("ShaderNodeEmission")
    vcol = nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "col"
    source = vcol.outputs["Color"]
    if leaf:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image
        mix = nodes.new("ShaderNodeVectorMath")
        mix.operation = "MULTIPLY"
        links.new(tex.outputs["Color"], mix.inputs[0])
        links.new(vcol.outputs["Color"], mix.inputs[1])
        source = mix.outputs[0]
    if mode == "color":
        # 颜色图里带少量环境遮蔽，让枝条内部自然变暗。
        ao = nodes.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = 0.12
        ao.samples = 12
        ramp = nodes.new("ShaderNodeMapRange")
        ramp.inputs["To Min"].default_value = 0.42
        links.new(ao.outputs["AO"], ramp.inputs["Value"])
        scale = nodes.new("ShaderNodeVectorMath")
        scale.operation = "SCALE"
        links.new(source, scale.inputs[0])
        links.new(ramp.outputs["Result"], scale.inputs["Scale"])
        links.new(scale.outputs[0], emit.inputs["Color"])
    else:
        geo = nodes.new("ShaderNodeNewGeometry")
        # Cycles 的 Normal 已朝向相机；编码到 0..1，按线性数据写出。
        half = nodes.new("ShaderNodeVectorMath")
        half.operation = "MULTIPLY_ADD"
        half.inputs[1].default_value = (0.5, 0.5, 0.5)
        half.inputs[2].default_value = (0.5, 0.5, 0.5)
        links.new(geo.outputs["Normal"], half.inputs[0])
        links.new(half.outputs[0], emit.inputs["Color"])
    shader = emit.outputs[0]
    if leaf:
        clear = nodes.new("ShaderNodeBsdfTransparent")
        cut = nodes.new("ShaderNodeMixShader")
        step = nodes.new("ShaderNodeMath")
        step.operation = "GREATER_THAN"
        step.inputs[1].default_value = 0.4
        links.new(tex.outputs["Alpha"], step.inputs[0])
        links.new(step.outputs[0], cut.inputs[0])
        links.new(clear.outputs[0], cut.inputs[1])
        links.new(emit.outputs[0], cut.inputs[2])
        shader = cut.outputs[0]
    links.new(shader, out.inputs["Surface"])
    return mat


def render(plant, name, width, height, res):
    """相机沿 -Z 俯看 XY 平面：卡片宽 width、高 height，基部在底边。"""
    scene = reset()
    obj = plant.build()
    image = bpy.data.images.load(LEAF_PATH)
    camera = bpy.data.cameras.new("cam")
    camera.type = "ORTHO"
    camera.ortho_scale = max(width, height)
    rig = bpy.data.objects.new("cam", camera)
    rig.location = (0, height / 2, 5)
    scene.collection.objects.link(rig)
    scene.camera = rig
    scale = res / max(width, height)
    scene.render.resolution_x, scene.render.resolution_y = round(width * scale), round(height * scale)
    for mode in ("color", "normal"):
        # materials.clear() 会把面的材质索引一并清零，所以每次重新写回。
        obj.data.materials.clear()
        obj.data.materials.append(material(True, mode, image))
        obj.data.materials.append(material(False, mode, image))
        for poly, index in zip(obj.data.polygons, plant.mats):
            poly.material_index = index
        scene.view_settings.view_transform = "Standard" if mode == "color" else "Raw"
        scene.render.filepath = str(OUT / f"{name}_{mode}.png")
        bpy.ops.render.render(write_still=True)
    print("rendered", name, len(plant.faces))


def rand_dir(rng, z=0.6):
    a = rng.uniform(0, math.tau)
    return Vector((math.cos(a), math.sin(a), rng.uniform(-z, z)))


def bend(rng, start, direction, length, wobble, steps=7):
    points, d, p = [start.copy()], direction.normalized(), start.copy()
    for _ in range(steps):
        d = (d + Vector((rng.gauss(0, wobble), rng.gauss(0, wobble), rng.gauss(0, wobble)))).normalized()
        p = p + d * (length / steps)
        points.append(p.copy())
    return points


GREEN = [(0.62, 0.86, 0.42), (0.52, 0.76, 0.36), (0.7, 0.92, 0.46), (0.46, 0.68, 0.34)]
# 树冠叶色：扫描叶几乎没有蓝色分量，大面积重复会发翠，这里补回来。
CANOPY = [(0.78, 0.84, 1.05), (0.68, 0.77, 1.02), (0.90, 0.92, 0.98), (0.60, 0.72, 1.02)]
STEM = (0.075, 0.062, 0.038)


def tint(rng, table, spread=0.12):
    c = rng.choice(table)
    k = rng.uniform(1 - spread, 1 + spread)
    return tuple(v * k for v in c)


def sprig(seed, leaf_len, density, table=GREEN, droop=0.0, spread=0.62):
    """阔叶枝：主枝加侧枝，叶片互生并朝光面展开。"""
    p = Plant(seed)
    rng = p.rng
    main = bend(rng, Vector((0, 0.0, 0)), Vector((rng.uniform(-0.08, 0.08), 1, 0)), 0.8, 0.07, 9)
    p.tube(main, 0.0085, 0.003, STEM)
    twigs = [main]
    for i in range(2, 9):
        for s in (-1, 1):
            if rng.random() < 0.12:
                continue
            length = (0.42 - abs(i - 3.6) * 0.035) * rng.uniform(0.75, 1.15)
            d = Vector((s * spread * rng.uniform(0.8, 1.3), 0.62 - droop, rng.uniform(-0.4, 0.4)))
            twig = bend(rng, main[i], d, length, 0.1, 6)
            p.tube(twig, 0.0042, 0.0015, STEM, 5)
            twigs.append(twig)
    for index, twig in enumerate(twigs):
        nodes = len(twig) - 1
        for i in range(3 if index == 0 else 1, nodes + 1):
            for _ in range(density):
                at = twig[i] if i == nodes else twig[i].lerp(twig[i + 1], rng.random())
                along = (twig[min(i + 1, nodes)] - twig[max(i - 1, 0)]).normalized()
                out = Vector((-along.y, along.x, 0)) * rng.choice((-1, 1))
                d = along * rng.uniform(0.3, 1.0) + out * rng.uniform(0.35, 1.1) + Vector((0, -droop * 0.6, rng.uniform(-0.45, 0.45)))
                n = Vector((rng.gauss(0, 0.42), rng.gauss(0.12, 0.42), 1))
                p.leaf(at, d, n, leaf_len * rng.uniform(0.7, 1.2), tint(rng, table), camber=rng.uniform(0.05, 0.3))
    return p


def canopy(seed, leaf_len, spread=0.62, droop=0.0):
    """树冠用的密枝：主枝、侧枝、小枝三级，小叶成层朝光展开，边缘参差。"""
    p = Plant(seed)
    rng = p.rng
    main = bend(rng, Vector((0, 0, 0)), Vector((rng.uniform(-0.08, 0.08), 1, 0)), 0.82, 0.06, 10)
    p.tube(main, 0.0075, 0.0022, STEM)
    twigs = [main]
    for i in range(2, 10):
        for s in (-1, 1):
            if rng.random() < 0.1:
                continue
            length = (0.44 - abs(i - 4) * 0.034) * rng.uniform(0.7, 1.12)
            d = Vector((s * spread * rng.uniform(0.75, 1.35), 0.6 - droop, rng.uniform(-0.5, 0.5)))
            side = bend(rng, main[i], d, length, 0.09, 7)
            p.tube(side, 0.0034, 0.0012, STEM, 5)
            twigs.append(side)
            for k in range(2, 7):
                if rng.random() < 0.3:
                    continue
                along = (side[k] - side[k - 1]).normalized()
                turn = Vector((-along.y, along.x, 0)) * rng.choice((-1, 1))
                small = bend(rng, side[k], along * 0.6 + turn * rng.uniform(0.5, 1.0) + Vector((0, 0, rng.uniform(-0.6, 0.6))),
                             rng.uniform(0.06, 0.15), 0.1, 3)
                p.tube(small, 0.0016, 0.0008, STEM, 4)
                twigs.append(small)
    for index, twig in enumerate(twigs):
        nodes = len(twig) - 1
        # 同一小枝上的叶子色调接近，枝与枝之间深浅有别。
        tone = rng.uniform(0.72, 1.18)
        base = rng.choice(CANOPY)
        for i in range(4 if index == 0 else 1, nodes + 1):
            for _ in range(3):
                at = twig[i] if i == nodes else twig[i].lerp(twig[i + 1], rng.random())
                along = (twig[min(i + 1, nodes)] - twig[max(i - 1, 0)]).normalized()
                out = Vector((-along.y, along.x, 0)) * rng.choice((-1, 1))
                d = along * rng.uniform(0.3, 1.0) + out * rng.uniform(0.4, 1.2) + Vector((0, -droop * 0.6 - 0.1, rng.uniform(-0.6, 0.6)))
                n = Vector((rng.gauss(0, 0.6), rng.gauss(0.25, 0.55), 1))
                k = tone * rng.uniform(0.85, 1.15)
                p.leaf(at, d, n, leaf_len * rng.uniform(0.65, 1.2), tuple(v * k for v in base), camber=rng.uniform(0.05, 0.35))
    return p


def twig(seed, leaf_len, count):
    """一小簇叶子（约 28 厘米），用来拼成立体枝条，近看不会显出整张卡片。"""
    p = Plant(seed)
    rng = p.rng
    main = bend(rng, Vector((0, 0, 0)), Vector((rng.uniform(-0.1, 0.1), 1, 0)), 0.74, 0.06, 8)
    p.tube(main, 0.011, 0.004, STEM)
    lines = [main]
    for i, s in ((2, 1), (3, -1), (4, 1), (5, -1)):
        side = bend(rng, main[i], Vector((s * rng.uniform(0.7, 1.1), 0.75, rng.uniform(-0.3, 0.3))), rng.uniform(0.2, 0.34), 0.08, 4)
        p.tube(side, 0.006, 0.003, STEM, 5)
        lines.append(side)
    base = rng.choice(CANOPY)
    for _ in range(count):
        line = rng.choice(lines)
        k = rng.randrange(1, len(line))
        along = (line[k] - line[k - 1]).normalized()
        out = Vector((-along.y, along.x, 0)) * rng.choice((-1, 1))
        d = along * rng.uniform(0.3, 1.1) + out * rng.uniform(0.3, 1.1) + Vector((0, -0.1, rng.uniform(-0.45, 0.45)))
        n = Vector((rng.gauss(0, 0.45), rng.gauss(0.2, 0.45), 1))
        tone = rng.uniform(0.72, 1.2)
        p.leaf(line[k], d, n, leaf_len * rng.uniform(0.7, 1.15), tuple(v * tone for v in base), camber=rng.uniform(0.05, 0.3))
    return p


def ivy(seed):
    """贴墙藤叶：叶片重叠如鳞，几乎都面向外侧。"""
    p = Plant(seed)
    rng = p.rng
    table = [(0.36, 0.6, 0.3), (0.3, 0.52, 0.26), (0.46, 0.7, 0.34), (0.26, 0.44, 0.24)]
    for _ in range(150):
        x, y = rng.gauss(0, 0.24), 0.5 + rng.gauss(0, 0.24)
        if x * x + (y - 0.5) ** 2 > 0.2:
            continue
        d = Vector((rng.gauss(0, 0.8), -1 + rng.gauss(0, 0.5), rng.uniform(0.0, 0.35)))
        n = Vector((rng.gauss(0, 0.35), rng.gauss(0.25, 0.3), 1))
        p.leaf(Vector((x, y + 0.05, rng.uniform(0, 0.12))), d, n, rng.uniform(0.1, 0.17), tint(rng, table), kind=rng.choice([1, 3, 1, 5]), camber=0.25)
    return p


def rose(p, center, radius, color, deep, face):
    rng = p.rng
    axis = face.normalized()
    base = axis.orthogonal().normalized()
    for ring, (count, r, lift, open_) in enumerate(((8, 1.0, 0.0, 0.28), (7, 0.78, 0.2, 0.75), (6, 0.55, 0.34, 1.5), (5, 0.34, 0.44, 2.6))):
        for k in range(count):
            a = k / count * math.tau + ring * 0.45 + rng.uniform(-0.12, 0.12)
            d = Matrix.Rotation(a, 3, axis) @ base
            direction = d + axis * open_ * 0.5
            p.petal(center + axis * (lift * radius * 0.5) + d * radius * 0.08, direction, axis, radius * r * 1.02, radius * 0.95, deep, color, cup=0.3)


def rose_sprig(seed, color, deep):
    p = sprig(seed, 0.13, 2, [(0.42, 0.62, 0.34), (0.5, 0.72, 0.38), (0.36, 0.55, 0.3)])
    for _ in range(11):
        c = Vector((p.rng.uniform(-0.36, 0.36), p.rng.uniform(0.3, 0.88), p.rng.uniform(0.1, 0.22)))
        rose(p, c, p.rng.uniform(0.055, 0.082), color, deep, Vector((p.rng.gauss(0, 0.35), p.rng.gauss(0.15, 0.3), 1)))
    return p


def lavender(seed):
    p = Plant(seed)
    rng = p.rng
    for _ in range(46):
        x = rng.gauss(0, 0.07)
        d = Vector((x * 3.6 + rng.gauss(0, 0.12), 1, rng.gauss(0, 0.25)))
        stem = bend(rng, Vector((x, 0, rng.gauss(0, 0.05))), d, rng.uniform(0.52, 0.86), 0.035, 7)
        p.tube(stem, 0.0028, 0.0018, (0.16, 0.24, 0.10), 4)
        axis = (stem[-1] - stem[-2]).normalized()
        for k in range(38):
            t = k / 38
            a = k * 2.4
            r = 0.011 * (1 - 0.45 * t)
            at = stem[-1] + axis * (t * 0.15 - 0.03) + Vector((math.cos(a) * r, 0, math.sin(a) * r))
            shade = rng.uniform(0.75, 1.2)
            col = (0.20 * shade, 0.125 * shade, 0.46 * shade)
            p.petal(at, Vector((math.cos(a), 0.7, math.sin(a))), Vector((0, 0, 1)), 0.017, 0.012, col, (0.34 * shade, 0.24 * shade, 0.66 * shade), steps=2)
    for _ in range(90):
        x = rng.gauss(0, 0.075)
        d = Vector((x * 5 + rng.gauss(0, 0.3), 1, rng.gauss(0, 0.4)))
        p.petal(Vector((x, 0, rng.gauss(0, 0.05))), d, Vector((rng.gauss(0, 0.4), 0, 1)), rng.uniform(0.18, 0.36), 0.013, (0.13, 0.19, 0.10), (0.27, 0.36, 0.2), steps=3)
    return p


def hydrangea(seed, color):
    p = Plant(seed)
    rng = p.rng
    heads = [(-0.23, 0.55), (0.03, 0.72), (0.26, 0.56), (-0.07, 0.42), (0.2, 0.33), (-0.3, 0.3)]
    for x, y in heads:
        stem = bend(rng, Vector((x * 0.25, 0, 0)), Vector((x * 0.8, y, 0.05)), math.hypot(x * 0.75, y), 0.03, 6)
        p.tube(stem, 0.006, 0.004, (0.13, 0.19, 0.07), 5)
    for _ in range(95):
        at = Vector((rng.gauss(0, 0.19), rng.uniform(0.06, 0.6), rng.uniform(-0.1, 0.1)))
        d = Vector((at.x * 2.2 + rng.gauss(0, 0.4), rng.uniform(-0.3, 0.7), rng.uniform(0, 0.5)))
        p.leaf(at, d, Vector((rng.gauss(0, 0.3), 0.35, 1)), rng.uniform(0.13, 0.21), tint(rng, [(0.42, 0.64, 0.32), (0.5, 0.72, 0.36), (0.34, 0.54, 0.28)]), kind=rng.choice([1, 1, 3]))
    for x, y in heads:
        radius = rng.uniform(0.095, 0.125)
        hue = rng.uniform(0, 1)
        for k in range(130):
            z = 1 - k / 130 * 1.35
            a = k * 2.39996
            r = math.sqrt(max(0, 1 - z * z))
            n = Vector((r * math.cos(a), r * math.sin(a), z))
            # 花球由一簇簇小花拼成：半径起伏、下缘偏暗，避免读成光滑圆球。
            lump = 1 + 0.13 * math.sin(n.x * 9 + x * 40) * math.sin(n.y * 8 + y * 30) + rng.uniform(-0.09, 0.07)
            c = Vector((x, y * 0.98, 0.16)) + Vector((n.x, n.y * 0.86, n.z)) * radius * lump
            shade = rng.uniform(0.6, 1.12) * (0.72 + 0.28 * n.y + 0.12 * n.z) * (0.55 + 0.5 * lump)
            col = tuple((color[0][i] * (1 - hue) + color[1][i] * hue) * shade for i in range(3))
            base = n.orthogonal().normalized()
            for q in range(4):
                p.petal(c, Matrix.Rotation(q / 4 * math.tau + a, 3, n) @ base, n, 0.029, 0.027, tuple(v * 0.5 for v in col), col, cup=-0.05, steps=2)
    return p


def foxglove(seed, color, inner):
    p = Plant(seed)
    rng = p.rng
    for sx, top in ((-0.09, 0.8), (0.07, 0.95), (0.16, 0.66)):
        stem = bend(rng, Vector((sx * 0.5, 0, 0)), Vector((sx * 0.5, 1, 0)), top, 0.018, 12)
        p.tube(stem, 0.0065, 0.003, (0.16, 0.24, 0.09), 6)
        for k in range(44):
            t = 0.36 + 0.62 * k / 44
            f = t * 12
            i = min(11, int(f))
            at = stem[i].lerp(stem[i + 1], f - i)
            a = k * 1.9
            size = 0.092 * (1.12 - t * 0.85)
            d = Vector((math.cos(a), -0.75, abs(math.sin(a)) * 0.9))
            side = d.orthogonal().normalized()
            for q in range(6):
                n = Matrix.Rotation(q / 6 * math.tau, 3, d.normalized()) @ side
                p.petal(at + n * size * 0.1, d.normalized() + n * 0.32, -n, size, size * 0.62, color, inner, cup=-0.12, steps=3)
    for _ in range(30):
        x = rng.gauss(0, 0.05)
        d = Vector((rng.gauss(0, 0.9), rng.uniform(0.15, 1), rng.uniform(0, 0.4)))
        p.leaf(Vector((x, rng.uniform(0, 0.2), 0)), d, Vector((0, 0.3, 1)), rng.uniform(0.18, 0.3), tint(rng, [(0.42, 0.62, 0.34), (0.5, 0.7, 0.38)]), kind=1)
    return p


def daisies(seed):
    p = Plant(seed)
    rng = p.rng
    for _ in range(26):
        x = rng.gauss(0, 0.11)
        stem = bend(rng, Vector((x * 0.6, 0, rng.gauss(0, 0.05))), Vector((x * 2 + rng.gauss(0, 0.15), 1, rng.gauss(0, 0.2))), rng.uniform(0.42, 0.88), 0.05, 7)
        p.tube(stem, 0.0032, 0.0022, (0.15, 0.24, 0.07), 4)
        n = Vector((rng.gauss(0, 0.4), rng.uniform(0.1, 0.9), 1)).normalized()
        base = n.orthogonal().normalized()
        size = rng.uniform(0.045, 0.06)
        for k in range(17):
            d = Matrix.Rotation(k / 17 * math.tau + rng.uniform(-0.05, 0.05), 3, n) @ base
            p.petal(stem[-1] + d * size * 0.22, d, n, size, size * 0.34, (0.78, 0.78, 0.7), (0.9, 0.9, 0.86), cup=0.05, steps=2)
        for k in range(26):
            r = math.sqrt(k / 26) * size * 0.3
            a = k * 2.4
            at = stem[-1] + (Matrix.Rotation(a, 3, n) @ base) * r + n * 0.008
            p.petal(at, n, base, 0.009, 0.008, (0.62, 0.36, 0.02), (0.85, 0.55, 0.04), steps=2)
    for _ in range(130):
        x = rng.gauss(0, 0.13)
        d = Vector((x * 2 + rng.gauss(0, 0.5), 1, rng.gauss(0, 0.4)))
        p.petal(Vector((x, 0, rng.gauss(0, 0.05))), d, Vector((rng.gauss(0, 0.6), 0, 1)), rng.uniform(0.14, 0.46), 0.018, (0.08, 0.15, 0.035), (0.2, 0.33, 0.09), steps=3)
    return p


def meadow(seed):
    """抽穗的高草，院外草甸使用。"""
    p = Plant(seed)
    rng = p.rng
    for _ in range(150):
        x = rng.gauss(0, 0.13)
        h = rng.uniform(0.3, 0.78)
        blade = bend(rng, Vector((x, 0, rng.gauss(0, 0.06))), Vector((x * 1.4 + rng.gauss(0, 0.28), 1, rng.gauss(0, 0.2))), h, 0.09, 6)
        dry = rng.random() < 0.3
        c0, c1 = ((0.16, 0.14, 0.05), (0.42, 0.36, 0.17)) if dry else ((0.07, 0.12, 0.03), (0.2, 0.3, 0.085))
        w = rng.uniform(0.005, 0.009)
        for i in range(6):
            a, b = i / 6, (i + 1) / 6
            wa, wb = w * (1 - a ** 2), w * (1 - b ** 2)
            ca = tuple(c0[c] + (c1[c] - c0[c]) * a for c in range(3))
            cb = tuple(c0[c] + (c1[c] - c0[c]) * b for c in range(3))
            p.face([blade[i] - Vector((wa, 0, 0)), blade[i] + Vector((wa, 0, 0)), blade[i + 1] + Vector((wb, 0, 0)), blade[i + 1] - Vector((wb, 0, 0))], [(0, 0)] * 4, [ca, ca, cb, cb], False)
    for _ in range(22):
        x = rng.gauss(0, 0.12)
        stem = bend(rng, Vector((x, 0, 0)), Vector((x * 1.2 + rng.gauss(0, 0.2), 1, 0)), rng.uniform(0.66, 0.92), 0.05, 8)
        p.tube(stem, 0.0022, 0.0014, (0.3, 0.27, 0.12), 4)
        for k in range(30):
            t = k / 30
            at = stem[-2].lerp(stem[-1], t)
            a = k * 2.4
            p.petal(at, Vector((math.cos(a) * 0.55, 1, math.sin(a) * 0.55)), Vector((0, 0, 1)), 0.03 * (1.1 - t * 0.6), 0.009, (0.36, 0.29, 0.14), (0.55, 0.46, 0.27), steps=2)
    return p


JOBS = {
    "sprig-0": lambda: (canopy(3, 0.082), 1, 1),
    "sprig-1": lambda: (canopy(11, 0.076, droop=0.22), 1, 1),
    "sprig-2": lambda: (canopy(27, 0.07, spread=0.8), 1, 1),
    "ivy": lambda: (ivy(5), 1, 1),
    "rose-pink": lambda: (rose_sprig(8, (0.86, 0.52, 0.55), (0.62, 0.17, 0.24)), 1, 1),
    "rose-white": lambda: (rose_sprig(19, (0.88, 0.85, 0.76), (0.72, 0.58, 0.42)), 1, 1),
    "lavender": lambda: (lavender(2), 1, 1),
    "hydrangea": lambda: (hydrangea(4, ((0.30, 0.38, 0.74), (0.56, 0.42, 0.72))), 1, 1),
    "foxglove": lambda: (foxglove(6, (0.55, 0.13, 0.36), (0.82, 0.5, 0.68)), 1, 1),
    "daisy": lambda: (daisies(9), 1, 1),
    "meadow": lambda: (meadow(12), 1, 1),
    "twig-0": lambda: (twig(41, 0.185, 58), 1, 1),
    "twig-1": lambda: (twig(52, 0.17, 66), 1, 1),
    "twig-2": lambda: (twig(66, 0.195, 54), 1, 1),
}

if __name__ == "__main__":
    only = sys.argv[sys.argv.index("--") + 3:]
    for key, job in JOBS.items():
        if only and key not in only:
            continue
        plant, w, h = job()
        render(plant, key, w, h, 768)
