"""Door cut lines, sail intakes, side skirts and mirrors."""
from math import cos, sin, pi, tau

from geometry import grid, line, mix, path, ramp, samples, spline, tubes
from body import deck, section, side
from canopy import glass

# Upper and lower edges of a side intake. Its rear edge tips forward at the sill.
INLET = [
    (0, -.672, .208, -.672, .206), (.20, -.247, .272, -.210, .201),
    (.42, .192, .397, .189, .217), (.66, .553, .572, .462, .262),
    (.82, .737, .627, .645, .349), (.941, .835, .639, .802, .522),
    (1, .857, .629, .857, .628)
]


def scoop_point(u, t, lift=0):
    x1, z1, x2, z2 = spline(INLET, u)
    x, z = mix(x1, x2, t), mix(z1, z2, t)
    return side(x, z, lift)


def inlet(group, p):
    rows = [[scoop_point(u, t, .006) for t in samples(22)] for u in samples(78)]
    grid(group, 'Cooling tunnel  /  liner', rows, p.inset, thickness=.005)
    line(group, 'Cooling tunnel  /  shadow lip', [row[0] for row in rows], .005, p.black)
    grid(group, 'Cooling tunnel  /  upper fence',
         [[scoop_point(u, t, dy*ramp(u, 0, .5)*ramp(u, 1, .85)) for t, dy in
           [(-.128, -.0005), (-.033, .009), (.005, .012), (.072, .006)]]
          for u in samples(66)], p.paint, thickness=.004)
    blades = []
    for j in range(10):
        a = .61 + .027*j
        blades.append([scoop_point(a-.076*t, t, .012) for t in samples(16, .08, .97)])
    tubes(group, 'Cooling tunnel  /  fins', blades, .004, p.gun, sides=6)
    rows = []
    for u in samples(76):
        x, _, z = scoop_point(u, 1)
        depth = .049 + .086*ramp(x, -.55, .41)
        drop = .048 + .137*ramp(x, .413, .84)
        taper = max(.025, ramp(u, 1, .92)*ramp(u, 0, .21))
        rows.append([side(x + dx*taper, z - dz*drop*taper, delta*depth*taper+.003) for dx, dz, delta in
                     [(-.002, -.019, .02), (0, -.038, .78), (.006, 0, 1), (.014, .102, 1.02),
                      (.045, .38, .94), (.072, .84, .27), (.087, 1.14, -.115)]])
    grid(group, 'Sail  /  rising sill blade', rows, p.paint, thickness=.006)
    line(group, 'Sail  /  leading chamfer', [row[1] for row in rows], .0045, p.cf)
    rows = []
    for x in samples(66, -.97, .958):
        y = side(x, .142)[1]
        outer = .991 - .048*sin((x+.97)/1.928*pi) + .035*ramp(x, .27, .946)
        z = .156 + .067*ramp(x, .514, .95) + .086*ramp(x, -.68, -.964)
        rows.append([(x, .753, .154), (x, y-.048, z+.016), (x, outer-.013, z-.011),
                     (x, outer, z-.02), (x, outer-.014, .091), (x, .749, .095)])
    grid(group, 'Rocker  /  undercut', rows, p.cf, wrap=True, caps=True, bevel=.005)
    line(group, 'Rocker  /  metal edge', [(x,y+.001,z) for _, _, _, (x,y,z), *_ in rows], .0026, p.gun)


def door(group, p):
    for x0, x1, knots in [
        (-.756, -.765, [(-.765, .475), (-.736, .307), (-.691, .23), (-.553, .212)]),
        (.582, .50, [(.465, .55), (.397, .491)])
    ]:
        t0 = glass(x0, 1)[1] / section(x0)[0]
        seam = [deck(mix(x0, x1, ramp(a, 0, 1)), mix(t0, 1, a), .0012) for a in samples(31)]
        top = (x1, section(x1)[-1])
        seam.extend(side(x, z, .0015) for x, z in path([top, *knots], 11)[1:])
        line(group, 'Door  /  shut line', seam, .0026, p.seal)
    for mat, length, height, pride in [(p.black, .089, .014, .003), (p.gun, .079, .008, .006)]:
        rows = []
        for a in samples(22, -.499*pi, .499*pi):
            x = .281 + length*sin(a)
            z = .583 + (x-.281)*.147
            rows.append([side(x, z+dy*height*cos(a), pride) for dy in [1, -1]])
        grid(group, 'Door  /  flush release', rows, mat, thickness=.003)


def mirrors(group, p):
    rows = []
    for t in samples(20):
        x, y, z = -.561-.087*t, .791+.243*t, .684+.108*t**1.65
        w = .046 - .018*sin(pi*t)
        rows.append([(x+w*cos(a), y, z+.013*sin(a)) for a in samples(16, 0, tau)[:-1]])
    grid(group, 'Mirror  /  arm', rows, p.cf, wrap=True, caps=True)
    pod = [(-.743, 1.041, .007, .006), (-.728, 1.053, .067, .019),
           (-.682, 1.071, .103, .037), (-.632, 1.078, .113, .044),
           (-.591, 1.078, .109, .041), (-.575, 1.079, .101, .037)]
    def housing(x, a, scale=1):
        y, width, height = spline(pod, x)
        return (x+.29*width*cos(a), y+width*cos(a)*scale, .813+height*sin(a)*scale+.009*cos(a))
    grid(group, 'Mirror  /  housing',
         [[housing(x, a) for a in samples(32, 0, tau)[:-1]] for x in samples(23, -.743, -.575)],
         p.black, wrap=True, caps=True)
    grid(group, 'Mirror  /  upper shell',
         [[housing(x, a, 1.052) for a in samples(24, -.04, pi+.04)]
          for x in samples(21, -.741, -.584)], p.paint, flip=True, thickness=.002)
    grid(group, 'Mirror  /  lens', [[housing(-.573, a, k) for a in samples(32, 0, tau)[:-1]]
         for k in [.001, .91]], p.gun, wrap=True)
    line(group, 'Mirror  /  indicator', [housing(x, .033, 1.054) for x in samples(13, -.732, -.669)],
         .0028, p.silver)


def sides(group, p):
    inlet(group, p)
    door(group, p)
    mirrors(group, p)

