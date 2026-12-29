extends SceneTree
## The first five inputs of a new game, including the wardrobe and the mirror duel.
const Shell=preload("res://systems/session.gd")
const Capture=preload("capture.gd")
var surface:=Capture.new()
var app:=Shell.new("user://qa-tutorial-")
var n:=0

func _initialize() -> void:
	run.call_deferred()

func ticks(count: int) -> void:
	for i in count:
		app._physics_process(1./60.)
		app._process(1./60.)

func snap() -> void:
	for i in 3: await process_frame
	surface.grab("first%d"%n)
	n+=1

func tap(key: Key) -> void:
	var event:=InputEventKey.new()
	event.pressed=true
	event.keycode=key
	event.physical_keycode=key
	app._input(event)
	ticks(1)
	event.pressed=false
	app._input(event)

func run() -> void:
	root.add_child(surface)
	surface.add_child(app)
	app.set_physics_process(false)
	app.set_process(false)
	for i in 4: await process_frame
	app.activate("mirror")
	app.activate("wear_0")
	app.activate("back")
	app.activate("new")
	if app.ui.page=="confirm_new": app.activate("new_confirm")
	ticks(77)
	await snap()
	ticks(97)
	await snap()
	ticks(111)
	await snap()
	ticks(56)
	await snap()
	tap(KEY_SPACE)
	ticks(27)
	assert(app.game.route.interaction=="bell")
	await snap()
	tap(KEY_E)
	ticks(5)
	assert(app.game.route.interaction=="track")
	tap(KEY_E)
	ticks(115)
	await snap()
	for i in 810:
		ticks(1)
		if app.game.duel.active: break
	assert(app.game.duel.active and app.field.camera.cut_kind==1 and app.field.camera.cut>0.)
	ticks(33)
	await snap()
	ticks(195)
	await snap()
	tap(KEY_SPACE)
	ticks(83)
	await snap()
	tap(KEY_V)
	app.activate("wear_1")
	app.activate("back")
	ticks(31)
	var id:=app.game.duel.focus.id
	assert(app.field.enemies.fighters[id].actor.costume==0 and app.field.hero.costume==1)
	await snap()
	tap(KEY_G)
	tap(KEY_TAB)
	tap(KEY_Z)
	await snap()
	tap(KEY_ESCAPE)
	for i in 94:
		ticks(1)
		if i%31==0: await snap()
	print("FIRST PLAY PASS")
	surface.queue_free()
	for i in 15: await process_frame
	quit()
