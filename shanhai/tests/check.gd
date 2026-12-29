extends SceneTree
const Journey = preload("res://behaviour/journey.gd")
const History = preload("res://behaviour/history.gd")
const InputFrame = preload("res://systems/intent.gd")
const Archive = preload("res://systems/archive.gd")
const Map = preload("res://world/atlas.gd")
var errors := 0

func verify(condition: bool,message: String):
	if not condition:
		print("FAIL  ", message)
		errors+=1

func _initialize():
	var book := History.new()
	var game := Journey.new(book)
	game.resume()
	var frame := InputFrame.new()
	for i in 180:
		if i==0:
			frame.move=Vector2(-.37,.84)
		if i==47:
			frame.actions["use"]=true
		if i==48:
			frame.actions.clear()
			frame.move=Vector2.ZERO
		if i==120:
			frame.actions["use"]=true
		if i==121:
			frame.actions.clear()
		game.update(1./60,frame)
	verify(book.stage==1,"bell")
	print("travel ",game.rider.pos," ",game.route.label)
	print(errors," failures")
	quit(errors)
