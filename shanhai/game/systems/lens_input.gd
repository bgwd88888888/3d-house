extends RefCounted
const Still=preload("res://render/still.gd")
var fingers:={}
var stick:=Vector2.ZERO
var keys:={}

func _touch(lens: Still,event: InputEventScreenDrag) -> void:
	if fingers.size()==1:
		lens.turn(event.relative*.005)
	elif fingers.size()==2:
		var points:=fingers.values()
		var before: float=points[0].distance_to(points[1])
		fingers[event.index]=event.position
		points=fingers.values()
		var after: float=points[0].distance_to(points[1])
		if minf(before,after)>14:
			lens.zoom(clampf(before/after,.85,1.18))
	fingers[event.index]=event.position

func action(lens: Still,event: InputEvent,hidden: bool) -> String:
	if event is InputEventKey:
		var key: Key=event.keycode
		if key in [KEY_A,KEY_D,KEY_W,KEY_S,KEY_Q,KEY_E]:
			if event.pressed: keys[key]=true
			else: keys.erase(key)
			return "handled"
		if event.pressed and not event.echo:
			return {KEY_ESCAPE:"back",KEY_G:"back",KEY_P:"back",KEY_T:"hide",KEY_SPACE:"capture",
				KEY_Z:"portrait",KEY_TAB:"subject",KEY_F:"original"}.get(key,"")
	elif event is InputEventJoypadMotion:
		if event.axis in [JOY_AXIS_RIGHT_X,JOY_AXIS_RIGHT_Y]:
			stick[int(event.axis==JOY_AXIS_RIGHT_Y)]=event.axis_value
			return "handled"
	elif event is InputEventMouseMotion and event.button_mask&MOUSE_BUTTON_MASK_LEFT:
		lens.turn(event.relative*.005)
		return "handled"
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index in [MOUSE_BUTTON_WHEEL_DOWN,MOUSE_BUTTON_WHEEL_UP]:
			lens.zoom(1.13 if event.button_index==MOUSE_BUTTON_WHEEL_DOWN else 1./1.13)
			return "handled"
		if hidden and event.button_index==MOUSE_BUTTON_LEFT: return "hide"
	elif event is InputEventScreenTouch:
		if event.pressed:
			fingers[event.index]=event.position
			if hidden: return "hide"
		else: fingers.erase(event.index)
	elif event is InputEventScreenDrag:
		_touch(lens,event)
		return "handled"
	return ""

func tick(lens: Still,dt: float) -> void:
	if not keys.is_empty():
		var motion:=Vector2(int(keys.has(KEY_D))-int(keys.has(KEY_A)),int(keys.has(KEY_W))-int(keys.has(KEY_S)))
		lens.shift(motion*.34*dt,(int(keys.has(KEY_Q))-int(keys.has(KEY_E)))*dt*.713)
	if stick.length()>.18: lens.turn(stick*dt*2.4)
	lens.present()
