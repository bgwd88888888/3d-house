"""Staggered tyres, two-piece wheels and ceramic brakes."""
from math import cos, sin, tau, pi

from geometry import block, emblem, grid, handle, mesh, rings, samples, spline, tubes
from body import AXLES


def tyre(group, p, axle):
    cx, r, y, width = axle
    shoulder = [(r-.094, -.044), (r-.085, -.018), (r-.079, -.011),
                (r-.072, -.011), (r-.069, -.007), (r-.056, -.002), (r-.043, 0),
                (r-.032, -.001), (r-.021, -.004), (r-.013, -.009),
                (r-.006, -.017), (r-.002, -.029), (r, -.044)]
    profile = shoulder[:]
    for offset in [.25, .413, .587, .75]:
        d = -width*(1-offset)
        profile.extend([(r, d-.006), (r-.001, d-.004), (r-.008, d-.003),
                        (r-.008, d+.003), (r-.001, d+.004), (r, d+.006)])
    profile.extend((rad, -width - d) for rad, d in reversed(shoulder))
    def point(angle, radius, depth):
        return (cx + radius*cos(angle), y + depth, max(.0012, r + radius*sin(angle)))
    rings(group, 'Road tyre', profile, point, p.rubber, 144, flip=True, wrap=True)
    for radius, depth in [(r-.049, -.0005), (r-.034, -.0005), (r-.063, -.0038)]:
        rings(group, 'Bead ridge', [(radius-.001, depth-.001), (radius, depth+.001),
                                     (radius+.001, depth-.001)], point, p.rubber, 128)
    cuts, ribs = [], []
    for i in range(96):
        a = tau*i/96
        cut = [point(a + k, r + gap, depth) for k, gap, depth in
               [(0, -.017, -.006), (.005, -.006, -.017), (.013, -.002, -.029),
                (.023, 0, -.044), (.051, 0, -width*.25)]]
        cuts.append(cut)
        if i % 24 < 13:
            for j in range(3):
                b = a + tau*j/288
                ribs.append([point(b, r-.034, -.0003), point(b+.014, r-.047, .0001)])
    tubes(group, 'Shoulder sipes', cuts, .00118, p.seal, sides=5)
    tubes(group, 'Moulded sidewall', ribs, .00044, p.rubber, sides=4)


def brakes(group, p, axle):
    cx, r, y, _ = axle
    disc = r * .572
    def at(a, rad, depth):
        return (cx + rad*cos(a), y + depth, r + rad*sin(a))
    rings(group, 'Ceramic disc', [(.096, -.076), (disc, -.076), (disc, -.110),
                                 (.096, -.110)], at, p.rotor, 112, wrap=True, bevel=.001)
    rings(group, 'Floating bell', [(.002, -.061), (.106, -.061), (.111, -.078),
                                  (.111, -.116), (.002, -.116)], at, p.gun, wrap=True, bevel=.002)
    holes, faces = [], []
    for i in range(34):
        for j in range(5):
            a = tau * (i + (j % 2)*.32 + j*.132) / 34
            x0, y0, z0 = at(a, disc - .012 - j*.0172, -.0756)
            faces.append(tuple(range(len(holes)+7, len(holes)-1, -1)))
            holes.extend((x0+.0041*cos(b), y0, z0+.0041*sin(b)) for b in samples(8, 0, tau)[:-1])
    mesh(group, 'Cross drilled ports', holes, faces, p.seal, pair=True)
    for radius in [.101, .113, disc-.004]:
        depth = -.0604 if radius < .11 else -.0755
        rings(group, 'Brake disc  /  turned finish', [(radius-.001, depth), (radius+.001, depth)],
              at, p.gun, 96)
    a = 0 if cx < 0 else pi
    rows = []
    for da in samples(18, -.468, .468):
        inner = disc - .063 + .016*(da/.468)**6
        outer = disc + .031 - .009*(da/.468)**6
        rows.append([at(a+da, rad, depth) for rad, depth in
                     [(inner, -.035), (outer, -.035), (outer, -.139), (inner, -.139)]])
    grid(group, 'Monobloc caliper', rows, p.caliper, wrap=True, caps=True, bevel=.009)
    tubes(group, 'Caliper inlays', [[at(a+da, disc+o, -.034) for da in samples(12, -.19, .19)]
                                    for o in [-.032, -.023]], .002, p.black)


