extends RefCounted
## Device-independent, consumed once per physics frame.
var move := Vector2.ZERO
var look := Vector2.ZERO
var actions := {}
var held := {}
var hover := 0.0

func pressed(key: String) -> bool:
	return actions.has(key)

func down(key: String) -> bool:
	return held.has(key) or actions.has(key)
