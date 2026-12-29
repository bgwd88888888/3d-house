extends RefCounted
## Orbit the frozen rig, using its animated bone positions as portrait anchors.
const Field=preload("res://world/playfield.gd")
const Journey=preload("res://behaviour/journey.gd")
const Atlas=preload("res://world/atlas.gd")
const HEADS:={"qilin":"Head","luan":"Crown"}
var field: Field
var game: Journey
var start: Transform3D
var lens: float
var subject: Node3D
var opponent: Node3D
var portrait:=false
var angle:=.0
var pitch:=.0
var roll:=.0
var range_m:=.0
var pan:=Vector2.ZERO
var aiming:=Vector3.ZERO
var dirty:=false

func _init(scene: Field,session: Journey) -> void:
	field=scene
	game=session
	start=field.camera.transform
	lens=field.camera.fov
	var foe:=game.duel.focus
	if foe and foe.hp>0:
		opponent=field.enemies.fighters.get(foe.id)
	reset()

func reset() -> void:
	subject=field.hero
	portrait=false
	roll=0
	pan=Vector2.ZERO
	aiming=subject.position+Vector3.UP
	var delta:=start.origin-aiming
	range_m=maxf(.05,delta.length())
	pitch=asin(clampf(delta.y/range_m,-1.,1.))
	angle=atan2(delta.x,delta.z)
	dirty=false
	restore()

func restore() -> void:
	field.camera.transform=start
	field.camera.fov=lens
	field.camera.focus_at(0.)
	if game.logbook.stage in [5,6]:
		field.temple.clear_view(start.origin,game.rider.pos)

func compose(close: bool,swap:=false) -> void:
	if swap and opponent:
		subject=opponent if subject==field.hero else field.hero
	portrait=close
	pan=Vector2.ZERO
	roll=0.
	var id: String="rider" if subject==field.hero else game.duel.focus.role_name
	var actor: Node3D=subject.actor if id=="tutor" else subject
	var rider:=id in ["rider","tutor"]
	var height:=actor.global_basis.get_scale().y
	var head: String="Head" if rider else HEADS.get(id,"Mask")
	if close:
		aiming=actor.pivot.to_global(actor.bone_at(head))
		aiming.y+=height*(.034 if rider else .18)
		range_m=height*(1.036 if rider else (4.81 if id=="boss" else 5.57))
	else:
		aiming=subject.position+Vector3.UP*height*(.94 if rider else (3.06 if id=="luan" else 2.52))
		range_m=height*(3.64 if rider else (14.95 if id=="luan" else 11.04))
	field.camera.fov=34.
	angle=subject.rotation.y+PI-.418
	pitch=.041 if close else .15
	dirty=true

func turn(motion: Vector2) -> void:
	angle=wrapf(angle-motion.x,-PI,PI)
	pitch=clampf(pitch+motion.y,-1.37,1.439)
	dirty=true

func zoom(factor: float) -> void:
	range_m=clampf(range_m*factor,.358 if subject==field.hero else .98,49.)
	dirty=true

func shift(move: Vector2,tilt: float) -> void:
	pan=(pan+move*maxf(.5,range_m)).limit_length(19.)
	roll=clampf(roll+tilt,-.84,.84)
	dirty=true

func present() -> void:
	if not dirty: return
	dirty=false
	var axis:=Basis.from_euler(Vector3(-pitch,angle,0))
	var center:=aiming+axis.x*pan.x+Vector3.UP*pan.y
	var point:=center+axis.z*range_m
	var stage:=game.logbook.stage
	if stage in [5,6]:
		point.y=maxf(.134,point.y)
		field.temple.clear_view(point,center)
	elif stage!=4:
		point.y=maxf(Atlas.surface(point)+.126,point.y)
		point=game.travel.hull.eye(center,point)
	if point.distance_squared_to(center)<.007: return
	var forward:=(center-point).normalized()
	if absf(forward.y)>.999: return
	field.camera.position=point
	field.camera.focus_at(point.distance_to(center) if portrait else 0.)
	field.camera.look_at(center)
	field.camera.rotate_object_local(Vector3.BACK,roll)
