extends SceneTree
## Full session transitions using an isolated, pre-existing story slot.
const Session=preload("res://systems/session.gd")
const Archive=preload("res://systems/archive.gd")
const Story=preload("res://behaviour/history.gd")
const Trial=preload("res://behaviour/trial.gd")
const Records=preload("res://behaviour/records.gd")
const Driver=preload("pilot.gd")
const Capture=preload("capture.gd")
const SLOT:="user://qa-practice-"
var frame:=Capture.new()
var app:=Session.new(SLOT)
var driver:=Driver.new()
var shoot:=DisplayServer.get_name()!="headless"
var stored: Dictionary
var errors:=0

func _initialize() -> void:
	run.call_deferred()

func verify(test: bool,label: String) -> void:
	if not test:
		errors+=1
		print("FAIL ",label)

func grab(id: int) -> void:
	if not shoot: return
	app.ui.refresh(.0)
	app.ui.queue_redraw()
	for i in 3: await process_frame
	frame.grab("trials%d"%id)

func match_start() -> void:
	app.activate("challenge")
	app._process(.0167)
	app._process(.0167)
	verify(app.ui.page=="play" and app.game is Trial,"launch practice")
	driver.game=app.game
	driver.a=app.game.rider
	driver.book=app.game.logbook
	verify(app.game.duel.active and app.game.rider.mana==100,"start values")
	verify(app.game.duel.focus.role_name==Trial.ROLES[app.ui.opponent],"right opponent")
	verify(app.game.logbook!=app.logbook,"separate journals")
	verify(app.ui.notice.life<=0.,"no chapter reward in practice")
	app._save()
	verify(app.storage.read("journey")==stored,"practice save guard")

func run() -> void:
	var book:=Story.new()
	book.stage=3
	book.seals=28
	book.time=1705.
	book.checkpoint=2
	book.ranks=[1,2,1]
	book.fragments=81
	app.storage.write("journey",book.data())
	stored=app.storage.read("journey")
	root.add_child(frame)
	frame.add_child(app)
	app.set_physics_process(false)
	app.set_process(false)
	for i in 5: await process_frame
	app.activate("trials")
	for id in 3:
		var key:=Records.key(id,app.storage.options.story)
		var wins:=int(app.ui.bests.get(key,{}).get("wins",0))
		app.activate("opponent_%d"%id)
		app._process(.033)
		await grab(id*4)
		app.activate("mirror_zoom")
		app.mirror.advance(.033,true)
		app._process(.033)
		await grab(id*4+1)
		match_start()
		if id==0:
			app._open("book")
			verify(app.ui.page=="play","no story perks")
			app._open("pause")
			app.activate("mirror")
			app.activate("wear_1")
			app.activate("back")
			app.activate("back")
			verify(app.ui.page=="play" and app.field.hero.costume==1,"outfit in practice")
		var views:={}
		for i in 5900:
			if app.ui.page!="play": break
			app.game.update(1./60,driver.swordplay(true,true))
			app._consume()
			app.ui.refresh(1./60)
			if i%3==0 or app.ui.page!="play": app.field.present(app.game,.05)
			if i==56: await grab(id*4+2)
			var target:=app.game.duel.focus
			if shoot and target and i%3==0:
				var tag:=-1
				if target.mode=="wind" and target.phase()>.74: tag=0
				if target.mode=="strike" and target.phase()>.35: tag=1
				for storm in app.game.duel.weather.fields:
					if storm.left/storm.span<.71: tag=2 if storm.wave else 3
				if tag>=0 and not views.has(tag):
					views[tag]=true
					await grab(12+id*4+tag)
		print("trial ",id," ",app.ui.page," hp ",app.game.rider.hp," time ",snappedf(app.game.logbook.time,.01))
		verify(app.ui.page=="cleared","trial won %d"%id)
		var scores:=Archive.new(SLOT).read("records")
		verify(scores.has(key) and scores[key].wins==wins+1,"wins survive restart")
		verify(app.game.wounds>0 and app.game.elapsed_ms<app.game.logbook.time*1000-1000,"timer stops on killing blow")
		verify(not app.field.marks.visible and not app.field.guardians.visible,"story objects stay hidden")
		await grab(id*4+3)
		if id==2:
			match_start()
			for i in 6800:
				app._physics_process(1./60)
				if app.ui.page!="play": break
			verify(app.ui.page=="dead","trial lost")
			verify(app.storage.read("records")==scores,"defeat preserves clear record")
			match_start()
			app._open("pause")
		app.activate("trials")
		verify(app.game==null and app.ui.page=="trials","return to select")
		verify(app.storage.read("journey")==stored,"story disk state")
		verify(app.logbook.time==1705. and app.ui.journal==app.logbook,"story memory")
	app.activate("back")
	app.activate("continue")
	app._process(.016)
	app._process(.016)
	verify(not (app.game is Trial) and app.game.logbook.time==1705. and app.game.logbook.seals==28,"continue story")
	frame.queue_free()
	for i in 15: await process_frame
	print("TRIALS failures ",errors)
	quit(mini(errors,1))
