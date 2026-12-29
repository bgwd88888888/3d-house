extends RefCounted
## Delayed thunderbolts and ground waves. All warnings share the damage geometry.
const Enemy=preload("res://behaviour/sentinel.gd")
var fields: Array[Dictionary]=[]
var clock:=0.
var sequence:=0

func clear() -> void:
	fields.clear()
	clock=0
	sequence=0

func _add(point: Vector3,wide: float,wind: float,damage: float,wave:=false,element:="lightning") -> void:
	sequence+=1
	fields.append({"id":sequence,"p":point,"r":wide,"span":wind,"left":wind,"power":damage,"wave":wave,"element":element})

func follow(e: Enemy,hero: Vector3,center: Vector3,radius: float) -> void:
	if e.role_name=="luan":
		_feathers(e,hero,center,radius)
		return
	if e.role_name=="qilin":
		if e.attack in [1,3]:
			_add(e.pos,14.7,1.41,17.3*e.damage,true,"ice")
			if e.angry and e.attack==3:
				_add(e.pos,19.8,2.79,18.*e.damage,true,"ice")
		return
	if e.boss and e.attack==3:
		_add(e.pos,17.8,1.27,19.*e.damage,true)
	if not e.angry or e.attack==3:
		return
	var axis:=(hero-e.pos).normalized()
	if axis.length_squared()<.1:
		axis=Vector3.FORWARD
	axis.y=0
	var line:=axis.rotated(Vector3.UP,PI*.5) if e.attack==0 else axis
	for i in range(3):
		var q:=hero+line*(i-1)*4.81
		q.y=center.y
		if center.distance_to(q)<radius:
			_add(q,2.65,1.42+.21*i,18.6*e.damage)

func _feathers(e: Enemy,hero: Vector3,center: Vector3,radius: float) -> void:
	if e.attack==3:
		_add(e.pos,radius*1.62,1.96,16.8*e.damage,true,"plume")
		return
	if not e.angry and e.attack!=2: return
	var axis:=Vector3(-sin(e.yaw),0,-cos(e.yaw))
	var count:=5 if e.angry else 3
	for i in count:
		var k:=i-(count-1)*.5
		var p:=hero+axis.rotated(Vector3.UP,PI*.5)*k*3.52-axis*absf(k)*1.4
		p.y=center.y
		if p.distance_to(center)<=radius:
			_add(p,2.26,1.32+.21*k,15.7*e.damage,false,"plume")

func progress(dt: float,hero: Vector3,events: Array) -> float:
	clock+=dt
	var wound:=0.
	for i in range(fields.size()-1,-1,-1):
		var part:=fields[i]
		var flat:=Vector2(hero.x-part.p.x,hero.z-part.p.z).length()
		var then: float=part.left
		part.left-=dt
		if part.wave:
			var ring: float=part.r*(1.-part.left/part.span)
			if flat>part.r*(1.-then/part.span) and flat<=ring and hero.y-part.p.y<.74:
				wound=maxf(wound,part.power)
		elif part.left<=0:
			if flat<=part.r:
				wound=maxf(wound,part.power)
			events.append(["bolt",part.p,part.r,part.element])
		if part.left<=0:
			fields.remove_at(i)
	return wound
