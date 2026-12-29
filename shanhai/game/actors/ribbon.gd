extends RefCounted
## Follow a silk or hair curve with damped angular springs in world space.
## Rebuild local rotations from the solved frames to keep every seam inextensible.
const Rig=preload("res://actors/rig.gd")
var prefix: String
var stiffness: float
var bends:=PackedVector3Array()
var bones:=PackedInt32Array()
var attitudes: Array[Quaternion]=[]
var spin:=PackedVector3Array()

func _init(name_: String,count: int,rigidity:=1.) -> void:
	prefix=name_
	stiffness=rigidity
	bends.resize(count)

func _bind(rig: Rig) -> void:
	for i in bends.size():
		bones.append(rig.ids[prefix+str(i)])
		attitudes.append(Quaternion.IDENTITY)
		spin.append(Vector3.ZERO)

func _integrate(i: int,target: Quaternion,dt: float) -> Quaternion:
	var tilt:=attitudes[i]
	var velocity:=spin[i]
	var weight:=float(i)/(bones.size()-1.)
	var rate:=lerpf(38.,15.31,sqrt(weight))*stiffness
	var restrict:=lerpf(.38,1.094,sqrt(weight))/stiffness
	var steps:=maxi(1,ceili(dt*110.))
	var h:=dt/steps
	for tick in steps:
		var twist:=(target*tilt.inverse()).normalized()
		if twist.w<0.: twist=-twist
		var axis:=Vector3(twist.x,twist.y,twist.z)
		var error:=axis.normalized()*2.*atan2(axis.length(),twist.w)
		velocity+=h*(error*rate*rate-velocity*(rate*1.438))
		if velocity.length_squared()>.00001:
			tilt=(Quaternion(velocity.normalized(),velocity.length()*h)*tilt).normalized()
	var delta:=tilt.angle_to(target)
	if delta>restrict: tilt=tilt.slerp(target,1.-restrict/delta).normalized()
	spin[i]=velocity
	return tilt

func flutter(bend: Vector3,phase: float,ripple: float) -> void:
	for i in bends.size():
		var f:=phase-i*.719
		var k:=.409 if i==0 else (.173 if i<3 else .027)
		bends[i]=bend*k+Vector3(ripple*sin(f),.041*cos(f*.655),.039*cos(f*.882))

func follow(rig: Rig,dt: float) -> void:
	var reset:=bones.is_empty() or dt>.165
	if bones.is_empty(): _bind(rig)
	var skeleton:=rig.skeleton
	var parent:=skeleton.get_bone_parent(bones[0])
	var frame:=skeleton.global_basis*skeleton.get_bone_global_pose(parent).basis
	var reference:=frame.orthonormalized().get_rotation_quaternion()
	var solved:=reference
	for i in bones.size():
		reference=(reference*Quaternion.from_euler(bends[i])).normalized()
		if reset:
			attitudes[i]=reference
			spin[i]=Vector3.ZERO
		else:
			attitudes[i]=_integrate(i,reference,dt)
		var local:=(solved.inverse()*attitudes[i]).normalized()
		skeleton.set_bone_pose_rotation(bones[i],local)
		solved=attitudes[i]
