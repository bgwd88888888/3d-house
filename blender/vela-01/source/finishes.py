"""All finishes use a portable Principled base. Close-up grain is Cycles detail."""
import bpy


def material(name, color, metal=0, rough=.32, coat=0, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1)
    mat.metallic = metal
    mat.roughness = rough
    p = mat.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value = mat.diffuse_color
    p['Metallic'].default_value = metal
    p['Roughness'].default_value = rough
    p['Coat Weight'].default_value = coat
    p['Coat Roughness'].default_value = .1
    if glow:
        p['Emission Color'].default_value = mat.diffuse_color
        p['Emission Strength'].default_value = glow
    return mat


def grain(mat, scale, depth, checker=False):
    tree = mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexCoord')
    tex.location = (-1070, -300)
    noise = tree.nodes.new('ShaderNodeTexChecker' if checker else 'ShaderNodeTexNoise')
    noise.location = (-840, -300)
    noise.inputs['Scale'].default_value = scale
    tree.links.new(tex.outputs['Object'], noise.inputs['Vector'])
    bump = tree.nodes.new('ShaderNodeBump')
    bump.location = (-500, -280)
    bump.inputs['Strength'].default_value = .32
    bump.inputs['Distance'].default_value = depth
    tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    tree.links.new(bump.outputs['Normal'], tree.nodes['Principled BSDF'].inputs['Normal'])
    return mat


class Palette:
    def __init__(self):
        self.paint = material('01  /  Solar flare   •   copper pearl', (.86, .091, .009), .61, .261, .46)
        self.cf = grain(material('02  /  Carbon twill', (.023, .028, .034), .42, .29, .18), 425, .00019, True)
        self.black = material('03  /  Obsidian lacquer', (.006, .008, .011), .34, .18, .42)
        self.seal = material('04  /  Recessed seals', (.003, .004, .005), .07, .53)
        self.inset = material('05  /  Duct interior', (.006, .008, .010), .22, .42)
        self.glass = material('06  /  Smoked sapphire roof', (.008, .017, .027), .48, .115, .38)
        self.gun = material('07  /  Tungsten PVD', (.104, .124, .149), .85, .26, .13)
        self.silver = material('08  /  Diamond cut alloy', (.55, .595, .65), .90, .205, .18)
        self.bronze = material('09  /  Champagne titanium', (.63, .39, .16), .84, .23, .2)
        self.wheel = material('10  /  Forged graphite', (.045, .055, .07), .78, .255, .17)
        self.rubber = grain(material('11  /  Road compound', (.014, .016, .019), .03, .56), 510, .00055)
        self.rotor = grain(material('12  /  Carbon ceramic', (.155, .159, .166), .61, .38), 810, .00029)
        self.caliper = material('13  /  Lacquered caliper', (.955, .192, .009), .33, .29, .35)
        self.led = material('14  /  Arc white DRL', (.64, .89, 1), .05, .2, glow=6)
        self.red = material('15  /  Ruby OLED', (1, .009, .002), .21, .24, glow=4)
        self.lens = material('16  /  Garnet light guide', (.28, .002, .003), .47, .19, .45)
        self.amber = material('17  /  Amber reflector', (1, .22, .009), .24, .25, glow=.7)

