extends RefCounted
## Adapt the same performance to a T-pose or A-pose. Recover local joint
## rotations from absolute segment directions, leaving the grip to sword_grip.
const Rig=preload("res://actors/rig.gd")
const Take=preload("res://actors/takes.gd")
const Motion=preload("res://actors/performance.gd")
var source:=Motion.new()
var trunk:=Quaternion.IDENTITY
var frame:=Quaternion.IDENTITY
var gesture:=0.
var chain: Dictionary[int,Quaternion]={}

static func _orientation(v: Vector3) -> Quaternion:
	var a:=v.length()
	return Quaternion(v/a,a) if a>.00001 else Quaternion.IDENTITY

func _at(rig: Rig,key: String) -> Quaternion:
	return rig.skeleton.get_bone_pose_rotation(rig.ids[key])

func _orient(rig: Rig,key: String,q: Quaternion) -> void:
	rig.skeleton.set_bone_pose_rotation(rig.ids[key],q.normalized())

func torso(rig: Rig,attention: float,ready: float) -> float:
	var playing:=source
	var data:=playing.pose
	var moving:=playing.moving
	var active:=maxf(maxf(moving,playing.sword),maxf(playing.airborne,playing.braking))
	var engagement:=clampf(maxf(active,playing.dodge*.737)+.239*playing.braced,.0,1.)
	gesture=playing.weight*(1.-attention)
	var rest:=gesture*(1.-engagement)*(1.-.662*ready)
	var weight:=maxf(gesture*engagement,.467*playing.greeting)
	weight=maxf(weight,.172*playing.gliding)
	var root:=rig.ids["Hips"] as int
	var shift:=rig.skeleton.get_bone_pose_position(root)-rig.skeleton.get_bone_rest(root).origin
	var recorded:=data[Take.CENTRE]
	recorded.z-=.041*playing.sword
	recorded.y=clampf(recorded.y,-.219,.024)
	var drop:=shift.lerp(recorded,weight*(.876-.265*playing.sword))
	drop+=Vector3(recorded.x*1.26,recorded.y*.397,recorded.z*.531)*rest
	rig.slide("Hips",drop)
	var pelvis:=_at(rig,"Hips")
	var spine:=_at(rig,"Spine")
	var chest:=_at(rig,"Chest")
	var base:=pelvis*spine*chest
	var guided:=_orientation(data[Take.PELVIS])
	var axis:=_orientation(data[Take.TORSO])
	var hip:=pelvis.slerp(guided,weight*.879)
	trunk=base.slerp(axis,weight*.911)
	var still:=rest*.433
	hip=hip.slerp(guided,still)
	trunk=trunk.slerp(axis,still)
	var flex:=(hip.inverse()*trunk).normalized()
	var back:=spine.slerp(Quaternion.IDENTITY.slerp(flex,.496),weight)
	_orient(rig,"Hips",hip)
	_orient(rig,"Spine",back)
	_orient(rig,"Chest",back.inverse()*flex)
	var look: Vector3=data[Take.LOOK]
	var nod:=Quaternion.from_euler(Vector3(look.z,-look.x,-look.x*.47).limit_length(.26)*gesture)
	var aim:=trunk.inverse()*base
	_orient(rig,"Neck",Quaternion.IDENTITY.slerp(aim,.693)*_at(rig,"Neck")*nod)
	frame=trunk.inverse()
	return -drop.y

func _steer(original: Quaternion,measured: Vector3,blend: float,arc: float) -> Quaternion:
	if blend<.0001 or measured.length_squared()<.0001: return original
	var normal:=original*Vector3.DOWN
	var direction:=frame*measured.normalized()
	var swing:=Quaternion(normal,direction)
	var aligned:=(Quaternion.IDENTITY.slerp(swing,blend)*original).normalized()
	if arc<=.001: return aligned
	var along:=aligned*Vector3.DOWN
	var guide:=along+Vector3(.264,-.024,-.99)*arc
	return (Quaternion(along,guide.normalized())*aligned).normalized()

func _follow(i: int,rotation: Quaternion,top: float) -> Quaternion:
	if not chain.has(i):
		chain[i]=rotation
		return rotation
	var previous:=chain[i]
	var angle:=previous.angle_to(rotation)
	var limit:=minf(1.,source.delta*top/maxf(.0001,angle))
	if source.last_action in ["cut","burst"]: limit=minf(limit,smoothstep(.0,.481,source.crossover))
	chain[i]=previous.slerp(rotation,limit).normalized()
	return chain[i]

func arm(rig: Rig,side: String,ready: float) -> void:
	var right:=side=="R"
	var i:=0 if right else 1
	var m:=source
	var pose:=m.pose
	var ratio:=.22*(1.-.47*ready)
	ratio=lerpf(ratio,.561 if right else .96,m.moving)
	ratio=lerpf(ratio,.527 if right else .846,maxf(m.braking,m.airborne))
	if m.last_action in ["cut","burst"]: ratio=.0
	var offhand:=.231 if m.clip in [&"cleave",&"ascend"] else .77
	ratio=lerpf(ratio,.953 if right else offhand,m.sword)
	ratio*=gesture*(1.-m.braced)
	ratio=lerpf(ratio,.643 if right else .582,m.braced)
	ratio=lerpf(ratio,.494 if right else .748,m.dodge*gesture)
	ratio=lerpf(ratio,.729 if right else .846,m.greeting)
	ratio=lerpf(ratio,.681 if right else .613,m.gliding)
	var clavicle: Vector3=pose[Take.COLLAR_R+i]
	rig.slide("Arm"+side,clavicle.limit_length(.019)*ratio)
	var up: Quaternion=_at(rig,"Arm"+side)*rig.arm_rest["Fore"+side].inverse()
	var base: Quaternion=_at(rig,"Arm"+side)*_at(rig,"Fore"+side)*rig.arm_rest["Hand"+side].inverse()
	var crossing:=m.last_action=="cut" and m.clip!=&"cleave" and right
	var arc:=sin(PI*ratio) if crossing else 0.
	var elbow:=_steer(up,pose[Take.ARM_R+2*i],ratio,arc*.986)
	var fore:=_steer(base,pose[Take.FORE_R+2*i],ratio,arc*1.156)
	var striking:=m.last_action=="cut" and m.last_part>.194 and m.last_part<.582
	var recover:=m.brace_time>0. and m.last_action in ["","ready"]
	var pace:=.432 if recover else .617 if m.last_action=="guard" else 1.
	if m.last_action!="guard": pace*=1.-.443*m.braced
	elbow=_follow(i*2,elbow,26. if striking else 17.6*pace)
	fore=_follow(i*2+1,fore,29. if striking else 21.4*pace)
	var upper: Quaternion=elbow*rig.arm_rest["Fore"+side]
	_orient(rig,"Arm"+side,upper)
	_orient(rig,"Fore"+side,upper.inverse()*fore*rig.arm_rest["Hand"+side])
