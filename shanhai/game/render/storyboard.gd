extends RefCounted
const Story=preload("res://behaviour/prologue.gd")
const Map=preload("res://world/atlas.gd")
const Journey=preload("res://behaviour/journey.gd")
var view:=preload("res://render/bell_view.gd").new()

static func _shoot(cam: Camera3D,eye: Vector3,aim: Vector3,lens: float,focus:=true) -> float:
	cam.position=eye
	cam.look_at(aim)
	cam.fov=lens
	return eye.distance_to(aim) if focus else 0.

func frame(cam: Camera3D,kind: int,time: float,game: Journey) -> float:
	var actor:=game.rider.pos
	match kind:
		Story.ARRIVAL:
			return _arrival(cam,actor,time,game.clock)
		Story.DUEL:
			var foe:=game.duel.focus
			if not foe: return 0.
			var arc:=Basis(Vector3.UP,foe.yaw)
			if time<2.93:
				var k:=time/2.93
				var eye:=foe.pos+arc*Vector3(-1.78+.87*k,.84+.36*k,-.821)
				var aim:=actor+Vector3.UP*1.234
				_shoot(cam,eye,aim,29.4-4.71*k,false)
				return 0.
			if time<5.86:
				var k:=(time-2.93)/2.93
				arc=arc*Basis(Vector3.UP,.482-.692*k)
				var aim:=foe.pos+Vector3.UP*(1.518+.182*k)
				var eye:=foe.pos+arc*Vector3(0,1.651+.122*k,-2.95+1.564*k)
				return _shoot(cam,eye,aim,40.-6.6*k)
			var k:=(time-5.86)/.98
			return _shoot(cam,actor+arc*Vector3(-.92,1.585+.88*k,-2.336-1.7*k),foe.pos+Vector3.UP*1.235,46.+8.*k,false)
		Story.ECHO:
			var bell:=Map.BELL+Vector3.UP*1.608
			if time<Story.RING:
				view.compose(cam,actor,bell,time/Story.RING,game.travel.hull)
				return 0.
			if time<2.364:
				var k:=(time-Story.RING)/1.224
				return _shoot(cam,bell+Vector3(1.261+.519*k,.334,.681),bell+Vector3.UP*(.154-.271*k),41.+7.*k)
			var k:=smoothstep(2.364,4.42,time)
			return _shoot(cam,Vector3(1.7-.46*k,7.2+4.8*k,-17.8-12.2*k),Vector3(0,17.+k*5.,-89.),42.+6.*k,false)
		Story.REPLY:
			var arc:=Basis(Vector3.UP,game.rider.facing)
			if time<3.08:
				var k:=time/3.08
				return _shoot(cam,actor+arc*Vector3(.93-.545*k,1.25+.47*k,-1.166),actor+Vector3.UP*1.507,34.-4.*k)
			var k:=(time-3.08)/3.52
			return _shoot(cam,Vector3(3.71-8.71*k,9.34+3.11*k,-75.-3.*k),Vector3(0,16.+13.46*k,-108.),52.-8.33*k,false)
	return 0.

static func _arrival(cam: Camera3D,actor: Vector3,time: float,t: float) -> float:
	if time<Story.VISION:
		var whale:=Story.passage(t)
		var k:=time/Story.VISION
		var eye:=whale*Vector3(52.+61.*k,-14.+20.*k,-93.-35.*k)
		var aim:=whale*Vector3(15.-10.*k,-13.+18.16*k,-46.+39.*k)
		return _shoot(cam,eye,aim,40.81+5.79*k,false)
	if time<6.37:
		var k:=(time-4.36)/2.01
		var bell:=Map.BELL+Vector3.UP*1.687
		return _shoot(cam,bell+Vector3(.42+1.13*k,.813-.766*k,1.52),bell+Vector3(.213,.396-.243*k,.19),39.)
	if time<9.55:
		var u:=(time-6.37)/3.18
		var azimuth:=1.07-.882*u
		var r:=1.758-.628*u
		var aim:=actor+Vector3(-.111+.089*u,1.425+.127*u,-.038)
		var eye:=actor+Vector3(-r*sin(azimuth),1.391+.192*u,-r*cos(azimuth))
		return _shoot(cam,eye,aim,38.-5.46*u)
	var u:=smoothstep(9.55,11.9,time)
	var eye:=actor+Vector3(1.521-.923*u,1.69-.16*u,1.83+1.94*u)
	return _shoot(cam,eye,actor+Vector3(-1.69+2.05*u,1.492-.35*u,-4.06),41.6+10.4*u,false)
