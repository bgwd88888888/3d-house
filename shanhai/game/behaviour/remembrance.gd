extends "res://behaviour/journey.gd"
## One unrecorded visit to the opening. The regular journal is never supplied here.
var best_chain:=0
var wounds:=0
var finished:=false

func resume() -> void:
	super.resume()
	wounds=0
	best_chain=0
	logbook.deflects=0
	finished=false

func _init() -> void:
	super(History.new())

func update(dt: float,input: Intent) -> void:
	if finished: return
	var before:=events.size()
	super(dt,input)
	best_chain=maxi(best_chain,duel.hits)
	for i in range(before,events.size()):
		if events[i][0]=="wound": wounds+=1
	finished=logbook.stage==2
