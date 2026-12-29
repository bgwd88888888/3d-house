extends SceneTree
const Journey=preload("res://behaviour/journey.gd")
const History=preload("res://behaviour/history.gd")
const Field=preload("res://world/playfield.gd")
const Map=preload("res://world/atlas.gd")
var game:=Journey.new(History.new())
var world:=Field.new()

func _initialize():
	run.call_deferred()

func run():
	var target:=preload("capture.gd").new()
	root.add_child(target)
	target.add_child(world)
	world.configure({"quality":3,"shake":false})
	game.logbook.stage=7
	game.resume()
	var number:=0
	for mood in [1,2]:
		world.light_mode=mood
		for i in 10:
			game.rider.pos=Map.CENTRES[i]+Vector3(0,0,Map.RADII[i]*.659)
			if i==0: game.rider.pos=Map.START
			if i==5: game.rider.pos=Map.CENTRES[i]+Vector3(0,8,41.)
			world.effect(["scene"])
			game.clock+=14.
			game.rider.pitch=-.049 if i!=5 else -.181
			game.route.refresh(false)
			for j in 7:
				world.present(game,.01667)
				game.clock+=.01667
				await process_frame
			target.grab("land%d"%number)
			number+=1
	quit()
