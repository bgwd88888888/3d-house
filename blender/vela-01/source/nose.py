"""Front splitter, double brake ducts and blade lighting."""
from math import sin, pi

from mathutils import Vector
from geometry import block, emblem, grid, line, mix, ramp, samples, spline
from body import CROSS, FRONT, deck, section, side, wrap_end
from aero import lattice, ribbon


def fascia(t, v):
    x, y, z = deck(FRONT, t)
    q = y / section(FRONT)[0]
    lower = .301 + .079*ramp(q, .0, .88) - .074*ramp(q, .91, 1)
    zz = mix(z, lower, v)
    recess = section(FRONT)[0] - side(FRONT, zz)[1]
    return (x + (.013*v - .023*sin(pi*v**.81))*(1 - q**9), y - recess*q**8, zz)


def mouth(group, p):
    grid(group, 'Nose  /  rolled leading edge',
         [[fascia(t, v) for t in CROSS] for v in samples(14)],
         p.paint, flip=True, thickness=.005)
    grid(group, 'Intake  /  shadow line',
         [[fascia(t, 1), tuple(Vector(fascia(t, 1)) + Vector((.188, -.064*t, .02)))]
          for t in samples(72)], p.cf, thickness=.003)
    def grille(y, z, gap=0):
        return (wrap_end(FRONT, y/.949) + .124 + gap, y, z)
    grid(group, 'Inlet  /  plenum', [[grille(y, z, .017) for y in samples(42, 0, .919)]
                                   for z in [.109, .424]], p.inset)
    lattice(group, 'Inlet  /  hexagonal core', grille, (0, .907, .139, .395), .021, p.gun)
    sweep = [(0, -2.424, .126), (.233, -2.414, .128), (.432, -2.396, .144),
             (.605, -2.359, .154), (.828, -2.272, .145), (.934, -2.165, .157),
             (.989, -1.99, .21)]
    rows = []
    for y in samples(64, 0, .989):
        x, z = spline(sweep, y)
        rows.append([(x+.013, y, .092), (x, y, .101), (x, y, .117),
                     (x+.022, y, z), (x+.263, .929*y, .157), (x+.24, .929*y, .101)])
    grid(group, 'Front splitter  /  ground plane', rows, p.cf, wrap=True, caps=True, bevel=.0035)
    line(group, 'Splitter  /  witness edge', [(row[1][0]-.001, row[1][1], .108) for row in rows],
         .0028, p.gun)
    for sign in (0, 1):
        rows = []
        for t in samples(32):
            if sign == 0:
                y = .401 + .245*t - .034*sin(pi*t)
                x = -2.327 + .068*t + .054*sin(pi*t)
                z = mix(.372, .146, t)
                w = .034 + .018*t
            else:
                y = .884 - .129*t + .031*sin(pi*t)
                x = -2.117 - .136*t + .006*sin(pi*t)
                z = mix(.407, .137, t)
                w = .046 + .031*t
            rows.append([(x+.004, y-w, z), (x-.011, y-w*.44, z), (x-.017, y+w*.6, z),
                         (x+.016, y+w, z), (x+.156, y+w*.63, z), (x+.163, y-w*.92, z)])
        grid(group, 'Intake  /  pressure strut', rows, p.paint, wrap=True, caps=True, bevel=.007)
    duct = []
    for t in samples(30):
        z = mix(.358, .135, t)
        x, y, _ = side(FRONT, z)
        duct.append([(x+.009, y-.001, z), (x-.043, y-.018, z),
                     (-2.126-.106*t, .875-.078*t, z), (-2.044, .814-.075*t, z)])
    grid(group, 'Brake duct  /  outboard fence', duct, p.cf, flip=True, thickness=.004)
    for a in [.173, .322, .453]:
        x = wrap_end(FRONT, a/.949)+.083
        block(group, 'Inlet  /  grille rib', [(x, a, .137), (x+.039, a, .333),
              (x+.102, a, .335), (x+.054, a, .146)], (0, .009, 0), p.cf, bevel=.002)
    for h in [.19, .25]:
        block(group, 'Brake duct  /  turning vane', [(-2.229, .556, h), (-2.19, .55, h+.017),
              (-2.066, .892, h+.015), (-2.123, .872, h-.002)], (0, 0, .008), p.cf, bevel=.003)
    blade_rows = []
    for t in samples(30):
        x = mix(-2.232, -1.888, t)
        y = .835 + .16*ramp(t, 0, .73)
        z = .155+.143*t**1.43
        blade_rows.append([(x, y-.062, z), (x, y+.038, z-.005), (x, y+.046, z-.012),
                           (x+.006, y+.041, z-.018), (x+.006, y-.066, z-.013)])
    grid(group, 'Front corner  /  flick', blade_rows, p.cf, wrap=True, caps=True, bevel=.002)
    block(group, 'Central keel', [(-2.393, 0, .124), (-2.334, 0, .319), (-2.221, 0, .328),
          (-2.211, 0, .126)], (0, .014, 0), p.cf, bevel=.004)


