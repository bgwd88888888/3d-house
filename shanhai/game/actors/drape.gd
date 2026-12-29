extends RefCounted
## Damped joints independently transport the motion of hair, silk ties and coat.
const Rig=preload("res://actors/rig.gd")
const Feet=preload("res://actors/footwork.gd")
const Form=preload("res://actors/sword_form.gd")
const Ribbon=preload("res://actors/ribbon.gd")
const Silk=preload("res://actors/silk_strip.gd")
const Hem=preload("res://actors/hem.gd")
const Pendant=preload("res://actors/pendant.gd")
var drops: Array[Pendant]=[Pendant.new("Hairpin",1.),Pendant.new("Hairpin",-1.),Pendant.new("Earring",1.),Pendant.new("Earring",-1.)]
var seams: Array[Hem]=[Hem.new("LapR"),Hem.new("LapL"),Hem.new("HemR"),Hem.new("HemL")]
var chiffon: Array[Silk]=[Silk.new(1.,false),Silk.new(-1.,false),Silk.new(1.,true),Silk.new(-1.,true)]
var ribbons: Array[Ribbon]=[Ribbon.new("Scarf0_",12),Ribbon.new("Scarf1_",12)]
var ponytail:=Ribbon.new("Hair",8,1.186)
var loose: Array[Ribbon]=[Ribbon.new("LockR",8,.918),Ribbon.new("LockL",8,.854)]
var angle: Array[Vector3]=[]
var velocity: Array[Vector3]=[]
var last_torso:=0.
var flourish:=0.
var first:=true
var hem_phase:=.0
var ribbon_phase:=.0

func _init() -> void:
	angle.resize(9)
	velocity.resize(9)
	angle.fill(Vector3.ZERO)
	velocity.fill(Vector3.ZERO)

func _follow(i: int,target: Vector3,hz: float,dt: float) -> Vector3:
	if first or dt>.165:
		velocity[i]=Vector3.ZERO
		angle[i]=target
		return target
	var steps:=maxi(1,ceili(dt*117.))
	var h:=dt/steps
	for _step in steps:
		var force:=(target-angle[i])*hz*hz-velocity[i]*(hz*1.34)
		velocity[i]+=force*h
		angle[i]+=velocity[i]*h
	return angle[i]

