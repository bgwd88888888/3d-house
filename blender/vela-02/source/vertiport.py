"""High-altitude flight deck, recessed approach lights and pad markings."""
from math import cos, pi, sin, tau

from finishes import grain, material
from geometry import line
from kit import lathe, lettering, ring, shaft


def radial(r, a, z):
    return r*cos(a), r*sin(a), z


def wedge(group, name, inner, outer, a, b, z, mat, depth=.008, bevel=0):
    n = 1 + int((b-a)*outer*3)
    lathe(group, name, [(inner, z-depth), (outer, z-depth), (outer, z), (inner, z)],
          mat, n=n, start=a, end=b, bevel=bevel, smooth=False)


def platform(group, m):
    basalt = grain(material('Basalt • deck', (.042, .057, .082), .43, .446), 112, .0011)
    tile = grain(material('Basalt • panels', (.058, .079, .109), .47, .397), 128, .0009)
    stripe = material('Porcelain marking', (.658, .68, .693), .24, .396)
    safety = material('Safety orange', (.985, .232, .017), .39, .39)
    lamp = material('Beacon • sodium', (1, .269, .041), .19, .21, glow=5.6)
    blue = material('Beacon • ice', (.44, .775, 1), .21, .223, glow=4.5)
    shaft(group, 'Support • mesa', (0, 0, -60), (0, 0, -.54), 14.56, m.dark, .16, 96)
    shaft(group, 'Pad foundation', (0, 0, -1.19), (0, 0, -.098), 17.35, m.seal, .13, 160)
    shaft(group, 'Centre • anti-skid', (0, 0, -.15), (0, 0, 0), 5.96, basalt, .035, 192)
    for i in range(24):
        a, b = tau*i/24, tau*(i+1)/24
        wedge(group, 'Inner ring', 5.99, 7.02, a+.002, b-.002, 0, tile if i%3 else basalt, .16, .012)
        wedge(group, 'Apron', 7.106, 12.03, a+.001, b-.001, -.027, basalt if i%3 else tile, .14, .021)
        wedge(group, 'Plinth', 12.11, 17.26, a+.001, b-.001, -.061, tile, .144, .017)
        wedge(group, 'Touchdown • marking', 5.647, 5.739, a+.013, b-.013, .005, stripe)
        wedge(group, 'Deck • index', 6.14, 6.64, a-.009, a+.009, .005, safety)
        wedge(group, 'Inset • beacon', 6.66, 6.813, a+.048, b-.048, .012, m.seal, .06, .012)
        wedge(group, 'Flare strip', 6.697, 6.775, a+.061, b-.061, .022, blue if i%3 else lamp)
        wedge(group, 'Caution • stripe', 11.71, 11.772, a+.002, b-.002, -.018, safety)
        wedge(group, 'Approach • lamp', 12.104, 12.18, a+.08, b-.08, -.032, lamp)
        if i%3 == 0:
            for k in range(5):
                theta = a+.027+k*.019
                wedge(group, 'Caution • index', 7.38, 7.79, theta, theta+.01, -.013, stripe)
    for i in range(8):
        a = (i+.5)*pi/4
        wedge(group, 'Direction', 5.518, 5.553, a-.32, a+.32, .005, safety)
        wedge(group, 'Deck joint', 4.85, 5.95, a-.003, a+.003, .003, m.dark)
    for s in (-1, 1):
        line(group, 'Axial • landing line', [(s*4.06, 0, .009), (s*5.318, 0, .009)], .023, safety, pair=False)
        for x in (-1, 1):
            line(group, 'Pad • corner', [(x*2.969, s*.919, .003), (x*2.969, s*1.54, .003),
                  (x*2.379, s*1.54, .003)], .024, stripe, pair=False)
        lettering(group, '0 2', (0, s*4.667, .009), (-s, 0, 0), (0, -s, 0), 1.39, stripe, 1.124)
        lettering(group, 'T E S T     D E C K', (0, s*5.275, .009), (-s, 0, 0), (0, -s, 0), .176, stripe)
        for y in (1.41, 2.79, 4.05):
            length = (5.95**2-y*y)**.5
            line(group, 'Expansion joint', [(-length, s*y, -.006), (length, s*y, -.006)], .011, m.seal, pair=False)
    ring(group, 'Deck • perimeter', 17.22, -.025, .052, lamp, n=180)
    for i in range(16):
        a = tau*(i+.5)/16
        shaft(group, 'Perimeter • bollard', radial(16.8, a, -.1), radial(16.8, a, .421), .13, m.dark, .037)
        shaft(group, 'Perimeter • beacon', radial(16.8, a, .42), radial(16.8, a, .501), .104, blue, .017)
