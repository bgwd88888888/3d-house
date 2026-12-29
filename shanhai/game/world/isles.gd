extends Node3D

const Garden=preload("res://world/gardens.gd")
const Atlas = preload("res://world/atlas.gd")
const Scenery = preload("res://world/props.gd")
const Weather = preload("res://render/weather.gd")

var props := Scenery.new()
var slate:=preload("res://render/terrain.gd").courtyard()
var rng := RandomNumberGenerator.new()
var sky: Weather
var shelves: Array[Node3D] = []
var bells: Array[Node3D] = []
var accents: Array[Node3D] = []
var astrolabe: Node3D
var inlay:=StandardMaterial3D.new()

func build(weather: Weather) -> void:
	sky = weather
	rng.seed = 90773
	_distant()
	props.place(self,"bridge",Vector3.ZERO)
	for i in Atlas.CENTRES.size():
		_island(i)
	for mark in Atlas.LANDMARKS:
		var building := props.place(shelves[mark[0]],mark[1],Vector3(mark[2],0,mark[3]),deg_to_rad(mark[4]),mark[5])
		if mark[1]=="gate": props.inscribe(building,Atlas.NAMES[mark[0]])
		if mark[1]=="gate" and mark[0] in [0,1]:
			props.place(building,"votives",Vector3.ZERO)
		if mark[1]=="pavilion" and mark[0] in [0,1]:
			props.place(building,"garland",Vector3.ZERO)
		for item: MeshInstance3D in building.find_children("*","MeshInstance3D"):
			item.visibility_range_end = 460 if mark[1]!="pavilion" else 294
	bells.append(props.place(shelves[0],"bell",Atlas.BELL+Vector3.UP*1.05))
	for p in Atlas.CHIMES:
		bells.append(props.place(shelves[2],"bell",p+Vector3.UP*.935))
	props.place(shelves[0],"pine1",Vector3(-8.39,-.25,-1.24),-.37,1.54)
	props.place(shelves[0],"pine0",Vector3(9.9,-.34,-9.4),2.95,1.29)
	astrolabe=props.place(shelves[1],"astrolabe",Vector3(0,12.1,-24.51),0.,1.38)
	inlay.albedo_color=Color("c3b97e")
	inlay.metallic=.61
	inlay.emission_enabled=true
	inlay.emission=Color("ffcf7f")
	for item: MeshInstance3D in astrolabe.find_children("*","MeshInstance3D"):
		for i in item.mesh.get_surface_count():
			if item.mesh.surface_get_material(i).resource_name=="tuning":
				item.set_surface_override_material(i,inlay)

func resonate(t: float,waking: float) -> void:
	astrolabe.rotation.z=.116*sin(t*.095)+.145*waking
	inlay.emission_energy_multiplier=.186+waking*(1.73+.59*sin(t*1.65))

func _distant() -> void:
	for rock in Atlas.CLIFFS:
		props.scatter("karst"+str(rng.randi()%3),rock[0],rng.randf()*TAU,Vector3(rock[1],rock[2],rock[1]))
		for j in 6:
			var a:=rng.randf()*TAU
			var s:=rng.randf_range(.03,.398)
			var q: Vector3=rock[0]+Vector3(sin(a)*rock[1]*s,rock[2]*(.989-.084*s),cos(a)*rock[1]*s)
			props.scatter("pine0",q,rng.randf()*TAU,Vector3.ONE*rng.randf_range(.61,1.23))
	props.flush(self)
	for i in range(103):
		var a := i*2.4
		var q := rng.randf_range(469,917)
		var pos := Vector3(sin(a)*q,-201,-189+cos(a)*(q+68))
		var w := rng.randf_range(28,91)
		var h := rng.randf_range(144,334)
		props.scatter("peak"+str(i%2),pos,rng.randf()*6.28,Vector3(w,h,w*.81))
	props.flush(self)

func _island(id: int) -> void:
	var shelf := Node3D.new()
	add_child(shelf)
	shelves.append(shelf)
	shelf.position = Atlas.CENTRES[id]
	var r: float = Atlas.RADII[id]
	var core := props.place(shelf,"island"+str(id%2),Vector3(0,-.04,0),id*2.94)
	core.scale = Vector3(r,r*(1.13+sin(id)*.17),r)
	props.disk(shelf,Vector3(0,-.023,0),r,"field" if id%3==1 else "earth",.48)
	if id in [1,3,5,8,9]:
		var base:=props.disk(shelf,Vector3(0,-.017,0),r*.817,"slab")
		if id==1: base.material_override=slate
		props.court(shelf,id)
		if id==8:
			Garden.frost(shelf,r)
	elif id==0:
		props.disk(shelf,Vector3.ZERO,13.4,"path").material_override=slate
		_path(shelf)
	else:
		props.disk(shelf,Vector3(0,.001,0),r*.47,"slab")
	for j in 43:
		var a := rng.randf()*TAU
		var p := Vector3(sin(a),0,-cos(a))*rng.randf_range(.831 if id in [1,2,3,5,6,9] else .746,.976)*r
		if absf(p.x)<3.9 and (id<2 or p.z>0) or id==8:
			continue
		props.scatter("meadow",p,rng.randf()*TAU,Vector3.ONE*rng.randf_range(.81,1.56))
	props.flush(shelf)
	Garden.grove(props,shelf,id)
	for j in (4 if id in [1,2,5] else 1):
		var a := (j*1.657+.62) if id!=2 else (j*.561-.76)
		var p := Vector3(sin(a),0,cos(a))*(r+.23)
		sky.waterfall(shelf,p,a,rng.randf_range(2.7,5.79),rng.randf_range(58,108))
		sky.cloud(Vector3(-p.x,-r*.9,p.z),Vector2(2.34,1.02)*r,1,shelf)

func _path(shelf: Node3D) -> void:
	var slab := BoxMesh.new()
	slab.size = Vector3(6.62,.118,22)
	slab.material = slate
	var p := MeshInstance3D.new()
	p.mesh = slab
	p.position = Vector3(0,-.052,-8.17)
	shelf.add_child(p)

func configure(level: int) -> void:
	for node in props.detail:
		node.visible = level>0
