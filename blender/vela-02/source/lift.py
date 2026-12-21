"""Four geared, independently vectored ducted fans. Local duct radius is one."""
from math import cos, pi, sin, tau

from geometry import collection, emblem, grid, line, link, mesh, samples, tubes
from kit import bolts, lathe, lettering, mount, pivot, ring, shaft

# hub X, hub Y, hub Z, outer radius, end of wing
FORE = (-1.55, 2.68, .064, 1.135, 1.36)
AFT = (1.96, 3.94, .54, 1.32, 2.40)


def arc(group, name, radius, height, width, depth, start, sweep, mat, n=32):
    profile = [(radius+dr*width, height+dh*depth) for dr, dh in [(0, 0), (1, 0), (1, 1), (0, 1)]]
    return lathe(group, name, profile, mat, start=start, end=start+sweep, n=n,
                 bevel=min(width, depth)*.22)


def nacelle(group, m):
    lathe(group, 'Thrust shell', [(.824, -.193), (.858, -.224), (.903, -.235),
          (.939, -.213), (.986, -.098), (1, .01), (.998, .112), (.981, .168), (.945, .194),
          (.893, .185), (.854, .152), (.826, .089), (.818, .037)], m.carbon, n=128)
    lathe(group, 'Ceramic • rolled bellmouth', [(.821, .063), (.85, .093), (.992, .092),
          (1, .12), (.996, .162), (.98, .193), (.956, .206), (.914, .206),
          (.881, .198), (.844, .172), (.821, .121)], m.ti, n=144)
    lathe(group, 'Copper • intake bevel', [(.821, -.023), (.84, -.05), (.852, .135),
          (.864, .188), (.842, .174), (.817, .147), (.807, .086)], m.paint, n=144)
    lathe(group, 'Acoustic liner', [(.803, -.133), (.842, -.213), (.883, -.2),
          (.83, .072), (.803, .072)], m.seal, n=128)
    for r, h, w, mat in [(.804, .088, .017, m.warm), (.813, .143, .006, m.cu),
                          (.829, -.17, .014, m.warm), (.948, .205, .006, m.seal),
                          (1, .065, .012, m.edge), (.994, -.063, .008, m.cu),
                          (.94, -.204, .018, m.dark), (.873, -.229, .009, m.edge)]:
        ring(group, 'Duct • trim', r, h, w, mat, n=144)
    # Contrasting maintenance panels, interrupted circumferential stripes and fasteners.
    for i in range(8):
        a = i*pi/4
        lathe(group, 'Nozzle • petal', [(.906, -.232), (.942, -.226), (.99, -.111),
              (1.002, -.02), (1.002, .028), (.968, .043)], m.dark if i%2 else m.ti,
              n=18, start=a+.012, end=a+pi/4-.012, bevel=.006)
        line(group, 'Panel split', [(r*cos(a), r*sin(a), z)
             for r, z in [(.863, .19), (.903, .206), (.966, .206), (.994, .173), (1, .119)]],
             .004, m.seal, pair=False)
        arc(group, 'Illuminated step', .997, .029, .008, .02, a+.045, pi/4-.09,
            m.warm if i%2 else m.seal)
        arc(group, 'Alignment stripe', .906, .202, .032, .007, a+.051, .23, m.paint)
        arc(group, 'Alignment tick', .906, .202, .032, .007, a+.303, .033, m.dark, 4)
        arc(group, 'Alignment tick', .906, .202, .032, .007, a+.353, .033, m.dark, 4)
    bolts(group, 'Rim • fasteners', .965, .204, .009, 48, m.dark, .057)
    bolts(group, 'Exit • fasteners', .899, -.237, .01, 40, m.edge)
    for a in (0, pi):
        arc(group, 'Collision guard', .962, -.073, .063, .195, a-.212, .424, m.dark, 18)
        arc(group, 'Bezel', 1.022, -.033, .012, .1, a-.152, .304, m.seal, 18)
        arc(group, 'Anti-collision LED', 1.033, -.007, .008, .047, a-.119, .238,
            m.cool if a else m.red, 16)
    for s in (-1, 1):
        arc(group, 'Rotor index', .88, .205, .122, .009, s*pi/2-.177, .354, m.dark, 20)
        lettering(group, 'V E L A', (0, s*.943, .215), (-s, 0, 0), (0, -s, 0), .058, m.white, 1.09)
        shaft(group, 'Trunnion block', (0, s*.928, 0), (0, s*1.044, 0), .176, m.dark, .015)
        shaft(group, 'Index pivot', (0, s*1.044, 0), (0, s*1.06, 0), .13, m.cu, .007)
        shaft(group, 'Bearing', (0, s*1.06, 0), (0, s*1.074, 0), .103, m.seal, .006)
        ring(group, 'Trunnion • seal', .082, 1.074, .007, m.edge, axis=(0, s, 0), n=40)
    # Stators are below the swept blades, attached to the centre bearing.
    lines = []
    for a in samples(7, 0, tau)[:-1]:
        rows = []
        for u in samples(12):
            r = .118 + .709*u
            t = a + .166*(1-u)**2
            rows.append([(r*cos(t+d/r), r*sin(t+d/r), -.141+d*.32) for d in (-.031, .031)])
        grid(group, 'Flow straightener', rows, m.dark, pair=False, thickness=.018, bevel=.005)
        lines.append([row[0] for row in rows])
    tubes(group, 'Stator • leading edge', lines, .007, m.edge, pair=False)
    shaft(group, 'Axial motor', (0, 0, -.232), (0, 0, .059), .159, m.dark, .024, 64)
    shaft(group, 'Bearing cover', (0, 0, -.237), (0, 0, -.213), .108, m.cu, .007, 48)
    ring(group, 'Core • exhaust', .124, -.226, .009, m.warm)


