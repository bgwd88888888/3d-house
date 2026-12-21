"""Build with Blender 5.2 background mode. All runtime assets are packed."""
import argparse
import json
from pathlib import Path
import sys

import bpy

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
SHARED = ROOT.parent / 'vela-01' / 'source'
sys.path[:0] = [str(SOURCE), str(SHARED)]
sys.dont_write_bytecode = True

from alloys import Alloys
from alpine import lighting, ridges
from clouds import cloud_layer
from flight import fly
from fuselage import canopy, cockpit, hull
from geometry import collection
from kit import mount, pivot
from lift import ducts
from photography import cameras
from planes import lifting_surfaces
from undercarriage import gear
from vertiport import platform


def aircraft(film, m):
    craft = collection('VELA 02   /   PEREGRINE')
    root = pivot(craft, 'PEREGRINE   •   flight')
    for label, build in [('01   /   monocoque', hull), ('01   /   glazing', canopy),
                         ('01   /   cockpit', cockpit), ('02   /   airfoils', lifting_surfaces)]:
        group = collection(label, craft)
        build(group, m)
        mount(group, root)
    units = ducts(craft, root, m)
    legs, doors = gear(craft, root, m)
    fly(film, root, units, legs, doors, m)
    return craft, root


def bloom(scene):
    tree = bpy.data.node_groups.new('Lens • halation', 'CompositorNodeTree')
    scene.compositing_node_group = tree
    tree.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    source = tree.nodes.new('CompositorNodeRLayers')
    source.location = (-350, 90)
    glare = tree.nodes.new('CompositorNodeGlare')
    glare.inputs['Type'].default_value = 'Fog Glow'
    glare.inputs['Quality'].default_value = 'Medium'
    glare.inputs['Size'].default_value = .37
    glare.inputs['Threshold'].default_value = 1.79
    glare.inputs['Strength'].default_value = .274
    result = tree.nodes.new('NodeGroupOutput')
    result.location = (350, 90)
    tree.links.new(source.outputs['Image'], glare.inputs['Image'])
    tree.links.new(glare.outputs['Image'], result.inputs['Image'])


def settings(scene, film):
    scene.name = film['title']
    scene.frame_start, scene.frame_end = 1, film['frames']
    scene.render.fps = film['fps']
    scene.render.resolution_x, scene.render.resolution_y = film['stage']
    scene.render.resolution_percentage = 100
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = .35
    scene.eevee.motion_blur_steps = 3
    scene.eevee.taa_render_samples = 24
    scene.eevee.use_raytracing = False
    scene.render.use_sequencer = False
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.compression = 16
    scene.render.filepath = '//frames/v02-####'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -.37
    scene.sync_mode = 'FRAME_DROP'
    mix = ROOT / film['mix']
    if mix.exists():
        scene.sequence_editor_create().strips.new_sound('Peregrine • flight', str(mix), 1, 1)


def workspace(scene, root):
    scene.frame_set(1)
    bpy.context.view_layer.objects.active = root
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.clip_end = 3600
                space.region_3d.view_distance = 13
                space.region_3d.view_location = root.location
                space.region_3d.view_perspective = 'CAMERA'
                space.region_3d.view_camera_zoom = 8
                space.overlay.show_overlays = False
                space.shading.color_type = 'MATERIAL'
                space.shading.show_cavity = True
    for path in [SHARED/'geometry.py', SHARED/'finishes.py', ROOT/'film.json', *sorted(SOURCE.glob('*.py'))]:
        text = bpy.data.texts.new(path.name)
        text.write(path.read_text(encoding='utf-8'))


def save(craft, directory):
    directory.mkdir(exist_ok=True, parents=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(directory/'vela-02.blend'), compress=True)
    bpy.ops.export_scene.gltf(
        filepath=str(directory/'vela-02.glb'), collection=craft.name, export_format='GLB',
        export_apply=True, export_animations=True, export_animation_mode='SCENE',
        export_anim_scene_split_object=False, export_frame_range=True, export_force_sampling=True,
        export_anim_slide_to_zero=True, export_optimize_animation_size=True,
        export_optimize_animation_keep_anim_object=False, export_cameras=False, export_lights=False
    )


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('--save', action='store_true')
    cli.add_argument('--out', type=Path, default=ROOT)
    cli.add_argument('--proof', type=int, nargs='+')
    cli.add_argument('--width', type=int, default=960)
    cli.add_argument('--samples', type=int, default=9)
    args = cli.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    film = json.loads((ROOT/'film.json').read_text(encoding='utf-8'))
    settings(scene, film)
    bloom(scene)
    palette = Alloys()
    craft, root = aircraft(film, palette)
    platform(collection('PORT   /   02'), palette)
    environment = collection('ALPINE   /   terrain')
    ridges(environment)
    cloud_layer(environment)
    lighting(scene, collection('SKY   /   reflection rig'), root)
    cameras(scene, collection('UNIT   /   photography'), film)
    workspace(scene, root)
    if args.save:
        save(craft, args.out.resolve())
    if args.proof:
        scene.render.resolution_x, scene.render.resolution_y = args.width, round(args.width*9/16)
        scene.eevee.taa_render_samples = args.samples
        for frame in args.proof:
            scene.frame_set(frame)
            scene.render.filepath = str(args.out.resolve()/f'proof-{frame:04d}.png')
            bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
