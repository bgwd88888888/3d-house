"""Add an edit of the scored, graded frames without flattening the flight scene."""
import bpy,sys,json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
movie,destination=[Path(name).resolve() for name in sys.argv[-2:]]
if destination.exists(): raise FileExistsError(destination)
plan=json.loads((ROOT/'film.json').read_text())
base=bpy.data.scenes['01 | Flight']
cut=bpy.data.scenes.new('02 | Picture lock')
cut.frame_start=1
cut.frame_end=plan['frames']
cut.render.resolution_x,cut.render.resolution_y=plan['stage']
cut.render.resolution_percentage=100
cut.render.fps=plan['fps']
cut.view_settings.view_transform='Standard'
editor=cut.sequence_editor_create()
for i,(k,label) in enumerate(plan['shots']):
    name=f'{i+1:02}  /  {label}'
    cut.timeline_markers.new(name,frame=k+1)
    limit=plan['shots'][i+1][0] if i+1<len(plan['shots']) else plan['frames']
    clip=editor.strips.new_movie(name,str(movie),1,1)
    clip.left_handle_offset=k
    clip.right_handle_offset=plan['frames']-limit
    clip.channel=1
    assert clip.left_handle==k+1 and clip.right_handle==limit+1,(name,clip.left_handle,clip.right_handle)
    clip.select=False
for index,stem in enumerate(('mix','radio','effects','score')):
    clip=editor.strips.new_sound(stem,str(ROOT/f'sound/{stem}.wav'),index+2,1)
    clip.mute=index!=0
    clip.select=False
    if not clip.sound.packed_file:clip.sound.pack()
for txt in list(bpy.data.texts):
    if (ROOT/'source'/txt.name).exists():bpy.data.texts.remove(txt)
for path in sorted((ROOT/'source').iterdir()):
    if path.suffix in ('.py','.sh','.metal','.mm'):
        bpy.data.texts.load(str(path),internal=True)
readme=bpy.data.texts.new('READ ME')
readme.write('''LAST ESCORT    /    最后的护航
01 | Flight     Three-dimensional scene. Camera markers follow the 29 shots. Sound is packed.
02 | Picture lock     Open Video Sequencer. V1 references the finished MP4, cut shot by shot.
A2 is the final mix. To remix, mute A2 and unmute the three stems on A3 to A5.
Keep the MP4 beside this project. Atmosphere, pyrotechnics, markings, composite and titles
are rendered by the included Metal finishing pass. See README.md for a fresh bake.
''')
base.frame_set(1)
cut.frame_set(1)
bpy.context.window.scene=base
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
for strip in editor.strips:
    if strip.type=='MOVIE':strip.filepath=bpy.path.relpath(str(movie))
bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
