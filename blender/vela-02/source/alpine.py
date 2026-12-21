"""Blue-hour sky, layered mountain ridges and studio reflections."""
from math import cos, radians, sin, tau

import bpy
from mathutils import Vector, noise

from geometry import grid, link, mix, ramp, samples

SUN = Vector((-.969, .225, .097)).normalized()


def sky(scene):
    world = bpy.data.worlds.new('Alpenglow')
    world.use_nodes = True
    scene.world = world
    tree = world.node_tree
    tree.nodes.clear()

    def node(kind, x, y):
        value = tree.nodes.new('ShaderNode'+kind)
        value.location = (x, y)
        return value

    connect = tree.links.new
    direction = node('TexCoord', -1140, 30).outputs['Generated']
    split = node('SeparateXYZ', -925, 200)
    connect(direction, split.inputs[0])
    scale = node('MapRange', -730, 220)
    connect(split.outputs['Z'], scale.inputs[0])
    scale.inputs['From Min'].default_value = -.18
    scale.inputs['From Max'].default_value = .52
    gradient = node('ValToRGB', -457, 240)
    connect(scale.outputs[0], gradient.inputs[0])
    stops = gradient.color_ramp.elements
    stops.remove(stops[1])
    for i, (t, color) in enumerate([(0, (.172, .247, .327)), (.196, (.762, .64, .59)),
                                    (.273, (1.487, .798, .542)), (.426, (.517, .613, .782)),
                                    (.665, (.195, .344, .565)), (1, (.057, .152, .318))]):
        (stops[0] if i == 0 else stops.new(t)).color = (*color, 1)
    distance = node('VectorMath', -921, -146)
    distance.operation = 'DISTANCE'
    connect(direction, distance.inputs[0])
    distance.inputs[1].default_value = SUN
    solar = node('ValToRGB', -615, -106)
    connect(distance.outputs['Value'], solar.inputs[0])
    stops = solar.color_ramp.elements
    stops.remove(stops[1])
    for i, (t, glow) in enumerate([(0, 29), (.013, 29), (.015, 4.37), (.035, 2.11), (.13, .732),
                                   (.39, .299), (.688, .087), (1, 0)]):
        (stops[0] if i == 0 else stops.new(t)).color = (glow, glow*.342, glow*.089, 1)
    color = node('MixRGB', -83, 240)
    color.blend_type = 'ADD'
    color.inputs[0].default_value = 1
    connect(gradient.outputs[0], color.inputs[1])
    connect(solar.outputs[0], color.inputs[2])
    studio = node('TexEnvironment', -435, -395)
    image = bpy.data.images.load(bpy.utils.resource_path('LOCAL')+'/datafiles/studiolights/world/studio.exr')
    image.pack()
    studio.image = image
    path = node('LightPath', -104, -129)
    blend = node('MixRGB', 174, 281)
    connect(path.outputs['Is Camera Ray'], blend.inputs[0])
    connect(studio.outputs[0], blend.inputs[1])
    streak = node('VectorMath', -909, 642)
    streak.operation = 'MULTIPLY'
    connect(direction, streak.inputs[0])
    streak.inputs[1].default_value = (3.9, 4.7, 30)
    wisps = node('TexNoise', -641, 642)
    connect(streak.outputs[0], wisps.inputs[0])
    wisps.inputs['Scale'].default_value = 1.58
    wisps.inputs['Detail'].default_value = 6.2
    wisps.inputs['Roughness'].default_value = .632
    veil = node('MapRange', -385, 642)
    veil.inputs['From Min'].default_value = .48
    veil.inputs['From Max'].default_value = .696
    veil.inputs['To Max'].default_value = .52
    connect(wisps.outputs[0], veil.inputs[0])
    cloud = node('MixRGB', -76, 642)
    connect(veil.outputs[0], cloud.inputs[0])
    cloud.inputs[2].default_value = (1.41, 1.18, 1.03, 1)
    connect(color.outputs[0], cloud.inputs[1])
    connect(cloud.outputs[0], blend.inputs[2])
    bg = node('Background', 399, 230)
    bg.inputs[1].default_value = .82
    connect(blend.outputs[0], bg.inputs[0])
    out = node('OutputWorld', 626, 221)
    connect(bg.outputs[0], out.inputs[0])


def ridges(group):
    mat = bpy.data.materials.new('Atmospheric scattering • rock')
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    attr = tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Alpine'
    attr.location = (-400, 0)
    emit = tree.nodes.new('ShaderNodeEmission')
    emit.location = (-100, 0)
    out = tree.nodes.new('ShaderNodeOutputMaterial')
    out.location = (150, 0)
    tree.links.new(attr.outputs[0], emit.inputs[0])
    tree.links.new(emit.outputs[0], out.inputs[0])
    # Actual 3D ridges give the chase camera strong parallax. The valley opens along -X.
    for layer, radius in enumerate((212, 406, 805, 1580)):
        rows, colors = [], []
        for angle in samples(1460, 0, tau)[:-1]:
            x, y = cos(angle), sin(angle)
            horizon = max(0, x*SUN.x+y*SUN.y)
            height = -.012 + layer*.02 - .131*horizon**14
            ridge = noise.fractal((3.7*x, 3.7*y, layer+5.6), .78, 2.4, 6)
            peak = height + .091*ridge - .113/(1+layer)
            if layer < 2:
                peak -= .061
            strip = []
            for u in samples(44):
                rough = noise.fractal((x*17, y*17, 14+2*layer+u*8.3), .83, 2.26, 6)
                crag = noise.ridged_multi_fractal((x*14, y*14, u*7+13.23), .87, 2.021, 5, 1, 2)
                rock = noise.fractal((x*131, y*131, layer+u*26), .67, 2.25, 5)
                dist = radius*(.533+.593*u+.053*rough)
                h = peak - (.93-u)**2*.65 + .018*rough + .005*rock + .021*(crag-.93)
                strip.append((x*dist, y*dist, radius*h))
                f = (.063+.084*layer) * (1+.295*rough+.114*rock)
                ice = ramp(h+.038*rough+.061*rock+.012*crag, .026, .105)
                haze = (1-ramp(h, -.093, .113))*(layer*.069+.174)
                gold = horizon**9*(.033+.021*layer)
                hue = (f*.526 + haze + ice*.24 + gold*1.67,
                       f*.831 + haze + ice*.23 + gold,
                       f*1.272 + haze + ice*.264 + gold*.068)
                fog = 1-ramp(h*radius, -68, 21)
                colors.extend([mix(c, mist, fog) for c, mist in zip(hue, (.46, .531, .638))]+[1])
            rows.append(strip)
        obj = grid(group, 'Ridge • %d m' % radius, rows, mat, pair=False, loop=True, flip=True)
        # Increase sunlight on ridges facing the sunset and shade neighbouring gullies.
        obj.data.update()
        for v in obj.data.vertices:
            warm = max(v.normal.dot(SUN), 0)*(.247-.037*layer)*ramp(v.co.z, -68, 15)
            for i, k in enumerate((1.0, .797, .566)):
                colors[4*v.index+i] += warm*k
        attr = obj.data.color_attributes.new(name='Alpine', type='FLOAT_COLOR', domain='POINT')
        attr.data.foreach_set('color', colors)
        obj.scale.z = .352
        obj.location.z = -14.5 if layer >= 2 else -41.5
        obj.visible_shadow = False


def lighting(scene, group, root):
    sky(scene)
    for name, position, watts, w, h, color in [
        ('01 • softbox', (-2.7, -5.7, 8.5), 616, 6.5, 2.1, (.689, .839, 1)),
        ('02 • rim', (1.2, 6.6, 6.3), 1191, 8, 1.16, (1, .771, .54)),
        ('03 • ribbon', (5.4, -4, 4.8), 589, 5.7, 1.04, (.45, .689, 1)),
        ('04 • bounce', (-3.3, -5.4, -3.7), 312, 6.5, 4.6, (.455, .65, 1)),
        ('05 • solar', SUN*23, 3.32, 0, 0, (1, .686, .424))
    ]:
        lamp = bpy.data.lights.new(name, 'AREA' if w else 'SUN')
        lamp.energy = watts
        lamp.color = color
        if w:
            lamp.shape = 'RECTANGLE'
            lamp.size, lamp.size_y = w, h
            lamp.use_shadow = name.startswith('01')
        else:
            lamp.angle = radians(5.7)
        rig = link(bpy.data.objects.new(name, lamp), group)
        rig.location = position
        rig.rotation_euler = Vector(position).to_track_quat('Z', 'Y').to_euler()
        if w:
            follow = rig.constraints.new('COPY_LOCATION')
            follow.target = root
            follow.use_offset = True
