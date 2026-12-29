extends "res://behaviour/journey.gd"
## A fresh journal for each attempt. Rewards and chapters belong to story mode.
const ROLES:=["qilin","luan","boss"]
const ISLANDS:=[8,9,5]
var opponent: int
var streak:=0
var tier:=1
var wounds:=0
var elapsed_ms:=0

func _init(index: int) -> void:
	super(History.new())
	opponent=index
	logbook.stage=5 if opponent==2 else 2
	logbook.checkpoint=ISLANDS[index]
	logbook.ranks=[3,3,2]

func resume() -> void:
	super()
	tier=duel.difficulty
	if opponent!=2:
		rider.pos=Map.CENTRES[logbook.checkpoint]+Vector3(5.48,0,5.89)
		_enter(ROLES[opponent],logbook.checkpoint)
		route.refresh(true)
	rider.mana=100
	rider.invulnerable=1.27

func update(dt: float,input: Intent) -> void:
	var first_event:=events.size()
	var live:=wait<0. and rider.hp>0.
	super(dt,input)
	if live: elapsed_ms=roundi(logbook.time*1000)
	for i in range(first_event,events.size()):
		if events[i][0]=="wound": wounds+=1
	streak=maxi(streak,duel.hits)

func _complete_wave() -> void:
	duel.clear()
	wait=-1
	events.append(["cleared"])
