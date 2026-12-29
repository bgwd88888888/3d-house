extends RefCounted
## One seeded plan for the visible grove and the camera's clearance volumes.
const Map=preload("res://world/atlas.gd")
const SPECIES:=["maple","pine","prunus","maple","pine","pine","prunus","maple","pine","maple"]
static var plans: Array[Array]=[]

static func on_island(id: int) -> Array:
	if plans.is_empty():
		for i in Map.CENTRES.size():
			plans.append(_layout(i))
	return plans[id]

static func _clear(id: int,p: Vector3,pad: float) -> bool:
	if absf(p.x)<pad+2.9 and (p.z>0 or id<2):
		return false
	if (p+Map.CENTRES[id]).distance_squared_to(Map.STONES[id])<pow(pad+1.96,2):
		return false
	for obj in Map.LANDMARKS:
		if obj[0]!=id: continue
		var span: float={"pavilion":3.38,"tower":4.67,"hall":6.87,"gate":4.36}[obj[1]]
		if p.distance_squared_to(Vector3(obj[2],0,obj[3]))<pow(span*obj[5]+pad,2):
			return false
	return true

static func understory(id: int) -> Array:
	var bed: Array=[]
	if id not in [0,2,4,6,7]: return bed
	var r: float=Map.RADII[id]
	var rng:=RandomNumberGenerator.new()
	rng.seed=35049+id*9065
	var pond:=id in [2,6]
	if id in [4,7]:
		var z:=r*.47+.39
		while z<r-.76:
			var x:=.44*sin((z-r*.47)*.493)
			bed.append(["skipping",Vector3(x,rng.randf_range(-.008,.0),z),rng.randf_range(-.026,.026),Vector3.ONE])
			z+=.835
	var inner:=.509 if pond else (.68 if id==0 else .473)
	var outer:=.71 if pond else .927
	for j in (26 if pond else 64):
		var angle:=rng.randf()*TAU
		var pos:=Vector3(sin(angle),0,cos(angle))*r*rng.randf_range(inner,outer)
		for i in (3 if pond else 6):
			var q:=pos+Vector3(rng.randf_range(-1.23,1.23),0,rng.randf_range(-1.23,1.23))
			if q.length()<r*inner-.23 or q.length()>r*outer+.17: continue
			if absf(q.x)<(3.73 if id==0 else (3.25 if pond else 2.22)) and (q.z>0 or id==0): continue
			if not pond and not _clear(id,q,-.85): continue
			var key:="lotus" if pond else ("reed" if (j%7<2)==(id==4) else "aster")
			var k:=rng.randf_range(.62,1.48)*(.79 if pond else 1.)
			bed.append([key,q,rng.randf()*TAU,Vector3(k,k*rng.randf_range(.68,1.22),k)])
	if id in [4,7]:
		for i in 46:
			var z:=rng.randf_range(.499*r,.92*r)
			var q:=Vector3(.44*sin((z-r*.47)*.493)+(1.96 if i%2 else -1.96),0,z)
			var k:=rng.randf_range(.36,.64)
			bed.append(["aster" if id==4 else "reed",q,rng.randf()*TAU,Vector3(k,k*.81,k)])
	return bed

static func _layout(id: int) -> Array:
	var rng:=RandomNumberGenerator.new()
	rng.seed=92418+id*587
	var r: float=Map.RADII[id]
	var plan: Array=[]
	for j in 45:
		var a:=rng.randf()*TAU
		var k:=rng.randf_range(.57,1.31)
		var p:=Vector3(sin(a),0,-cos(a))*rng.randf_range(.845,1.008)*r
		if not _clear(id,p,1.1*k): continue
		if j<17 and (id!=8 or j%3==0):
			var key: String=SPECIES[id] if j%3!=0 else "pine"
			if key=="pine": key+=str(j%2)
			var height:=k*rng.randf_range(.74,1.24)
			plan.append([key,p+Vector3.DOWN*.32,rng.randf()*TAU,Vector3(k,height,k),.38*k,5.9*height])
		var h:=k*rng.randf_range(.64,1.46)
		plan.append(["moss-rock",p+Vector3.DOWN*.247,rng.randf()*TAU,Vector3(k,h,k),.765*k,1.058*h])
	for j in 11:
		var a:=TAU*j/11.+id*.377
		var p:=Vector3(sin(a),0,cos(a))*(r*(.875 if id==8 else .764))
		if not _clear(id,p,2.66 if id==8 else .87): continue
		if id in [4,7] or id==0 and j%3==0:
			plan.append(["bamboo",p+Vector3.DOWN*.23,a,Vector3.ONE*rng.randf_range(.68,1.11),.0,0.])
		if id==8:
			var k:=rng.randf_range(.62,1.18)
			plan.append(["ice",p+Vector3.DOWN*.186,a,Vector3.ONE*k,2.3*k,4.47*k])
		if id in [2,6]:
			var k:=rng.randf_range(.49,.87)
			plan.append(["moss-rock",p*.951+Vector3.DOWN*.21,a,Vector3.ONE*k,.8*k,k])
	if id==0:
		for p in [Vector3(-6.3,0,-11.),Vector3(7.84,0,5.68)]:
			plan.append(["prunus",p,.8,Vector3.ONE*1.07,.41,5.9])
	return plan
