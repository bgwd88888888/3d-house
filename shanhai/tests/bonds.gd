extends SceneTree
## Fly to both optional duels using normal input, win, restore, then repeat the duel.
const Driver=preload("pilot.gd")
const Archive=preload("res://systems/archive.gd")
const Record=preload("res://behaviour/history.gd")
const Atlas=preload("res://world/atlas.gd")
var errors:=0

func _initialize() -> void:
	var store:=Archive.new("user://qa-bonds-")
	var legacy:=Record.new().data()
	legacy.erase("bonds")
	store.write("journey",legacy)
	var old:=store.read("journey")
	check(not old.is_empty(),"legacy save")
	var first:=Record.new()
	first.restore(old)
	check(first.bonds==0 and first.medicine()==3,"legacy defaults")
	for difficulty in 3:
		var d:=Driver.new(difficulty)
		check(d.intro(),"reach second stage")
		d.book.improve(0)
		d.book.improve(1)
		for id in [8,9,8]:
			if not d.sail(id):
				errors+=1
				break
			if d.route.interaction=="page":
				d.press("use")
				d.tick()
			check(d.route.interaction=="guardian","guardian offer "+str(id))
			d.press("use")
			check(d.game.duel.active and d.game.duel.focus.beast,"begin")
			var elapsed:=d.clock
			check(d.fight(),"win "+str(id))
			print("tier ",difficulty," ",Atlas.NAMES[id]," ",snappedf((d.clock-elapsed)/60.,.01),"s, deflects ",d.book.deflects," wounds ",d.damage)
			check(d.book.bonded(id) and d.book.stage==2 and d.a.hp==d.book.max_health(),"reward")
			check(d.a.flasks==d.book.medicine(),"restore medicine")
		check(d.book.bonds==3 and d.book.medicine()==4,"both acquired")
		store.write("journey",d.book.data())
		var reload:=Record.new()
		reload.restore(store.read("journey"))
		var saved:=reload.data()
		for key in d.book.data():
			var before=d.book.get(key)
			var after=saved[key]
			var same: bool=absf(before-after)<.000001 if before is float else before==after
			check(same,"persistence %s %s -> %s"%[key,before,after])
		reload.next_cycle()
		check(reload.bonds==0 and reload.medicine()==3,"new cycle")
	print("BONDS failures ",errors)
	quit(mini(1,errors))

func check(ok: bool,label: String) -> void:
	if not ok:
		errors+=1
		print("FAIL ",label)
