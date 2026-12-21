"""blender -b --factory-startup -P source/build.py -- --save --views hero tail profile plan"""
from pathlib import Path
import argparse
import sys

import bpy

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
sys.path.insert(0, str(SOURCE))
sys.dont_write_bytecode = True

from geometry import collection, handle
from finishes import Palette
from body import skin
from canopy import cabin
from wheels import running_gear
from nose import front
from flanks import sides
from tail import rear_body
import studio


def model():
    p = Palette()
    car = collection('VELA   /   01')
    skin(collection('01  •  Coachwork', car), p)
    cabin(collection('02  •  Canopy', car), p)
    running_gear(collection('03  •  Running gear', car), p)
    front(collection('04  •  Front aero', car), p)
    sides(collection('05  •  Flanks', car), p)
    rear_body(collection('06  •  Rear aero', car), p)
    handle(car, 'VELA 01   /   move car', [obj for obj in car.all_objects if not obj.parent])
    return car


def frame_model(scene):
    for area in bpy.context.screen.areas:
        if area.type != 'VIEW_3D':
            continue
        view = area.spaces.active
        view.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
        view.region_3d.view_location = (-.19, 0, .54)
        view.region_3d.view_distance = 6.32
        view.lens = 65
        view.overlay.show_overlays = False
        view.shading.type = 'SOLID'
        view.shading.color_type = 'MATERIAL'
        view.shading.light = 'STUDIO'
        view.shading.studio_light = 'paint.sl'
        view.shading.show_cavity = True
        view.shading.show_object_outline = False
        view.shading.show_shadows = True
        view.shading.background_type = 'VIEWPORT'
        view.shading.background_color = (.028, .031, .041)


def publish(car, stage, width, samples):
    scene = bpy.context.scene
    scene.name = 'VELA 01   /   Studio'
    scene.unit_settings.system = 'METRIC'
    for obj in stage.objects:
        obj.hide_select = obj.type == 'MESH'
        if obj.type == 'MESH' and obj.name != 'Floor':
            obj.hide_set(True)
    frame_model(scene)
    scene.cycles.samples = samples
    scene.render.resolution_x = width
    scene.render.resolution_y = int(width * 9/16)
    scene.render.filepath = '//renders/hero.jpg'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'vela-01.blend'), compress=True)
    bpy.ops.export_scene.gltf(filepath=str(ROOT / 'vela-01.glb'), collection=car.name,
                              export_format='GLB', export_apply=True, export_animations=False)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--save', action='store_true')
    parser.add_argument('--views', nargs='+', choices=studio.CAMERAS.keys(), default=[])
    parser.add_argument('--width', type=int, default=3840)
    parser.add_argument('--samples', type=int, default=48)
    parser.add_argument('--out', type=Path, default=ROOT / 'renders')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    car = model()
    stage = collection('Studio   /   light stage')
    cameras = studio.set_up(stage)
    if args.save:
        publish(car, stage, args.width, args.samples)
    if args.views:
        studio.render(cameras, args.views, args.out, args.width, args.samples)


if __name__ == '__main__':
    main()

