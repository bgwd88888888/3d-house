"""Five camera moves using position offsets in world axes."""
from mathutils import Vector
import bpy

from geometry import link, ramp
from flight import key, linear, position


def move(name, u, frame, film):
    if name == '01   /   Apron':
        return (-11.36-2.39*u, -13+2.74*u, 10.43-1.78*u), (0, 0, .115), 47
    if name == '02   /   Induction':
        return (-3.54+.896*u, -5.16-.354*u, 1.842+.627*u), (-1.596, -2.55, .105), 54
    if name == '03   /   Vertical':
        rise = ramp(frame, film['events']['liftoff'], film['events']['track']-11)
        return (-10.54+4.52*u, -15.33-1.31*u, 1.771-5.4*rise), (-.17, 0, .47-.562*rise), 48
    if name == '04   /   Vector':
        return (-11.46-5.68*u, -12.64+6.28*u, 8.8-5.675*u), (0, 0, .154), 46
    elapsed = max(0, frame-film['events']['break'])/film['fps']
    # The chase vehicle stops accelerating, letting the aircraft pull away.
    delta = (16.257+18.41*elapsed**2, -6.42+4.8*u-2.16*elapsed**2,
             1.78-2.623*u-2.25*elapsed**2)
    return delta, (0, 0, .32+.54*elapsed**2), 45


def cameras(scene, group, film):
    e = film['events']
    cuts = [('01   /   Apron', 0), ('02   /   Induction', e['detail']), ('03   /   Vertical', e['liftoff']),
            ('04   /   Vector', e['track']), ('05   /   Departure', e['chase'])]
    for i, (name, start) in enumerate(cuts):
        stop = cuts[i+1][1] if i+1 < len(cuts) else film['frames']
        camera = link(bpy.data.objects.new(name, bpy.data.cameras.new(name)), group)
        camera.data.clip_end = 3600
        camera.data.clip_start = .1
        camera.data.passepartout_alpha = 1
        for frame in range(start-1, stop+1):
            offset, focus, lens = move(name, (frame-start)/(stop-start), frame, film)
            camera.location = Vector(position(frame, film)) + Vector(offset)
            aim = Vector(focus)-Vector(offset)
            camera.rotation_euler = aim.to_track_quat('-Z', 'Y').to_euler()
            camera.data.lens = lens
            camera.data.dof.focus_distance = aim.length
            key(camera, 'location', frame)
            key(camera, 'rotation_euler', frame)
            key(camera.data.dof, 'focus_distance', frame)
        camera.data.dof.use_dof = True
        camera.data.dof.aperture_fstop = 4.6 if i == 1 else 7.1
        linear(camera)
        marker = scene.timeline_markers.new(name, frame=start+1)
        marker.camera = camera
        if i == 0:
            scene.camera = camera
    for name in ('power', 'spin', 'retract', 'uplock', 'vector', 'lock', 'break'):
        scene.timeline_markers.new(name.upper(), frame=e[name]+1)
