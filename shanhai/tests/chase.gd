extends SceneTree
const Story=preload("res://behaviour/journey.gd")
const Book=preload("res://behaviour/history.gd")
const Field=preload("res://world/playfield.gd")
const InputState=preload("res://systems/intent.gd")
var game:=Story.new(Book.new())
var field:=Field.new()

func _initialize():
	run.call_deferred()

func run():
	root.add_child(field)
	field.configure({"quality":3,"shake":true})
	game.logbook.stage=4
	game.resume()
	for t in range(13):
		var i:=InputState.new()
		game.pursuit.clock=2.9*t
		game.pursuit.round_time=5.
		if t<2:
			game.pursuit.round_time=t*1.3
		game.pursuit.wave=mini(3,t/3)
		game.pursuit._next()
		game.pursuit.round_time=5. if t>=2 else t*1.3
		game.rider.pos=Vector3([0.,-17.,17.][t%3],[68.,78.,90.][t/3%3],0)
		i.held["cut"]=true
		for j in 11:
			game.update(.0167,i)
			for e in game.events:
				field.effect(e)
			game.events.clear()
			field.present(game,.0167)
			if j>7:
				await process_frame
		root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../../out/shanhai-tools/wing%d.png"%t))
		var at:=field.camera.unproject_position(game.rider.pos)
		assert(at.y<820 and at.y>300)
		for lock in game.pursuit.locks:
			var hit:=field.camera.unproject_position(lock.pos)
			if hit.x<85 or hit.x>1515 or hit.y<73 or hit.y>790: print("MARGIN ",t," ",hit)
		print(t," player ",at," HP ",game.rider.hp)
	quit()
