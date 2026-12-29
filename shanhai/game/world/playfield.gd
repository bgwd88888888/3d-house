extends Node3D
## World presentation. Simulation coordinates are owned by Journey.
const Contact=preload("res://render/occlusion.gd")
const Journey = preload("res://behaviour/journey.gd")
const Story=preload("res://behaviour/prologue.gd")
const Acting=preload("res://actors/courtesy.gd")
const Trial = preload("res://behaviour/trial.gd")
const Light = preload("res://render/radiance.gd")
const Atmosphere = preload("res://render/weather.gd")
const Rider = preload("res://actors/traveller.gd")
const Map=preload("res://world/atlas.gd")
const Isles = preload("res://world/isles.gd")
const Shrine = preload("res://world/shrine.gd")
const Duel = preload("res://world/combatants.gd")
const Signs = preload("res://world/marks.gd")
const Course = preload("res://world/skybattle.gd")
const CameraRig = preload("res://render/follow_cam.gd")
const Sparks = preload("res://render/particles.gd")
const Comets = preload("res://render/comets.gd")

var sky := Atmosphere.new()
var islands := Isles.new()
var flock:=preload("res://world/flock.gd").new()
var temple := Shrine.new()
var enemies := Duel.new()
var guardians:=preload("res://world/guardians.gd").new()
var companions:=preload("res://world/companions.gd").new()
var marks := Signs.new()
var thunder:=preload("res://world/thunder.gd").new()
var battle := Course.new()
var camera := CameraRig.new()
var hero := Rider.new()
var vfx := Sparks.new()
var ink := Comets.new()
var wake:=preload("res://render/wake.gd").new()
var shower:=preload("res://render/rain.gd").new()
var thrown := Rider.BLADE.instantiate()
var light_mode:=0
var storm := 0.
var mode := -1
var flash := 0.
var pulses := []
var ding := 0.
var bell := -1
var occlusion: MeshInstance3D
var soles:=preload("res://render/soles.gd").new()
var gusts := 0.
var quality := 2
var snap_appearance := false

func _init() -> void:
	for ob in [sky, islands, temple, enemies, guardians, companions, marks, battle, hero, camera, vfx, ink, thrown, thunder, wake, shower]:
		add_child(ob)
	occlusion=Contact.spot(self,1.56,1.17,Vector3.ZERO)
	add_child(soles)
	camera.current=true
	islands.build(sky)
	islands.add_child(flock)
	temple.build(islands.props,sky)
	battle.build(sky)
	thrown.visible=false
	preload("res://render/outfit.gd").apply(thrown)

func configure(options: Dictionary) -> void:
	var level: int=options.quality
	var costume: int=options.get("costume",0)
	if costume!=hero.costume:
		enemies.wardrobe(costume)
		remove_child(hero)
		hero.queue_free()
		hero=Rider.new(costume)
		add_child(hero)
		snap_appearance=true
	quality=level
	companions.enabled=options.get("companions",true)
	light_mode=options.get("daylight",0)
	camera.shake_enabled=options.shake
	camera.allow_focus=level>=2
	islands.configure(level)
	flock.detail=level
	sky.configure(level)
	if not get_viewport().size_changed.is_connected(_resize):
		get_viewport().size_changed.connect(_resize)
	_resize()
	RenderingServer.directional_shadow_atlas_set_size([1024,1024,2048,2048][level],true)
	Engine.max_fps=30 if level==0 else 60

func _resize() -> void:
	preload("res://render/quality.gd").resize(get_viewport(),quality)

