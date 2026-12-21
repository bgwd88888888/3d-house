"""Parametric skin, wheel openings and undertray."""
from math import cos, sin, pi, exp
from functools import lru_cache

from geometry import block, grid, line, mix, ramp, samples, spline

FRONT, BACK = -2.37, 2.305
# Longitudinal station, half beam, centre, channel, fender, shoulder.
SECTIONS = [
    (FRONT, .949, .405, .422, .474, .369),
    (-2.32, .960, .455, .463, .520, .408),
    (-2.12, .993, .518, .525, .646, .536),
    (-1.91, 1.014, .564, .566, .749, .641),
    (-1.68, 1.027, .603, .601, .824, .735),
    (-1.41, 1.030, .636, .623, .857, .784),
    (-1.18, 1.015, .654, .635, .831, .750),
    (-.92, .991, .665, .642, .762, .673),
    (-.57, .963, .672, .644, .694, .606),
    (-.13, .946, .677, .650, .680, .590),
    (.29, .959, .685, .663, .717, .620),
    (.68, 1.010, .694, .687, .794, .692),
    (1.02, 1.053, .707, .711, .861, .763),
    (1.405, 1.077, .724, .724, .902, .821),
    (1.66, 1.068, .735, .722, .880, .793),
    (1.93, 1.044, .746, .715, .819, .707),
    (2.185, 1.012, .760, .739, .778, .638),
    (BACK, .971, .772, .759, .760, .593),
]
# axle X, tyre radius, outer sidewall Y, tyre section
AXLES = [(-1.395, .366, 1.014, .290), (1.405, .385, 1.060, .346)]
SILL = .141


@lru_cache(maxsize=4096)
def section(x):
    return spline(SECTIONS, x)


def wrap_end(x, q):
    return x + (.087*q*q + .215*q**5) * ramp(x, -1.845, FRONT) - .161*q**3 * ramp(x, 1.89, BACK)


def deck(x, t, lift=0):
    w, c, v, h, belt = section(x)
    if t < .535:
        q = t
        z = mix(c, v, ramp(t, 0, .535)) - .005 * sin(pi*t/.535)**2
        depth = ramp(x, -2.23, -1.892)*ramp(x, -1.255, -1.742)*ramp(t, .535, .401)
        track = .251 + .29*(x+1.928) + .17*(x+1.928)**2
        z += depth*(.014*exp(-((t-track+.16)/.074)**2) - .029*exp(-((t-track)/.109)**2))
    elif t < .855:
        q = t
        z = mix(v, h, ramp(t, .535, .855))
    else:
        a = .5*pi*(t - .855)/.145
        q = .855 + .145*sin(a)
        z = h - (h - belt)*(1 - cos(a))
    return (wrap_end(x, q), w*q, z + lift)


def side(x, z, pride=0):
    w, *_, belt = section(x)
    t = (belt - z) / (belt - SILL)
    door = ramp(x, -1.04, -.405) * ramp(x, .996, .59)
    waist = .022 + door * (.092 + .071 * ramp(x, -.6, .77))
    draw = waist * ramp(t, .035, .82) - .032 * door * ramp(t, .77, 1)
    channel = ramp(x, -.105, .701) * ramp(x, .905, .744) * ramp(z, .14, .315) * ramp(z, .623, .468)
    return (wrap_end(x, 1), w - draw - .096*channel + pride, z)


def arch(cx, r, d=0):
    radius = r + .032 + d
    points = [(cx - radius - .029, SILL), (cx - radius - .009, r - .112)]
    points.extend((cx - radius * cos(a), r + radius * sin(a)) for a in samples(64, 0, pi))
    points.extend([(cx + radius + .009, r - .112), (cx + radius + .029, SILL)])
    return points


def stations():
    edges = [arch(cx, r) for cx, r, *_ in AXLES]
    sections = []
    start = FRONT
    for opening, steps in zip(edges, (42, 128)):
        span = samples(steps, start, opening[0][0])
        sections.extend((x, SILL) for x in span[1 if sections else 0:-1])
        sections.extend(opening)
        start = opening[-1][0]
    sections.extend((x, SILL) for x in samples(30, start, BACK)[1:])
    return sections


CROSS = samples(28, 0, .535) + samples(26, .535, .855)[1:] + samples(20, .855, 1)[1:]


def skin(group, p):
    rows = []
    for x, edge in stations():
        row = [deck(x, t) for t in CROSS]
        row.extend(side(x, z) for z in samples(36, row[-1][2], edge)[1:])
        rows.append(row)
    grid(group, 'Clamshell  /  continuous shoulder', rows, p.paint, thickness=.0045)
    for cx, r, *_ in AXLES:
        edge = [side(x, z) for x, z in arch(cx, r)]
        inner = [(x, .689, z-.063*ramp(z, r, 2*r)) for x, _, z in edge]
        grid(group, 'Wheelhouse  /  return',
             [[(x, y, z), (x, .76, z-.005), end] for (x, y, z), end in zip(edge, inner)],
             p.inset, thickness=.003)
        grid(group, 'Wheelhouse  /  lining', [[end, (end[0], end[1], .126)] for end in inner], p.seal)
        lip = [[side(x, z, pride) for x, z in arch(cx, r, gap)]
               for gap, pride in [(0, -.009), (0, .002), (.003, .004), (.012, .001), (.019, -.0006)]]
        grid(group, 'Rolled wheel arch', lip, p.paint)
        line(group, 'Wheel arch  /  inner seal', [(x, y-.005, z) for x, y, z in edge], .004, p.seal)
    outline = [(-2.24, .535), (-1.88, .805), (-1.827, .625), (-.972, .625),
               (-.935, .888), (.932, .91), (.956, .625), (1.863, .625),
               (1.925, .84), (2.21, .755)]
    footprint = [(x, y, .104) for x, y in outline] + [(x, -y, .104) for x, y in outline[::-1]]
    block(group, 'Flat floor', footprint, (0, 0, .052), p.cf, pair=False, bevel=.011)

