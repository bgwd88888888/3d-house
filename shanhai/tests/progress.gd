extends SceneTree
## Test crisis recovery, world replay and the alternate ending.
const Driver=preload("pilot.gd")
const Record=preload("res://behaviour/history.gd")
const Archive=preload("res://systems/archive.gd")
const Journey=preload("res://behaviour/journey.gd")
const Frame=preload("res://systems/intent.gd")
const Atlas=preload("res://world/atlas.gd")
var errors:=0
var store:=Archive.new("user://qa-journey-")

func expect(ok: bool,info: String) -> void:
	if not ok:
		print("FAIL ",info)
		errors+=1

func _initialize() -> void:
	save_failsafe()
	resume_battles()
	exit_on_loss()
	free_roam()
	print("PROGRESS failures ",errors)
	quit(mini(errors,1))

func save_failsafe() -> void:
	var record:=Record.new()
	record.stage=2
	record.seals=8
	record.fragments=42
	record.ranks=[1,2,0]
	record.time=133.31
	expect(store.write("journey",record.data()),"first write")
	record.checkpoint=3
	expect(store.write("journey",record.data()),"rotate")
	var candidate:=Record.new()
	candidate.restore(store.read("journey"))
	expect(candidate.data()==record.data(),"numeric and array round trip")
	var file:=FileAccess.open(store.prefix+"journey",FileAccess.WRITE)
	file.store_string('{"edition":1,"state":{"checkpoint":21}}')
	file.close()
	var previous:=store.read("journey")
	expect(previous.get("checkpoint")==0 and previous.get("stage")==2,"recover backup")
	expect(store.write("journey",candidate.data()),"replace after interruption")
	expect(store._load_file("journey",store.prefix+"journey.old")==previous,"retain the healthy backup on repair")
	store.write("prefs",{"quality":20,"volume":-1,"shake":false,"story":"bad"})
	var restore:=Archive.new(store.prefix)
	expect(restore.options.quality==3 and restore.options.volume==0 and not restore.options.shake and restore.options.story==1,"settings safety")

func resume_battles() -> void:
	var d:=Driver.new()
	expect(d.intro(),"first trial")
	expect(d.sail(3),"arrive at red peak")
	for i in 20: d.tick()
	d.game.resume()
	expect(not d.game.duel.active and d.book.checkpoint==3,"restart at edge of red peak")
	d.walk(Atlas.CENTRES[3],8.)
	expect(d.game.duel.active,"restart same encounter")
	for s in [4,5,6]:
		d.book.stage=s
		d.game.resume()
		d.tick()
		if s==4: expect(d.a.air and d.game.pursuit.locks.size()==2,"chase checkpoint")
		if s==5: expect(d.game.duel.active and d.game.duel.focus.boss,"titan checkpoint")
		if s==6: expect(not d.game.duel.active and d.a.pos.z==8.,"altar checkpoint")

func exit_on_loss() -> void:
	var driver:=Driver.new()
	driver.book.stage=5
	driver.game.resume()
	for i in 3600:
		driver.tick()
		if driver.game.dead: break
	expect(driver.game.dead and driver.book.falls==1,"can die")
	driver.game.resume()
	expect(driver.a.hp==driver.book.max_health() and not driver.game.dead and driver.game.duel.enemies.size()==1,"full retry")
	print("LOSS checkpoint ",driver.book.stage," restored ",driver.a.hp)

func free_roam() -> void:
	var d:=Driver.new()
	if not d.campaign():
		expect(false,"finish chapter")
		return
	expect(d.book.ending==1,"first ending")
	d.game.resume()
	for id in [7,6,3,2,8,9,5,1,4,0]:
		if not d.sail(id) or d.route.interaction!="page":
			expect(false,"reach page %d, interaction %s, at %s"%[id,d.route.label,d.a.pos])
			return
		d.press("use")
		d.tick()
		expect(d.book.found(id),"collect %s"%id)
	expect(d.book.fragments==1023 and d.book.visited==1023,"complete atlas")
	expect(d.book.points()==10,"perk count")
	for i in 3:
		while d.book.improve(i): pass
	expect(d.book.ranks==[5,5,5] and d.book.points()==3,"all abilities")
	expect(d.ending() and d.book.ending==2,"replay for hidden ending")
	d.game.resume()
	expect(d.sail(1),"visit endless")
	d.press("use")
	expect(d.fight(true,true,4) and d.book.best_wave==3,"survive three waves")
	var previous:=d.book.victories
	d.book.next_cycle()
	d.game.resume()
	expect(d.book.cycle==2 and d.book.victories==previous and d.book.best_wave==3 and d.book.points()==0 and d.book.stage==0,"begin cycle")
	print("REPLAY fragments=10/10, endings=2, waves=",d.book.best_wave," cycle=",d.book.cycle)
