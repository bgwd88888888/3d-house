extends RefCounted
## A rigid drop on a free link. Gravity and the acceleration of the socket act
## in world space. Constrain the swing on the side facing the cheek.
const Rig=preload("res://actors/rig.gd")
var key: String
var side: float
var long_link: bool
var origin:=Vector3.INF
var speed:=Vector3.ZERO
var axis:=Vector3.DOWN
var spin:=Vector3.ZERO

func _init(tag: String,sign_: float) -> void:
	key=tag+("R" if sign_>0. else "L")
	side=sign_
	long_link=tag=="Hairpin"

func swing(rig: Rig,head: Transform3D,dt: float,wind: float) -> void:
	var sk:=rig.skeleton
	var joint: int=rig.ids[key]
	var rest:=sk.get_bone_rest(joint)
	var anchor:=head*rest.origin
	var frame:=head.basis.orthonormalized()
	if not origin.is_finite() or dt>.13 or anchor.distance_squared_to(origin)>1.:
		axis=Vector3.DOWN
		speed=Vector3.ZERO
		spin=Vector3.ZERO
	elif dt>.00001:
		var movement:=(anchor-origin)/dt
		var drift:=speed.lerp(movement,1.-exp(-dt*19.))
		var impulse:=(speed-drift).limit_length(dt*34.)
		speed=drift
		var length_:=.118 if long_link and side>0. else (.06 if long_link else .043)
		spin+=impulse.slide(axis)*(.314/length_)
		var force:=Vector3.DOWN*9.81+frame.z*(wind*(4.8 if long_link else 2.72))
		var ticks:=ceili(dt*114.)
		var h:=dt/ticks
		for i in ticks:
			spin+=h*(force.slide(axis)/length_-spin*(7.33 if long_link else 11.24))
			axis=(axis+spin*h).normalized()
			spin=spin.slide(axis)
	origin=anchor
	var local:=frame.transposed()*axis
	local.x=side*clampf(local.x*side,-.163 if long_link else -.087,.595)
	local.y=minf(-.545,local.y)
	local.z=clampf(local.z,-.43,.747)
	local=local.normalized()
	axis=frame*local
	sk.set_bone_pose_rotation(joint,Quaternion(Vector3.DOWN,local))
