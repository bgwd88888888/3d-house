"""Parametric surfaces for Shanhai. Metres, Y up and -Z forward."""
from collections import defaultdict
from math import pi, sin, cos, tau, sqrt
from pathlib import Path
import struct
import json
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "game" / "assets"


def norm(value):
    value = np.asarray(value, float)
    return value / np.maximum(np.linalg.norm(value, axis=-1, keepdims=True), 1e-12)


def rgb(hex_color):
    if isinstance(hex_color, str):
        return np.array([int(hex_color[i:i+2], 16) for i in (0, 2, 4)]) / 255
    return np.asarray(hex_color)


def mix(a, b, t):
    return (1 - t) * np.array(a) + t * np.array(b)


def points(controls, count):
    """Interpolate a centreline without losing its end points."""
    from scipy.interpolate import CubicSpline
    curve = CubicSpline(np.linspace(0, 1, len(controls)), controls)
    return curve(np.linspace(0, 1, count))


def palette(color, fac):
    return np.clip(rgb(color) * fac, 0, 1)


def axis_frame(axis):
    w = norm(axis)
    x = norm(np.cross(w, (0, 0, 1) if abs(w[2]) < .92 else (0, 1, 0)))
    return x, np.cross(x, w)


class Model:
    def __init__(self):
        self.parts = defaultdict(list)
        self.pivots = {}
        self.binding = None

    def bone(self, name, parent, pivot):
        self.pivots[name] = parent, np.asarray(pivot, float)
        self.binding = name

    @staticmethod
    def weights(binding, rows, cols):
        if isinstance(binding, list):
            return [bind for bind in binding for _ in range(cols)]
        return [binding] * (cols * rows)

    def grid(self, vertices, color, mat="plain", uv=(1, 1), flip=False, bone=None, ring=False, tex=None):
        v = np.array(vertices, float)
        h, w = v.shape[:2]
        assert h > 1 and w > 1
        p = (np.arange(h-1)[:, None] * w + np.arange(w-1)).reshape(-1, 1)
        tris = (p + np.array([0, w, 1, 1, w, w+1])).reshape(-1, 3)
        if flip:
            tris = tris[:, ::-1]
        if tex is None:
            u, t = np.meshgrid(np.linspace(0, uv[0], w), np.linspace(uv[1], 0, h))
            tex = np.stack([u, t], -1)
        c = rgb(color)
        if c.ndim == 2:
            c = c[:, None, :]
        c = np.broadcast_to(c, v.shape)
        e = np.gradient(v, axis=1)
        if ring:
            e[:, 0] = e[:, -1] = v[:, 1] - v[:, -2]
        n = np.cross(np.gradient(v, axis=0), e)
        self.parts[mat].append((v.reshape(-1, 3), norm(-n if flip else n).reshape(-1, 3),
            np.array(tex).reshape(-1, 2), c.reshape(-1, 3), tris, self.weights(bone or self.binding, h, w)))

    def loft(self, profile, color, mat="plain", sides=24, uv=(1, 1), bone=None,
             arc=(-pi, pi), warp=None, flip=False):
        """Rows are (height, lateral radius, depth, x offset, z offset)."""
        grid = []
        for j, row in enumerate(profile):
            y, rx, rz, x, z = [*row, 0, 0][:5]
            ring = []
            for a in np.linspace(*arc, sides + 1):
                p = (x + rx * sin(a), y, z - rz * cos(a))
                if warp:
                    p = warp(p, a, j)
                ring.append(p)
            grid.append(ring)
        self.grid(grid, color, mat, uv, bone=bone, ring=arc[1]-arc[0] >= tau-.001, flip=flip)

    def oval(self, center, radius, color, mat="plain", sides=16, rings=9, bone=None, uv=(1, 1)):
        x, y, z = center
        a, b, c = radius
        self.loft([(y+b*sin(t), a*cos(t), c*cos(t), x, z)
                   for t in np.linspace(-1.569, 1.569, rings+1)], color, mat, sides, uv, bone)

    def tube(self, path, radii, color, mat="plain", sides=9, bone=None, uv=(1, 1), aspect=1):
        path = np.asarray(path, float)
        tangents = norm(np.gradient(path, axis=0))
        x, _ = axis_frame(tangents[0])
        grid = []
        for i, (p, t) in enumerate(zip(path, tangents)):
            x = norm(x-t*np.dot(x, t))
            y = np.cross(x, t)
            r = radii[i] if np.ndim(radii) else radii
            grid.append([p+r*(x*sin(a)-y*cos(a)*aspect) for a in np.linspace(-pi, pi, sides+1)])
        self.grid(grid, color, mat, uv, bone=bone, ring=True)

    def bar(self, start, end, radius, color, mat="plain", sides=10, bone=None, aspect=1):
        self.tube([start, mix(start, end, .035), mix(start, end, .965), end],
                  [.03*radius, radius, radius, .03*radius], color, mat, sides, bone, aspect=aspect)

    def hoop(self, center, radii, width, color, mat="plain", bone=None, sides=32, axis="y"):
        a, b = radii
        cir = [(a*sin(t), 0, b*cos(t)) if axis=="y" else (a*sin(t), b*cos(t), 0)
               for t in np.linspace(-pi, pi, sides+1)]
        self.tube(cir + np.array(center), width, color, mat, 7, bone)

    def box(self, center, dims, color, mat="plain", bone=None, rotate=None, uv=(1, 1)):
        basis = np.diag(np.asarray(dims)*.5)
        if rotate is not None:
            basis = basis @ np.asarray(rotate).T
        for a in range(3):
            u, v, w = np.roll(basis, -a, axis=0)
            for sign in (1, -1):
                self.grid([[center-u-v+w*sign, center+u-v+w*sign],
                           [center-u+v+w*sign, center+u+v+w*sign]],
                          color, mat, uv, sign==1, bone)

    def write(self, file):
        encoder = Encoder()
        nodes, primitives, materials = [], [], []
        for key, parts in self.parts.items():
            vertices, normals, tex, color, tris, binds = zip(*parts)
            attrs = {"POSITION":encoder.add(np.vstack(vertices), "VEC3", bounds=True),
                     "NORMAL":encoder.add(np.vstack(normals), "VEC3"),
                     "TEXCOORD_0":encoder.add(np.vstack(tex), "VEC2"),
                     "COLOR_0":encoder.add(np.clip(np.vstack(color),0,1)**2.2, "VEC3")}
            if self.pivots:
                ids = {name:i for i, name in enumerate(self.pivots)}
                joint_rows = []
                weight_rows = []
                for bindings in binds:
                    for row in bindings:
                        if isinstance(row, str):
                            row = {row:1}
                        joint_rows.append(([ids[n] for n in row]+[0]*4)[:4])
                        weight_rows.append((list(row.values())+[0.]*4)[:4])
                attrs["JOINTS_0"] = encoder.add(joint_rows, "VEC4", 5123)
                attrs["WEIGHTS_0"] = encoder.add(norm_weights(weight_rows), "VEC4")
            offsets = np.cumsum([0]+[len(arr) for arr in vertices])
            indices = np.vstack([arr+n for arr, n in zip(tris, offsets)]).reshape(-1)
            primitives.append(dict(attributes=attrs, indices=encoder.add(indices,"SCALAR",5125), material=len(materials)))
            materials.append({"name":key, "doubleSided":True, "pbrMetallicRoughness":{"metallicFactor":0,"roughnessFactor":.66}})
        file = ROOT / file
        file.parent.mkdir(exist_ok=True, parents=True)
        nodes.append(dict(mesh=0,name="Body"))
        scene = [0]
        extra = {}
        if self.pivots:
            inverse = []
            names = list(self.pivots)
            for name, (parent, pivot) in self.pivots.items():
                mat = np.eye(4)
                mat[3, :3] = -pivot
                inverse.append(mat.flatten())
                local = pivot.copy()
                if parent:
                    local -= self.pivots[parent][1]
                    nodes[names.index(parent)+1].setdefault("children", []).append(len(nodes))
                else:
                    scene.append(len(nodes))
                nodes.append(dict(name=name,translation=local.tolist()))
            nodes[0]["skin"] = 0
            extra["skins"] = [dict(inverseBindMatrices=encoder.add(inverse,"MAT4"),
                                   joints=list(range(1,len(nodes))),skeleton=scene[1])]
        encoder.write(file, dict(nodes=nodes, materials=materials, scenes=[dict(nodes=scene)],scene=0,
            meshes=[dict(primitives=primitives,name=file.stem)],**extra))
        print(file.name, sum(len(piece[4]) for group in self.parts.values() for piece in group), "triangles")


