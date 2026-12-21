"""Wells in the lower loft, folding oleos and clamshell doors."""
from math import pi, sin, cos

from geometry import collection, grid, line, samples, tubes
from kit import lathe, mount, pivot, ring, shaft
from fuselage import skin

CLEARANCE = 1.49
# longitudinal limits of each well, lateral limits, hinge X / Z, tyre radius
NOSE = (-2.62, -.92, 0, .167, -2.407, -.199, .213)
MAIN = (-.356, 1.363, .438, .754, 1.11, -.172, .252)


def keel(x, y):
    lo, hi = 1.48, 2
    for _ in range(15):
        t = (lo+hi)/2
        if skin(x, t)[1] > y:
            lo = t
        else:
            hi = t
    return (x, y, skin(x, hi)[2])


def belly(group, m):
    for a, b, bay in [(-4.72, NOSE[0], None), (NOSE[0], NOSE[1], NOSE),
                      (NOSE[1], MAIN[0], None), (MAIN[0], MAIN[1], MAIN), (MAIN[1], 4.19, None)]:
        xs = samples(max(7, round(12*(b-a))), a, b)
        for side in range(2 if bay == MAIN else 1):
            rows = []
            for x in xs:
                y = skin(x, 1.48)[1]
                inner, outer = (0, bay[2]) if side else (bay[3] if bay else 0, y)
                rows.append([keel(x, v) for v in samples(15, outer, inner)])
            grid(group, 'Keel • skin', rows, m.carbon)
        if not bay:
            continue
        for y in bay[2:4]:
            if y:
                grid(group, 'Gear bay • wall', [[keel(x, y), (x, y, .04)] for x in xs], m.seal)
                line(group, 'Bay • surround', [keel(x, y) for x in xs], .018, m.dark)
        for x in (a, b):
            grid(group, 'Gear bay • bulkhead', [[keel(x, y), (x, y, .04)]
                                                for y in samples(12, *bay[2:4])], m.dark)
        grid(group, 'Gear bay • roof', [[(x, y, .04) for y in bay[2:4]] for x in (a, b)], m.seal)


def wheel(group, m, centre, r):
    axle = (0, 1, 0)
    p = [(r*(.758+.242*cos(a)), r*.37*sin(a)) for a in samples(24, 0, 2*pi)[:-1]]
    lathe(group, 'Tyre • slick', p, m.rubber, center=centre, axis=axle, n=64)
    def loc(v):
        return centre[0], v, centre[2]
    shaft(group, 'Forged wheel', loc(-r*.285), loc(r*.285), r*.614, m.dark, .008, 48)
    for sign in (-1, 1):
        ring(group, 'Beadlock', r*.57, sign*r*.283, .009, m.edge, center=centre, axis=axle, n=48)
        shaft(group, 'Brake disc', loc(sign*r*.28), loc(sign*r*.31), r*.44, m.edge, .004)
        shaft(group, 'Axle lock', loc(sign*r*.31), loc(sign*r*.416), r*.25, m.cu, .008)
        tubes(group, 'Vents', [[(centre[0]+r*.369*cos(a), sign*r*v, centre[2]+r*.369*sin(a))
                                for v in (.305, .326)] for a in samples(9, 0, 2*pi)[:-1]],
              r*.046, m.seal, pair=False)


def leg(group, m, bay):
    r = bay[-1]
    z = -CLEARANCE + r - bay[5]
    dx = .079 if bay == MAIN else -.045
    wheel(group, m, (dx, 0, z), r)
    for a, b, radius, mat in [
        (0, -.452, .09, m.dark), (-.419, z+.269, .055, m.edge),
        (-.385, -.452, .097, m.paint), (z+.374, z+.228, .071, m.dark)
    ]:
        shaft(group, 'Hydraulic oleo', (0, 0, a), (0, 0, b), radius, mat, .01)
    for s in (-1, 1):
        y = s*r*.453
        shaft(group, 'Yoke', (0, 0, z+.32), (dx*.39, y, z+.225), .042, m.dark, .006)
        shaft(group, 'Fork', (dx*.39, y, z+.24), (dx, y, z), .038, m.ti, .005)
        shaft(group, 'Axle', (dx, 0, z), (dx, y*1.166, z), .032, m.dark, .006)
        line(group, 'Brake hose', [(.072, s*.048, -.204), (.093, y, -.57),
              (.06, y, z+.254), (dx+.033, y, z+.027)], .009, m.rubber, pair=False)
    for start, stop in [((0, 0, -.352), (.141, 0, -.564)), ((.141, 0, -.564), (0, 0, z+.303))]:
        shaft(group, 'Torque link', start, stop, .027, m.dark, .004)
    shaft(group, 'Pin', (.14, -.062, -.56), (.14, .062, -.56), .034, m.cu, .006)
    if bay == NOSE:
        shaft(group, 'Taxi beam • case', (-.119, 0, -.493), (0, 0, -.493), .086, m.seal, .009)
        shaft(group, 'Taxi beam', (-.122, 0, -.493), (-.118, 0, -.493), .066, m.cool)


def gear(parent, root, m):
    group = collection('04   /   landing system', parent)
    belly(group, m)
    legs, doors = [], []
    for bay, sign, code in [(NOSE, 0, 'N'), (MAIN, -1, 'L'), (MAIN, 1, 'R')]:
        a, b, y0, y1, x, z, _ = bay
        y = (y0+y1)*sign*.5
        shaft(group, 'Trunnion • '+code, (x, y-.14, z), (x, y+.14, z), .065, m.edge, .009)
        hinge = pivot(group, 'Retract • '+code, (x, y, z), root)
        assembly = collection('Oleo • '+code, group)
        leg(assembly, m, bay)
        mount(assembly, hinge)
        legs.append((hinge, 1 if sign else -1))
        for s in ((sign,) if sign else (-1, 1)):
            origin = keel((a+b)/2, y1)[2]
            door = pivot(group, 'Well door • '+code, (0, s*y1, origin), root)
            rows = [[(u, s*(v-y1), keel(u, v)[2]-origin-.008) for v in samples(8, y1-.005, y0+.005)]
                    for u in samples(22, a+.009, b-.009)]
            grid(group, 'Door • '+code, rows, m.dark, pair=False, flip=s<0, thickness=.017).parent = door
            line(group, 'Door • edge', [row[-1] for row in rows], .009, m.cu, pair=False).parent = door
            doors.append((door, s))
    mount(group, root)
    return legs, doors
