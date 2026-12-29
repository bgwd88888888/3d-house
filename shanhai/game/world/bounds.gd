extends RefCounted

const Map = preload("res://world/atlas.gd")
var blocks: Array[AABB] = []
var details: Array[Array]=[]

func _init() -> void:
	for i in Map.CENTRES.size():
		var boxes: Array[AABB]=[]
		for plant in preload("res://world/planting.gd").on_island(i):
			var r: float=plant[4]
			if r==0: continue
			var origin: Vector3=Map.CENTRES[i]+plant[1]
			boxes.append(AABB(origin-Vector3(r,0,r),Vector3(2*r,plant[5],2*r)))
		details.append(boxes)
	for obj in Map.LANDMARKS:
		var origin: Vector3 = Map.CENTRES[obj[0]] + Vector3(obj[2],0,obj[3])
		var k: float = obj[5]
		var frame := Basis(Vector3.UP, deg_to_rad(obj[4]))
		match obj[1]:
			"hall":
				_box(origin,abs(frame*Vector3(5.92,8.7,3.45))*k)
			"tower":
				_box(origin,Vector3(3.84,28,3.84)*k)
			"pavilion":
				for x: int in [-1,1]:
					for z: int in [-1,1]:
						_box(origin+frame*Vector3(x*1.99,0,z*1.99)*k, Vector3(.24,3.97,.24)*k)
				_box(origin+Vector3.UP*3.51*k,Vector3(3.19,2.54,3.19)*k)
			"gate":
				for x: int in [-1,1]:
					_box(origin+Vector3(3.4*x,0,0)*k,Vector3(.37,5.1,.37)*k)
				_box(origin+Vector3.UP*4.59*k,Vector3(5.44,2.93,1.81)*k)
	for item in Map.CLIFFS:
		_box(item[0],Vector3(item[1]*.764,item[2],item[1]*.764))
	for origin: Vector3 in [Vector3(-8.39,0,-1.24),Vector3(9.9,0,-9.4)]:
		_box(origin,Vector3(.58,6,.58))
	_box(Map.BELL+Vector3.UP*.941,Vector3(.696,2.422,.696))

func _box(pos: Vector3,size: Vector3) -> void:
	blocks.append(AABB(pos-Vector3(size.x,0,size.z),size*Vector3(2,1,2)))

func resolve(from: Vector3,to: Vector3,flying: bool) -> Vector3:
	var result := to
	var c := Vector2(to.x,to.z+204)
	if c.length()>509:
		var rim := c.normalized()*509
		result.x = rim.x
		result.z = rim.y-204
	if flying:
		for i in Map.CENTRES.size():
			var offset := Map.horizontal(to-Map.CENTRES[i])
			var dist: float = offset.length()-Map.RADII[i]
			if dist<17 and dist>=0:
				var lift: float = Map.CENTRES[i].y+1.91-dist*.7
				if from.y<lift-3:
					result.y = maxf(from.y+minf(.48,(to-from).length()*.82),to.y)
					if dist<4.3:
						var point: Vector2 = Map.horizontal(Map.CENTRES[i])+offset.normalized()*(Map.RADII[i]+4.35)
						result.x = point.x
						result.z = point.y
		result.y = clampf(result.y,-18,158)
	result=_slide(from,result,blocks)
	var isle:=Map.island_at(result,2.6)
	if isle>=0 and result.y<Map.CENTRES[isle].y+9.:
		result=_slide(from,result,details[isle])
	return result

func _slide(from: Vector3,result: Vector3,volumes: Array) -> Vector3:
	for box: AABB in volumes:
		var a := box.position-Vector3(.38,1.52,.38)
		var b := box.end+Vector3(.38,0,.38)
		if result.x<=a.x or result.x>=b.x or result.y<=a.y or result.y>=b.y or result.z<=a.z or result.z>=b.z:
			continue
		if from.y>=b.y:
			result.y = b.y+.019
		elif from.y<=a.y:
			result.y = a.y-.01
		elif from.x<=a.x or from.x>=b.x:
			result.x = a.x if from.x<=a.x else b.x
		else:
			result.z = a.z if from.z<(a.z+b.z)*.5 else b.z
	return result

func eye(from: Vector3,to: Vector3) -> Vector3:
	var end:=_clip(from,to,blocks)
	var isle:=Map.island_at(from,10.)
	if isle>=0 and from.y<Map.CENTRES[isle].y+15.:
		end=_clip(from,end,details[isle])
	return end

func _clip(from: Vector3,to: Vector3,volumes: Array) -> Vector3:
	var end:=to
	for block: AABB in volumes:
		if block.has_point(from):
			continue
		var collision = block.grow(.16).intersects_segment(from,end)
		if collision is Vector3:
			end = collision + (from-to).normalized()*.094
	return end
