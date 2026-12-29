extends RefCounted
## Shared metres for terrain, navigation, interactables and the map.
const NAMES := ["听风台","照影院","落星瀑","赤霄崖","栖鹤岭","天门","乘槎渡","松隐屿","寒汀","旧烽台"]
const CENTRES := [
	Vector3(0,0,0), Vector3(0,8,-90), Vector3(-169,31,-178), Vector3(179,21,-157),
	Vector3(18,51,-326), Vector3(52,77,-531), Vector3(194,7,48), Vector3(-155,16,39),
	Vector3(-228,59,-356), Vector3(247,43,-385)
]
const RADII := [20.0,31.0,24.0,26.0,21.0,26.0,17.0,18.0,19.0,21.0]
const START := Vector3(.5,0,5.44)
const BELL := Vector3(-3.4,0,1.6)
const CHIMES := [Vector3(-9,0,-2),Vector3(0,0,-10),Vector3(9,0,-2)]
const LANDMARKS := [
	# Island, asset, local XZ, yaw in degrees, scale
	[0,"pavilion",-3.4,1.6,0,1.0],[0,"gate",0,-15,0,.94],
	[1,"gate",0,24,0,1.12],[1,"hall",0,-17,0,1.15],[1,"hall",19,-3,-90,.78],[1,"hall",-19,-3,90,.78],
	[1,"tower",11,-21,16,.88],[1,"pavilion",-16,14,40,1.18],[1,"pavilion",16,14,-40,1.18],
	[2,"pavilion",-9,-2,-15,.81],[2,"pavilion",0,-10,0,.94],[2,"pavilion",9,-2,15,.81],
	[3,"gate",0,19,0,1.0],[3,"tower",-13,-11,0,.83],[3,"hall",8,-16,0,.83],
	[4,"gate",0,-9,0,1.4],[4,"pavilion",-11,7,0,1.0],[4,"pavilion",11,7,0,1.0],
	[5,"gate",0,-7,0,2.36],[5,"tower",18,-5,0,1.23],[5,"tower",-18,-5,0,1.23],
	[6,"pavilion",-3,-5,35,1.25],[7,"hall",0,-9,0,.85],
	[8,"tower",-2,-15,0,.91],[9,"gate",0,14,0,1.0],[9,"hall",0,-13,0,.8]
]
const STONES := [
	Vector3(8,0,11),Vector3(-15,8,-14)+Vector3(0,0,-90),
	Vector3(-157,31,-167),Vector3(195,21,-161),Vector3(15,51,-311),
	Vector3(46,77,-548),Vector3(201,7,44),Vector3(-164,16,39),
	Vector3(-225,59,-351),Vector3(254,43,-391)
]
const CLIFFS := [
	[Vector3(26,-85,-143),15,135],[Vector3(-19,-72,-136),14,101],
	[Vector3(-197,-86,-209),16,161],[Vector3(-155,-67,-202),16,118],
	[Vector3(181,-51,-206),16,107],[Vector3(1,-68,-366),13,132],
	[Vector3(30,-59,-579),15,167],[Vector3(82,-57,-586),18,184],
	[Vector3(-259,-78,-395),19,181],[Vector3(268,-40,-425),13,114]
]
const BELOW := -500.0

static func horizontal(v: Vector3) -> Vector2:
	return Vector2(v.x,v.z)

static func island_at(p: Vector3, pad := 0.0) -> int:
	for i in CENTRES.size():
		if horizontal(p-CENTRES[i]).length_squared()<=pow(RADII[i]+pad,2):
			return i
	return -1

static func surface(p: Vector3) -> float:
	if absf(p.x)<3.315 and p.z<=-19 and p.z>=-60:
		return (-p.z-19.0)*8.0/41.0+.063
	var k := island_at(p)
	return CENTRES[k].y if k>=0 else BELOW

static func nearest(p: Vector3, indices: Array) -> int:
	var best := -1
	var distance := INF
	for i in indices:
		if p.distance_squared_to(CENTRES[i])<distance:
			best = i
			distance = p.distance_squared_to(CENTRES[i])
	return best

static func spawn(id: int) -> Vector3:
	if id==0:
		return START
	return CENTRES[id]+Vector3(0,0,minf(RADII[id]-.8,13.8))
