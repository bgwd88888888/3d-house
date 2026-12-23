"""用 Blender 离线渲染远处整棵树与灌木的贴图（颜色+透明度、法线）。

用法：
  blender -b --python scripts/prepare-cottage-trees.py -- WORK_DIR/leaf.png WORK_DIR/trees
  python3 scripts/prepare-cottage-atlas.py trees WORK_DIR

远树在画面里只有几十到几百像素，用几万片真实叶片长成树冠再拍成一张图，
比在运行时叠几十张枝条卡片更像树，也便宜得多。叶片照片来源同 prepare-cottage-foliage.py。
"""
import math
import sys
from pathlib import Path

import bpy
import numpy as np

LEAF_PATH, OUT_DIR = sys.argv[sys.argv.index("--") + 1:][:2]
OUT = Path(OUT_DIR)
OUT.mkdir(parents=True, exist_ok=True)
RES = 1024
LEAVES = np.array([
    (0.165, 0.605, 0.340, 0.985), (0.515, 0.640, 0.655, 0.965),
    (0.015, 0.02, 0.180, 0.375), (0.215, 0.0, 0.355, 0.420),
])


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)


def sphere(rng, n):
    return unit(rng.normal(size=(n, 3)))


class Tree:
    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)
        self.quads, self.uvs, self.cols, self.nrms, self.mats = [], [], [], [], []

    def leaves(self, at, normal, facing, size, color):
        rng, n = self.rng, len(at)
        up = unit(np.cross(facing, sphere(rng, n)))
        side = np.cross(up, facing)
        size = size[:, None]
        half = side * size * 0.27
        self.quads.append(np.stack([at - half, at + half, at + half + up * size, at - half + up * size], 1))
        box = LEAVES[rng.integers(0, len(LEAVES), n)]
        self.uvs.append(np.stack([box[:, [0, 1]], box[:, [2, 1]], box[:, [2, 3]], box[:, [0, 3]]], 1))
        self.cols.append(np.repeat(color[:, None], 4, 1))
        self.nrms.append(np.repeat(normal[:, None], 4, 1))
        self.mats.append(np.zeros(n, int))

    def limb(self, a, b, r0, r1, color=(0.13, 0.105, 0.08), sides=7, sag=0.0, steps=6):
        t = np.linspace(0, 1, steps + 1)[:, None]
        line = a + (b - a) * t
        line[:, 1] += np.sin(t[:, 0] * math.pi) * sag
        bow = self.rng.normal(0, 0.007, (2, 3))
        line += np.sin(t * math.pi) * bow[0] + np.sin(t * math.tau) * bow[1] * 0.6
        axis = unit(b - a)
        u = unit(np.cross(axis, np.array([0.3, 0.2, 0.93])))
        v = np.cross(axis, u)
        angle = np.arange(sides) / sides * math.tau
        ring = np.cos(angle)[:, None] * u + np.sin(angle)[:, None] * v
        radius = r0 + (r1 - r0) * t
        pts = line[:, None] + ring[None] * radius[:, None]
        grain = self.rng.uniform(0.62, 1.2, sides)
        for i in range(steps):
            for k in range(sides):
                m = (k + 1) % sides
                self.quads.append(np.stack([pts[i, k], pts[i, m], pts[i + 1, m], pts[i + 1, k]])[None])
                self.uvs.append(np.zeros((1, 4, 2)))
                # 竖向树皮纹：明暗主要随圆周变化，沿高度只有轻微起伏。
                shade = grain[k] * self.rng.uniform(0.86, 1.12)
                self.cols.append(np.full((1, 4, 3), np.array(color) * shade))
                n = np.stack([ring[k], ring[m], ring[m], ring[k]])
                self.nrms.append(n[None])
                self.mats.append(np.ones(1, int))

    def crown(self, center, extent, lobes, clumps, per_clump, lobe_r, clump_r, leaf, tint, gap=0.0, floor=-9.0):
        """三级团块：树冠 → 枝团 → 叶簇。叶子只长在叶簇外壳上，枝团之间自然留出暗缝。"""
        rng = self.rng
        center, extent = np.array(center, float), np.array(extent, float)
        golden = np.arange(lobes) * 2.39996 + rng.uniform(0, 6)
        level = 1 - 2 * (np.arange(lobes) + 0.5) / lobes
        r = np.sqrt(1 - level ** 2)
        dirs = np.stack([np.cos(golden) * r, level, np.sin(golden) * r], 1)
        dirs = unit(dirs + rng.normal(0, 0.16, dirs.shape))
        centers = center + dirs * extent * rng.uniform(0.62, 1.0, (lobes, 1))
        for lobe, away in zip(centers, dirs):
            if lobe[1] < floor or rng.random() < gap:
                continue
            size = lobe_r * rng.uniform(0.75, 1.25)
            sub = unit(sphere(rng, clumps) + away * 0.35 + np.array([0, 0.2, 0]))
            tone = rng.uniform(0.86, 1.12)
            for d in sub:
                at = lobe + d * size * np.array([1, 0.78, 1]) * rng.uniform(0.7, 1.05)
                if at[1] < floor:
                    continue
                n = per_clump
                shell = sphere(rng, n)
                shell[:, 1] = np.where(shell[:, 1] < -0.3, -shell[:, 1] * 0.6, shell[:, 1])
                shell = unit(shell)
                reach = rng.uniform(0.45, 1.1, (n, 1)) ** 0.6
                pos = at + shell * reach * clump_r * np.array([1.15, 0.8, 1.15]) * rng.uniform(0.75, 1.25)
                soft = unit(shell * 0.8 + d * 0.75 + away * 0.4 + rng.normal(0, 0.34, (n, 3)))
                facing = unit(shell + rng.normal(0, 0.7, (n, 3)) + np.array([0, 0.3, 0]))
                # 叶簇底部与内侧照不到天光。
                lit = np.clip(0.62 + 0.38 * shell[:, 1] + 0.25 * (reach[:, 0] - 0.7), 0.25, 1.05)
                lit *= 0.72 + 0.28 * np.clip(d[1] * 0.8 + 0.6, 0, 1)
                k = tone * lit * rng.uniform(0.75, 1.25, n) * rng.uniform(0.92, 1.08)
                self.leaves(pos, soft, facing, leaf * rng.uniform(0.7, 1.3, n), np.array(tint)[None] * k[:, None])
        return centers

    def build(self):
        quads = np.concatenate(self.quads)
        n = len(quads)
        mesh = bpy.data.meshes.new("tree")
        mesh.vertices.add(n * 4)
        mesh.vertices.foreach_set("co", quads.reshape(-1).astype(np.float32))
        mesh.loops.add(n * 4)
        mesh.loops.foreach_set("vertex_index", np.arange(n * 4, dtype=np.int32))
        mesh.polygons.add(n)
        mesh.polygons.foreach_set("loop_start", np.arange(n, dtype=np.int32) * 4)
        mesh.update(calc_edges=True)
        uv = mesh.uv_layers.new(name="uv")
        uv.data.foreach_set("uv", np.concatenate(self.uvs).reshape(-1).astype(np.float32))
        for name, data in (("col", np.concatenate(self.cols)), ("nrm", unit(np.concatenate(self.nrms)) * 0.5 + 0.5)):
            layer = mesh.color_attributes.new(name, "FLOAT_COLOR", "CORNER")
            rgba = np.ones((n * 4, 4), np.float32)
            rgba[:, :3] = data.reshape(-1, 3)
            layer.data.foreach_set("color", rgba.reshape(-1))
        obj = bpy.data.objects.new("tree", mesh)
        self.index = np.concatenate(self.mats).astype(np.int32)
        return obj


