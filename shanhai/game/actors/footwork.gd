extends RefCounted
## Two-bone IK in rider space. One gait cycle is two footfalls.
const Rig=preload("res://actors/rig.gd")
const Motion=preload("res://actors/performance.gd")
var stance:=preload("res://actors/stance.gd").new()
var leg:=preload("res://actors/limb.gd").new()
var track: Motion
var cycle:=.0
var heading:=Vector2(0,1)
var lateral:=0.
var pace:=0.
var jog:=0.
var step_time:=.235
var support:=.0
var flight:=.0
var takeoff:=.0
var step_in:=.0
var transfer:=.0
var leap:=.0
var landing:=0.
var evade:=0.
var stride:=0.
var compression:=0.
var swing_side:=0.
var last_air:=false
var last_leap:=false
var drive:=.0
var pitch:=0.
var turning:=0.
var last_yaw:=0.
var last_speed:=0.
var initialized:=false
var knees: Array[Vector3]=[Vector3.ZERO,Vector3.ZERO]
var heels: Array[Vector3]=[Vector3.ZERO,Vector3.ZERO]
var ankles: Array[Vector3]=[Vector3.INF,Vector3.INF]
var ankle_step:=0.
var pivot:=.0
var beat:=-1
var span:=0.

func advance(dt: float,velocity: Vector3,yaw: float,action: String,p: float,air: bool) -> void:
	ankle_step=dt*8.771
	var delta:=clampf(dt,.0001,.08)
	var motion:=Vector2(velocity.x,-velocity.z)
	var speed:=motion.length()
	var change:=1.-exp(-delta*18.)
	var jump:=action=="jump"
	if initialized and dt<.17:
		turning=lerpf(turning,clampf(angle_difference(last_yaw,yaw)/delta,-6.,6.),1.-exp(-delta*10.))
		pitch=lerpf(pitch,clampf((speed-last_speed)/delta,-27.,27.)/27.,1.-exp(-delta*16.))
		if last_air and not air or last_leap and not jump:
			landing=1.
		if air and not last_air:
			takeoff=1.
	else:
		turning=0.
		pitch=0.
		landing=0.
		takeoff=0.
	initialized=true
	last_yaw=yaw
	last_speed=speed
	last_air=air
	last_leap=jump
	if speed>.24:
		heading=heading.lerp(motion.normalized(),change).limit_length()
	lateral=lerpf(lateral,clampf(velocity.x*.18,-1,1),change)
	flight=lerpf(flight,float(air),1.-exp(-dt*(6.73 if air else 9.49)))
	takeoff=maxf(.0,takeoff-dt*2.29)
	landing=maxf(0.,landing-dt*2.84)
	transfer=sin(PI*pow(1.-takeoff,.667))
	var cutting:=action in ["cut","burst"]
	var turn:=smoothstep(.045,.27,p)*(1.-smoothstep(.665,.847,p))
	pivot=lerpf(pivot,turn if action=="burst" else 0.,change)
	var lead:=smoothstep(.017,.174,p)*(1.-smoothstep(.174,.393,p))
	step_in=lerpf(step_in,lead if cutting else .0,1.-exp(-dt*31.))
	leap=lerpf(leap,smoothstep(.0,.29,p)*(1.-smoothstep(.71,1.,p)) if jump else 0.,change)
	var spring:=sin(PI*pow(p,.66)) if action=="evade" else 0.
	evade=lerpf(evade,spring,1.-exp(-delta*28.))
	var walk:=not air and not jump and action not in ["down","cut","burst","evade","hurt"]
	var want:=speed if walk else 0.
	drive=lerpf(drive,want,change)
	pace=lerpf(pace,smoothstep(.025,1.39,want),change)
	jog=smoothstep(2.3,4.82,drive)
	# A planted sole travels backwards exactly speed / cadence * stance in local
	# coordinates. Shorten the stance for sprinting, leaving a real aerial phase.
	var cadence:=lerpf(clampf(drive/1.361,.66,1.29),clampf(drive/3.095,1.38,2.065),jog)
	span=drive/cadence
	step_time=lerpf(.508,.235,jog)
	support=minf(.43,drive/cadence*step_time*.5)
	cycle=fposmod(cycle+dt*cadence*pace,1.)
	stride=cos(TAU*(cycle+.026))*pace
	swing_side=cos(TAU*(cycle-.111))*pace
	compression=(.5+.5*cos(TAU*2.*(cycle-.105)))*pace

func drop() -> float:
	var jog_dip:=.083+.047*compression+.017*absf(stride)
	var recoil:=sin(PI*pow(1.-landing,.62))
	return lerpf(.012,jog_dip,pace)+.115*leap+.138*recoil+.183*evade+.061*transfer

func _footstep(phase: float) -> Vector3:
	var roll:=0.
	var lift:=0.
	var forward:=0.
	if phase<step_time:
		var k:=phase/step_time
		forward=(1.-2.*k)*support
		roll=lerpf(.139,-.485,smoothstep(.05,1.,k))
		lift=.067*maxf(0.,-roll)+.007*(1.-k)
	else:
		var swing:=(phase-step_time)/(1.-step_time)
		var reach:=smoothstep(.19,.93,swing)
		var kick:=sin(PI*pow(swing,.75))
		forward=lerpf(-support,support,reach)-.112*sin(swing*TAU)*jog
		lift=(.089+.361*jog)*pow(maxf(0.,kick),1.62)+.032*(1.-swing)+.007*swing
		roll=-.485-.694*jog*sin(PI*smoothstep(0,.73,swing))+.624*smoothstep(.19,.86,swing)
	return Vector3(forward,lift*pace,roll*pace)

