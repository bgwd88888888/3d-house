"""Vent cores and curved recess details shared by the front and rear."""
from math import sqrt, cos, sin, tau
from geometry import grid, mesh, mix, samples, quads


def lattice(group, name, place, bounds, pitch, mat, flip=False):
    y0, y1, z0, z1 = bounds
    radius = pitch/sqrt(3)
    verts, faces = [], []
    for row in range(int((z1 - z0) / (1.5*radius))):
        z = z0 + radius + row * radius * 1.5
        for col in range(int((y1-y0)/pitch)):
            y = y0 + (col + .5 * (1 + row % 2)) * pitch
            base = len(verts)
            for scale in [1, .815]:
                for a in samples(6, 0, tau)[:-1]:
                    verts.append(place(y + radius*scale*sin(a), z + radius*scale*cos(a)))
            for f in quads(2, 6, True):
                faces.append(tuple(i+base for i in (f[::-1] if flip else f)))
    return mesh(group, name, verts, faces, mat, pair=True, smooth=False)


def ribbon(group, name, edge1, edge2, coords, mat, steps, width=3, **opts):
    rows = []
    for u in samples(steps):
        a, b = edge1(u), edge2(u)
        rows.append([coords(*(mix(v, w, t) for v, w in zip(a, b))) for t in samples(width)])
    return grid(group, name, rows, mat, **opts)

