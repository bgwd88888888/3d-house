extends SceneTree
## Fast, windowless checks on the two fitted meshes and their recorded motions.
const Hero=preload("res://actors/traveller.gd")
const Travel=preload("res://behaviour/travel.gd")
const Intent=preload("res://systems/intent.gd")
const Pilot=preload("pilot.gd")
const Story=preload("res://behaviour/prologue.gd")
const Acting=preload("res://actors/courtesy.gd")
const Take=preload("res://actors/takes.gd")
const Bank=preload("res://actors/performance.gd").BANK
var errors:=0

func _initialize() -> void:
	run.call_deferred()

func check(ok: bool,description: String) -> void:
	if ok: return
	errors+=1
	if errors<=8: print("FAIL ",description)

func run() -> void:
	loops()
	for outfit in 2:
		for rate in [30,60,120]:
			change_direction(outfit,rate)
			for speed: float in [Travel.WALK_SPEED,Travel.RUN_SPEED,Travel.SPRINT_SPEED]:
				stride(outfit,rate,speed,Vector3.FORWARD)
			for dir: Vector3 in [Vector3.RIGHT,Vector3.BACK]:
				stride(outfit,rate,Travel.RUN_SPEED,dir)
		gestures(outfit)
	print("PERFORMANCE failures ",errors)
	quit(mini(1,errors))

func loops() -> void:
	for key: StringName in [&"still",&"walking",&"running",&"back",&"left",&"right",&"left_turn",&"right_turn",&"balance"]:
		var clip: PackedVector3Array=Bank.clips[key]
		for j in Take.STRIDE:
			check(clip[j].is_equal_approx(clip[clip.size()-Take.STRIDE+j]),"seam "+key)
		for arm in [Take.ARM_L,Take.ARM_R]:
			var swing:=.0
			for i in range(arm,clip.size(),Take.STRIDE):
				swing=maxf(swing,clip[arm].distance_to(clip[i]))
			check(swing>.062,"missing arm swing "+key)

func stride(outfit: int,rate: int,speed: float,dir: Vector3) -> void:
	var dt:=1./rate
	var model:=Hero.new(outfit)
	root.add_child(model)
	var pilot:=Pilot.new()
	pilot.a.lock=dir!=Vector3.FORWARD
	var moving:=Intent.new()
	if speed==Travel.WALK_SPEED: moving.held["sink"]=true
	if speed==Travel.SPRINT_SPEED: moving.held["dodge"]=true
	var previous: Array[Vector3]=[Vector3.INF,Vector3.INF]
	var baseline:=.091 if outfit==0 else .122
	var worst:=.0
	var elapsed:=.0
	var longest:=.0
	var braking:=.0
	var foot:=-1
	var contacts:=0
	var beats:=0
	for i in roundi(rate*3.3):
		var t:=dt*i
		var travel:=t<2.64
		pilot.game.travel._foot(dt,moving,dir if travel else Vector3.ZERO)
		var v:=pilot.a.velocity
		model.position+=v*dt
		model.pose(t,dt,v.length(),false,.0,.0,"ready" if pilot.a.lock else "",0.,0,0.,v)
		braking=maxf(braking,model.acting.source.braking)
		if t<.55 or not travel: continue
		check(absf(speed-v.length())<.003,"input speed")
		if model.feet.beat>=0 and foot!=model.feet.beat:
			foot=model.feet.beat
			beats+=1
		var lowest:=INF
		for k in 2:
			var pos:=model.pivot.to_global(model.bone_at("Foot"+["R","L"][k]))
			var last:=previous[k]
			previous[k]=pos
			lowest=minf(lowest,pos.y-baseline)
			if not last.is_finite() or maxf(pos.y,last.y)>baseline+.014: continue
			var slip:=Vector2(pos.x,pos.z).distance_to(Vector2(last.x,last.z))
			contacts+=1
			worst=maxf(worst,slip)
		elapsed=elapsed+dt if lowest>.028 else .0
		longest=maxf(elapsed,longest)
	var slow:=speed==Travel.WALK_SPEED
	var info:="%d %d %.2f %s"%[outfit,rate,speed,dir]
	check(beats>=(4 if slow else 6) and beats<=(6 if slow else 11),"cadence "+info)
	check(contacts>=rate*.25 and worst<.013,"plant "+info+" "+str(worst))
	check(longest<(.035 if slow else .174),"flight "+info)
	check(braking<.02 if slow else braking>.89,"stop "+info)
	print("Stride ",info," footfalls ",beats," max drift %.2f mm"%(worst*1000.))
	model.free()

