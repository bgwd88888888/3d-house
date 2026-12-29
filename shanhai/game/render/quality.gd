extends RefCounted
## The UI always renders at the output resolution. 3D follows the physical drawable,
## including when a Retina window moves between screens or enters full screen.
const DESKTOP_WIDTH:=[1216.,1472.,1696.,1792.]
const MSAA:=[Viewport.MSAA_DISABLED,Viewport.MSAA_DISABLED,Viewport.MSAA_2X,Viewport.MSAA_4X]

static func resize(view: Viewport,level: int) -> void:
	var width:=float(view.get_visible_rect().size.x)
	if view is Window or view is SubViewport: width=float(view.size.x)
	var desktop:=RenderingServer.get_current_rendering_method()=="forward_plus"
	var scale: float=[.65,.79,.91,1.][level] if OS.has_feature("mobile") else [.66,.82,1.,1.][level]
	var method:=Viewport.SCALING_3D_MODE_BILINEAR
	if desktop:
		scale=clampf(minf(scale,DESKTOP_WIDTH[level]/maxf(width,1.)),.372,1.)
		if scale<.959:
			var apple:=RenderingServer.get_current_rendering_driver_name()=="metal"
			if apple:
				method=Viewport.SCALING_3D_MODE_METALFX_TEMPORAL if level==3 and scale>=.43 else Viewport.SCALING_3D_MODE_METALFX_SPATIAL
			else:
				method=Viewport.SCALING_3D_MODE_FSR2 if level>=2 else Viewport.SCALING_3D_MODE_FSR
		view.mesh_lod_threshold=[3.21,2.93,2.46,2.18][level]
	view.msaa_3d=Viewport.MSAA_DISABLED if desktop else MSAA[level]
	view.screen_space_aa=Viewport.SCREEN_SPACE_AA_FXAA if level<2 and not desktop else Viewport.SCREEN_SPACE_AA_DISABLED
	var taa:=desktop and method not in [Viewport.SCALING_3D_MODE_METALFX_TEMPORAL,Viewport.SCALING_3D_MODE_FSR2]
	if not taa: view.use_taa=false
	view.scaling_3d_mode=method
	view.scaling_3d_scale=scale
	if taa: view.use_taa=true
