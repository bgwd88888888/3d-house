extends SceneTree
## Compile only the retargeted clips into a resource that Godot can preload.
const Library=preload("res://actors/takes.gd")

func _initialize() -> void:
	var path:=OS.get_cmdline_user_args()[0]
	var source: Dictionary=JSON.parse_string(FileAccess.get_file_as_string(path))
	var library:=Library.new()
	for name_: String in source:
		var data: Array=source[name_]
		assert(data.size()%(Library.STRIDE*3)==0 and data.size()>Library.STRIDE*3)
		var rows:=PackedVector3Array()
		for i in range(0,data.size(),3):
			rows.append(Vector3(data[i],data[i+1],data[i+2]))
		library.clips[StringName(name_)]=rows
	var file:="res://assets/characters/swordwork.res"
	var status:=ResourceSaver.save(library,file,ResourceSaver.FLAG_COMPRESS)
	print(library.clips.keys()," ",error_string(status))
	quit(status)