func present(game: Journey,dt: float) -> void:
	var a:=game.rider
	var frame_duration:=dt
	if camera.cut<=0: dt*=game.tempo
	var stage:=game.logbook.stage
	var t:=game.clock
	if mode!=stage:
		_set_stage(stage)
	var shot:=camera.cut_kind if camera.cut>0 else -1
	var beat:=camera.cut_duration-camera.cut
	var memory:=shot==Story.ARRIVAL and beat+frame_duration<Story.VISION
	temple.visible=stage>=2 or memory
	sky.drift(t)
	if islands.visible:
		flock.fly(t,a.pos,a.cruise and game.travel.pilot.passage,dt)
		var pending:=camera.cut>0 and camera.cut_kind==Story.ECHO and camera.cut_duration-camera.cut<Story.RING
		islands.resonate(t,smoothstep(0.,.84,ding) if bell==0 else float(stage>0 and not pending))
	var weather := 0.
	if stage in [4,5]:
		weather=.67 if stage==4 else .96
	elif stage==6:
		weather=.225
	elif stage in [2,3]:
		weather=clampf((-a.pos.z-143.)*.00078,.0,.349)
	flash=maxf(0,flash-dt*2.925)
	var lunar:=smoothstep(.18,.88,-cos(game.logbook.time*.01285))
	if light_mode>0: lunar=1. if light_mode==2 else 0.
	if stage in [4,5,6]: lunar=0.
	if memory:
		sky.recall(true)
	elif sky.vision or absf(weather-storm)>.002 or absf(lunar-sky.moon)>.002 or flash>0 or sky.heavens.get_shader_parameter("flash")!=0.:
		sky.recall(false)
		storm=lerpf(storm,weather,1.-exp(-dt*.85))
		sky.moon=lerpf(sky.moon,lunar,1. if snap_appearance else 1.-exp(-dt*1.8))
		sky.paint(storm,flash)
	if stage==4:
		temple.position=game.pursuit.beast()
		temple.rotation=Vector3(.049*sin(t*.49),-.143+.18*sin(t*.17),.116*sin(t*.436))
		battle.draw(game.pursuit)
	elif stage not in [5,6]:
		temple.transform=Story.passage(t)
	if temple.visible: temple.animate(t,1.0 if stage!=5 else .68,stage==6)
	var speed := a.velocity.length()
	var tilt := clampf(atan2(a.velocity.y,maxf(10,speed)),-.79,.79)
	var ground:=.0 if stage in [5,6] else Map.surface(a.pos)
	hero.altitude=maxf(.0,a.pos.y-ground) if a.air else .0
	if a.air and tilt<0.:
		# Ease out of the dive before the tip or the front foot meets the island.
		tilt*=smoothstep(.37,2.-a.velocity.y*.24,hero.altitude)
	Contact.rider(occlusion,a.pos,stage,a.air,ground)
	hero.position=a.pos
	hero.rotation.y=a.facing
	var attention:=Vector2(clampf(angle_difference(a.facing,a.yaw),-.58,.58),clampf(a.pitch+.115,-.25,.315))
	if game.duel.active: attention*=.27
	Acting.play(hero,shot,beat,dt,false,attention)
	var action:="ready" if game.duel.active and a.state=="" else a.state
	if shot==Story.REPLY: action=""
	var motion:=hero.basis.inverse()*a.velocity
	hero.pose(t,.863 if snap_appearance else dt,32.0 if stage==4 else speed,a.air,a.bank,tilt,action,a.fraction(),a.combo,a.impact,motion)
	soles.visible=stage!=4 and not a.air
	if soles.visible: soles.plant(hero,stage)
	snap_appearance=false
	thrown.visible=a.state=="throw"
	if thrown.visible:
		thrown.position=a.projectile
		var delta: Vector3=a.arc_end-a.arc_begin if a.outgoing else a.pos+Vector3.UP*.6-thrown.position
		if delta.length_squared()>.0001:
			thrown.basis=Basis.looking_at(delta.normalized(),Vector3.RIGHT if absf(delta.normalized().y)>.98 else Vector3.UP)
		thrown.scale=Vector3.ONE*1.46
		ink.sample(thrown.position,thrown.to_global(Vector3(.16,.218,-.87)),Light.JADE,.162)
	elif a.state in ["cut","burst"]:
		var sword:=hero.sword.global_transform
		ink.sample(sword*Vector3(0,0,-.211),sword*Vector3(0,0,-1.49),Light.GOLD if a.combo==2 else Light.JADE,.143)
	if shot==Story.ECHO and beat>.761 and beat<Story.RING:
		var tip: Vector3=hero.sword.global_transform*Vector3(0,0,-1.31)
		var goal: Vector3=preload("res://world/atlas.gd").BELL+Vector3.UP*1.61
		ink.resonate(tip,goal,smoothstep(.761,Story.RING,beat),dt,camera.position)
	enemies.update(game.duel,t,dt,camera)
	if game is Trial: guardians.hide()
	else: guardians.observe(game,dt)
	companions.observe(game,dt)
	marks.visible=shot<0 and (not game is Trial or game.duel.active)
	if marks.visible: marks.refresh(game)
	thunder.present(game.duel.weather)
	camera.direct(game,frame_duration)
	if stage in [5,6]:
		temple.clear_view(camera.position,a.pos)
	if bell>=0:
		ding+=dt
		islands.bells[bell].rotation.z=sin(ding*5.6)*exp(-ding*1.63)*.19
		if ding>3.88:
			bell=-1
	gusts+=dt
	if gusts>.028:
		vfx.breeze(a.pos,t,storm,a.air)
		gusts=0.
	vfx.step(dt)
	ink.step(dt,camera)
	wake.flow(hero.sword.global_transform*Vector3(0,0,.18),a.air and a.state!="throw" and (speed>2. or stage==4),32. if stage==4 else 0.,dt,camera)
	shower.advance(dt)
	_pulses(dt)

func _set_stage(stage: int) -> void:
	sky.recall(false)
	mode=stage
	islands.visible=stage not in [4,5,6]
	battle.visible=stage==4
	temple.rotation=Vector3.ZERO
	temple.position=Vector3.ZERO
	temple.scale=Vector3.ONE*(1.39 if stage==4 else 1.)
	if stage==4:
		storm=.41
	elif stage==5:
		storm=.94
	elif stage not in [4,5,6]:
		storm=0
	sky.paint(storm)
	snap_appearance=true

