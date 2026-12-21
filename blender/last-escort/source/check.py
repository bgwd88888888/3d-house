"""Read-only check of both scenes in a newly opened Blender session."""
import bpy,os
a=bpy.data.scenes['01 | Flight']
b=bpy.data.scenes['02 | Picture lock']
assert len(a.timeline_markers)==len(b.timeline_markers)==29
assert a.render.fps==b.render.fps==24 and a.frame_end==b.frame_end==1440
assert len(a.sequence_editor.strips)==1 and a.sequence_editor.strips[0].sound.packed_file
for marker in a.timeline_markers:
    a.frame_set(marker.frame)
    assert a.camera==marker.camera,marker.name
clips=sorted([o for o in b.sequence_editor.strips if o.type=='MOVIE'],key=lambda o:o.left_handle)
cursor=1
assert len(clips)==29
for clip in clips:
    assert clip.channel==1 and clip.left_handle==cursor
    assert clip.filepath.startswith('//') and os.path.isfile(bpy.path.abspath(clip.filepath))
    cursor=clip.right_handle
assert cursor==1441
tracks=[o for o in b.sequence_editor.strips if o.type=='SOUND']
assert len(tracks)==4 and [s.name for s in tracks if not s.mute]==['mix']
assert all(o.sound.packed_file for o in tracks)
assert all(bpy.data.images[n].packed_file for n in ['Foundry HDR','Stone'])
print('Verified 29 cameras, 29 contiguous MP4 clips, 4 audio tracks, packed WAVs and textures')
