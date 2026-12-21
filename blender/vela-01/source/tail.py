"""Rear lamp mask, script, twin-channel diffuser and flying aerofoil."""
from math import pi, sin, cos
from geometry import block, grid, line, mix, ramp, samples, spline, tubes
from body import BACK, CROSS, deck, side, wrap_end
from canopy import glass
from aero import lattice


def rear(y, z, offset=0):
    return (wrap_end(BACK, y/.971) + offset, y, z)


def lamp_z(y):
    return .686 - .029*ramp(y, .0, .61) + .027*ramp(y, .634, .894) - .121*ramp(y, .829, .977)


def valance(group, p):
    top, panel = [], []
    for t in CROSS:
        x, y, z = deck(BACK, t)
        h = min(z - .015, lamp_z(y)+.032)
        xx, yy, _ = rear(y*.994, h)
        top.append([(x,y,z), (x+.004,y,z-.009), (xx+.004,yy,h+.011),
                    (xx,yy,h), (xx-.043,yy*.996,h-.013)])
        panel.append([rear(y*.987, h+.022, -.013), rear(y*.983, h-.03, -.017),
                      rear(y*.956, .517 - .084*t**5, -.034),
                      rear(y*.951, .482 - .122*t**5, -.051)])
    grid(group, 'Kamm lip  /  painted edge', top, p.paint, flip=True, thickness=.005)
    grid(group, 'Light mask', panel, p.black, flip=True, thickness=.006)
    grid(group, 'Lower surround', [[rear(y, .499-.089*y**5, -.044), rear(y, .476-.092*y**5, .001),
                                   rear(y, .452-.103*y**5, -.011), rear(y, .445-.101*y**5, -.155)]
                                  for y in samples(74, 0, .913)], p.paint, flip=True, thickness=.006)
    rows = []
    for t in samples(36):
        z = .608 - t*.453
        x, y, z = side(BACK, z)
        w = .037 + .099*ramp(t, .15, 1)
        rows.append([(x-.008, y, z), (x+.012, y-.004, z),
                     (x+.038+.086*t, y-w*.84, z), (x+.037+.088*t, y-w, z),
                     (x-.091, y-w-.025, z)])
    grid(group, 'Rear wheel  /  air curtain', rows, p.paint, flip=True, thickness=.007)
    for index in range(3):
        slots = []
        for t in samples(18):
            x = 1.898+.227*t+.011*index
            z = .438-.062*index+.072*t
            h = .003+.019*sin(pi*t)**.6
            slots.append([side(x,z+h,.002), side(x,z,.007), side(x,z-h,.003)])
        grid(group, 'Quarter  /  pressure outlet', slots, p.inset, thickness=.003)
        line(group, 'Quarter  /  outlet vane', [row[0] for row in slots], .0037, p.gun)
    marker = [side(1.943+.308*t, .533+.059*t, .004) for t in samples(24)]
    line(group, 'Quarter  /  reflector', marker, .007, p.lens)
    grid(group, 'Heat sink  /  recess',
         [[rear(y, z, -.183) for y in samples(48, 0, .921)] for z in [.132, .493]], p.inset, flip=True)
    lattice(group, 'Heat sink  /  mesh', lambda y, z: rear(y, z, -.156),
            (0, .887, .19, .49), .023, p.gun, flip=True)


def signature(group, p):
    def bar(y, h=0, offset=0):
        return rear(y, lamp_z(y)+h, offset)
    main = samples(84, 0, .919)
    line(group, 'Horizon  /  light guide', [bar(y, 0, -.009) for y in main], .017, p.lens, sides=12)
    line(group, 'Horizon  /  OLED', [bar(y, 0, .004) for y in main], .0076, p.red, sides=10)
    lower = []
    for y in samples(55, .391, .919):
        lower.append(bar(y, -.004-.076*ramp(y, .391, .806)+.078*ramp(y, .837, .919), .002))
    line(group, 'Horizon  /  return', lower, .006, p.red, sides=10)
    pixels = []
    for y in samples(17, .535, .832):
        pixels.append([bar(y-.018, -.022, -.003), bar(y, -.036-.033*ramp(y, .544, .816), -.003)])
    tubes(group, 'Horizon  /  prisms', pixels, .0043, p.lens)
    # Geometric wordmark, laid out in the rear elevation.
    strokes = [[(-.163, 1), (-.139, 0), (-.115, 1)],
               [(-.028, 1), (-.072, 1), (-.072, 0), (-.028, 0)],
               [(-.072, .5), (-.035, .5)], [(.023, 1), (.023, 0), (.066, 0)],
               [(.108, 0), (.133, 1), (.158, 0)], [(.117, .315), (.148, .315)]]
    tubes(group, 'V E L A  /  brightwork', [[rear(y, .551+h*.042, -.019) for y, h in row]
          for row in strokes], .0036, p.silver, pair=False, sides=10)