def impeller(group, m):
    rows, edges, tips = [], [], []
    for a in samples(13, 0, tau)[:-1]:
        blade = []
        for u in samples(14):
            row = []
            for v in samples(6, -1, 1):
                r = .162+.625*u - .012*v*v
                sweep = -.46*u**1.75 + .095*u
                t = a + sweep + v*(.184-.077*u)
                z = .013 + (.044+.017*u)*v + .021*(1-v*v)
                row.append((r*cos(t), r*sin(t), z))
            blade.append(row)
        edges.append([row[-1] for row in blade])
        tips.append(blade[-2])
        rows.extend(blade)
    faces = []
    for k in range(13):
        for i in range(14):
            for j in range(6):
                v = (k*15+i)*7+j
                faces.append((v, v+7, v+8, v+1))
    mesh(group, '13 swept airfoils', [p for row in rows for p in row], faces, m.fan, thickness=.009)
    tubes(group, 'Polished leading edges', edges, .0045, m.edge, pair=False, sides=6)
    tubes(group, 'Tip indicators', tips, .005, m.cu, pair=False, sides=6)
    shaft(group, 'Rotor • root', (0, 0, -.065), (0, 0, .093), .213, m.dark, .021, 64)
    ring(group, 'Hub • key', .204, .078, .013, m.cu, n=64)
    lathe(group, 'Spinner', [(.002, .076), (.183, .072), (.182, .12), (.166, .161),
          (.123, .205), (.08, .222), (.002, .226)], m.ti, n=64)
    shaft(group, 'Hub • medallion', (0, 0, .214), (0, 0, .234), .092, m.seal, .006, 48)
    ring(group, 'Hub • trim', .093, .225, .004, m.cu, n=48)
    emblem(group, (0, 0, .235), (0, -1, 0), (1, 0, 0), .086, m.paint)
    bolts(group, 'Spinner • root', .19, .092, .008, 13, m.edge)


def ducts(parent, root, m):
    result = []
    template = None
    for station, (x, y, z, r, tip) in [('F', FORE), ('R', AFT)]:
        for sign in (-1, 1):
            code = station + ('L' if sign < 0 else 'R')
            group = collection('03   /   '+code+'   •   tilt unit', parent)
            tilt = pivot(group, 'Vector • '+code, (x, sign*y, z), root)
            tilt.scale = (r, r, r)
            rotor = pivot(group, 'Impeller • '+code, parent=tilt)
            if template is None:
                case = collection('Pod • '+code, group)
                nacelle(case, m)
                mount(case, tilt)
                wheel = collection('Rotor • '+code, group)
                impeller(wheel, m)
                mount(wheel, rotor)
                template = (case, wheel)
            else:
                for source, target, prefix in zip(template, (tilt, rotor), ('Pod', 'Rotor')):
                    instance = collection(prefix+' • '+code, group)
                    for obj in source.objects:
                        copy = link(obj.copy(), instance)
                        copy.parent = target
            # Opposite rotor pairs cancel reaction torque. Each has its own transform.
            direction = sign if station == 'F' else -sign
            if direction < 0:
                rotor.scale.y = -1
            result.append((tilt, rotor, direction, station))
            shaft(group, 'Drive axle • '+code, (x, sign*(tip-.14), z),
                  (x, sign*(y-r*1.028), z), .102, m.edge, .009).parent = root
            shaft(group, 'Hinge • '+code, (x, sign*(tip-.086), z),
                  (x, sign*(tip+.04), z), .185, m.dark, .016).parent = root
            ring(group, 'Hinge • index', .167, tip+.037, .013, m.paint, center=(x, 0, z),
                 axis=(0, sign, 0), n=48).parent = root
    return result