def blade(s, t, lift=.006):
    front = -2.359 + .037*s + .131*s**3
    width = .013 + .164*sin(s*pi*.816)**1.22 + .031*s
    return deck(front + t*width, .452 + .461*s + .004*t, lift)


def lights(group, p):
    grid(group, 'Headlight  /  dark bezel', [[blade(u, v) for u in samples(64)] for v in samples(10)],
         p.black, thickness=.0045, bevel=.0012)
    line(group, 'Headlight  /  leading arc', [blade(t, .17, .012) for t in samples(68, .032, .957)],
         .0067, p.led, sides=12)
    line(group, 'Headlight  /  return', [blade(u, v, .012) for u, v in
         [(.957, .17), (.966, .19), (.969, .23), (.965, .30), (.951, .48), (.934, .72), (.923, .86)]],
         .0067, p.led, sides=12)
    for t in [.303, .449, .595, .741]:
        grid(group, 'Projector  /  capsule', [[blade(s, v, h) for s in samples(10, t, t+.114)]
             for v, h in [(.41, .007), (.431, .018), (.59, .021), (.82, .009)]],
             p.gun, thickness=.006, bevel=.002)
        line(group, 'Projector  /  element', [blade(s, .465, .021) for s in samples(10, t+.012, t+.102)],
             .004, p.led)
    line(group, 'Headlight  /  titanium fin', [blade(t, .968, .01) for t in samples(62, .12, 1)],
         .0035, p.silver)
    line(group, 'Side marker', [deck(x, .976, .002) for x in samples(12, -2.148, -2.016)],
         .004, p.amber)


def bonnet(group, p):
    lines = [(-2.320, .458), (-2.297, .38), (-2.264, .364), (-2.15, .372), (-1.86, .424), (-1.434, .53),
             (-1.196, .584), (-.973, .599)]
    line(group, 'Bonnet shut line', [deck(x, spline(lines, x)[0], .0014)
         for x in samples(72, lines[0][0], lines[-1][0])], .0026, p.seal)
    a = [(-2.018, .167, .187), (-1.944, .172, .301), (-1.837, .196, .359),
         (-1.698, .259, .39), (-1.51, .387, .436), (-1.351, .476, .48)]
    rows = []
    for x in samples(48, a[0][0], a[-1][0]):
        u, v = spline(a, x)
        rows.append([deck(x, mix(u, v, t), h) for t, h in
                     [(0, .001), (.06, .006), (.14, .006), (.68, .005), (.86, .007), (1, .002)]])
    grid(group, 'S duct  /  outlets', rows, p.inset, thickness=.005)
    line(group, 'S duct  /  inboard edge', [r[1] for r in rows], .004, p.cf)
    for x in [-1.945, -1.889, -1.833, -1.777, -1.721]:
        u, v = spline(a, x)
        ribbon(group, 'S duct  /  vane', lambda s: (x+.041*s, mix(u, v, .127 + .82*s), .018),
               lambda s: (x+.034+.038*s, mix(u, v, .128 + .82*s), .006), deck, p.cf, 12, flip=True, thickness=.006)
    emblem(group, deck(-2.259, 0, .006), (0, -1, 0), (.934, 0, .356), .065, p.silver)


def front(group, p):
    mouth(group, p)
    lights(group, p)
    bonnet(group, p)

