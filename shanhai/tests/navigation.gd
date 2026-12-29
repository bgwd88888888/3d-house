extends SceneTree
const Story=preload("res://behaviour/journey.gd")
const Book=preload("res://behaviour/history.gd")
const Sample=preload("res://systems/intent.gd")
const Atlas=preload("res://world/atlas.gd")
var failures:=0
var ways:=0

func _initialize() -> void:
	for source in 10:
		for dest in 10:
			if source!=dest:
				fly(source,dest,true)
				fly(source,dest,false)
	print("NAV ",ways," flights, ",failures," failures")
	quit(mini(failures,1))

func fly(source: int,dest: int,found: bool) -> void:
	var record:=Book.new()
	record.stage=7
	record.fragments=1023 if found else 0
	record.checkpoint=source
	var scene:=Story.new(record)
	scene.resume()
	scene.route.pin=dest
	scene.route.choose()
	scene.route.refresh(false)
	var pilot:=scene.rider
	var control:=Sample.new()
	control.actions["use"]=true
	ways+=1
	for step in 2200:
		scene.update(1./60,control)
		scene.events.clear()
		control.actions.clear()
		if not pilot.cruise and not pilot.air:
			break
	var distance:=pilot.pos.distance_to(Atlas.CENTRES[dest] if found else Atlas.STONES[dest])
	if pilot.air or distance>(7.5 if found else 3.31) or pilot.pos.y!=Atlas.CENTRES[dest].y:
		failures+=1
		print("FAIL ","isle " if found else "page ",source," -> ",dest, " pos ",pilot.pos," fly ",pilot.air," dist ",snappedf(distance,.1)," ",scene.route.label)
