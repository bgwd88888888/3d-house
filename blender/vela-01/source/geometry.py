"""Small mesh builders. Metres, +X aft, +Y starboard, Z up."""
from math import cos, sin, tau
from bisect import bisect_right

import bpy
import bmesh
from mathutils import Vector


def samples(n, a=0, b=1):
    return [a + (b - a) * i / n for i in range(n + 1)]


def mix(a, b, t):
    return a + (b - a) * t


def ramp(x, a, b):
    t = min(max((x - a) / (b - a), 0), 1)
    return t * t * (3 - 2 * t)


def spline(keys, x):
    """Cubic interpolation of a cross section table, with nonuniform stations."""
    i = max(0, min(len(keys) - 2, bisect_right(keys, x, key=lambda row: row[0]) - 1))
    a, b, c, d = keys[max(0, i - 1)], keys[i], keys[i + 1], keys[min(len(keys) - 1, i + 2)]
    span = c[0] - b[0]
    t = min(max((x - b[0]) / span, 0), 1)
    h = t * t * (3 - 2 * t)
    f = t * (1 - t)**2 * span / (c[0] - a[0])
    g = t**2 * (t - 1) * span / (d[0] - b[0])
    return tuple(mix(v, w, h) + f * (w - u) + g * (q - v)
                 for u, v, w, q in zip(a[1:], b[1:], c[1:], d[1:]))


def path(pts, steps=6, loop=False):
    keys = list(enumerate(pts))
    if loop:
        keys = [(-1, pts[-1])] + keys + [(len(pts), pts[0]), (len(pts) + 1, pts[1])]
    rows = [(i, *point) for i, point in keys]
    n = len(pts) if loop else len(pts) - 1
    result = [spline(rows, t) for t in samples(steps * n, 0, n)]
    return result[:-1] if loop else result


def collection(name, parent=None):
    coll = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(coll)
    return coll


def link(obj, coll):
    coll.objects.link(obj)
    return obj


def handle(group, name, children, at=(0, 0, 0)):
    pivot = link(bpy.data.objects.new(name, None), group)
    pivot.location = at
    pivot.empty_display_size = .16
    for obj in children:
        obj.parent = pivot
        obj.location -= pivot.location
    return pivot


def finish(obj, pair, thickness, bevel, segments):
    if pair:
        mod = obj.modifiers.new('Centre plane', 'MIRROR')
        mod.use_axis = (False, True, False)
        mod.merge_threshold = .00005
    if thickness:
        mod = obj.modifiers.new('Gauge', 'SOLIDIFY')
        mod.thickness = thickness
    if bevel:
        mod = obj.modifiers.new('Edge radii', 'BEVEL')
        mod.width = bevel
        mod.segments = segments
        mod.harden_normals = True
        norm = obj.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
        norm.keep_sharp = True
    return obj


def mesh(group, name, verts, faces, mat, *, smooth=True, pair=False, thickness=0,
         bevel=0, segments=3, closed=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    if closed:
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(data)
        bm.free()
    data.materials.append(mat)
    if smooth:
        data.polygons.foreach_set('use_smooth', [True] * len(data.polygons))
    data.update()
    obj = link(bpy.data.objects.new(name, data), group)
    return finish(obj, pair, thickness, bevel, segments)


def quads(m, n, wrap=False, loop=False):
    for i in range(m if loop else m - 1):
        k = (i + 1) % m
        for j in range(n if wrap else n - 1):
            u = (j + 1) % n
            yield (i*n + j, k*n + j, k*n + u, i*n + u)


def grid(group, name, rows, mat, *, flip=False, pair=True, wrap=False, loop=False,
         caps=False, **opts):
    m, n = len(rows), len(rows[0])
    faces = list(quads(m, n, wrap, loop))
    if caps:
        faces.extend([list(range(n)), list(reversed(range((m - 1) * n, m * n)))])
    if flip:
        faces = [face[::-1] for face in faces]
    return mesh(group, name, [p for row in rows for p in row], faces, mat,
                pair=pair, closed=caps, **opts)


def block(group, name, polygon, delta, mat, **opts):
    """Extrude a 3D perimeter along a fixed vector."""
    return grid(group, name, [polygon, [Vector(p) + Vector(delta) for p in polygon]],
                mat, wrap=True, caps=True, smooth=False, **opts)


def tubes(group, name, lines, radius, mat, *, pair=True, sides=8, loop=False):
    verts, faces = [], []
    for line in lines:
        pts = list(map(Vector, line))
        base = len(verts)
        normal = None
        for i, p in enumerate(pts):
            t = (pts[(i + 1) % len(pts) if loop else min(i + 1, len(pts) - 1)]
                 - pts[i - 1 if loop else max(i - 1, 0)]).normalized()
            if normal is None:
                normal = t.orthogonal().normalized()
            b = t.cross(normal).normalized()
            normal = b.cross(t).normalized()
            for j in range(sides):
                phi = tau * j / sides
                verts.append(p + (normal * cos(phi) + b * sin(phi)) * radius)
        faces.extend(tuple(base + j for j in reversed(face))
                     for face in quads(len(pts), sides, True, loop))
        if not loop:
            faces.append(list(reversed(range(base, base + sides))))
            faces.append(list(range(len(verts) - sides, len(verts))))
    return mesh(group, name, verts, faces, mat, pair=pair)


def line(group, name, pts, radius, mat, **opts):
    return tubes(group, name, [pts], radius, mat, **opts)


def rings(group, name, profile, transform, mat, count=96, **opts):
    rows = [[transform(tau * i / count, *p) for p in profile] for i in range(count)]
    return grid(group, name, rows, mat, loop=True, **opts)


def emblem(group, anchor, across, up, size, mat, pair=False):
    """Two disconnected vanes forming the V on the nose and centre locks."""
    for sign in (-1, 1):
        outline = [(.055, -.55), (.055, -.18), (.44, .36), (.72, .47)]
        pts = [Vector(anchor) + size * (sign * a * Vector(across) + b * Vector(up))
               for a, b in outline]
        normal = Vector(across).cross(Vector(up)).normalized()
        block(group, 'Vane', pts, normal * (.035 * size), mat, pair=pair, bevel=size*.014)

