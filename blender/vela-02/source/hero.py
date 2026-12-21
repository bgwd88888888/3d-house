"""Render a 4K frame with separate still quality settings, leaving the project untouched."""
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
scene = bpy.context.scene
scene.frame_set(35)
scene.render.engine = 'CYCLES'
scene.render.threads_mode = 'FIXED'
scene.render.threads = 7
scene.cycles.device = 'CPU'
scene.cycles.samples = 48
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_min_samples = 12
scene.cycles.adaptive_threshold = .035
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 2
scene.cycles.sample_clamp_indirect = 4
scene.render.use_motion_blur = False
scene.render.resolution_x = 3840
scene.render.resolution_y = 2160
scene.render.filepath = str(ROOT/'renders'/'hero.png')
bpy.ops.render.render(write_still=True)
