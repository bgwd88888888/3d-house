extends "res://world/showcase.gd"
const Rider = preload("res://actors/traveller.gd")
const Tint=preload("res://render/radiance.gd")
var flying:=false
var drill:=preload("res://actors/drill.gd").new()
var arc:=preload("res://render/comets.gd").new()
var soles:=preload("res://render/soles.gd").new()
var extension:=.0
var reach:=.0

func _init() -> void:
	key_shadow=false
	add_child(arc)
	add_child(soles)

func dress(index: int) -> void:
	arc.strips.clear()
	var rider:=Rider.new(index)
	rider.feet.stance.studio=true
	mount(rider)

func rehearse(walking:=false) -> void:
	flying=false
	close_up=false
	drill.start(not drill.running or drill.walking!=walking,walking)

func ride() -> void:
	drill.start(false)
	flying=not flying

func _frame(dt: float) -> void:
	var rider:=model as Rider
	drill.advance(dt)
	var action:=drill.action()
	var combo:=drill.combo()
	# Releasing a key halfway through a step must not teleport the rider.
	extension=move_toward(extension,drill.step(),dt*1.72)
	reach=move_toward(reach,drill.overhead(),dt*3.26)
	rider.altitude=move_toward(rider.position.y,drill.lift(),dt*7.32)
	rider.position=-rider.basis.z*extension+Vector3.UP*rider.altitude
	rider.feet.stance.studio_travel=drill.distance+Vector3.FORWARD*extension
	var offset:=angle_difference(rider.rotation.y,PI)
	var interest:=(1.-smoothstep(.51,1.221,absf(offset)))*(1.-drill.weight)*float(not flying)
	rider.glance=Vector2(.32*offset,.024)*interest
	rider.expression.intent=Vector2(.97*offset,.071)*interest
	rider.expression.relief=interest*.23
	var motion:=Vector3.FORWARD*21. if flying else drill.velocity
	rider.pose(clock,dt,motion.length(),flying,.09,.032,action,drill.phase(),combo,0.,motion)
	soles.plant(rider,0)
	drill.footfall(rider.feet.beat)
	if action in ["cut","burst"] and dt<.15:
		var pose:=rider.sword.global_transform
		arc.sample(pose*Vector3(0,0,-.29),pose*Vector3(0,0,-1.47),Tint.GOLD if combo==2 else Tint.JADE,.181)
	arc.step(dt,camera)
	_frame_subject(rider)

func _frame_subject(rider: Rider) -> void:
	# Keep the floor under the soles. Pull back ahead of the overhead cut
	# instead of chasing the sword tip with the camera during the slash.
	var height:=.911+.221*drill.framing+rider.altitude*.529+.376*reach
	var depth:=3.967+rider.flight*.61+drill.framing*.987+1.379*reach
	var h:=lerpf(height,1.488,zoom)-rider.flight*(.071+.197*zoom)
	var focus:=rider.position*lerpf(.177,1.,zoom)+Vector3(0,h-rider.hip*zoom,.0)
	focus+=Basis(Vector3.UP,rider.rotation.y)*rider.bone_at("Head")*Vector3(zoom,0,zoom)
	var lens:=lerpf(2.218,1.,zoom)
	camera.fov=rad_to_deg(2.*atan(tan(deg_to_rad(15.5))/lens))
	compose(focus,lerpf(.189,.035,zoom),lerpf(depth,1.393,zoom)*lens)
