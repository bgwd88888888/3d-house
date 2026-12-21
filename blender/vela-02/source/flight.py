"""The motion rig uses native animation curves only. Film frame n is Blender n+1."""
from math import sin, pi, radians

from geometry import ramp
from undercarriage import CLEARANCE


def key(obj, path, time, index=-1):
    obj.keyframe_insert(data_path=path, frame=time+1, index=index)


def linear(obj):
    action = obj.animation_data.action
    for layer in action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for p in curve.keyframe_points:
                        p.interpolation = 'LINEAR'


def position(frame, film):
    e, fps = film['events'], film['fps']
    climb = ramp(frame, e['liftoff'], e['track']-10)
    transit = max(0, frame-e['vector'])/fps
    elapsed = max(0, frame-e['break'])/fps
    accel = (e['lock']-e['vector'])/fps
    fast = max(0, transit-accel)
    x = -5.25*(transit**2-fast**2)-6.1*fast**2
    y = 2.36*elapsed**2
    z = CLEARANCE + 5.67*climb + 1.21*transit**2
    return x, y, z


def attitude(frame, film):
    e = film['events']
    airborne = ramp(frame, e['liftoff'], e['retract'])
    release = ramp(frame, e['vector'], e['lock'])
    bank = ramp(frame, e['chase']+4, e['break']+13)
    level = ramp(frame, e['break']+13, film['frames']-1)
    pitch = airborne*(1.86*sin((frame-e['liftoff'])*.072) + 6.4*release + 2.6*bank)
    roll = airborne*(1.45*sin(frame*.091)+5.35*release-22.4*bank+12.4*level)
    yaw = -8.8*ramp(frame, e['break']-8, film['frames']-1)
    return tuple(map(radians, (roll, pitch, yaw)))


def engines(units, film):
    e = film['events']
    for tilt, wheel, direction, station in units:
        offset = 3 if station == 'R' else 0
        angle = 0
        for i in range(film['frames']+1):
            f = i-offset
            rpm = 5.7*ramp(f, e['induction'], e['spin']) + 470*ramp(f, e['spin'], e['liftoff']+6)
            rpm += 37*ramp(f, e['lock']-11, e['break']+2)
            angle += direction*rpm*(2*pi/60)/film['fps']
            wheel.rotation_euler.z = angle
            key(wheel, 'rotation_euler', i, 2)
        linear(wheel)
        for i in range(e['vector']+offset, e['lock']+offset+1, 3):
            tilt.rotation_euler.y = radians(-79*ramp(i-offset, e['vector'], e['lock']))
            key(tilt, 'rotation_euler', i, 1)


def retraction(legs, doors, events):
    for hinge, sign in legs:
        start = events['retract'] + (3 if sign > 0 else 0)
        for frame, degree in [(start, 0), (start+3, 4), (start+18, 86), (start+21, 90)]:
            hinge.rotation_euler.y = radians(degree*sign)
            key(hinge, 'rotation_euler', frame, 1)
    for panel, sign in doors:
        for frame, degree in [(events['uplock']-4, 81), (events['uplock']+4, 0)]:
            panel.rotation_euler.x = radians(degree*sign)
            key(panel, 'rotation_euler', frame, 0)


def ignition(m, events):
    for mat, offset in [(m.cool, 0), (m.red, 4), (m.warm, 11)]:
        socket = mat.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']
        peak = socket.default_value
        first = events['power'] + offset
        for frame, weight in [(first, .025), (first+5, 1.46), (first+12, 1)]:
            socket.default_value = peak*weight
            key(socket, 'default_value', frame)


def fly(film, root, units, legs, doors, m):
    for frame in range(film['frames']+1):
        root.location = position(frame, film)
        root.rotation_euler = attitude(frame, film)
        key(root, 'location', frame)
        key(root, 'rotation_euler', frame)
    linear(root)
    engines(units, film)
    retraction(legs, doors, film['events'])
    ignition(m, film['events'])
