"""Canards, lifting surfaces and splayed stabilisers."""
from math import pi, sin

from geometry import block, grid, line, mix, samples
from kit import lettering, shaft
from lift import FORE, AFT


def foil(station, u, v, side=1):
    x, _, z, _, span = station
    if station == FORE:
        root = (-2.89, -.87, .645, -.043)
        thickness = .134
    else:
        root = (-.48, 3.41, .704, .137)
        thickness = .228
    leading, trailing, y, base = root
    f = u**.81
    nose = mix(leading, x-.37, f)
    aft = mix(trailing, x+.422, u)
    half = (thickness*(1-u)+.102*u)*(.08+.92*sin(pi*v**.704)**.69)
    return mix(nose, aft, v), mix(y, span, u), mix(base, z, u)+side*half


def wing(group, station, m):
    def patch(name, a, b, c, d, mat, margin=.0, side=1):
        rows = []
        for u in samples(23, a, b):
            strip = []
            for v in samples(max(3, round((d-c)*44)), c, d):
                x, y, z = foil(station, u, v, side)
                strip.append((x, y, z+side*margin))
            rows.append(strip)
        grid(group, name, rows, mat, flip=side>0)
    for side, mat in [(1, m.ti), (-1, m.dark)]:
        patch('Wing • load surface', 0, 1, 0, 1, mat, side=side)
        for a, b, c, d, mat in [(0, 1, 0, .073, m.carbon), (0, 1, .077, .11, m.paint),
                                 (0, 1, .807, 1, m.dark), (.868, 1, .11, .807, m.dark),
                                 (.791, .83, .11, .807, m.paint), (.762, .774, .11, .807, m.seal)]:
            patch('Wing • lamination', a, b, c, d, mat, .007, side)
    for v in (0, 1):
        grid(group, 'Bonded edge', [[foil(station, u, v, s) for s in (-1, 1)]
                                   for u in samples(26)], m.carbon)
    grid(group, 'Wing tip', [[foil(station, 1, v, s) for s in (-1, 1)]
                              for v in samples(46)], m.dark)
    for u in (.48, .868):
        line(group, 'Rib line', [foil(station, u, v) for v in samples(32, .11, .98)], .008, m.seal)
    for v in (.728, .806):
        line(group, 'Flaperon gap', [foil(station, u, v) for u in samples(36)], .009, m.seal)
    if station == AFT:
        for s in (-1, 1):
            x, y, z = foil(station, .585, .389)
            lettering(group, '0 2', (x, s*y, z+.027), (-s, 0, s*.038), (0, -s, .154),
                      .266, m.seal, 1.15)
            x, y, z = foil(station, .597, .625)
            lettering(group, 'P E R E G R I N E', (x, s*y, z+.024), (-s, s*.068, s*.074), (0, -s, .20),
                      .059, m.seal)


def tail(group, m):
    def point(x, h, out=0):
        return x, .653+.47*h+out, .281+h
    def plate(name, vertices, mat, out, thickness, bevel):
        block(group, name, [point(x, h, out) for x, h in vertices],
              (0, thickness, 0), mat, bevel=bevel)
    plate('Rudder • canted', [(1.242, 0), (2.203, .56), (3.642, 1.674),
          (4.109, 1.65), (3.425, .043)], m.ti, -.073, .146, .034)
    plate('Fin • swept cap', [(2.767, .929), (3.659, 1.691), (4.125, 1.67),
          (3.803, .925)], m.carbon, -.079, .158, .016)
    plate('Fin • orange', [(2.679, .871), (2.91, 1.081), (3.81, 1.081),
          (3.714, .871)], m.paint, -.082, .164, .009)
    plate('Rudder • hinge', [(2.981, .143), (3.745, 1.571), (4.001, 1.571),
          (3.373, .143)], m.dark, -.083, .166, .012)
    line(group, 'Stabiliser light', [point(x, h) for x, h in [(3.682, 1.694), (4.04, 1.678)]],
         .024, m.red)
    for s in (-1, 1):
        for text, x, h, size, mat in [('02', 3.521, 1.313, .30, m.white),
                                     ('V E L A', 2.705, .621, .143, m.seal)]:
            u, v, z = point(x, h, .089)
            lettering(group, text, (u, v*s, z), (-s, 0, 0), (0, s*.47, 1), size, mat, 1.12)
        shaft(group, 'Fin fairing', (1.684, s*.677, .391), (3.441, s*.722, .398), .134, m.dark, .051)
        shaft(group, 'Tail light', (3.44, s*.72, .4), (3.466, s*.72, .4), .081, m.red, .01)
    # Two upper fairings blend the tail roots into the body.
    rows = []
    for u in samples(46):
        x = .338+3.421*u
        r = .023+.227*sin(pi*u)**.82
        y = .769-.108*u
        z = .303+.048*u
        rows.append([(x, y+r*sin(a), z+r*.96*sin(a+pi/2)) for a in samples(32, 0, 2*pi)[:-1]])
    grid(group, 'Twin boom • fillet', rows, m.ti, wrap=True, caps=True)
    line(group, 'Boom • seam', [row[5] for row in rows], .011, m.cu)


def lifting_surfaces(group, m):
    for station in (FORE, AFT):
        wing(group, station, m)
    tail(group, m)