func change_direction(outfit: int,rate: int) -> void:
	var model:=Hero.new(outfit)
	root.add_child(model)
	var pilot:=Pilot.new()
	var input:=Intent.new()
	var dt:=1./rate
	for i in 2*rate:
		var t:=i*dt
		var start:=pilot.a.facing
		if t>=.7: input.held["sink"]=true
		pilot.game.travel._foot(dt,input,Vector3.FORWARD if t<1.35 else Vector3.BACK)
		var speed:=pilot.a.velocity
		model.rotation.y=pilot.a.facing
		model.position+=speed*dt
		model.pose(t,dt,speed.length(),false,.0,.0,"",0.,0,0.,model.basis.inverse()*speed)
		check(absf(angle_difference(start,pilot.a.facing))<12.*dt,"instant reversal")
		check(model.acting.source.braking<.01,"false braking when easing into a walk")
		check(model.acting.chain.size()==4,"arms initialized on different frames")
	check(absf(angle_difference(PI,pilot.a.facing))<.025,"incomplete turn")
	model.free()

func gestures(outfit: int) -> void:
	var rider:=Hero.new(outfit)
	root.add_child(rider)
	var dt:=1./60.
	var seen:={}
	var depth:=0.
	var link_error:=.0
	var bend:=.0
	var swing:=.0
	var last:=Vector3.INF
	for i in 510:
		var t:=i*dt
		var action:=""
		var phase:=.0
		var velocity:=Vector3.ZERO
		var air:=i>=334 and i<442
		Acting.play(rider,Story.DUEL if i<160 else -1,t,dt)
		if i<160: action="ready"
		elif i<205: action="guard"
		elif i<230:
			action="evade"
			phase=(i-205)/25.
			velocity=Vector3.LEFT*(16.-10.*phase)
		elif i<272:
			action="jump"
			phase=(i-230)/42.
			velocity=Vector3.FORWARD*Travel.RUN_SPEED
		elif air: velocity=Vector3.FORWARD*22.
		rider.rotation.y+=dt*(1.93 if air else -1.41)
		rider.position+=rider.basis*velocity*dt
		rider.pose(t,dt,velocity.length(),air,sin(t),.0,action,phase,0,.0,velocity)
		var track:=rider.acting.source
		if track.greeting>.92: seen["salute"]=true
		if track.greeting>.99 and rider.salute>.99:
			var hilt:=rider.sword.transform*(Vector3.BACK*rider.grasp.OFFSET)
			var glove:=rider.skeleton.get_bone_global_pose(rider.ids.HandL)
			check(hilt.distance_to(glove*rider.grasp.SUPPORT)<.001,"second hand misses hilt during bow")
		if track.braced>.92: seen["brace"]=true
		if track.dodge>.92 and track.slip==&"slip_left": seen["sidestep"]=true
		if track.airborne>.92: seen["jump"]=true
		if track.gliding>.92: seen["balance"]=true
		for drop in rider.cloth.drops:
			check(drop.axis.is_normalized(),"jewel lost its attachment")
			swing=maxf(swing,drop.axis.angle_to(Vector3.DOWN))
		for cloth in rider.cloth.chiffon:
			for j in range(1,cloth.points.size()):
				var pos: Vector3=cloth.points[j]
				check(pos.is_finite(),"invalid fabric")
				link_error=maxf(link_error,absf(pos.distance_to(cloth.points[j-1])-cloth.rest))
				if j>1:
					var before:=cloth.points[j-1]
					bend=maxf(bend,(before-cloth.points[j-2]).angle_to(pos-before))
		if not air and action!="jump":
			for hem in rider.cloth.seams:
				check(hem.edge.size()>=2,"missing hem profile")
				var tip:=rider.skeleton.get_bone_global_pose(hem.bones[-1])
				for sample in hem.edge:
					depth=minf(depth,(tip*sample).y)
		var wrist:=rider.bone_at("HandR")
		if last.is_finite(): check(wrist.distance_to(last)<.326,"hand pop at "+str(i))
		last=wrist
	check(seen.size()==5,"missing action "+str(seen))
	check(depth>-.003,"hem under floor "+str(depth))
	check(link_error<.000035,"ribbon stretched")
	check(bend<.91,"folded ribbon "+str(bend))
	check(swing>.147 and swing<1.29,"jewel swing "+str(swing))
	print("Outfit ",outfit," ",seen.keys()," ground ",depth," link error ",link_error)
	rider.free()
