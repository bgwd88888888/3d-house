extends RefCounted
## The handle runs through the fist along -Z. Transport that axis during a
## cut and let the forearm control pronation without flipping at a vertical slash.
const Rig=preload("res://actors/rig.gd")
const CENTRE=Vector3(-.012,-.076,.0)
const SUPPORT=Vector3(.0155,-.0745,.0)
const OFFSET=.104
const FOLD:=[Vector3(.27,.549,.478),Vector3(.564,1.015,.316),Vector3(.649,1.206,.217),Vector3(.505,.896,.366)]
var arm:=preload("res://actors/limb.gd").new()
var clasp:=.0
var palm:=Quaternion.IDENTITY
var course:=Quaternion.IDENTITY
var origin:=Vector3.ZERO
var release:=.0
var initialized:=false

func _align(axis: Vector3,up: Vector3,dt: float) -> void:
	var guide:=up.slide(axis)
	if not initialized or dt>.165:
		initialized=true
		if guide.length_squared()<.001: guide=Vector3.UP if absf(axis.y)<.9 else Vector3.RIGHT
		palm=Basis.looking_at(axis,guide).get_rotation_quaternion()
		return
	palm=(Quaternion(palm*Vector3.FORWARD,axis)*palm).normalized()
	var limit:=minf(1.,guide.length()*4.22)
	if limit<.01: return
	var roll:=(palm*Vector3.UP).signed_angle_to(guide,axis)
	var turn:=clampf(roll*(1.-exp(-dt*41.)),-dt*17.4,dt*17.4)
	palm=(Quaternion(axis,turn*limit)*palm).normalized()

func _fingers(rig: Rig,open: float) -> void:
	for i in 4:
		var name_:="Grip"+str(i)
		var spread:=smoothstep(.0,.766+i*.078,open)
		var bend:=(.758+.069*i)*spread
		rig.turn(name_,(.127-i*.083)*spread,0.,.47*bend)
		rig.turn(name_+"Mid",0.,0.,1.052*bend)
		rig.turn(name_+"Tip",0.,0.,1.196*bend)
	rig.turn("ThumbR",.73*open,-.31*open,.188*open)

func _aim(sk: Skeleton3D,id: int,bone: Vector3,target: Vector3) -> void:
	var parent:=sk.get_bone_global_pose(sk.get_bone_parent(id)).basis
	var current:=sk.get_bone_global_pose(id).basis.get_rotation_quaternion()
	var swing:=Quaternion(current*bone.normalized(),target.normalized())
	sk.set_bone_pose_rotation(id,(parent.get_rotation_quaternion().inverse()*swing*current).normalized())

func support(rig: Rig,blade: Quaternion,weight: float,bow: float) -> void:
	clasp=weight
	if weight<.001: return
	# Let the free hand find the grip without displacing the blade.
	var sk:=rig.skeleton
	var axis:=blade*Vector3.FORWARD
	var up:=Vector3(-.76,-.57,1.).lerp(Vector3(-.49,-.227,1.),bow)
	if axis.cross(up).length_squared()<.0001: up=Vector3.UP
	var facing:=Basis.looking_at(axis,up).get_rotation_quaternion()
	var contact:=origin-axis*OFFSET-facing*SUPPORT
	var wrist:=sk.get_bone_global_pose(rig.ids.HandL)
	var shoulder:=rig.bone_at("ArmL")
	var target:=wrist.origin.lerp(contact,weight)-shoulder
	var upper:=sk.get_bone_rest(rig.ids.ForeL).origin
	var lower:=sk.get_bone_rest(rig.ids.HandL).origin
	# Protract the clavicle just before full extension when returning the bow.
	var margin:=upper.length()+lower.length()-target.length()
	var reach:=.019*bow*weight*(1.-smoothstep(-.009,.033,margin))
	if reach>.00001:
		var shift:=target.normalized()*reach
		var id:=rig.ids.ArmL as int
		var chest:=sk.get_bone_global_pose(sk.get_bone_parent(id)).basis
		sk.set_bone_pose_position(id,sk.get_bone_pose_position(id)+chest.inverse()*shift)
		shoulder+=shift
		target-=shift
	var pole:=rig.bone_at("ForeL")-shoulder
	pole=pole.lerp(Vector3(-.218,-.193,.0),weight)
	arm.solve(target,pole,upper,lower)
	_aim(sk,rig.ids.ArmL,upper,arm.hinge)
	_aim(sk,rig.ids.ForeL,lower,arm.tip-arm.hinge)
	var fore:=sk.get_bone_global_pose(rig.ids.ForeL).basis.get_rotation_quaternion()
	var hand:=wrist.basis.get_rotation_quaternion().slerp(facing,weight)
	sk.set_bone_pose_rotation(rig.ids.HandL,(fore.inverse()*hand).normalized())

