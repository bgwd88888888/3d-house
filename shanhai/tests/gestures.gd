extends SceneTree
## Run touch through the same UI event path as Android, on an extra-wide render surface.
const Shell=preload("res://systems/session.gd")
var app:=Shell.new("user://qa-gestures-")
var frame:=preload("capture.gd").new(Vector2i(2056,900))
var errors:=0

func _initialize() -> void:
	run.call_deferred()

func verify(ok: bool,note: String) -> void:
	if ok: return
	errors+=1
	print("FAIL ",note)

func touch(index: int,at: Vector2,down: bool) -> void:
	var ev:=InputEventScreenTouch.new()
	ev.position=at
	ev.index=index
	ev.pressed=down
	app._input(ev)

func drag(index: int,at: Vector2,move: Vector2) -> void:
	var ev:=InputEventScreenDrag.new()
	ev.position=at
	ev.relative=move
	ev.index=index
	app._input(ev)

func tick(n: int) -> void:
	for j in n:
		app._physics_process(1./60.)
		app._process(1./60.)
	for j in 3: await process_frame

func tap(id: String) -> void:
	if not app.keys.buttons.has(id):
		verify(false,"missing button "+id)
		return
	var p: Vector2=app.keys.buttons[id][0]
	touch(2,p,true)
	touch(2,p,false)
	await tick(2)

func run() -> void:
	root.add_child(frame)
	frame.add_child(app)
	app.set_physics_process(false)
	app.set_process(false)
	app.keys.touch=true
	app.storage.options.quality=2
	app.storage.options.large=true
	app._load_next("new")
	await tick(5)
	touch(0,Vector2(640,316),true)
	touch(0,Vector2(640,316),false)
	await tick(49)
	frame.grab("touch-wide")
	verify(app.ui.size==Vector2(frame.size),"wide canvas")
	verify(not app.keys.buttons.has("map"),"hide locked chart")
	await tap("use")
	verify(app.game.logbook.stage==1 and app.keys.buttons.has("map"),"bell and unlock")
	await tap("ride")
	await tick(47)
	var rider:=app.game.rider
	verify(rider.air,"take off")
	touch(0,Vector2(201,707),true)
	drag(0,Vector2(251,641),Vector2(50,-66))
	touch(1,Vector2(1431,236),true)
	drag(1,Vector2(1358,219),Vector2(-73,-17))
	await tick(12)
	verify(rider.velocity.length()>6 and absf(rider.yaw)>.15,"move and turn")
	await tap("cut")
	await tick(13)
	verify(rider.state=="throw" and rider.outgoing,"cast while moving")
	frame.grab("touch-follow")
	await tap("cut")
	verify(not rider.outgoing and rider.velocity.length()>25,"aerial pursuit")
	touch(0,Vector2.ZERO,false)
	touch(1,Vector2.ZERO,false)
	await tap("pause")
	verify(app.ui.page=="pause" and app.keys.fingers.is_empty(),"clear touch on pause")
	app.activate("trials")
	app.activate("challenge")
	await tick(32)
	await tap("cast")
	await tick(13)
	verify(app.game.rider.state=="throw","duel cast")
	frame.grab("touch-duel")
	await tap("cast")
	verify(not app.game.rider.outgoing,"duel recall")
	frame.size=Vector2i(1600,1200)
	await tick(41)
	frame.grab("touch-tablet")
	await tap("guard")
	verify(app.game.rider.state=="guard","tablet guard")
	print("GESTURES failures ",errors)
	frame.queue_free()
	for j in 15: await process_frame
	quit(mini(1,errors))