def diffuser(group, p):
    rows = []
    for y in samples(64, 0, .824):
        z = .277 - .088*ramp(y, .06, .424) + .112*ramp(y, .448, .784) - .139*ramp(y, .796, .919)
        x = 2.377 - .173*y*y
        rows.append([(1.886, y*.925, .107), (x-.115, y, z-.046), (x, y, z-.015),
                     (x-.001, y, z+.012), (x-.129, y, z+.026), (1.899, y*.928, .164)])
    grid(group, 'Diffuser  /  twin venturi', rows, p.cf, wrap=True, caps=True, bevel=.004)
    line(group, 'Diffuser  /  upper edge', [row[3] for row in rows], .003, p.gun)
    for y, height in [(.145, .281), (.311, .23), (.475, .22), (.666, .292), (.785, .296)]:
        x = 2.395 - .17*y*y
        points = [(1.906, y*.94, .103), (2.094, y*.963, .081),
                  (x-.054, y, .093), (x, y, height-.043), (x-.262, y*.977, height-.07)]
        block(group, 'Diffuser  /  vertical fence', points, (0, .016, 0), p.cf, bevel=.004)
    wing = []
    for x in samples(35, 1.87, 2.274):
        t = (x-1.87) / .404
        w = 1.044 - .096*t - .093*t**5
        h = .158+.132*t*t
        wing.append([(x, w-.179, .114), (x, w, .109), (x, w+.012, .135),
                     (x, w+.006, h), (x, w-.033, h-.012), (x, w-.123, h-.027)])
    grid(group, 'Rear spats', wing, p.cf, wrap=True, caps=True, bevel=.005)
    block(group, 'Rain light  /  surround', [(2.316, 0, .279), (2.316, .149, .279),
          (2.316, .128, .354), (2.316, 0, .354)], (-.181, 0, 0), p.cf, bevel=.009)
    lamps = [[(2.318, y, z), (2.318, y+.013, z)] for y in samples(5, .004, .107) for z in [.306, .326]]
    tubes(group, 'Rain light  /  pixels', lamps, .005, p.red, sides=6)


def spoiler(group, p):
    rows = []
    for u in samples(60):
        y = .941*u
        x = 2.331 - .112*u**2
        z = .885 + .014*u**2 - .026*u**6
        chord = .229 - .051*u**2
        rows.append([(x-f*chord, y, z+dz) for f, dz in
                     [(1, -.037), (.964, -.029), (.767, -.022), (.51, -.016),
                      (.14, -.007), (0, 0), (.013, -.012), (.48, -.037),
                      (.814, -.047), (.977, -.044)]])
    grid(group, 'Active aero  /  span', rows, p.cf, wrap=True, caps=True, bevel=.0025)
    line(group, 'Active aero  /  trailing lip', [row[5] for row in rows], .0032, p.paint)
    for y in [.516, .847]:
        x = 2.23 - .112*(y/.941)**2
        block(group, 'Active aero  /  pylon',
              [(x-.094, y-.026, .735), (x-.054, y, .854), (x+.058, y, .866),
               (x+.019, y-.027, .738)], (0, .024, 0), p.gun if y < .8 else p.paint, bevel=.007)


def rear_deck(group, p):
    for i in range(7):
        x = .881 + i*.127
        rows = []
        for t in samples(32, 0, .637):
            base = x + .073*(t/.637)**2
            rows.append([glass(base+dx, t, h) for dx, h in
                        [(0, .004), (.03, .011), (.094, .028), (.096, .022), (.03, .002)]])
        grid(group, 'Rear glass  /  heat extraction louvre', rows, p.cf, wrap=True, caps=True, bevel=.0018)
    for u in [0, .067]:
        grid(group, 'Haunch  /  extraction gill', [[deck(x, .576+u+.029*t+.057*(x-1.37),
             .003+.006*sin(pi*t)) for t in samples(8)] for x in samples(27, 1.35, 1.88)], p.black, thickness=.004)
    line(group, 'Rear deck joint', [deck(2.007-.125*t*t, t, .0018) for t in samples(52, 0, .768)],
         .0026, p.seal)


def rear_body(group, p):
    valance(group, p)
    signature(group, p)
    diffuser(group, p)
    spoiler(group, p)
    rear_deck(group, p)