func _circle(pos: Vector3,hue: Color,radius: float,life: float) -> void:
	var ring:=Light.sigil(self,pos+Vector3.UP*.139,1.,hue)
	pulses.append([ring,radius,life,life,hue])

func _pulses(dt: float) -> void:
	for i in range(pulses.size()-1,-1,-1):
		var part: Array = pulses[i]
		part[2]-=dt
		if part[2]<=0:
			part[0].queue_free()
			pulses.remove_at(i)
		else:
			var k: float=part[2]/part[3]
			part[0].scale = Vector3.ONE*(1-k*k)*part[1]
			var color: Color=part[4]
			color.a=k
			part[0].material_override.set_shader_parameter("hue",color)

func effect(event: Array) -> void:
	var p := hero.position
	match event[0]:
		"scene":
			flock.crossing=-80.
			bell=-1
			ding=0.
			islands.bells[0].rotation.z=0.
			enemies.reset()
			thunder.reset()
			for pulse in pulses: pulse[0].queue_free()
			pulses.clear()
			camera.snap=true
			ink.strips.clear()
			ink.rays.clear()
			wake.track.clear()
			shower.blades.clear()
			vfx.motes.clear()
			snap_appearance=true
			_set_stage(-1)
		"entry":
			_circle(event[1],Light.AMBER,3.8*event[2],.94)
		"reflection","sidestep":
			_circle(event[1],Light.JADE,2.69,.573)
			vfx.burst(event[1]+Vector3.UP*1.21,Light.JADE,38,4.55,.024)
			vfx.seeds(event[2],Light.JADE,33)
		"farewell":
			vfx.seeds(event[1],Light.GOLD,121)
		"bell":
			bell=event[1]
			ding=0.
			_circle(islands.bells[bell].global_position,Light.GOLD,13,.981)
			vfx.burst(islands.bells[bell].global_position,Light.GOLD,54)
		"hit","clash":
			if event[0]=="hit" and mode!=4:
				camera.shake=maxf(.17,camera.shake)
			vfx.burst(event[1],Light.GOLD,23,8.23)
		"ray":
			ink.bolt(event[1],event[2],Light.JADE,.165)
		"depart","arrive","evade","dust":
			vfx.burst(event[1],Light.JADE,11,2.81)
			_circle(event[1],Light.JADE,2.16,.421)
		"shock":
			var at: Vector3=event[1]
			if event[2]==2 and event[4]!="luan":
				flash=.68
				var v:=at
				for i in 11:
					var next:=v+Vector3(sin(i*3.5),3.,cos(i*2.26))
					ink.bolt(v,next,Color("9bd6ff"),.158)
					v=next
			var element: Color={"luan":Light.JADE,"qilin":Color("8cdfff")}.get(event[4],Light.CRIMSON if event[2]>1 else Light.GOLD)
			_circle(at,element,3.35 if event[2]==2 else event[3]*4.09,.421)
			vfx.burst(at,element,34,9.)
		"bolt":
			if event[3]=="plume":
				vfx.burst(event[1],Light.JADE,31,8.67,.054)
				_circle(event[1],Light.JADE,event[2],.393)
				return
			flash=.43
			var v: Vector3=event[1]
			for i in 13:
				var tip:=v+Vector3(cos(i*1.97)*1.61,2.31,sin(i*4.8))
				ink.bolt(v,tip,Color("a3daff"),.087)
				v=tip
			_circle(event[1],Light.CRIMSON,event[2],.34)
			vfx.burst(event[1],Light.JADE,40,7.6)
		"wound":
			camera.shake=.768
			vfx.burst(p+Vector3.UP,Light.CRIMSON,27)
		"parry":
			var clash: Vector3=event[2] if event.size()>2 else event[1]+Vector3.UP
			camera.shake=.437
			_circle(event[1],Light.GOLD,3.8,.41)
			vfx.burst(clash,Light.GOLD,58,8.75,.037)
			vfx.burst(clash,Light.JADE,13,4.12,.022)
		"break","perfect","fall":
			var at: Vector3=event[1]
			camera.shake=.532
			_circle(at,Light.GOLD,5.,.552)
			vfx.burst(at+Vector3.UP,Light.GOLD,93,10.8,.055)
		"heal","page","seal","gate":
			_circle(p,Light.JADE,4.2,.639)
			vfx.burst(p+Vector3.UP,Light.JADE,44,3.9,.048)
		"rage":
			flash=.88
			camera.shake=.923
			_circle(event[1],Light.CRIMSON,12.46,1.21)
		"nova":
			_circle(event[1],Light.JADE,11.6,.481)
			vfx.burst(p+Vector3.UP,Light.JADE,42,13.9,.056)
			shower.launch(event[1],event[2])
			camera.shake=.264
