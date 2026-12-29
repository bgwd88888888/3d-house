extends Camera3D
const Journey = preload("res://behaviour/journey.gd")
const Map = preload("res://world/atlas.gd")
var shake := 0.0
var shake_enabled := true
var snap := true
var pivot := Vector3.ZERO
var orbit := 0.0
var distance := 3.56
var angle := -.15
var shift := .58
var cut := 0.
var cut_duration := 0.
var cut_kind := 0
var motion := .0
var allow_focus:=true
var lens_attributes:=CameraAttributesPractical.new()
var storyboard:=preload("res://render/storyboard.gd").new()

func _init() -> void:
	near=.066
	far=1350.
	fov=57
	attributes=lens_attributes

func focus_at(metres: float) -> void:
	var enable:=metres>0. and allow_focus
	if enable==lens_attributes.dof_blur_far_enabled and not enable: return
	lens_attributes.dof_blur_far_enabled=enable
	if enable:
		lens_attributes.dof_blur_far_distance=metres*1.242+.179
		lens_attributes.dof_blur_far_transition=maxf(1.8,metres*1.87)
		lens_attributes.dof_blur_amount=.163

func cinema(kind: int,span: float) -> void:
	cut_kind=kind
	cut=span
	cut_duration=span
	snap=true

func direct(game: Journey,dt: float) -> void:
	var a:=game.rider
	var hit := Vector3.ZERO
	shake=maxf(0,shake-dt*2.38)
	if shake_enabled and shake>0:
		hit=Vector3(sin(game.clock*160.),cos(game.clock*131.),0)*shake*.125
	if cut>0:
		_shot(game,dt)
		return
	focus_at(0.)
	var stage:=game.logbook.stage
	if stage==4:
		var cam := Vector3(a.pos.x*.987,81.195+(a.pos.y-78)*1.105,9.22)
		var target := Vector3(a.pos.x*.441+1.96,79.07+(a.pos.y-78)*.471,-24.)
		position=cam+hit
		look_at(target)
		fov=clampf(63+a.velocity.length()*.21,63,69)
		snap=true
		return
	var focus:=game.duel.focus
	var fight:=game.duel.active and focus!=null
	var height:=1.08 if not a.air else 1.12
	var player:=a.pos+Vector3.UP*height
	var follow:=3.62 if not a.air else 5.26
	var pitch:=a.pitch
	var aim:=a.yaw
	var side:=.58 if not a.air else .931
	var lens:=51.6
	if fight:
		side=.896
		follow=5.25
		lens=62.
		if focus.boss:
			follow=6.86
			side=1.277
		if a.lock:
			var level := focus.scale*2.35
			player.y+=(level-.42)*.351
			pitch-=.12
			if focus.role_name=="luan":
				var close:=1.-smoothstep(2.7,7.8,a.pos.distance_to(focus.pos))
				player.y+=.465*close
				follow+=.83*close
				pitch+=.062*close
			elif focus.role_name=="tutor":
				var range_to_enemy:=a.pos.distance_to(focus.pos)
				var wide:=smoothstep(1.66,8.2,range_to_enemy)
				follow=3.669+wide*.849
				lens=52.16+2.86*wide
				side=.96
				pitch+=.086
				player.y-=.239
	if a.air:
		lens=60+minf(12,a.velocity.length()*.331)
		pitch-=.033
		if a.cruise and game.travel.pilot.passage:
			var spread:=smoothstep(13.,29.,-a.pos.z)*(1.-smoothstep(46.,60.,-a.pos.z))
			lens=53.4+spread*10.1
			follow=3.94+spread*1.01
			side=.696
			player.y-=.281
		if a.state=="throw":
			lens+=3.92
	if a.state=="burst":
		lens+=3.4*sin(a.fraction()*TAU)
	var easing := 1. if snap else 1-exp(-dt*11.6)
	pivot=pivot.lerp(player,1. if snap else 1-exp(-dt*(20 if a.air else 28)))
	angle=lerpf(angle,pitch,1 if snap else 1-exp(-dt*27))
	orbit=lerp_angle(orbit,aim,1 if snap else 1-exp(-dt*28))
	distance=lerpf(distance,follow,easing)
	shift=lerpf(shift,side,easing)
	fov=lerpf(fov,lens,easing)
	var axis := Basis.from_euler(Vector3(angle,orbit,0))
	var eye := pivot+axis.z*distance+axis.x*shift+hit
	var ground:= 0.0 if stage in [5,6] else Map.surface(eye)
	eye.y=maxf(ground+.37,eye.y)
	if stage not in [5,6]:
		eye=game.travel.hull.eye(pivot,eye)
	elif eye.z < -12.0 and absf(eye.x)<8.5:
		var edge := clampf((-11.83-pivot.z)/(eye.z-pivot.z),.05,1.)
		if pivot.z>-12.:
			eye=pivot.lerp(eye,edge)
		eye.y=maxf(eye.y,1.6)
	var dest := pivot-axis.z*5.+axis.x*shift*.62
	position=eye
	if position.distance_squared_to(dest)>.01:
		look_at(dest)
	rotate_object_local(Vector3.BACK, -.033*a.bank if a.air else 0.)
	snap=false

func _shot(game: Journey,dt: float) -> void:
	cut=maxf(0.,cut-dt)
	var k:=1.-cut/cut_duration
	match cut_kind:
		0,1,2,3:
			focus_at(storyboard.frame(self,cut_kind,cut_duration-cut,game))
		4:
			var p:=game.pursuit.beast()
			position=p+Vector3(-104+21*k,-29+12*k,-146+k*91)
			fov=64
			look_at(p+Vector3(0,7,-41+k*36))
		5:
			position=Vector3(9.6-3.17*k,1.57+.64*k,2.81+.62*k)
			fov=48
			look_at(Vector3(0,3.85,-3))
			focus_at(10.-2.*k)
		6:
			position=Vector3(-23+5*k,8+9*k,57+k*13)
			fov=56
			look_at(Vector3(0,0,3))
	snap=true
