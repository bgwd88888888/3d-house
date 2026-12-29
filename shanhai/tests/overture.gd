extends RefCounted
## Traverses the actual session controls. No writes to runtime character or encounter state.
const App=preload("res://systems/session.gd")
const Book=preload("res://behaviour/history.gd")
const PREFIX="user://qa-opening-"
var app:=App.new(PREFIX)
var story: Dictionary

func seed(costume:=0) -> void:
	var history:=Book.new()
	history.stage=2
	history.checkpoint=3
	history.fragments=2
	history.time=195.816
	history.visited=11
	history.victories=1
	assert(app.storage.write("journey",history.data()))
	app.storage.options.costume=costume
	story=app.storage.read("journey")

func key(code: Key,on: bool) -> void:
	var event:=InputEventKey.new()
	event.keycode=code
	event.physical_keycode=code
	event.pressed=on
	app._input(event)

func tap(code: Key) -> void:
	key(code,true)
	key(code,false)

func fight() -> void:
	var victim:=app.game.duel.focus
	var rider:=app.game.rider
	var guard:=false
	var cut:=false
	var walk:=false
	if victim:
		var gap:=rider.pos.distance_to(victim.pos)
		var close:=victim.mode=="wind" and victim.length-victim.clock<.38
		guard=victim.mode=="strike" and not victim.fired and victim.attack<2
		walk=gap>2.34 and victim.mode not in ["wind","strike","shift"]
		cut=gap<3.4 and not guard and not close and victim.mode!="shift" and victim.attacks>0
		if victim.mode=="strike" and victim.attack>=2 and not victim.fired:
			tap(KEY_SHIFT)
		if rider.mana>=75 and rider.burst_cd<=0 and gap<4.6 and victim.mode in ["recover","broken"]:
			tap(KEY_R)
		if rider.hp<47: tap(KEY_H)
	app.keys.set_button("north",walk)
	app.keys.set_button("guard",guard)
	app.keys.set_button("cut",cut)
