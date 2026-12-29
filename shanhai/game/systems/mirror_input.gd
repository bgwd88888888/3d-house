extends RefCounted
const Room=preload("res://world/showcase.gd")

static func handle(room: Room,event: InputEvent) -> bool:
	if event is InputEventMouseMotion and event.button_mask&MOUSE_BUTTON_MASK_LEFT:
		room.angle+=event.relative.x*.009
		return true
	if event is InputEventScreenDrag:
		room.angle+=event.relative.x*.009
		return true
	if event is InputEventMouseButton and event.pressed and event.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
		room.close_up=event.button_index==MOUSE_BUTTON_WHEEL_UP
		return true
	if event is InputEventJoypadMotion and event.axis==JOY_AXIS_RIGHT_X:
		room.angle+=event.axis_value*.081
		return true
	return false
