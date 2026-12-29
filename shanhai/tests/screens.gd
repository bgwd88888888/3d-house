extends SceneTree
## Exercise the real game shell while keeping the personal save untouched.
const Session=preload("res://systems/session.gd")
const Map=preload("res://world/atlas.gd")
var app:=Session.new("user://qa-screens-")
var stage_view:=preload("capture.gd").new()

func _initialize() -> void:
	run.call_deferred()

func frames(n: int) -> void:
	for i in n:
		await process_frame

func shot(name_: String) -> void:
	await frames(4)
	stage_view.grab(name_)
	print("QA ",name_," ",app.ui.page," ",app.ui.size)

func run() -> void:
	root.add_child(stage_view)
	stage_view.add_child(app)
	await shot("menu")
	app.activate("settings")
	await shot("settings")
	app.activate("back")
	app.activate("help")
	await shot("help")
	app.activate("back")
	app.activate("new")
	if app.ui.page=="confirm_new":
		app.activate("new_confirm")
	await frames(6)
	await shot("opener")
	app._skip()
	await frames(22)
	await shot("awake")
	app.keys.touch=true
	await shot("awake-phone")
	app.keys.set_button("use",true)
	await frames(3)
	app.keys.set_button("use",false)
	await shot("reward")
	app.activate("map")
	await shot("atlas")
	app.activate("back")
	app.activate("book")
	await shot("book")
	app.activate("back")
	app._open("pause")
	await shot("pause")
	app.activate("back")
	for stage in [1,2,3,4,5,6,7]:
		app.logbook.stage=stage
		app.logbook.checkpoint=[0,1,2,5,5,5,5,4][stage]
		app._resume(false)
		app._skip()
		app.ui.fade_in=0
		if stage==1:
			app.game.rider.pos.z-=6.2
		elif stage==3:
			app.game.travel.launch()
			app.game.rider.pos=Vector3(39,89,-462)
			app.game.rider.yaw=-.18
			app.game.rider.velocity=Vector3(0,0,-21)
		elif stage==4:
			app.game.pursuit.round_time=5
		elif stage==5:
			app.game.rider.pos=Vector3(0,0,1.61)
			app.game.duel.enemies[0].enter("wind",1.26)
		await shot("hud%d"%stage)
		if stage in [1,2,3,4,5]:
			app.keys.touch=false
			await shot("mac%d"%stage)
			app.keys.touch=true
	app._switch("finale")
	await shot("finale")
	stage_view.queue_free()
	await frames(15)
	quit()
