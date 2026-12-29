extends RefCounted
## Inextensible silk centreline, pinned to a shoulder or cuff. Particle positions
## are in a translating, non-rotating frame. A fast turn leaves the hem behind.
const Rig=preload("res://actors/rig.gd")
var tag: String
var side: float
var cuff: bool
var joints:=PackedInt32Array()
var points:=PackedVector3Array()
var aims:=PackedVector3Array()
var velocity:=PackedVector3Array()
var rest:=.0
var socket:=Transform3D.IDENTITY
var parent: int
var origin:=Vector3.INF
var travel:=Vector3.ZERO
var clock:=.0

func _init(sign_: float,short_: bool) -> void:
	side=sign_
	cuff=short_
	tag=("Sleeve" if cuff else "Silk")+("R" if side>.0 else "L")

func _bind(rig: Rig) -> void:
	var bone:=0
	while rig.ids.has(tag+str(bone)):
		joints.append(rig.ids[tag+str(bone)])
		bone+=1
	var sk:=rig.skeleton
	socket=sk.get_bone_rest(joints[0])
	parent=sk.get_bone_parent(joints[0])
	rest=sk.get_bone_rest(joints[1]).origin.length()
	points.resize(bone)
	aims.resize(bone)
	velocity.resize(bone)
	velocity.fill(Vector3.ZERO)

func _breeze(t: float,lift: float,turn: float,air: float) -> Vector3:
	var phase:=clock-8.28*t+side*1.91
	var pulse:=sin(phase)+.35*sin(clock*1.54-t*11.81)
	var ripple:=sin(phase*.63+1.28)
	var slack:=cos(t*7.813-side*.82)
	var path: Vector3
	if cuff:
		path=Vector3(side*(.473+.275*pulse)-turn*.309,-1.+.323*ripple,.46+.504*t)
	else:
		var fan:=1.-smoothstep(.08,.312,t)
		var tail:=smoothstep(.483,.978,t)
		var arch:=sin(t*8.173+side*1.014+.241*sin(clock*.53))
		var x:=.615*fan+.519*arch+.289*pulse+.23*tail
		var y:=-.812+fan*(.421-.313*side)+tail*(.731+.36*ripple)+.406*pulse
		path=Vector3(x*side-turn*(.213+t*.461),y,.539+.269*slack+.117*t)
	var wake:=Vector3(side*(.19+.192*pulse)-turn*(.314+.257*t),.316*pulse+air*.088-.22*t,1.)
	return path.normalized().lerp(wake,lift*(.64 if cuff else .58+.406*smoothstep(.0,.33,t))).normalized()

func _shape(root: Basis,anchor: Vector3,lift: float,turn: float,air: float) -> void:
	aims[0]=anchor
	for i in range(1,joints.size()):
		var u:=(i-.5)/(joints.size()-1.)
		aims[i]=aims[i-1]+root*_breeze(u,lift,turn,air)*rest

func _clear(point: Vector3,t: float) -> Vector3:
	var avoid:=smoothstep(.08,.294,t)
	var radius: float
	if cuff:
		radius=.258+.117*smoothstep(1.,.67,point.y)
	else:
		radius=.203+.162*smoothstep(1.19,.68,point.y)
	if point.y>1.487: radius=.169
	var radial:=Vector2(point.x,point.z)
	if radial.length_squared()<radius*radius and avoid>0.:
		var normal:=(radial+Vector2(.046*side,.0)).normalized()
		radial=radial.lerp(normal*radius,avoid)
		point.x=radial.x
		point.z=radial.y
	return point

func _floor(link: Vector3,height: float) -> Vector3:
	# Ease from falling to trailing as the fabric comes within two links
	# of the ground, leaving room for the scalloped edge below the spine.
	var room:=clampf((height-.126)/(2.4*rest),.0,1.)
	if link.y>=-room: return link
	var edge:=Vector3(link.x,0.,link.z)
	if edge.length_squared()<.0001: edge=Vector3.BACK
	return edge.normalized()*sqrt(1.-room*room)+Vector3.DOWN*room

