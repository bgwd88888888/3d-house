extends RefCounted
## Each guardian and difficulty has an independent personal best.
const Trial=preload("res://behaviour/trial.gd")

static func key(opponent: int,tier: int) -> String:
	return "%d-%d"%[opponent,tier]

static func valid(data: Dictionary) -> bool:
	for id in data:
		if id not in ["0-0","0-1","0-2","1-0","1-1","1-2","2-0","2-1","2-2"]: return false
		var row=data[id]
		if not row is Dictionary: return false
		for field in ["ms","streak","wins","wounds"]:
			var value=row.get(field)
			if not (value is int or value is float) or not is_finite(value) or value<0: return false
		if row.ms<1 or row.wins<1: return false
	return true

static func finish(previous: Dictionary,challenge: Trial) -> Dictionary:
	return {
		"wins":int(previous.get("wins",0))+1,
		"ms":mini(challenge.elapsed_ms,int(previous.get("ms",challenge.elapsed_ms))),
		"wounds":mini(challenge.wounds,int(previous.get("wounds",challenge.wounds))),
		"streak":maxi(challenge.streak,int(previous.get("streak",0)))
	}
