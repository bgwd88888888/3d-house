"""Local modelling tools. VELA axes in metres, nose -X, up +Z."""
from math import cos, sin, tau

import bpy
from mathutils import Matrix, Vector

from geometry import grid, line, link, samples, tubes


def pivot(group, name, position=(0, 0, 0), parent=None):
    obj = link(bpy.data.objects.new(name, None), group)
    obj.empty_display_type = 'PLAIN_AXES'
    obj.empty_display_size = .28
    obj.parent = parent
    obj.location = position
    return obj


def basis(axis):
    return Vector((0, 0, 1)).rotation_difference(Vector(axis))


def lathe(group, name, profile, mat, *, center=(0, 0, 0), axis=(0, 0, 1), n=96,
          start=0, end=tau, bevel=0, smooth=True):
    """Revolve a closed radius / height section, optionally over a short arc."""
    origin = Vector(center)
    transform = basis(axis)
    angles = samples(n, start, end)
    full = end - start >= tau - .000001
    if full:
        angles.pop()
    rows = [[origin + transform @ Vector((r * cos(a), r * sin(a), h))
             for r, h in profile] for a in angles]
    obj = grid(group, name, rows, mat, pair=False, wrap=True, loop=full,
               caps=not full, bevel=bevel, smooth=smooth)
    if full:
        # Maintain consistent outside normals regardless of profile direction.
        area = sum(u * y - v * x for (u, v), (x, y) in zip(profile, profile[1:]+profile[:1]))
        if area < 0:
            obj.data.flip_normals()
    return obj


def ring(group, name, r, z, thickness, mat, *, center=(0, 0, 0), axis=(0, 0, 1),
         start=0, end=tau, n=96):
    rot = basis(axis)
    full = end - start >= tau - .000001
    angles = samples(n, start, end)
    pts = [Vector(center) + rot @ Vector((r*cos(a), r*sin(a), z))
           for a in (angles[:-1] if full else angles)]
    return line(group, name, pts, thickness, mat, pair=False, loop=full)


def shaft(group, name, a, b, radius, mat, bevel=0, n=32):
    ray = Vector(b) - Vector(a)
    rot = basis(ray)
    offsets = [rot @ Vector((radius*cos(t), radius*sin(t), 0))
               for t in samples(n, 0, tau)[:-1]]
    rows = [[Vector(o) + d for d in offsets] for o in (a, b)]
    obj = grid(group, name, rows, mat, wrap=True, pair=False, caps=True, bevel=bevel)
    for face in obj.data.polygons[-2:]:
        face.use_smooth = False
    return obj


def bolts(group, name, r, z, size, count, mat, shift=0):
    segments = [[(r*cos(a), r*sin(a), h) for h in (z, z+size*.38)]
                for a in samples(count, shift, shift+tau)[:-1]]
    return tubes(group, name, segments, size, mat, pair=False, sides=6)


def lettering(group, word, loc, right, up, size, mat, space=1.0):
    """Turn Blender's built-in outlines into paint geometry for GLB, too."""
    curve = bpy.data.curves.new(word, 'FONT')
    curve.body = word
    curve.align_x = 'CENTER'
    curve.align_y = 'CENTER'
    curve.space_character = space
    curve.size = size
    curve.resolution_u = 4
    obj = link(bpy.data.objects.new(word, curve), group)
    obj.data.materials.append(mat)
    x = Vector(right).normalized()
    normal = x.cross(Vector(up)).normalized()
    y = normal.cross(x)
    obj.matrix_world = Matrix((x, y, normal)).transposed().to_4x4()
    obj.location = loc
    dg = bpy.context.evaluated_depsgraph_get()
    data = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    label = link(bpy.data.objects.new('Stencil • '+word, data), group)
    label.matrix_world = obj.matrix_world.copy()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)
    return label


def mount(group, parent):
    for obj in group.objects:
        if obj.parent is None and obj != parent:
            obj.parent = parent