func _recorded_foot(index: int,base: float) -> Vector3:
	var point:=track.foot_at(index,base)
	var timing:=fposmod(cycle-.5*index+.5,1.)-.5
	var run:=jog
	var contact:=lerpf(.239,.083,run)
	var transfer_weight: float=track.moving*(1.-smoothstep(contact,contact+lerpf(.083,.08,run),absf(timing)))
	var straight:=smoothstep(.6,.99,heading.y)
	point.z=lerpf(point.z,span*timing,transfer_weight*straight*.887)
	var height:=point.y-base
	height*=smoothstep(.006,.031,height)*(1.-transfer_weight)
	# On a slow step the descending heel can be low while still travelling
	# forwards. Delay the lock until that swing has cleared the standing leg.
	height=maxf(height,.046*smoothstep(.227,.3,absf(timing))*(1.-run)*track.moving)
	point.y=base+height
	return point

func plant(rig: Rig,s: float,cold: bool,ready: float,repose: float,guard: float,blade: float,fall: float,dive: float) -> void:
	var side:="R" if s>0 else "L"
	var phase:=fposmod(cycle+.5*step_time+(.5 if s<0 else .0),1.)
	var step:=_footstep(phase)
	var reach:=.042+.078*repose-.199*guard-.233*ready-.245*blade
	var x:=s*((.147 if cold else .12)+.093*guard+.081*evade+.08*ready-.027*pace)
	var z:=-s*reach*(1.-pace)+step.x*(-heading.y)+leap*s*.209
	x+=step.x*heading.x+evade*(.206*s-.09*lateral)
	z+=.145*s*evade
	var ankle_height:=.122 if cold else .091
	var lift:=step.y+leap*(.266-.125*s)+.091*fall+evade*(.159+.061*s)
	lift+=step_in*(.076 if s<0 else .013)
	if s<0: z-=.089*step_in
	var target:=Vector3(x,ankle_height+lift,z)
	if pivot>.0:
		var centre:=Vector3(.034,ankle_height,.024)
		var sweep:=Vector3(-.304,ankle_height+.165,.181)
		target=target.lerp(centre if s>0 else sweep,pivot)
	target=target.lerp(Vector3(s*.019,ankle_height-.016+.118*dive,-.187+.313*s+.164*dive),flight)
	target.y+=transfer*(.209-.12*s)
	target.z-=transfer*.115
	var index:=0 if s>0 else 1
	var trace:=track.knee_at(index)
	var weight:=track.leg_weight()
	target=target.lerp(_recorded_foot(index,ankle_height),weight)
	target=stance.support(index,target,ankle_height)
	if stance.fixed[index] and track.moving>.43 and target.y-ankle_height<.011 and not stance.fixed[1-index]:
		beat=index
	if not stance.fixed[index] and ankles[index].is_finite():
		target=ankles[index].move_toward(target,ankle_step)
	ankles[index]=target
	var hips:=rig.skeleton.get_bone_global_pose(rig.ids["Hips"])
	var root:=hips*rig.skeleton.get_bone_rest(rig.ids["Thigh"+side]).origin
	var pole:=Vector3((.115 if cold else .246)*s+flight*(.52*s-.68)+heading.x*pace*.61,0,-1)
	pole.x=lerpf(pole.x,trace.x+.085*s,.76*weight)
	var thigh:=rig.skeleton.get_bone_rest(rig.ids["Shin"+side]).origin
	var shin:=rig.skeleton.get_bone_rest(rig.ids["Foot"+side]).origin
	leg.solve(target-root,pole,thigh,shin)
	var q:=Quaternion(thigh.normalized(),leg.hinge.normalized())
	var q2:=Quaternion(shin.normalized(),(leg.tip-leg.hinge).normalized())
	rig.skeleton.set_bone_pose_rotation(rig.ids["Thigh"+side],hips.basis.get_rotation_quaternion().inverse()*q)
	rig.skeleton.set_bone_pose_rotation(rig.ids["Shin"+side],q.inverse()*q2)
	var toe:=step.z*maxf(.18,heading.y)-.554*leap-.391*evade-.279*transfer-.16*step_in
	var toe_yaw:=lerpf(-s*.126-.47*heading.x*pace,.46+.32*s,flight)
	toe=lerpf(toe,trace.y,weight*.84)
	if stance.active:
		var raised:=maxf(.0,target.y-ankle_height)+.003
		toe=clampf(toe,-atan2(raised,.154),atan2(raised,.059))
	toe_yaw=lerpf(toe_yaw,clampf(trace.z,-.466,.466),weight*.64)
	var ankle:=Quaternion.from_euler(Vector3(toe,toe_yaw,0))
	rig.skeleton.set_bone_pose_rotation(rig.ids["Foot"+side],q2.inverse()*ankle)
	var local:=hips.basis.inverse()
	knees[index]=local*(root+leg.hinge-hips.origin)
	heels[index]=local*(root+leg.tip-hips.origin)
