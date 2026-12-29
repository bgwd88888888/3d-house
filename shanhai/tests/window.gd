extends SceneTree
## Run the menu and gameplay inputs through the root viewport, including a normal close.
const Shell=preload("res://systems/session.gd")
const Archive=preload("res://systems/archive.gd")
var app:=Shell.new("user://qa-window-")
var errors:=0

func _initialize() -> void:
	auto_accept_quit=false
	run.call_deferred()

func frames(n: int) -> void:
	for i in n: await process_frame

func expect(flag: bool,check: String) -> void:
	if not flag:
		print("FAIL ",check)
		errors+=1

func key(code: Key,down: bool) -> void:
	var event:=InputEventKey.new()
	event.keycode=code
	event.physical_keycode=code
	event.pressed=down
	root.push_input(event,true)

func tap(code: Key) -> void:
	key(code,true)
	await physics_frame
	await physics_frame
	key(code,false)
	await frames(2)

func screen_mode() -> void:
	var initial:=root.size
	var desktop:=DisplayServer.screen_get_size(root.current_screen)
	for mode in [Window.MODE_FULLSCREEN,Window.MODE_WINDOWED]:
		var expected:=desktop if mode==Window.MODE_FULLSCREEN else initial
		await tap(KEY_F11)
		for i in 167:
			await frames(1)
			if i>48 and root.mode==mode and expected==root.size: break
		expect(root.mode==mode,"screen mode toggle")
		print("SCREEN ",root.mode," expected ",expected," size ",root.size," drawable ",root.get_texture().get_size()," rate ",root.scaling_3d_scale," mode ",root.scaling_3d_mode)
		if mode==Window.MODE_FULLSCREEN: root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../../out/shanhai-tools/full.png"))
		if app.ui.page=="pause": await tap(KEY_P)

func fly() -> void:
	await tap(KEY_F)
	await frames(46)
	expect(app.game.rider.air,"keyboard takeoff")
	var move:=InputEventMouseMotion.new()
	move.screen_relative=Vector2(-111,-26)
	root.push_input(move,true)
	key(KEY_W,true)
	key(KEY_D,true)
	await frames(14)
	await tap(KEY_Q)
	await frames(13)
	expect(app.game.rider.state=="throw","cast in flight")
	var image:=root.get_texture().get_image()
	image.save_png(ProjectSettings.globalize_path("res://../../out/shanhai-tools/desktop-flight.png"))
	await tap(KEY_Q)
	expect(not app.game.rider.outgoing,"follow sword")
	key(KEY_W,false)
	key(KEY_D,false)
	await frames(43)

func click(id: String) -> void:
	for hit in app.ui.targets:
		if hit[1]!=id: continue
		var button:=InputEventMouseButton.new()
		button.position=hit[0].get_center()
		button.button_index=MOUSE_BUTTON_LEFT
		button.pressed=true
		root.push_input(button,true)
		button.pressed=false
		root.push_input(button,true)
		await frames(3)
		return
	expect(false,"missing button "+id)

func run() -> void:
	root.add_child(app)
	await frames(16)
	expect(app.ui.page=="title" and app.ui.targets.size()>=6,"opening menu")
	if OS.get_cmdline_user_args().has("exit"):
		print("CLOSE menu")
		await click("exit")
		return
	await tap(KEY_V)
	await click("wear_1")
	await click("mirror_zoom")
	expect(app.ui.page=="mirror" and app.mirror.close_up,"wear from title")
	await tap(KEY_ESCAPE)
	await click("new")
	if app.ui.page=="confirm_new": await click("new_confirm")
	await frames(8)
	expect(app.field.hero.costume==1,"live outfit")
	await tap(KEY_P)
	var beat:=app.field.camera.cut
	await frames(5)
	expect(app.ui.page=="pause" and beat==app.field.camera.cut,"freeze storyboards")
	await tap(KEY_P)
	expect(app.ui.page=="play" and app.field.camera.cut>0.,"resume storyboard")
	await tap(KEY_SPACE)
	await tap(KEY_E)
	expect(app.logbook.stage==1,"ring bell")
	await tap(KEY_M)
	expect(app.ui.page=="map","open chart")
	await click("go_8")
	expect(app.ui.page=="play" and app.game.route.pin==8,"mark northwestern island")
	await tap(KEY_M)
	await click("go_main")
	expect(app.game.route.quest_id==1,"restore story destination")
	if OS.get_cmdline_user_args().has("fullscreen"): await screen_mode()
	if OS.get_cmdline_user_args().has("fly"): await fly()
	await tap(KEY_E)
	expect(app.game.rider.cruise,"follow wind")
	await tap(KEY_ESCAPE)
	expect(app.ui.page=="pause","pause control")
	var held:=app.game.rider.pos
	await frames(4)
	expect(held==app.game.rider.pos,"frozen while paused")
	await click("back")
	await tap(KEY_V)
	await click("wear_0")
	await tap(KEY_V)
	expect(app.ui.page=="play" and app.field.hero.costume==0,"return to flight")
	await tap(KEY_G)
	await tap(KEY_Z)
	expect(app.ui.page=="photo" and app.still.portrait,"freeze flight photo")
	await tap(KEY_G)
	expect(app.ui.page=="play","resume after photo")
	print("WINDOW inputs failures ",errors)
	root.propagate_notification(Node.NOTIFICATION_WM_CLOSE_REQUEST)
	await frames(1)
	var disk:=Archive.new(app.storage.prefix)
	expect(disk.read("journey").get("stage")==1 and disk.options.costume==0,"saved on close")
	print("CLOSE story failures ",errors)
