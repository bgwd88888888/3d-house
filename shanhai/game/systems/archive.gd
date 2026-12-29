extends RefCounted
## Rotate only fully written files. Interrupted writes leave the previous chapter intact.
const BASE := "user://clouds"
const STAMP := 1
const OPTIONS := {
	"quality":3,"daylight":0,"costume":0,"volume":72,"music":64,"sensitivity":53,
	"story":1,"vibrate":true,"auto_lock":true,"help":true,"shake":true,"large":false,"companions":true
}
var prefix := BASE
var options := OPTIONS.duplicate()

func _init(path := BASE) -> void:
	prefix = path
	if OS.has_feature("mobile"):
		options.quality = 2
	var saved := read("prefs")
	for key: String in options:
		if key in saved:
			var value = saved[key]
			if options[key] is bool and value is bool:
				options[key] = value
			elif options[key] is int and (value is int or value is float):
				var limits := {"quality":3,"story":2,"daylight":2,"costume":1}
				options[key] = clampi(int(value),0,limits.get(key,100))

func _valid(save: Dictionary) -> bool:
	var types := preload("res://behaviour/history.gd").new().data()
	for key in types:
		if key=="bonds" and not save.has(key): continue
		if not save.has(key):
			return false
		if key=="ranks":
			if not save[key] is Array or save[key].size()!=3:
				return false
			for rank in save[key]:
				if not (rank is float or rank is int) or rank<0 or rank>5:
					return false
		elif not (save[key] is float or save[key] is int) or save[key]<0 or not is_finite(save[key]):
			return false
	return save.stage<=7 and save.checkpoint<=9 and save.fragments<=1023 and save.seals<=28 and save.cycle>=1 and save.get("bonds",0)<=3

func _load_file(slot: String,path: String) -> Dictionary:
	if not FileAccess.file_exists(path): return {}
	var json:=JSON.new()
	if json.parse(FileAccess.get_file_as_string(path))!=OK: return {}
	var item = json.data
	if item is Dictionary and item.get("edition")==STAMP and item.get("state") is Dictionary:
		if slot=="records":
			return item.state if preload("res://behaviour/records.gd").valid(item.state) else {}
		if slot=="prefs" or _valid(item.state):
			return item.state
	return {}

func read(slot: String) -> Dictionary:
	var current:=_load_file(slot,prefix+slot)
	return _load_file(slot,prefix+slot+".old") if current.is_empty() else current

func write(slot: String, data: Dictionary) -> bool:
	var path := prefix+slot
	var file := FileAccess.open(path+".next",FileAccess.WRITE)
	if not file:
		return false
	file.store_string(JSON.stringify({"edition":STAMP,"state":data}))
	file.flush()
	var result := file.get_error()
	file.close()
	if result!=OK:
		return false
	if not _load_file(slot,path).is_empty() and DirAccess.rename_absolute(path,path+".old")!=OK:
		return false
	return DirAccess.rename_absolute(path+".next",path)==OK
