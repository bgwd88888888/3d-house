"""Loft the fuselage, instrument bay and two-place pressure canopy."""
from math import cos, pi, sin

from geometry import block, emblem, grid, line, mix, ramp, samples, spline, tubes
from kit import shaft

# X, half breadth, chine Z, crown Z, keel Z
STATIONS = [
    (-4.72, .021, -.155, -.15, -.166), (-4.61, .22, -.139, -.079, -.218),
    (-4.16, .515, -.093, .084, -.332), (-3.56, .737, -.045, .228, -.419),
    (-2.75, .931, -.018, .342, -.516), (-1.45, 1.074, .01, .421, -.62),
    (-.57, 1.146, .02, .473, -.688), (.26, 1.163, .074, .551, -.671),
    (1.52, 1.013, .154, .614, -.502), (2.37, .838, .202, .543, -.298),
    (3.41, .627, .245, .419, .018), (3.92, .431, .259, .357, .151),
    (4.19, .197, .261, .29, .222)
]
SECTION = [
    (0, 0, 1), (.26, .365, .94), (.52, .718, .739), (.73, .88, .477),
    (.92, .987, .115), (1, 1, 0), (1.07, .979, -.112),
    (1.24, .908, -.444), (1.48, .765, -.784), (1.68, .597, -.928), (2, 0, -1)
]


def skin(x, t, margin=0):
    width, z, top, bottom = spline(STATIONS, x)
    y, h = spline(SECTION, t)
    return x, y*(width + margin), z + h*((top-z if h > 0 else z-bottom) + margin)


def hull(group, m):
    ends = (STATIONS[0][0], STATIONS[-1][0])
    zones = [(0, .71, m.white), (.71, .805, m.ti), (.805, .94, m.dark),
             (.94, 1.038, m.ti), (1.038, 1.104, m.seal), (1.104, 1.48, m.dark)]
    for lo, hi, mat in zones:
        rows = [[skin(x, t) for t in samples(max(3, round((hi-lo)*35)), lo, hi)]
                for x in samples(124, *ends)]
        grid(group, 'Monocoque • '+mat.name, rows, mat)
    for x in ends:
        grid(group, 'Terminal cap', [[skin(x, t), (x, 0, skin(x, t)[2])]
                                    for t in samples(52, 0, 2)], m.dark)
    for t in (.71, .804, 1.103, 1.482):
        line(group, 'Longitudinal gasket', [skin(x, t, .002) for x in samples(96, -4.53, 3.78)],
             .008, m.seal)
    for x0, sweep, begin in [(-4.05, -.08, 0), (-3.37, .38, .09), (-1.03, .26, .39),
                             (.66, -.32, 0), (2.12, .36, 0), (3.14, .33, 0)]:
        line(group, 'Service break', [skin(x0+sweep*sin(t*pi/2), t, .003)
                                     for t in samples(54, begin, 1.98)], .008, m.seal)
    # A separate copper blade fades into the intake just aft of the running light.
    for name, a, b, lo, hi, mat in [
        ('Cheek • socket', -4.415, -2.41, .71, .947, m.seal),
        ('Cheek • blade', -4.24, -2.91, .76, .826, m.cool),
        ('Cheek • return', -3.74, -2.99, .87, .9, m.cool),
        ('Sill • orange', -3.1, 2.67, .899, 1.035, m.paint),
        ('Side intake • throat', -.98, .56, .58, .914, m.seal),
        ('Side intake • lip', -.94, .59, .56, .6, m.cu)
    ]:
        rows = []
        for u in samples(44):
            f = .05 + .95*(ramp(u, 0, .18)*(1-ramp(u, .71, 1)))
            rows.append([skin(mix(a, b, u)+.15*v*f, mix(lo, hi, v*f),
                              .012 if mat == m.seal else .022) for v in samples(8)])
        grid(group, name, rows, mat)
    for i in range(7):
        x = -.59+i*.106
        line(group, 'Inlet baffle', [skin(x+.14*u, .62+.22*u, .032) for u in samples(9)], .021, m.dark)
    # Top spine vents, each louvre follows the crown.
    for i in range(11):
        x = 1.08 + i*.128
        rows = [[skin(x+.34*t+u, t, .01) for t in samples(12, .07, .456)] for u in (0, .084)]
        grid(group, 'Cooler • slot', rows, m.seal, thickness=.008)
        line(group, 'Cooler • vane', [skin(x+.34*t+.083, t, .021)
                                       for t in samples(12, .076, .457)], .015, m.dark)
    rows = [[skin(x, t, .015) for t in samples(8, 0, .07)] for x in samples(45, .56, 4.15)]
    grid(group, 'Dorsal longeron', rows, m.dark, thickness=.012)
    line(group, 'Aft signature', [skin(x, .072, .022) for x in samples(24, 2.67, 4.12)], .014, m.red)
    emblem(group, (-3.84, 0, skin(-3.84, 0)[2]+.014), (0, -1, 0), (1, 0, .24), .205, m.dark)
    for sign in (-1, 1):
        # Thin exposed pitots aligned with the airflow.
        y = .812 * sign
        shaft(group, 'Airspeed • shroud', (-3.31, y, -.115), (-2.91, y, -.105), .032, m.dark, .01)
        shaft(group, 'Pitot', (-3.67, y, -.115), (-3.28, y, -.115), .013, m.cu)