func offhand(rig: Rig,t: float,guard: float,flight: float,salute: float,invoke: float,blade: float,pace: float) -> void:
	var close:=maxf(guard*.832,salute*.73)
	var seal:=maxf(flight,invoke)
	for i in 4:
		var name_:="Finger"+str(i)
		var rest:=.223-.049*i+.048*sin(t*2.76-.67*i)
		var curl:=rest+.168*pace+.096*blade
		curl=lerpf(curl,.78 if i<2 else -.107,seal)
		curl=lerpf(curl,.898-.067*i,close)
		var splay:=(i-1.5)*(.037+.016*blade)*(1.-close)
		var bend:=(Vector3(.694,.883,.665)*curl).lerp(FOLD[i],clasp)
		rig.turn(name_,splay*(1.-clasp),.0,bend.x)
		rig.turn(name_+"Mid",.0,.0,bend.y)
		rig.turn(name_+"Tip",.0,.0,bend.z)
	rig.turn("ThumbL",.134*(1.-close),-.244*seal,.168*close*(1.-clasp))

func _clearance(axis: Vector3,height: float,length: float) -> Quaternion:
	var y:=clampf((.054-height)/length,-1.,1.)
	var tangent:=Vector3(axis.x,.0,axis.z)
	if tangent.length_squared()<.00001: tangent=Vector3.FORWARD
	var lifted:=tangent.normalized()*sqrt(1.-y*y)+Vector3.UP*y
	return Quaternion(axis,lifted)

func board(blade: Quaternion,flight: float,mount: Vector3,pivot: Transform3D,length: float,dt: float) -> Basis:
	if flight<.0001:
		course=blade
		return Basis(blade)
	# Level the point before the sword passes under the feet. Pitch and roll
	# are independent so a reversal cannot sweep the tip through the ground.
	var angles:=blade.get_euler()*(1.-flight)
	angles.x*=pow(1.-flight,1.63)
	var heading:=Quaternion.from_euler(angles)
	var turn:=minf(1.,dt*12.22/maxf(.00001,course.angle_to(heading)))
	var follow:=lerpf(1.,turn,smoothstep(.0,.04,flight))
	var frame:=Basis(course.slerp(heading,follow).normalized())
	var scale_:=Vector3(1.+1.41*flight,1.+.5*flight,1.+.428*flight)
	var axis:=pivot.basis*frame*Vector3.FORWARD
	var height:=(pivot*mount).y
	var reach:=length*scale_.z
	if height+axis.y*reach<.054:
		var lift:=_clearance(axis,height,reach)
		frame=pivot.basis.inverse()*Basis(lift)*pivot.basis*frame
	course=frame.get_rotation_quaternion()
	return frame.scaled_local(scale_)

func hold(rig: Rig,blade: Quaternion,length: float,flight: float,toss: bool,dt: float) -> Quaternion:
	var wrist:=rig.bone_at("HandR")
	var forearm:=rig.bone_at("ForeR")-wrist
	var axis:=blade*Vector3.FORWARD
	_align(axis,forearm.normalized(),dt)
	release=lerpf(release,float(toss),1.-exp(-dt*31.))
	var loose:=maxf(release,smoothstep(.0,.663,flight))
	_fingers(rig,loose)
	var free:=rig.skeleton.get_bone_global_pose(rig.ids["HandR"]).basis.get_rotation_quaternion()
	var pose:=palm.slerp(free,loose)
	origin=wrist+pose*CENTRE
	if flight<.08 and not toss and origin.y+axis.y*length<.049:
		var lift:=_clearance(axis,origin.y,length)
		blade=(lift*blade).normalized()
		palm=(lift*palm).normalized()
		pose=palm.slerp(free,loose)
		origin=wrist+pose*CENTRE
	var local:=rig.skeleton.get_bone_global_pose(rig.ids["ForeR"]).basis.get_rotation_quaternion().inverse()*pose
	rig.skeleton.set_bone_pose_rotation(rig.ids["HandR"],local.normalized())
	return blade