def fasteners(group, at, radius, depth, count, size, mat):
    rows = []
    for i in range(count):
        a = tau*i/count + .17
        x, y, z = at(a, radius, depth)
        rows.append([(x+size*cos(b), y, z+size*sin(b)) for b in samples(6, 0, tau)[:-1]])
    mesh(group, 'Hex fasteners', [v for row in rows for v in row],
         [tuple(6*i+k for k in reversed(range(6))) for i in range(count)], mat,
         pair=True, thickness=size, bevel=.0007, smooth=False)


def wheel(group, p, axle):
    cx, r, y, _ = axle
    rim = r - .081
    def at(a, rad, d):
        return (cx + rad*cos(a), y+d, r + rad*sin(a))
    def turned(name, profile, mat, n=104, bevel=.0009):
        rings(group, name, profile, at, mat, n, bevel=bevel, wrap=True)
    turned('Forged barrel', [(rim-.019, -.236), (rim+.003, -.236), (rim+.003, -.004),
                              (rim-.012, -.004), (rim-.024, -.027)], p.wheel)
    turned('Diamond cut rim', [(rim-.01, -.004), (rim-.007, -.001), (rim+.003, -.001),
                                (rim+.003, -.011)], p.silver, 128)
    turned('Anodised ring', [(rim-.019, -.011), (rim-.015, -.010), (rim-.015, -.014)], p.bronze)
    for i in range(5):
        a = tau*i/5 + .17
        def spoke(name, poly, mat, thick, bevel):
            pts = [at(a + phi, rad*rim, d) for rad, phi, d in poly]
            block(group, name, pts, (0, -thick, 0), mat, bevel=bevel)
        for sign in (-1, 1):
            shape = [(.17, .08+.235*sign, .025, -.019),
                     (.38, .06+.121*sign, .021, -.005),
                     (.575, .073+.118*sign, .016, .004),
                     (.751, .092+.192*sign, .015, .002),
                     (.968, .127+.276*sign, .018, -.007)]
            spoke_rows, stripe = [], []
            for scale in samples(24, .17, .968):
                angle, width, depth = spline(shape, scale)
                rad = scale*rim
                def pt(t, dz):
                    return at(a+angle+t*width/rad, rad, depth+dz)
                spoke_rows.append([pt(-1, -.024), pt(-.97, -.006), pt(-.73, 0),
                                   pt(.73, 0), pt(.97, -.006), pt(1, -.024)])
                stripe.append([pt(.63*sign, .0011), pt(-.23*sign, .0011)])
            grid(group, 'Split spoke  /  forging', spoke_rows, p.wheel, wrap=True, caps=True,
                 bevel=.0012)
            grid(group, 'Split spoke  /  diamond cut', stripe, p.silver, thickness=.0016, flip=sign < 0)
        spoke('Aero pocket', [(.56, .28, -.017), (.91, .46, -.023), (.94, .92, -.023),
                               (.87, .891, -.023)], p.cf, .01, .002)
    turned('Spline hub', [(.006, -.008), (.060, -.008), (.074, -.019), (.06, -.088), (.006, -.088)], p.wheel, 80, .002)
    turned('Centre lock', [(.015, -.002), (.036, -.002), (.041, -.013), (.018, -.013)], p.bronze, 12, .0016)
    block(group, 'Centre cap', [at(a, .028, -.001) for a in samples(64, 0, tau)[:-1]],
          (0, -.008, 0), p.black, bevel=.0012)
    fasteners(group, at, .050, -.005, 10, .006, p.gun)
    fasteners(group, at, .050, -.0047, 10, .0034, p.black)
    fasteners(group, at, .094, -.058, 15, .006, p.silver)
    emblem(group, (cx, y, r), (-1, 0, 0), (0, 0, 1), .026, p.silver, pair=True)


def running_gear(group, p):
    for name, axle in zip(('Front axle', 'Rear axle'), AXLES):
        brakes(group, p, axle)
        offset = len(group.objects)
        tyre(group, p, axle)
        wheel(group, p, axle)
        handle(group, name, list(group.objects)[offset:], (axle[0], 0, axle[1]))

