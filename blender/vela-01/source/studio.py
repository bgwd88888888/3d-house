"""A wide seamless stage with strip lights and four product cameras."""
from math import cos, sin, pi
from mathutils import Vector
import bpy

from geometry import link, mesh, rings, samples
from finishes import material

CAMERAS = {
    'hero': ((-6.95, -7.18, 2.27), (-.217, 0, .539), 65),
    'tail': ((6.72, -6.84, 2.26), (.207, 0, .557), 62),
    'profile': ((0, -10.4, 1.11), (-.04, 0, .54), 61),
    'plan': ((-3.48, -5.83, 9.9), (-.08, 0, .47), 55),
}


def aim(obj, position, target):
    obj.location = position
    obj.rotation_euler = (Vector(target) - Vector(position)).to_track_quat('-Z', 'Y').to_euler()


def light(group, name, pos, target, size, power, color):
    data = bpy.data.lights.new(name, 'AREA')
    data.shape = 'RECTANGLE'
    data.size, data.size_y = size
    data.energy = power * .62
    data.color = color
    lamp = link(bpy.data.objects.new(name, data), group)
    aim(lamp, pos, target)


def softbox(group, name, pos, target, size, strength, tint):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    def node(kind, x, y=0):
        n = tree.nodes.new('ShaderNode' + kind)
        n.location = (x, y)
        return n
    output = node('OutputMaterial', 750)
    emit = node('Emission', 500)
    emit.inputs['Color'].default_value = (*tint, 1)
    tree.links.new(emit.outputs[0], output.inputs[0])
    tex = node('TexCoord', -690)
    xyz = node('SeparateXYZ', -450)
    tree.links.new(tex.outputs['Generated'], xyz.inputs[0])
    curve = node('ValToRGB', -212)
    tree.links.new(xyz.outputs['Y'], curve.inputs['Fac'])
    ramp = curve.color_ramp
    ramp.interpolation = 'EASE'
    ramp.elements[0].color = (0, 0, 0, 1)
    ramp.elements[1].color = (0, 0, 0, 1)
    ramp.elements.new(.82).color = (strength, strength, strength, 1)
    tree.links.new(curve.outputs[0], emit.inputs['Strength'])
    obj = mesh(group, name, [(-1,-1,0), (1,-1,0), (1,1,0), (-1,1,0)], [(0,1,2,3)], mat)
    obj.scale = (size[0]/2, size[1]/2, 1)
    obj.visible_camera = obj.visible_diffuse = obj.visible_shadow = False
    obj.visible_transmission = False
    obj.display_type = 'WIRE'
    aim(obj, pos, target)


def set_up(group):
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Blue hour')
    scene.world.use_nodes = True
    world = scene.world.node_tree.nodes.get('Background').inputs
    world['Color'].default_value = (.13, .159, .2, 1)
    world['Strength'].default_value = .32
    floor = material('Stage  /  slate', (.051, .058, .072), .16, .415)
    mesh(group, 'Floor', [(-14, -14, 0), (14, -14, 0), (14, 14, 0),
                          (-14, 14, 0)], [(0, 1, 2, 3)], floor)
    profile = [(10, -.0005)] + [(11+3*sin(u), 3-3*cos(u)) for u in samples(48, 0, pi/2)]
    rings(group, 'Cyclorama', profile + [(14, 14)], lambda a, r, z: (r*cos(a), r*sin(a), z),
          floor, 160, pair=False, flip=True)
    light(group, '01  /  skylight', (.34, .65, 5.15), (0, 0, 0), (5.8, 2.55), 338, (1, .933, .855))
    light(group, '02  /  horizon', (1.5, 3.7, 3.1), (.75, 0, .6), (6.5, .84), 260, (.72, .836, 1))
    light(group, '03  /  kicker', (-4.2, .25, 2.0), (-1.2, 0, .56), (3.8, .57), 121, (.96, .97, 1))
    light(group, '04  /  shoulder', (.4, -4.5, 2.92), (0, 0, .63), (6.2, .69), 209, (.885, .932, 1))
    light(group, '05  /  tail', (4.4, -.4, 2.1), (1.7, 0, .55), (2.8, .7), 157, (1, .766, .60))
    light(group, '06  /  low bounce', (-3.9, -5.3, .85), (0, 0, .35), (4.5, 1.65), 179, (.67, .773, 1))
    light(group, '07  /  reveal', (1.8, -5.4, .78), (.4, 0, .36), (3.1, 1.1), 93, (.93, .944, 1))
    light(group, '08  /  sweep', (.2, 5.14, 3.2), (.1, 8.1, 0), (7, 1.75), 1200, (.66, .814, 1))
    softbox(group, 'Flank gradient', (.02, -3.95, 1.58), (0, 0, .45), (9, 1.6), .96, (.78, .865, 1))
    softbox(group, 'Roof gradient', (.17, .97, 4.37), (0, 0, .61), (7.8, 3.3), 2.3, (.85, .915, 1))
    softbox(group, 'Rim gradient', (-.04, 3, 2.74), (0, 0, .62), (8, 1.3), 4.2, (.76, .855, 1))
    softbox(group, 'Bonnet gradient', (-4.06, .15, 1.01), (-1, 0, .41), (2.8, 1.05), 1.14, (.72, .83, 1))
    cameras = {}
    for name, (pos, target, focal) in CAMERAS.items():
        data = bpy.data.cameras.new(name)
        data.lens = focal
        camera = link(bpy.data.objects.new(name, data), group)
        aim(camera, pos, target)
        cameras[name] = camera
    scene.camera = cameras['hero']
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.engine = 'CYCLES'
    scene.cycles.max_bounces = 6
    scene.cycles.sample_clamp_indirect = 5
    scene.cycles.use_denoising = True
    scene.cycles.adaptive_threshold = .03
    scene.cycles.adaptive_min_samples = 8
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 97
    scene.render.resolution_percentage = 100
    return cameras


def device():
    prefs = bpy.context.preferences.addons['cycles'].preferences
    if bpy.app.build_options.cycles:
        for backend in ['METAL', 'OPTIX', 'HIP', 'CUDA']:
            try:
                prefs.compute_device_type = backend
            except TypeError:
                continue
            prefs.refresh_devices()
            if any(d.type == backend for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == backend
                bpy.context.scene.cycles.device = 'GPU'
                return


def render(cameras, views, dest, width, samples):
    scene = bpy.context.scene
    device()
    scene.cycles.samples = samples
    scene.render.resolution_x = width
    scene.render.resolution_y = int(width * 9/16)
    dest.mkdir(parents=True, exist_ok=True)
    for view in views:
        scene.camera = cameras[view]
        scene.render.filepath = str(dest / (view + '.jpg'))
        bpy.ops.render.render(write_still=True)

