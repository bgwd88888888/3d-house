"""Panoramic canopy, side glazing and roof rails."""
from geometry import grid, line, mix, samples, spline
from body import deck, section

ROOF = [
    (-1.30, .012, .647), (-1.288, .147, .651), (-1.22, .321, .679), (-1.06, .528, .746),
    (-.85, .650, .833), (-.56, .721, .948), (-.24, .754, 1.050),
    (.053, .761, 1.109), (.31, .754, 1.119), (.61, .733, 1.089),
    (.88, .698, 1.032), (1.17, .641, .948), (1.46, .571, .852),
    (1.75, .490, .764), (1.93, .395, .731)
]


def glass(x, t, gap=0):
    w, peak = spline(ROOF, x)
    sill = deck(x, w / section(x)[0])[2]
    z = mix(peak, sill, .165*t*t + .835*t**5.15)
    return (x, w*t + gap*t**4, z + gap * (1 - t**5))


def cabin(group, p):
    xs = samples(22, ROOF[0][0], -1.21)[:-1] + samples(126, -1.21, ROOF[-1][0])
    grid(group, 'Aeroscreen  /  wraparound glass',
         [[glass(x, u) for u in samples(46)] for x in xs], p.glass, thickness=.004)
    line(group, 'Glazing seal', [glass(xs[0], 0)] + [glass(x, 1) for x in xs], .0058, p.black)
    belt = [(-.968, 1, 1), (-.859, .971, .990), (-.555, .893, .918), (-.242, .794, .836),
            (.014, .708, .772), (.271, .690, .766), (.595, .681, .782),
            (.863, .670, .816), (1.075, .665, .887), (1.286, .657, .996),
            (1.63, .675, 1.01), (1.915, .85, 1.01)]
    rail, reveal = [], []
    for x in samples(116, belt[0][0], belt[-1][0]):
        a, b = spline(belt, x)
        rail.append([glass(x, mix(a, b, t), h)
                     for t, h in [(0, .001), (.05, .008), (.2, .012), (.76, .013), (.95, .009), (1, 0)]])
        reveal.append(glass(x, b, .003))
    grid(group, 'Cantrail  /  swept blade', rail, p.paint, thickness=.004)
    line(group, 'Upper glass channel', reveal, .006, p.black)
    for start in [-.024, .665]:
        line(group, 'Roof joint', [glass(start + t**2*.092, .704*t, .002) for t in samples(45)], .003, p.seal)
    grid(group, 'Roof  /  carbon panel',
         [[glass(x + t*t*.092, t, .0015) for t in samples(32, 0, .704)]
          for x in samples(24, -.024, .665)], p.black)
    grid(group, 'B post  /  gloss', [[glass(x + .139*(1-t), t, .003) for t in samples(12, .783, 1)]
                                     for x in samples(4, .609, .657)], p.black, thickness=.003)

