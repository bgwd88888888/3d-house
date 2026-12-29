extends RefCounted
## The lead foot and hips start a cut, the shoulder follows, the edge arrives last.
## Angles are in character space, measured from the opponent (-Z).
var weight:=0.
var waist:=0.
var chest:=0.
var shoulder:=Vector3.ZERO
var elbow:=Vector3.ZERO
var counter:=Vector3.ZERO
var pitch:=0.
var dip:=0.
var lead:=0.
var spin:=0.
var blade:=Vector3.FORWARD
var flourish:=0.
var prior:=""
var last_phase:=0.
var linking:=false

func _transition(action: String,p: float,active: bool) -> float:
	# Preserve the outgoing pose at a combo cancel. The cumulative weight of
	# the incoming pose follows one smooth curve, independent of frame rate.
	if action!=prior or p<last_phase:
		linking=active and prior in ["cut","burst","throw"] and weight>.248
		last_phase=0.
	prior=action
	var start:=smoothstep(.0,.239,last_phase)
	var end:=smoothstep(.0,.239,p)
	last_phase=p
	if not linking or start>=.999: return 1.
	return clampf((end-start)/(1.-start),0.,1.)

func advance(action: String,p: float,combo: int,dt: float) -> void:
	var strike:=action=="cut"
	var toss:=action=="throw"
	var storm:=action=="burst"
	var signum:=-1. if combo==1 else 1.
	var heavy:=combo==2 and strike
	var active:=strike or toss or storm
	var mixin:=_transition(action,p,active)
	var entry:=1. if linking else smoothstep(.0,.159,p)
	var release:=1.-smoothstep(.649,1.,p)
	var power:=entry*release if active else 0.
	var torso:=smoothstep(.051,.509,p)
	var arm:=smoothstep(.09,.556,p)
	var advance: float=[.02,.047,.016][combo] if strike else 0.
	var edge_time:=p+advance*smoothstep(.035,.251,p)
	var swing:=smoothstep(.133,.518,edge_time) if heavy else smoothstep(.163,.556,edge_time)
	var lunge:=sin(PI*arm)
	var windup:=lerpf(-.781,.837,torso)*signum
	var yaw:=lerpf(-1.85,1.955,swing)*signum
	var raise:=lerpf(.412,-.31,swing)*signum
	if strike: raise+=(-.112 if combo==0 else .176)*sin(PI*swing)
	var height:=lerpf(.39,-.17,arm)*signum
	var amount:=.95
	var drop:=.045+.075*torso+.039*lunge
	var roll:=.0
	var reach:=.83+.59*lunge+height
	if heavy:
		windup=lerpf(-.73,.579,torso)
		yaw=lerpf(-.653,.294,swing)
		raise=lerpf(1.424,-.676,swing)
		reach=lerpf(2.37,.584,arm)+lunge*.288
		drop=.036+.163*smoothstep(.247,.49,p)
		amount=.58
		roll=-.186*torso
	elif toss:
		windup=lerpf(-.51,.79,smoothstep(.0,.215,p))-.71*smoothstep(.62,.958,p)
		reach=1.31+.26*cos(p*TAU)
		lunge=1.-.64*smoothstep(.38,.91,p)
		drop=.089
	elif storm:
		# One complete pirouette. An integer turn at the end leaves no snap.
		var turn:=smoothstep(.124,.725,p)
		var k:=.5-.5*cos(PI*turn)
		windup=lerpf(-.81,.69,smoothstep(.04,.367,p))
		yaw=lerpf(-1.58,1.52,smoothstep(.16,.65,p))
		reach=1.57-.76*sin(PI*k)
		raise=.84*cos(p*TAU)
		drop=.124+.067*cos(p*TAU)
		roll=-.089
		lunge=.76
		spin=TAU*turn
	if not storm:
		spin=lerp_angle(spin,0.,1.-exp(-dt*22.))
		if absf(angle_difference(spin,.0))<.001: spin=0.
	var blend:=minf(mixin,1.-exp(-dt*(54. if active else 15.6)))
	weight=lerpf(weight,power,blend)
	dip=lerpf(dip,power*drop,blend)
	lead=lerpf(lead,power*(.34+.66*torso),blend)
	waist=lerpf(waist,windup*power,blend)
	chest=lerpf(chest,(lerpf(-.48,.57,arm)*signum+windup*.44)*power,blend)
	pitch=lerpf(pitch,roll*power,blend)
	flourish=lerpf(flourish,signum*power,blend)
	if not active: return
	var cross_body:=lerpf(-.19,.519,arm)*signum*amount
	var wing:=.43+.37*absf(cos(PI*arm))*amount
	shoulder=shoulder.lerp(Vector3(reach,cross_body,wing),mixin)
	elbow=elbow.lerp(Vector3(lerpf(.979,.173,lunge),-.25+cross_body*.5,-.168),mixin)
	counter=counter.lerp(Vector3(lerpf(.31,-1.12,torso),.27*signum,-.62-.616*sin(PI*arm)),mixin)
	var edge:=Vector3(-sin(yaw)*cos(raise),sin(raise),-cos(yaw)*cos(raise))
	blade=blade.slerp(edge,mixin).normalized() if mixin<1. else edge
