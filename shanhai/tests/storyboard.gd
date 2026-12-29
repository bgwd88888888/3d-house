extends SceneTree
const Journey=preload("res://behaviour/journey.gd")
const History=preload("res://behaviour/history.gd")
const Field=preload("res://world/playfield.gd")
const Intent=preload("res://systems/intent.gd")
var game:=Journey.new(History.new())
var world:=Field.new()

func _initialize():
	scene.call_deferred()

func scene():
	root.add_child(world)
	world.configure({"quality":2,"shake":true})
	for id in [0,1,2,3,4,5,6,7]:
		game.logbook.stage=id
		game.logbook.checkpoint=[0,1,2,5,5,5,5,4][id]
		game.resume()
		if id==1:
			game.rider.pos.z-=5.33
		if id==3:
			game.travel.launch()
			game.rider.pos=Vector3(39,89,-462)
			game.rider.yaw=-.18
			game.rider.velocity=Vector3(0,0,-21)
		if id==4:
			game.pursuit.round_time=5
		if id==5:
			game.rider.pos=Vector3(0,0,1.61)
			game.duel.enemies[0].enter("wind",1.26)
		for tick in 13:
			game.update(.0166,Intent.new())
			for event in game.events:
				world.effect(event)
			game.events.clear()
			world.present(game,.0166)
			await process_frame
		await shot("shot%d"%id)
	quit()

func shot(id):
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../../out/shanhai-tools/"+id+".png"))
	print(id," ",Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)," calls ", Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)," triangles, ",Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)/1048576," MB")
