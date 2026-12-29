extends SceneTree
const Session=preload("res://systems/session.gd")
const Capture=preload("capture.gd")
const Rider=preload("res://actors/traveller.gd")
var window:=Capture.new()
var app:=Session.new("user://qa-fitting-")
func _initialize() -> void:
	run.call_deferred()

func frames(n: int) -> void:
	for j in n: await process_frame

func framing() -> void:
	var rider:=app.mirror.model as Rider
	var tip:=rider.sword.global_transform*(Vector3.FORWARD*rider.blade_length)
	var camera:=app.mirror.camera
	var y:=camera.unproject_position(tip).y
	assert(not camera.is_position_behind(tip) and y>=0. and y<app.mirror.size.y,"blade out of frame")

func run() -> void:
	root.add_child(window)
	window.add_child(app)
	await frames(2)
	window.grab("fitting0")
	app.activate("mirror")
	for i in 2:
		app.activate("wear_%d"%i)
		app.mirror.flying=false
		app.mirror.close_up=false
		app.mirror.angle=PI-.37
		app.mirror.advance(.016,true)
		await frames(3)
		window.grab("fitting%d"%(1+i*3))
		app.activate("mirror_zoom")
		app.mirror.advance(.016,true)
		await frames(3)
		window.grab("fitting%d"%(2+i*3))
		app.activate("mirror_zoom")
		app.activate("mirror_pose")
		app.mirror.angle=.714
		app.mirror.advance(.016,true)
		await frames(3)
		window.grab("fitting%d"%(3+i*3))
		app.activate("mirror_form")
		assert(app.mirror.drill.running and not app.mirror.flying)
		app.mirror.angle=PI-.89
		for j in 120:
			app.mirror.advance(.033)
			framing()
			if j in [32,59,84,115]:
				await frames(2)
				window.grab("form%d_%d"%[i,j])
		app.activate("mirror_form")
		assert(not app.mirror.drill.running)
		app.activate("mirror_steps")
		assert(app.mirror.drill.walking and not app.mirror.flying)
		var footwork:={}
		for j in 290:
			app.mirror.angle=PI-.16-smoothstep(0.,239.,j)*PI
			app.mirror.advance(1./30.)
			framing()
			footwork[app.mirror.drill.title()]=true
			if j in [31,95,123,193]:
				await frames(2)
				window.grab("step%d_%d"%[i,j])
		assert(footwork.size()==app.mirror.drill.JOURNEY.size())
		app.activate("mirror_form")
		assert(app.mirror.drill.running and not app.mirror.drill.walking)
		app.activate("mirror_pose")
		assert(app.mirror.flying and not app.mirror.drill.running)
	app.activate("back")
	assert(app.ui.page=="title" and app.storage.options.costume==1)
	app.activate("new")
	if app.ui.page=="confirm_new": app.activate("new_confirm")
	await frames(6)
	assert(app.field.hero.costume==1)
	app._skip()
	app._open("pause")
	app.activate("mirror")
	app.activate("wear_0")
	app.activate("back")
	assert(app.ui.page=="pause")
	app.activate("back")
	app.ui.fade_in=0
	await frames(6)
	assert(app.ui.page=="play" and app.field.hero.costume==0)
	window.grab("fitting7")
	print("Fitting room PASS")
	window.queue_free()
	await frames(14)
	quit()
