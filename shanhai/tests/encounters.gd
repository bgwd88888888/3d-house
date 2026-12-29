extends SceneTree
## Inspect sight lines, warning placement and the interplay of field light with moving creatures.
class Session extends "res://systems/session.gd":
	func _notification(_what: int) -> void:
		pass
const Atlas=preload("res://world/atlas.gd")
const Cmd=preload("res://systems/intent.gd")
const Capture=preload("capture.gd")
var app:=Session.new("user://qa-wild-")
var frame:=Capture.new(Vector2i(1920,1080))
var index:=0

func _initialize() -> void:
	run.call_deferred()

func snap() -> void:
	for i in 3: await process_frame
	frame.grab("encounter%d"%index)
	index+=1

func advance(n: int) -> void:
	for i in n:
		app.game.update(1./60,Cmd.new())
		app._consume()
		app.field.present(app.game,1./60)
		app.ui.refresh(1./60)

func run() -> void:
	root.add_child(frame)
	frame.add_child(app)
	app.set_physics_process(false)
	app.set_process(false)
	for i in 5: await process_frame
	app.waiting="new"
	app._enter()
	app._skip()
	for id in [8,9]:
		app.logbook.stage=2
		app.logbook.checkpoint=id
		app.storage.options.costume=id-8
		app.storage.options.daylight=1 if id==8 else 2
		app._apply()
		app._resume(false)
		app.game.rider.pos=Atlas.CENTRES[id]+Vector3(0,0,7.7)
		app.game.rider.pitch=-.057
		app.field.camera.snap=true
		advance(45)
		await snap()
		app._open("map")
		await snap()
		app._switch("play")
		app.keys.set_button("use",true)
		app._physics_process(1./60)
		app.keys.set_button("use",false)
		assert(app.game.duel.active)
		advance(49)
		await snap()
		for j in 6:
			advance(28)
			await snap()
	app.logbook.stage=5
	app.logbook.checkpoint=5
	app.storage.options.daylight=1
	app._apply()
	app._resume(false)
	app.field.camera.cinema(5,6.)
	app.field.camera.cut=2.67
	app.field.present(app.game,1./60)
	app.ui.fade_in=0
	app.ui.refresh(1./60)
	await snap()
	app._skip()
	for j in 8:
		advance(33)
		await snap()
	print("ENCOUNTERS render PASS")
	frame.queue_free()
	for i in 12: await process_frame
	quit()
