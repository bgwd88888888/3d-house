extends SceneTree
## Lose the actual lesson without input and replay it, skipping all four sequences.
const Driver=preload("overture.gd")
var input:=Driver.new()
var app:=input.app
var errors:=0

func _initialize() -> void:
	run.call_deferred()

func expect(value: bool,label: String) -> void:
	if value: return
	print("FAIL ",label)
	errors+=1

func tick() -> void:
	app._physics_process(1./60.)
	app._process(1./60.)

func run() -> void:
	input.seed()
	root.add_child(app)
	app.set_physics_process(false)
	app.set_process(false)
	app.set_process_input(false)
	app.activate("revisit")
	for i in 4: tick()
	input.tap(KEY_SPACE)
	input.tap(KEY_E)
	tick()
	expect(app.ring_pending,"waiting for the bell")
	input.tap(KEY_E)
	tick()
	expect(app.field.bell==0 and not app.ring_pending and app.game.rider.cruise,"quick E before bell strike")
	for i in 850:
		tick()
		if app.game.duel.active: break
	expect(app.game.duel.active and app.field.camera.cut_kind==1,"first duel")
	input.tap(KEY_ENTER)
	tick()
	for i in 4800:
		app._physics_process(1./60.)
		if app.ui.page=="dead": break
	expect(app.ui.page=="dead" and app.game.wounds>0,"defeat")
	app.activate("retry")
	tick()
	expect(app.game.logbook.stage==1 and app.game.duel.active and app.field.camera.cut==0,"direct retry")
	expect(app.game.rider.hp==app.game.logbook.max_health() and app.game.wounds==0 and app.game.best_chain==0,"fresh attempt")
	expect(app.storage.read("journey")==input.story,"story preserved on retry")
	for i in 3400:
		input.fight()
		tick()
		if app.field.camera.cut>0: break
	expect(app.game.finished and app.field.camera.cut_kind==3,"victory")
	input.tap(KEY_ESCAPE)
	expect(app.ui.page=="recap","skip victory")
	app.activate("revisit")
	for i in 5: tick()
	expect(app.game.logbook.stage==0 and app.game.wounds==0,"reset replay run")
	input.tap(KEY_SPACE)
	input.tap(KEY_M)
	tick()
	expect(app.ui.page=="play","side trips disabled")
	input.tap(KEY_ESCAPE)
	app.activate("title")
	expect(app.storage.read("journey")==input.story and app.ui.journal==app.logbook,"story preserved to title")
	print("DEFEAT RETRY SKIPS failures ",errors)
	app.audio.silence()
	app.queue_free()
	for i in 12: await process_frame
	quit(mini(1,errors))
