extends SceneTree
## Route keyboard, pointer and pinch through the normal input handler.
const Session=preload("res://systems/session.gd")
const Album=preload("res://systems/album.gd")
const Capture=preload("capture.gd")
var stage:=Capture.new()
var app:=Session.new("user://qa-camera-")
var errors:=0
var n:=0

func _initialize() -> void:
	run.call_deferred()

func check(ok: bool,step: String) -> void:
	if not ok:
		print("FAIL ",step)
		errors+=1

func press(key: Key) -> void:
	var action:=InputEventKey.new()
	action.keycode=key
	action.physical_keycode=key
	action.pressed=true
	app._input(action)
	action.pressed=false
	app._input(action)

func frames(ticks: int) -> void:
	for i in ticks: await process_frame

func shoot() -> void:
	await frames(3)
	stage.grab("lens%d"%n)
	n+=1

func play(kind: String) -> void:
	app._load_next(kind)
	await frames(6)
	if app.ui.page!="play": app._switch("play")
	app._skip()
	app.ui.fade_in=0.
	await frames(4)

func run() -> void:
	root.add_child(stage)
	stage.add_child(app)
	await frames(5)
	await play("new")
	var position:=app.game.rider.pos
	var state:=app.field.camera.transform
	var clock:=app.game.clock
	press(KEY_G)
	check(app.ui.page=="photo","from play")
	await shoot()
	press(KEY_Z)
	await shoot()
	var before:=DirAccess.get_files_at(Album.FOLDER).size() if DirAccess.dir_exists_absolute(Album.FOLDER) else 0
	press(KEY_SPACE)
	await frames(6)
	var photos:=DirAccess.get_files_at(Album.FOLDER)
	check(photos.size()==before+1 and not app.shooting and app.ui.visible,"write")
	if photos.size()>0:
		var file:=Album.FOLDER.path_join(photos[-1])
		var pic:=Image.load_from_file(ProjectSettings.globalize_path(file))
		check(pic.get_size()==stage.size,"correct dimensions")
		pic.save_png(ProjectSettings.globalize_path("res://../../out/shanhai-tools/saved-photo.png"))
	press(KEY_T)
	check(app.ui.hide_ui,"hide")
	var drag:=InputEventMouseMotion.new()
	drag.button_mask=MOUSE_BUTTON_MASK_LEFT
	drag.relative=Vector2(87,-18)
	app._input(drag)
	await shoot()
	check(app.game.clock==clock and app.game.rider.pos==position,"simulation stopped")
	press(KEY_G)
	check(app.ui.page=="play" and app.field.camera.transform.is_equal_approx(state),"reset")
	app._open("pause")
	app.activate("photo")
	app.activate("back")
	check(app.ui.page=="pause","pause origin")
	app.activate("title")
	for id in 3:
		app.ui.opponent=id
		await play("challenge")
		var health:=app.game.rider.hp
		press(KEY_G)
		press(KEY_TAB)
		check(app.still.opponent==app.still.subject,"swap %s"%id)
		await shoot()
		press(KEY_Z)
		await shoot()
		var radius:=app.still.range_m
		for j in 2:
			var touch:=InputEventScreenTouch.new()
			touch.index=j
			touch.pressed=true
			touch.position=Vector2(480+j*211,408)
			app._input(touch)
		var pinch:=InputEventScreenDrag.new()
		pinch.index=1
		pinch.position=Vector2(770,408)
		app._input(pinch)
		check(app.still.range_m<radius,"pinch")
		check(app.game.rider.hp==health,"foe held")
		press(KEY_ESCAPE)
		app.keys.touch=false
		app.activate("title")
	print("PHOTOS failures ",errors)
	stage.queue_free()
	await frames(15)
	quit(mini(1,errors))
