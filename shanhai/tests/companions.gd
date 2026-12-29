extends SceneTree
## Visual QA for both bond rewards and their appearance during the final duel.
const Field=preload("res://world/playfield.gd")
const Game=preload("res://behaviour/journey.gd")
const Journal=preload("res://behaviour/history.gd")
const Command=preload("res://systems/intent.gd")
const Stage=preload("capture.gd")
var view:=Stage.new()
var world:=Field.new()
var game:=Game.new(Journal.new())
var index:=0

func _initialize() -> void:
	run.call_deferred()

func step(dt: float,input: Command=null) -> void:
	game.update(dt,input if input else Command.new())
	for e in game.events: world.effect(e)
	game.events.clear()
	world.present(game,dt)

func snap() -> void:
	for i in 3: await process_frame
	view.grab("pact%d"%index)
	index+=1

func run() -> void:
	root.add_child(view)
	view.add_child(world)
	world.configure({"quality":3,"shake":false})
	game.logbook.stage=2
	game.logbook.bonds=3
	game.resume()
	for i in 60: step(1./60)
	assert(world.companions.friends[8].visible)
	await snap()
	game.route.pin=2
	game.route.choose()
	game.route.refresh(false)
	var use:=Command.new()
	use.actions["use"]=true
	step(1./60,use)
	for i in 8:
		for f in 53: step(1./60)
		await snap()
	assert(world.companions.friends[9].visible)
	world.companions.enabled=false
	step(1./60)
	for pet in world.companions.friends.values():
		assert(not pet.visible)
	world.companions.enabled=true
	game.logbook.stage=5
	game.logbook.checkpoint=5
	game.resume()
	for f in 103: step(1./60)
	var foe:=game.duel.focus
	var health:=foe.hp
	var burst:=Command.new()
	burst.actions["burst"]=true
	step(1./60,burst)
	for i in 6:
		for f in 11: step(1./60)
		await snap()
	assert(foe.hp<health)
	print("Pact effects PASS")
	view.queue_free()
	await process_frame
	quit()
