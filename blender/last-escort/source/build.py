"""Build the native production scene. All shot changes are camera markers."""
import sys,json
from pathlib import Path
import bpy
from math import tan,radians,sin
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'source'))
sys.dont_write_bytecode=True
from aircraft import jet,raven,item,Hull,flaps
from cabin import build_pilot,dashboard
from valley import mountains,city,convoy,forest
from flight import pose,turn,ease

plan=json.loads((ROOT/'film.json').read_text())

def set_pose(ob,pos,rot,k):
    ob.location=pos
    ob.rotation_mode='QUATERNION'
    if ob.rotation_quaternion.dot(rot)<0: rot=-rot
    ob.rotation_quaternion=rot
    ob.keyframe_insert('location',frame=k)
    ob.keyframe_insert('rotation_quaternion',frame=k)

def visible(ob,show,k):
    ob.hide_render=not show
    ob.hide_viewport=not show
    ob.keyframe_insert('hide_render',frame=k)
    ob.keyframe_insert('hide_viewport',frame=k)

def lighting(scene):
    world=bpy.data.worlds.new('Foundry | dusk')
    scene.world=world
    world.use_nodes=True
    sky=world.node_tree.nodes.new('ShaderNodeTexEnvironment')
    sky.image=bpy.data.images.load(str(ROOT/'assets/sunset.hdr'))
    sky.image.name='Foundry HDR'
    bg=world.node_tree.nodes.get('Background')
    bg.inputs['Strength'].default_value=.92
    world.node_tree.links.new(sky.outputs['Color'],bg.inputs[0])
    sun=bpy.data.lights.new('Break in cloud','SUN')
    sun.energy=3.5
    sun.color=(1,.71,.39)
    sun.angle=.084
    item('Sun',sun).rotation_euler=Vector((-.38,-.88,-.29)).to_track_quat('-Z','Y').to_euler()
    ridge=bpy.data.materials['LE 625f51:8']
    nt=ridge.node_tree
    tex=nt.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(ROOT/'assets/cliffs.jpg'))
    tex.image.name='Stone'
    tex.projection='BOX'
    tex.projection_blend=.36
    uv=nt.nodes.new('ShaderNodeTexCoord')
    scale=nt.nodes.new('ShaderNodeVectorMath')
    scale.operation='SCALE'
    scale.inputs['Scale'].default_value=1/478
    nt.links.new(uv.outputs['Object'],scale.inputs[0])
    nt.links.new(scale.outputs[0],tex.inputs[0])
    nt.links.new(tex.outputs[0],nt.nodes.get('Principled BSDF').inputs[0])

def bail_out(parent):
    h=Hull()
    h.box((0,0,0),(.57,.67,1.19),'242924')
    h.ball((0,.06,.68),(.194,.211,.192),'dddbbe')
    for s in (-1,1):
        h.pipe((s*.184,.06,-.45),(s*.175,.69,-.64),.127,'30352e')
        h.pipe((s*.175,.69,-.64),(s*.175,.76,-1.17),.11,'24241f')
    return h.create('Bailout seat',parent)

def run():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.frame_start=1
    scene.frame_end=plan['frames']
    scene.render.fps=plan['fps']
    scene.render.resolution_x,scene.render.resolution_y=plan['stage']
    scene.render.resolution_percentage=100
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.render.image_settings.file_format='PNG'
    mountains()
    city()
    forest()
    trucks=convoy()
    roots=[item(i) for i in ('Falcon','Bandit','Raven')]
    body=jet(roots[0],False)
    jet(roots[1],True)
    props=raven(roots[2])
    seat=bail_out(roots[1])
    surfaces=[flaps(roots[0],False), flaps(roots[1],True)]
    cab=item('Flight deck',parent=roots[0],at=(0,4.67,1.27))
    arm=build_pilot(cab)
    dashboard(cab)
    lighting(scene)
    cams=[]
    for i,(frame,label) in enumerate(plan['shots']):
        name=f'{i+1:02}  /  {label}'
        camera=bpy.data.cameras.new(name)
        camera.clip_start=.025
        camera.clip_end=39000
        camera.sensor_fit='HORIZONTAL'
        cam=item(name,camera)
        scene.timeline_markers.new(name,frame=frame+1).camera=cam
        cams.append(cam)
    for f in range(plan['frames']):
        k=f+1
        idx,eye,cam,lens,poses,inside=pose(f,plan)
        if f==plan['shots'][idx][0]:
            visible(body,not inside,k)
            for o in cab.children: visible(o,inside and (idx!=16 or o.name.startswith("Falcon | canopy")),k)
            for parent,(pos,_) in zip(roots,poses):
                for o in parent.children:
                    if o not in (body,seat,cab): visible(o,pos.z>-3000 and not (parent==roots[1] and idx==24),k)
        if f in (0,plan['events']['eject'],1151): visible(seat,f==plan['events']['eject'],k)
        if 1129<=f<=1151:
            r=(f-1129)/24
            seat.location=(0,4.77-r*1.8,1.8+23*r-4.9*r*r)
            seat.keyframe_insert('location',frame=k)
        for o,(p,q) in zip(roots,poses): set_pose(o,p,q,k)
        for j,pair in enumerate(surfaces):
            bank=poses[j][1].to_euler('YXZ').y
            for i,part in enumerate(pair):
                part.rotation_euler.x=(i*2-1)*.174*sin(bank)+.036
                part.keyframe_insert('rotation_euler',index=0,frame=k)
        for i,o in enumerate(props):
            o.rotation_euler.y=1.172*f+i
            o.keyframe_insert('rotation_euler',index=1,frame=k)
        arm.rotation_euler.x=radians(-76+76*ease((f-1350)/15))
        arm.keyframe_insert('rotation_euler',index=0,frame=k)
        set_pose(cams[idx],eye,cam,k)
        cams[idx].data.lens=18/tan(radians(lens)/2)
        cams[idx].data.keyframe_insert('lens',frame=k)
    for frame,y in ((1,-1850),(1440,-533)):
        trucks.location=(-227,y,4.3)
        trucks.keyframe_insert('location',frame=frame)
    scene.name='01 | Flight'
    scene.camera=cams[0]
    if (ROOT/'sound/mix.wav').exists():
        mix=scene.sequence_editor_create().strips.new_sound('Timed soundtrack',str(ROOT/'sound/mix.wav'),1,1)
        mix.sound.pack()
        scene.render.use_sequencer=False
    scene.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.clip_end=39000
            area.spaces.active.shading.color_type='MATERIAL'
    scene['finishing']='Use source/export.py and Metal for atmosphere, damage, pyro, motion blur, grade and captions.'
    for file in [ROOT/'film.json',*sorted((ROOT/'source').glob('*.py'))]:
        bpy.data.texts.load(str(file),internal=True)
    bpy.ops.file.pack_all()
    target=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else ROOT/'last-escort.blend'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)

if __name__=='__main__': run()