func _advance(root: Basis,dt: float,impulse: Vector3) -> void:
	var count:=joints.size()
	var back:=root.transposed()
	var ticks:=maxi(1,ceili(dt*92.))
	var h:=dt/ticks
	var old_anchor:=points[0]
	for substep in ticks:
		var old_point:=points[0]
		points[0]=old_anchor.lerp(aims[0],(substep+1.)/ticks)
		var previous:=Vector3.ZERO
		for i in range(1,count):
			var t:=float(i)/(count-1.)
			var tangent:=(points[i]-old_point).normalized()
			old_point=points[i]
			if substep==0: velocity[i]+=impulse*smoothstep(.0,.64,t)*(2.54/count)
			var rate:=lerpf(29.,11.46,sqrt(t))*(1.244 if cuff else 1.)
			var offset:=(aims[i]-points[i]).limit_length(.329)
			var segment:=aims[i]-aims[i-1]
			var lift:=root*_clear(back*points[i],t)-points[i]
			var error:=segment-tangent*rest+offset*.156+lift*1.35
			var force:=error*rate*rate-velocity[i]*(rate*1.41)
			velocity[i]=(velocity[i]+h*force).slide(tangent).limit_length(2.24)
			var link:=(tangent+velocity[i]*h/rest).normalized()
			# Adjacent folds share a tangent. Without a bend limit a braking
			# arm can turn a single link inside out, twisting the entire cuff.
			if i>1:
				var flex:=.571 if cuff else .643
				var bend:=previous.angle_to(link)
				if bend>flex: link=previous.slerp(link,flex/bend).normalized()
			link=_floor(link,points[i-1].y)
			previous=link
			points[i]=points[i-1]+link*rest

func _write(sk: Skeleton3D,root: Basis,base: Basis) -> void:
	var back:=root.transposed()
	var prev:=base.orthonormalized().get_rotation_quaternion()
	for i in joints.size():
		var a:=points[maxi(i-1,0)]
		var b:=points[mini(i+1,joints.size()-1)]
		var axis:=back*(b-a).normalized()
		var t:=float(i)/(joints.size()-1.)
		var phase:=clock*.913+1.1*side-t*6.537
		var roll:=side*(.673 if cuff else .393)+sin(phase)*(.742+.307*t)+.756*cos(t*7.16-side*.36)
		var orient:=Quaternion(Vector3.DOWN,axis)*Quaternion(Vector3.DOWN,roll)
		sk.set_bone_pose_rotation(joints[i],(prev.inverse()*orient).normalized())
		prev=orient

func step(rig: Rig,dt: float,wind: float,turn: float,air: float) -> void:
	if joints.is_empty(): _bind(rig)
	var sk:=rig.skeleton
	var root:=sk.global_basis.orthonormalized()
	var base:=sk.get_bone_global_pose(parent)
	var anchor:=root*(base*socket.origin)
	clock=fposmod(clock+dt*(2.1+.139*side+wind*3.219),TAU*1000.)
	_shape(root,anchor,wind,turn,air)
	if not origin.is_finite() or dt>.132 or origin.distance_squared_to(sk.global_position)>4.:
		points=aims.duplicate()
		velocity.fill(Vector3.ZERO)
		travel=Vector3.ZERO
	elif dt>0.:
		# A change in world velocity moves the attachment ahead of the silk.
		# Filter sub-frame physics steps so a stationary camera cannot add wind.
		var measured:=((sk.global_position-origin+(anchor-points[0])*.68)/dt).limit_length(32.)
		var drift:=travel.lerp(measured,1.-exp(-dt*16.))
		var impulse:=(travel-drift)*(.258 if cuff else .372)
		_advance(root,dt,impulse.limit_length(dt*43.))
		travel=drift
	origin=sk.global_position
	_write(sk,root,base.basis)
