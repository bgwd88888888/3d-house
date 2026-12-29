extends RefCounted

const Map = preload("res://world/atlas.gd")
const Rider = preload("res://behaviour/pilot.gd")
const Logbook = preload("res://behaviour/history.gd")
const Gates = preload("res://behaviour/race.gd")
const ORDER := [2,0,1]
const SHORT := ["松","月","泉"]
const AIMS := ["敲响听风台的古钟","穿过山门，到照影院试剑","","穿越天门，追上巨鲲","斩断束缚巨鲲的天锁","击败镇海天将","触碰祭坛，归还山河","访遍十岛，寻回山海残篇"]
const TRIALS := {2:"在落星瀑依次鸣钟",3:"前往赤霄崖，击退铜甲卫",4:"到栖鹤岭开启逐风试炼"}
var a: Rider
var book: Logbook
var race: Gates
var pin := -1
var chime := 0
var current := 0
var fragment := -1
var interaction := ""
var label := ""
var point := Vector3.ZERO
var target := Vector3.ZERO
var objective := ""
var quest_id := 0

func _init(hero: Rider,trial: Gates) -> void:
	a=hero
	book=a.journal
	race=trial

func places() -> Array:
	var candidates: Array = []
	if book.stage==2:
		for i in [2,3,4]:
			if not book.earned(i):
				candidates.append(i)
	elif book.stage==7:
		for i in Map.CENTRES.size():
			if not book.found(i):
				candidates.append(i)
	else:
		candidates.append([0,1,2,5,5,5,5,0][book.stage])
	return candidates

func choose() -> void:
	var list := places()
	quest_id=Map.nearest(a.pos,list) if list.size() else 1
	if pin>=0:
		quest_id=pin
	if book.stage==2 and pin<0 and current==2 and not book.earned(2):
		quest_id=2

func refresh(battling: bool) -> void:
	current=Map.island_at(a.pos)
	interaction=""
	label=""
	fragment=-1
	objective=AIMS[book.stage]
	target=Map.CENTRES[quest_id]
	if book.stage==0:
		target=Map.BELL
	elif book.stage==2:
		objective=TRIALS.get(quest_id,"前往"+Map.NAMES[quest_id])
		if quest_id==2 and not book.earned(2):
			target=Map.CENTRES[2]+Map.CHIMES[ORDER[chime]]
			objective="依次敲钟　泉 · 松 · 月　%d/3"%chime
	elif book.stage==6:
		target=Vector3(0,0,-1)
	elif book.stage==7 and not book.found(quest_id):
		target=Map.STONES[quest_id]
	if pin>=0 and pin not in places():
		objective="前往"+Map.NAMES[pin]
		target=Map.CENTRES[pin] if book.found(pin) else Map.STONES[pin]
	if race.live:
		target=Gates.PATH[race.ring]
		objective="逐风　%d / %d　 ·　%.1f 秒"%[race.ring,Gates.PATH.size(),race.limit-race.time]
		return
	if battling or book.stage in [4,5]:
		return
	if book.stage==6:
		if a.pos.distance_to(target)<4.8:
			_offer("release","归还山河",target)
		return
	if a.cruise:
		_offer("track","停止引航",target)
		return
	if pin>=0 and pin!=current and book.stage>0 and a.pos.distance_to(target)>24.:
		_offer("track","御剑引航",target)
		return
	if current>=0 and not book.found(current) and a.pos.distance_to(Map.STONES[current])<3.3:
		fragment=current
		_offer("page","拾取残篇",Map.STONES[current])
		return
	if current==0 and a.pos.distance_to(Map.BELL)<5.58 and (book.stage==0 or (not a.air and (a.hp<book.max_health() or a.flasks<book.medicine()))):
		_offer("bell","叩响古钟" if book.stage==0 else "调息回春",Map.BELL)
	elif current==2 and book.stage==2 and not book.earned(2):
		for i in 3:
			var here: Vector3 = Map.CENTRES[2]+Map.CHIMES[i]
			if a.pos.distance_to(here)<4.1:
				_offer("chime"+str(i),"鸣钟 · "+SHORT[i],here)
				break
	elif current==4 and book.stage>=2 and (not book.earned(4) or pin<0) and a.pos.distance_to(Map.CENTRES[4])<7.51:
		_offer("trial","开始逐风",Map.CENTRES[4])
	elif current==5 and book.stage in [3,7] and a.pos.distance_to(Map.CENTRES[5])<9.0:
		_offer("pursue","穿越天门" if book.stage==3 else "再战巨鲲",Map.CENTRES[5])
	elif current==1 and book.stage==7 and a.pos.distance_to(Map.CENTRES[1])<8.0:
		_offer("survive","无尽试剑",Map.CENTRES[1])
	elif current in [8,9] and book.stage>=2 and a.pos.distance_to(Map.CENTRES[current])<10.9:
		var verb:="再战" if book.bonded(current) else "挑战"
		_offer("guardian",verb+("麒麟" if current==8 else "青鸾"),Map.CENTRES[current])
	if interaction=="" and book.stage>=1 and a.pos.distance_to(target)>24:
		_offer("track","停止引航" if a.cruise else "御剑引航",target)

func _offer(key: String,tip: String,at: Vector3) -> void:
	interaction=key
	label=tip
	point=at