def material(leaf, mode, image):
    mat = bpy.data.materials.new(f"{mode}-{leaf}")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out, emit = nodes.new("ShaderNodeOutputMaterial"), nodes.new("ShaderNodeEmission")
    vcol = nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "col" if mode == "color" else "nrm"
    source = vcol.outputs["Color"]
    if leaf:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image
    if mode == "color":
        if leaf:
            mix = nodes.new("ShaderNodeVectorMath")
            mix.operation = "MULTIPLY"
            links.new(tex.outputs["Color"], mix.inputs[0])
            links.new(source, mix.inputs[1])
            source = mix.outputs[0]
        ao = nodes.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = 0.13
        ao.samples = 8
        ramp = nodes.new("ShaderNodeMapRange")
        ramp.inputs["To Min"].default_value = 0.14
        links.new(ao.outputs["AO"], ramp.inputs["Value"])
        scale = nodes.new("ShaderNodeVectorMath")
        scale.operation = "SCALE"
        links.new(source, scale.inputs[0])
        links.new(ramp.outputs["Result"], scale.inputs["Scale"])
        source = scale.outputs[0]
    links.new(source, emit.inputs["Color"])
    shader = emit.outputs[0]
    if leaf:
        clear, cut, step = nodes.new("ShaderNodeBsdfTransparent"), nodes.new("ShaderNodeMixShader"), nodes.new("ShaderNodeMath")
        step.operation = "GREATER_THAN"
        step.inputs[1].default_value = 0.4
        links.new(tex.outputs["Alpha"], step.inputs[0])
        links.new(step.outputs[0], cut.inputs[0])
        links.new(clear.outputs[0], cut.inputs[1])
        links.new(emit.outputs[0], cut.inputs[2])
        shader = cut.outputs[0]
    links.new(shader, out.inputs["Surface"])
    return mat


