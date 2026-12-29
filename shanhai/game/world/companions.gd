extends Node3D
## Bonded spirits follow the player outside combat, then reappear for the sword art.
const Atlas=preload("res://world/atlas.gd")
const Journey=preload("res://behaviour/journey.gd")
const Guardians=preload("res://world/guardians.gd")
const Spirit=preload("res://actors/spirit.gd")
const Occlusion=preload("res://render/occlusion.gd")
const Light=preload("res://render/radiance.gd")
const ROLES:=["qilin","luan"]
var friends: Dictionary={}
var shade: MeshInstance3D
var enabled:=true

func _create(id: int) -> Spirit:
	var pet:=Guardians.create(ROLES[id-8])
	add_child(pet)
	for skin in pet.hide_parts:
		skin.set_instance_shader_parameter("spirit",.78)
	if id==8:
		shade=Occlusion.spot(self,1.67,2.16,Vector3.ZERO,.71)
		Light.sigil(pet,Vector3.UP*.18,2.53,Color("64ebf88f"),2.)
	pet.visible=false
	friends[id]=pet
	return pet

func _place(pet: Spirit,pos: Vector3,yaw: float,weight: float,dt: float,fast: bool) -> void:
	var jump:=not pet.visible or pos.distance_squared_to(pet.position)>13.*13.
	var easing:=1.-exp(-dt*(21. if fast else 6.45))
	if jump:
		pet.position=pos
		pet.rotation.y=yaw
		pet.scale=Vector3.ONE*.004
	pet.position=pet.position.lerp(pos,easing)
	pet.rotation.y=lerp_angle(pet.rotation.y,yaw,easing)
	var scale_to:=lerpf(pet.scale.y,weight,1.-exp(-dt*(23. if fast else 10.)))
	pet.visible=scale_to>.012
	pet.scale=Vector3.ONE*maxf(.004,scale_to)

func _follow(pet: Spirit,game: Journey,id: int,dt: float) -> void:
	var a:=game.rider
	var t:=game.clock
	var flyer:=id==9
	var axis:=Basis(Vector3.UP,a.facing)
	var pace:=a.velocity.length()
	var target:=a.pos-axis.z*(.643+.101*pace)
	if flyer:
		target+=axis.x*(3.11+.37*sin(t*.713))+Vector3.UP*(.39+.34*sin(t*2.1)+a.velocity.y*.093)
		target.y=maxf(target.y,Atlas.surface(target)+.521)
	else:
		target-=axis.x*1.448
		target=game.travel.hull.resolve(a.pos,target,false)
		if Atlas.surface(target)==Atlas.BELOW:
			target=a.pos+axis.z*.95
		target.y=Atlas.surface(target)
	var far:=target.y==Atlas.BELOW
	var velocity:=0. if not pet.visible else target.distance_to(pet.position)*6.45
	var heading:=a.facing+.043*sin(t*1.11)
	if not flyer and velocity<.25: heading+=.437*sin(t*.74)
	_place(pet,pet.position if far else target,heading,0. if far else (.363 if flyer else .317),dt,flyer)
	if not flyer and pet.visible:
		var floor_y:=Atlas.surface(pet.position)
		if floor_y>Atlas.BELOW: pet.position.y=floor_y
	pet.pose(t,dt,minf(velocity,4.6),"hunt",.0,0,.0)

func _summon(pet: Spirit,game: Journey,id: int,dt: float) -> void:
	var a:=game.rider
	var k:=a.fraction()
	var flyer:=id==9
	var axis:=Basis(Vector3.UP,a.facing)
	var position_now:=a.pos-axis.z*lerpf(-1.2,6.73,k)
	position_now+=axis.x*(1.798 if flyer else -1.435)
	if flyer: position_now.y+=1.44+.75*sin(k*PI)
	var weight:=.402*smoothstep(0.,.18,k)*(1.-smoothstep(.72,1.,k))
	_place(pet,position_now,a.facing,weight,dt,true)
	pet.pose(game.clock,dt,4.12,"wind" if k<.426 else "strike",k/.426 if k<.426 else (k-.426)/.574,2 if flyer else 1,.0)

func observe(game: Journey,dt: float) -> void:
	var air:=game.rider.air
	var burst:=game.rider.state=="burst"
	var quiet:=not game.duel.active and not game.race.live and game.logbook.stage in [2,3,7]
	for id: int in [8,9]:
		var owns:=enabled and game.logbook.bonded(id)
		var travel:=quiet and (air==(id==9)) and game.route.current!=id and game.rider.hp>0
		if owns and (travel or burst):
			var pet: Spirit=friends[id] if friends.has(id) else _create(id)
			if burst: _summon(pet,game,id,dt)
			else: _follow(pet,game,id,dt)
		elif friends.has(id):
			var pet: Spirit=friends[id]
			if pet.visible:
				if not owns or game.duel.active or not quiet: pet.visible=false
				else: _place(pet,pet.position,pet.rotation.y,0.,dt,true)
	if shade:
		var pet: Spirit=friends[8]
		shade.visible=pet.visible
		shade.position=pet.position+Vector3.UP*.043
		shade.rotation.y=pet.rotation.y
		shade.scale=Vector3.ONE*pet.scale.y*3.1
