extends SceneTree
func _initialize():
	run.call_deferred()

func run():
	var node:=load("res://systems/session.gd")
	var app=node.new("user://qa-delivery-")
	root.add_child(app)
	app._load_next("new")
	for i in 6: await process_frame
	app._skip()
	for stage in [0,2,4,5,6,7]:
		app.logbook.stage=stage
		app._resume(false)
		for i in 4: await process_frame
		print("OFFLINE stage=",app.logbook.stage," world=",app.field.mode," ui=",app.ui.page)
	app.queue_free()
	for i in 25: await process_frame
	quit()