def norm_weights(rows):
    w = np.array(rows)
    return w / w.sum(1, keepdims=True)


class Encoder:
    """Minimal GLB 2.0 writer. One packed buffer, one accessor per attribute."""
    def __init__(self):
        self.buffer = bytearray()
        self.views = []
        self.accessors = []

    def add(self, arr, kind, component=5126, bounds=False):
        values = np.asarray(arr, {5126:"<f4",5125:"<u4",5123:"<u2"}[component])
        assert np.all(np.isfinite(values))
        self.views.append(dict(buffer=0,byteOffset=len(self.buffer),byteLength=values.nbytes))
        self.buffer.extend(values.tobytes())
        self.buffer.extend(bytes(-len(self.buffer)%4))
        entry = dict(componentType=component, type=kind, bufferView=len(self.views)-1, count=len(values))
        if bounds:
            entry.update(min=values.min(0).tolist(), max=values.max(0).tolist())
        self.accessors.append(entry)
        return len(self.accessors)-1

    def write(self, output, data):
        data.update(asset=dict(version="2.0", generator="Shanhai"),
                    buffers=[dict(byteLength=len(self.buffer))], bufferViews=self.views, accessors=self.accessors)
        j = json.dumps(data, separators=(",",":")).encode()
        j += b" "*(-len(j)%4)
        output.write_bytes(struct.pack("<4sIII4s", b"glTF",2,28+len(j)+len(self.buffer),len(j),b"JSON")
                           + j + struct.pack("<I4s",len(self.buffer),b"BIN\0") + self.buffer)