func animate(rig: Rig,t: float,dt: float,foot: Feet,form: Form,wind: float,bank: float,cold: bool) -> void:
	var flight:=foot.flight
	var trail:=minf(1.,maxf(foot.pace*lerpf(.146,.563,foot.jog),wind)+foot.evade*.69+foot.leap*.168)
	var torso:=form.spin+form.waist+form.chest
	var rate:=angle_difference(last_torso,torso)/maxf(dt,.001) if not first else .0
	last_torso=torso
	flourish=lerpf(flourish,clampf((rate+foot.turning)*.069,-1.,1.),1.-exp(-dt*12.))
	var pull:=clampf(-bank*.71+foot.lateral*.34-flourish*.67,-1.,1.)
	var gust:=.54*sin(1.57*t)+.33*sin(2.56*t+.38)+.13*cos(5.78*t)
	var lag:=foot.pitch*.136+foot.landing*.193
	var air:=.5*(foot.leap+foot.evade)+.17*absf(flourish)
	var drive:=clampf(trail+air*.31+foot.pivot*.463,0.,1.)
	# Accumulate phase. Multiplying elapsed game time by changing airspeed
	# would make a slow turn snap the cloth after a few minutes of play.
	hem_phase=fposmod(hem_phase+dt*(3.86+5.42*drive),TAU)
	ribbon_phase=fposmod(ribbon_phase+dt*(3.58+trail*6.72),TAU*1000.)
	var hair:=_follow(0,Vector3(-.093-trail*.678-lag,.27*pull,.261*pull+.136*gust),15.4,dt)
	for i in 8:
		var q:=float(i)/7.
		var length:=.0 if i==0 else (.351 if i==1 else .108)
		var ripple:=sin(4.35*t-i*.756)*(.014+.036*trail)
		ponytail.bends[i]=Vector3(hair.x*length+ripple,hair.y*.136,hair.z*length+.029*sin(3.24*t-5.*q))
	ponytail.follow(rig,dt)
	var head:=rig.skeleton.global_transform*rig.skeleton.get_bone_global_pose(rig.ids.Head)
	for drop in drops: drop.swing(rig,head,dt,trail)
	for j in loose.size():
		var sign_:=1. if j==0 else -1.
		for i in 8:
			var tip:=smoothstep(.083,.95,i/7.)
			var lift:=(.018+.042*trail)*sin(3.764*t-i*.81+j*1.217)
			var sway:=.033*sign_+.047*sin(2.536*t-i*.66+j*2.)
			loose[j].bends[i]=ponytail.bends[i]+Vector3(lift,.027*sign_,sway)*tip
		loose[j].follow(rig,dt)
	for n in 2:
		var s:=1. if n==0 else -1.
		var side:="R" if s>0 else "L"
		var knee:=foot.knees[n]
		var push:=maxf(.0,atan2(knee.z,maxf(.031,-knee.y)))*(1.-flight)
		var outside:=clampf(atan2(knee.x*s-.177,.125-knee.y),.0,.93)
		var swing:=_follow(n+1,Vector3(-drive*.847-.312*push-.081*air-.073*lag-.163*foot.jog,
				-.147*flourish+.097*pull,.108*s*drive-.118*pull),13.32-n*1.29,dt)
		var heel:=foot.heels[n]
		var clearance:=atan2(maxf(.0,heel.z-.233),maxf(.084,-heel.y))
		var drape:=clampf(minf(swing.x-.148*flight,-maxf(clearance,.68*push)),-1.069,.0)
		for i in 8:
			var u:=float(i)/7.
			var wave:=hem_phase-i*.87+n*.75
			var root:=i==0
			var k:=.73 if root else .043
			var spread:=s*(.026+.065*drive+.003*gust+.823*outside) if root else .0037*s
			var flap:=(.013+.03*drive)*sin(wave)*u
			rig.turn("Hem"+side+str(i),drape*k+flap,swing.y*k,spread+swing.z*k+.017*sin(wave+1.3)*u)
		var flex:=clampf(atan2(-knee.z-.074,.062-knee.y),.0,1.32)
		var extra:=_follow(5+n,Vector3(flex,.11*pull,outside),23.,dt)
		var flare:=maxf(outside,extra.z)*1.131
		# The thigh raises the upper folds. Below the knee the silk lags, then
		# drapes over the shin, even when the thigh is lifted near horizontal.
		var lift_angle:=maxf(flex,extra.x)
		var shin_angle:=atan2(maxf(0.,-heel.z-.143),maxf(.071,.076-heel.y))
		var fold:=maxf(.0,lift_angle-shin_angle)
		var lower:=_follow(7+n,Vector3(fold,.139*pull,.062*s*drive),17.3,dt)
		var bend:=minf(1.426,.648*fold+.401*lower.x+drive*lerpf(.217,.125,flight))
		for i in 6:
			var k:=.936 if i==0 else .013
			var u:=i*.2
			var arc:=smoothstep(.319,.877,u)-smoothstep(.319,.877,u-.2)
			var kick:=lift_angle*k-bend*arc
			var wave:=hem_phase-.758*i+n*1.078
			var w:=(.019+.061*drive)*u
			var sway:=lower.y*arc+extra.y*k+w*.431*sin(wave-.75)
			var fan:=s*(.006+flare*k)+w*.376*cos(wave)+lower.z*arc
			rig.turn("Lap"+side+str(i),kick-.006*drive+w*sin(wave),sway,fan)
		var lift:=.211+drive*.688+.086*air+.092*gust-.381*flight
		var flow:=_follow(n+3,Vector3(-lift-lag,.284*pull,.396*pull+.092*gust-(.092 if not cold else s*.035)),10.43+n*1.59,dt)
		ribbons[n].flutter(flow,ribbon_phase+n*1.487,.031+.031*drive)
		ribbons[n].follow(rig,dt)
	var clearance:=.058*flight if foot.last_air else (.153*foot.leap if foot.last_leap else .0)
	for seam in seams: seam.settle(rig,dt,clearance)
	for strip in chiffon:
		strip.step(rig,dt,minf(1.,drive*1.24+flight*.169),pull,flight)
	first=false
