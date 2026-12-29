extends Node3D
## Released sword spirits. Use an instanced mesh so a full volley has a single draw.
const Light=preload("res://render/radiance.gd")
var blades: Array=[]
const CAPACITY:=48
var batch:=MultiMesh.new()

func _init() -> void:
	var shape:=ArrayMesh.new()
	var positions:=PackedVector3Array()
	var colors:=PackedColorArray()
	var indices:=PackedInt32Array()
	for section in [
		[0.,-.16,.18,.014,.016],[.0,-.21,-.105,.166,.027],
		[0.,-1.91,-.18,.069,.026],[0.,-.093,.17,.023,.019]
	]:
		var start:=positions.size()
		for i in 4:
			var normal:=Vector3(sin(TAU*i/4.)*section[3],cos(TAU*i/4.)*section[4],0)
			var top:=Vector3(section[0],0,section[2])
			var bottom:=Vector3(section[0],0,section[1])
			positions.append(top+normal)
			positions.append(bottom+normal*(.013 if section[1]<-1. else .55))
			var tone:=Color("92ffea") if i%2 else Color("fff7dc")
			colors.append(tone)
			colors.append(tone)
			var j:=start+i*2
			var next:=start+(i+1)%4*2
			indices.append_array(PackedInt32Array([j,j+1,next,next,j+1,next+1]))
	var arrays:=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=positions
	arrays[Mesh.ARRAY_COLOR]=colors
	arrays[Mesh.ARRAY_INDEX]=indices
	shape.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var mat:=Light.tint(Color("b6ffdf"),.74,true)
	mat.vertex_color_use_as_albedo=true
	shape.surface_set_material(0,mat)
	var holder:=MultiMeshInstance3D.new()
	batch.transform_format=MultiMesh.TRANSFORM_3D
	batch.use_colors=true
	batch.instance_count=CAPACITY
	batch.visible_instance_count=0
	batch.mesh=shape
	holder.multimesh=batch
	holder.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	holder.custom_aabb=AABB(Vector3(-860,-300,-910),Vector3(1640,940,1440))
	add_child(holder)

func launch(center: Vector3,wave: int) -> void:
	for j in 11:
		var angle:=j*TAU/11.+wave*.88
		var unit:=Vector3(sin(angle),0,cos(angle))
		var dest:=center+unit*(wave*2.343)+Vector3.DOWN*.33
		var origin:=dest+Vector3.UP*(8.+2.1*sin(angle*5.))+unit*2.86
		blades.append([origin,dest,-j*.009])

func advance(dt: float) -> void:
	for i in range(blades.size()-1,-1,-1):
		blades[i][2]+=dt
		if blades[i][2]>.54:
			blades.remove_at(i)
	var count:=mini(blades.size(),CAPACITY)
	batch.visible_instance_count=count
	for i in count:
		var blade: Array=blades[i]
		var t: float=blade[2]
		var start: Vector3=blade[0]
		var finish: Vector3=blade[1]
		var k:=clampf(t/.288,0.,1.)
		var axis:=(finish-start).normalized()
		var p:=start.lerp(finish,k*k)-axis*1.27
		var orientation:=Basis.looking_at(axis,Vector3.UP)
		batch.set_instance_transform(i,Transform3D(orientation,p))
		batch.set_instance_color(i,Color(1.,1.,1.,smoothstep(0,.05,t)*(1.-smoothstep(.3,.54,t))))
