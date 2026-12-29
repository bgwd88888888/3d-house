extends RefCounted
const FOLDER:="user://留影"

static func write(frame: Image) -> String:
	if not frame or frame.is_empty():
		return ""
	if DirAccess.make_dir_recursive_absolute(FOLDER)!=OK:
		return ""
	var name:=Time.get_datetime_string_from_system(false,true).replace(":","-")
	var path:=FOLDER.path_join("山海 %s-%03d.png"%[name,Time.get_ticks_msec()%1000])
	if FileAccess.file_exists(path):
		path=path.trim_suffix(".png")+"-%d.png"%Time.get_ticks_usec()
	return path if frame.save_png(path)==OK else ""