def render(tree, name):
    """相机沿 -Z 正视，取景为 1×1 单位，底边即地面。"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.cycles.transparent_max_bounces = 64
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.world = bpy.data.worlds.new("w")
    obj = tree.build()
    scene.collection.objects.link(obj)
    image = bpy.data.images.load(LEAF_PATH)
    camera = bpy.data.cameras.new("cam")
    camera.type = "ORTHO"
    camera.ortho_scale = 1
    rig = bpy.data.objects.new("cam", camera)
    rig.location = (0, 0.5, 5)
    scene.collection.objects.link(rig)
    scene.camera = rig
    scene.render.resolution_x = scene.render.resolution_y = RES
    for mode in ("color", "normal"):
        obj.data.materials.clear()
        obj.data.materials.append(material(True, mode, image))
        obj.data.materials.append(material(False, mode, image))
        obj.data.polygons.foreach_set("material_index", tree.index)
        obj.data.update()
        scene.view_settings.view_transform = "Standard" if mode == "color" else "Raw"
        scene.render.filepath = str(OUT / f"{name}_{mode}.png")
        bpy.ops.render.render(write_still=True)
    print("rendered", name, len(tree.index))


OAK = (0.60, 0.66, 0.95)
ASH = (0.70, 0.77, 1.05)
DARK = (0.46, 0.53, 0.85)


def broadleaf(seed, base, extent, tint, lobes=26, lobe_r=0.15, bole=0.2, trunk=0.022, gap=0.05, clump_r=0.052):
    t = Tree(seed)
    centers = t.crown((0, base, 0), extent, lobes, 17, 230, lobe_r, clump_r, 0.0125, tint, gap, floor=bole * 0.95)
    fork = np.array([0.0, bole + 0.06, 0.0])
    t.limb(np.array([0, -0.01, 0]), fork, trunk * 1.35, trunk * 0.85, sides=28, steps=40)
    for c in centers:
        if c[1] > bole:
            t.limb(fork + np.array([0, t.rng.uniform(-0.02, 0.16), 0]), c, trunk * 0.42, 0.003, sag=0.015)
    return t


def shrub(seed, extent, tint, lobes):
    t = Tree(seed)
    t.crown((0, extent[1] * 0.85, 0), extent, lobes, 16, 210, 0.14, 0.055, 0.021, tint, 0, floor=0.012)
    # 贴地一圈补密，灌木底部不露空。
    t.crown((0, 0.09, 0), (extent[0] * 0.95, 0.04, extent[2]), 16, 13, 200, 0.095, 0.05, 0.021, tuple(v * 0.75 for v in tint), 0, floor=0.0)
    return t


JOBS = {
    "oak": lambda: broadleaf(3, 0.57, (0.31, 0.25, 0.31), OAK, lobes=30, bole=0.19, trunk=0.028),
    "ash": lambda: broadleaf(8, 0.60, (0.22, 0.28, 0.22), ASH, lobes=26, lobe_r=0.125, bole=0.22, trunk=0.019, gap=0.12),
    "beech": lambda: broadleaf(15, 0.55, (0.27, 0.31, 0.27), DARK, lobes=32, lobe_r=0.135, bole=0.12, trunk=0.024, gap=0.0),
    "elm": lambda: broadleaf(21, 0.58, (0.25, 0.27, 0.25), (0.66, 0.70, 0.92), lobes=22, lobe_r=0.14, bole=0.24, trunk=0.021, gap=0.16, clump_r=0.048),
    "field-maple": lambda: broadleaf(34, 0.52, (0.33, 0.27, 0.33), (0.76, 0.76, 0.9), lobes=28, lobe_r=0.14, bole=0.13, trunk=0.02, gap=0.08),
    "hawthorn": lambda: broadleaf(47, 0.47, (0.33, 0.27, 0.33), (0.52, 0.60, 0.86), lobes=26, lobe_r=0.15, bole=0.08, trunk=0.016, gap=0.06),
    "hedge-a": lambda: shrub(55, (0.36, 0.24, 0.25), (0.56, 0.64, 0.9), 20),
    "hedge-b": lambda: shrub(63, (0.35, 0.34, 0.25), (0.66, 0.70, 0.9), 22),
}

if __name__ == "__main__":
    only = sys.argv[sys.argv.index("--") + 3:]
    for key, job in JOBS.items():
        if not only or key in only:
            render(job(), key)
