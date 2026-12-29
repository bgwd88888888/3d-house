extends SceneTree
const Capture=preload("capture.gd")
const Driver=preload("overture.gd")
var surface:=Capture.new()
var input:=Driver.new()
var app:=input.app
var frame:=0
var prefix:="act"

func _initialize() -> void:
	run.call_deferred()

func ticks(count:=1) -> void:
	for i in count:
		app._physics_process(1./60.)
		app._process(1./60.)

func snap(tag: String) -> void:
	for i in 4: await process_frame
	surface.grab("%s%d"%[prefix,frame])
	print(frame," ",tag)
	frame+=1

func cut_frames(kind: int,markers: Array) -> void:
	assert(app.field.camera.cut_kind==kind)
	for t: float in markers:
		var until:=ceili((t-app.field.camera.cut_duration+app.field.camera.cut)*60.)
		if until>0: ticks(until)
		await snap("cut %d %.2f"%[kind,t])
	for i in 780:
		if app.field.camera.cut<=0: break
		ticks()
	assert(app.field.camera.cut<=0.)

func run() -> void:
	var args:=OS.get_cmdline_user_args()
	if args.size(): prefix=args[0]
	input.seed(1 if args.size()>1 else 0)
	root.add_child(surface)
	surface.add_child(app)
	app.set_physics_process(false)
	app.set_process(false)
	app.set_process_input(false)
	await snap("menu")
	assert(app.ui.targets[0][1]=="revisit")
	app.activate("revisit")
	ticks(5)
	input.tap(KEY_SPACE)
	input.tap(KEY_ESCAPE)
	assert(app.ui.page=="pause")
	app.activate("title")
	assert(input.story==app.storage.read("journey"))
	app.activate("revisit")
	ticks(6)
	await cut_frames(0,[.86,3.14,4.8,6.64,7.47,8.85,9.47,10.57,11.5])
	ticks(90)
	await snap("bell offer")
	input.tap(KEY_E)
	ticks()
	await cut_frames(2,[.41,1.08,1.46,2.93,3.88])
	ticks(30)
	await snap("flight offer")
	input.tap(KEY_E)
	for i in 780:
		ticks()
		if app.game.duel.active: break
		if i%51==24: await snap("air "+str(app.game.rider.pos))
	assert(app.game.duel.active)
	await cut_frames(1,[.48,1.37,2.53,3.17,3.86,4.65,5.68,6.31])
	var seen:={}
	for i in 3200:
		if app.field.camera.cut>0 or app.ui.page!="play": break
		input.fight()
		ticks()
		var e:=app.game.duel.focus
		var moment:="victory" if not e else ("2 " if e.angry else "1 ")+e.mode
		if (not e or e.phase()>.41) and not seen.has(moment):
			seen[moment]=true
			await snap(moment)
	assert(app.ui.page=="play" and app.game.finished)
	await cut_frames(3,[.6,1.5,2.82,3.36,5.68])
	await snap("recap")
	assert(app.ui.page=="recap")
	app._save()
	assert(app.storage.read("journey")==input.story)
	app.activate("continue")
	ticks(3)
	assert(app.game.logbook==app.logbook and app.game.logbook.stage==2 and app.game.logbook.checkpoint==3)
	await snap("resume")
	print("REVISIT PASS ",app.game.logbook.time)
	app.audio.silence()
	surface.queue_free()
	for i in 14: await process_frame
	quit()
