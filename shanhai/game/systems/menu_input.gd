extends RefCounted
const Screen = preload("res://interface/display.gd")

static func action(event: InputEvent,ui: Screen) -> String:
	if event is InputEventScreenTouch and event.pressed:
		ui.keys.touch=true
		return ui.over(event.position)
	if event is InputEventMouseMotion:
		ui.over(event.position)
		ui.queue_redraw()
	if event is InputEventMouseButton and event.pressed:
		if event.button_index==MOUSE_BUTTON_LEFT:
			return ui.over(event.position)
		if event.button_index==MOUSE_BUTTON_RIGHT:
			return "back"
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_UP,KEY_LEFT,KEY_W,KEY_A: ui.step_selection(-1)
			KEY_DOWN,KEY_RIGHT,KEY_S,KEY_D,KEY_TAB: ui.step_selection(1)
			KEY_ENTER,KEY_KP_ENTER,KEY_SPACE,KEY_E: return ui.selected()
			KEY_ESCAPE,KEY_P: return "back"
			KEY_B:
				if ui.page=="book": return "back"
			KEY_M:
				if ui.page=="map": return "back"
	if event is InputEventJoypadButton and event.pressed:
		ui.keys.pad=true
		match event.button_index:
			JOY_BUTTON_DPAD_RIGHT,JOY_BUTTON_DPAD_DOWN: ui.step_selection(1)
			JOY_BUTTON_DPAD_UP,JOY_BUTTON_DPAD_LEFT: ui.step_selection(-1)
			JOY_BUTTON_A: return ui.selected()
			JOY_BUTTON_B,JOY_BUTTON_BACK,JOY_BUTTON_START: return "back"
	return ""

static func starts_flight(event: InputEvent) -> bool:
	if event is InputEventKey:
		return event.pressed and not event.echo and event.keycode in [KEY_E,KEY_F,KEY_M,KEY_W,KEY_A,KEY_S,KEY_D]
	return event is InputEventJoypadButton and event.pressed and event.button_index in [JOY_BUTTON_RIGHT_SHOULDER,JOY_BUTTON_DPAD_UP,JOY_BUTTON_BACK]

static func skips(event: InputEvent) -> bool:
	if event is InputEventScreenTouch:
		return event.pressed
	if event is InputEventKey:
		return event.pressed and not event.echo and event.keycode in [KEY_SPACE,KEY_ESCAPE,KEY_ENTER]
	if event is InputEventJoypadButton:
		return event.pressed and event.button_index in [JOY_BUTTON_A,JOY_BUTTON_START]
	return event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT
