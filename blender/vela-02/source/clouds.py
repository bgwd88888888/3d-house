"""A displaced cloud deck below the launch pad, lit by the low sun."""
import bpy
from mathutils import noise

from geometry import grid, samples


def cloud_layer(group):
    mat = bpy.data.materials.new('Inversion • high mist')
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    def node(kind, x, y):
        value = tree.nodes.new('ShaderNode'+kind)
        value.location = (x, y)
        return value
    link = tree.links.new
    tex = node('TexCoord', -1020, 160)
    cloud = node('TexNoise', -800, 69)
    link(tex.outputs['Object'], cloud.inputs[0])
    cloud.inputs['Scale'].default_value = .026
    cloud.inputs['Detail'].default_value = 7
    cloud.inputs['Roughness'].default_value = .646
    cloud.inputs['Distortion'].default_value = .46
    colors = node('ValToRGB', -490, 162)
    link(cloud.outputs[0], colors.inputs[0])
    ramp = colors.color_ramp
    ramp.elements[0].position = .219
    ramp.elements[0].color = (.128, .236, .375, 1)
    ramp.elements[1].position = .83
    ramp.elements[1].color = (1.37, 1.23, 1.139, 1)
    ramp.elements.new(.477).color = (.396, .517, .693, 1)
    bump = node('Bump', -467, -134)
    bump.inputs['Strength'].default_value = .45
    bump.inputs['Distance'].default_value = 3
    link(cloud.outputs[0], bump.inputs['Height'])
    diffuse = node('BsdfDiffuse', -132, 31)
    link(colors.outputs[0], diffuse.inputs[0])
    link(bump.outputs[0], diffuse.inputs['Normal'])
    emission = node('Emission', -135, 247)
    link(colors.outputs[0], emission.inputs[0])
    blend = node('MixShader', 167, 159)
    blend.inputs[0].default_value = .498
    link(diffuse.outputs[0], blend.inputs[1])
    link(emission.outputs[0], blend.inputs[2])
    out = node('OutputMaterial', 430, 179)
    link(blend.outputs[0], out.inputs[0])
    points = [u*(202+684*abs(u)**2.1) for u in samples(272, -1, 1)]
    rows = []
    for x in points:
        row = []
        for y in points:
            q = (x*.0097, y*.0097, .291)
            altitude = noise.fractal(q, .855, 2.148, 6)*23.6 + noise.noise((x*.027, y*.027, .072))*4
            row.append((x, y, -37+altitude))
        rows.append(row)
    obj = grid(group, 'Cloud sea', rows, mat, pair=False)
    obj.visible_shadow = False