# X, semi-span, sill, top of canopy
GLAZING = [
    (-3.52, .034, .222, .233), (-3.36, .282, .228, .35), (-2.99, .538, .23, .602),
    (-2.39, .714, .217, .957), (-1.63, .841, .215, 1.231),
    (-.92, .897, .226, 1.315), (-.3, .882, .248, 1.244),
    (.27, .809, .313, 1.036), (.76, .64, .43, .817),
    (1.22, .307, .562, .666), (1.43, .018, .607, .614)
]


def dome(x, t, offset=0):
    width, base, height = spline(GLAZING, x)
    return (x, (width+offset)*sin(t*pi/2), base+(height-base+offset)*cos(t*pi/2)**.88)


def canopy(glass, m):
    stations = samples(100, GLAZING[0][0], GLAZING[-1][0])
    for name, first, last, mat in [
        ('Canopy • polarised', 0, .877, m.glass), ('Ceramic frit', .877, .911, m.seal),
        ('Edge • anodized', .911, .934, m.cu), ('Sill armour', .934, 1, m.dark)
    ]:
        rows = [[dome(x, t) for t in samples(max(4, round((last-first)*38)), first, last)] for x in stations]
        grid(glass, name, rows, mat, thickness=.012)
    rows = [[dome(x, 1), (x, 0, dome(x, 1)[2]-.135)] for x in stations]
    grid(glass, 'Window ledge', rows, m.dark)
    for t, radius, mat in [(1, .027, m.seal), (.934, .012, m.edge)]:
        line(glass, 'Rain channel', [dome(x, t) for x in stations], radius, mat)
    for x0, w, mat in [(.013, .132, m.dark), (.041, .018, m.edge), (-2.88, .033, m.seal)]:
        rows = [[dome(x0 + d - .436*t*t, t, .009) for t in samples(50)]
                for d in samples(5, 0, w)]
        grid(glass, 'Pressure hoop', rows, mat, thickness=.008)
    # A raised shoulder follows the rear quarter of the glazed volume.
    for t, r, mat in [(.801, .022, m.seal), (.796, .01, m.ti)]:
        line(glass, 'Quarter panel rail', [dome(x, t, .018) for x in samples(32, -.134, .964)], r, mat)


def cockpit(group, m):
    # Left and right seats are one mirrored set, visible with the canopy hidden.
    for y, h, w, mat in [(.428, .491, .315, m.seal), (.433, .563, .264, m.carbon),
                         (.442, .643, .173, m.dark)]:
        pts = [(-1.66, y-w, h), (-1.66, y+w, h), (-.64, y+w, h), (-.64, y-w, h)]
        block(group, 'Bucket seat • cushion', pts, (0, 0, .083), mat, bevel=.034)
    for y, h, w, mat in [(.389, .514, .243, m.carbon), (.39, .627, .192, m.dark),
                         (.392, .843, .146, m.seal)]:
        pts = [(-.8, y-w, h), (-.8, y+w, h), (-.68, y+w*.79, 1.027), (-.68, y-w*.79, 1.027)]
        block(group, 'Bucket seat • back', pts, (.104, 0, 0), mat, bevel=.042)
    tubes(group, 'Harness', [[(-.839, y, .68), (-.738, y, .986)] for y in (.287, .459)], .023, m.paint)
    block(group, 'Instrument binnacle', [(-2, .062, .474), (-2, .621, .474), (-2.06, .606, .694),
                                         (-2.06, .063, .694)], (-.234, 0, 0), m.dark, bevel=.033)
    block(group, 'Flight display', [(-1.989, .114, .509), (-1.989, .573, .509), (-2.03, .573, .655),
                                    (-2.03, .114, .655)], (.005, 0, 0), m.glass)
    line(group, 'Stick', [(-1.84, .648, .491), (-1.794, .626, .672)], .034, m.seal)
