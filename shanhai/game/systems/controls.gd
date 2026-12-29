extends RefCounted

const Intent = preload("res://systems/intent.gd")
const KEYS = {KEY_W:"north", KEY_S:"south",KEY_A:"west",KEY_D:"east", KEY_UP:"north",
	KEY_DOWN:"south",KEY_LEFT:"west",KEY_RIGHT:"east", KEY_SHIFT:"dodge",KEY_E:"use",KEY_F:"ride",
	KEY_C:"sink",KEY_SPACE:"jump",KEY_TAB:"lock",KEY_R:"burst",KEY_Q:"cast",KEY_H:"heal",KEY_J:"cut",
	KEY_K:"guard",KEY_L:"dodge",KEY_M:"map",KEY_B:"book",KEY_P:"pause",KEY_ESCAPE:"pause",KEY_T:"hide",KEY_G:"photo"}
const PAD = {JOY_BUTTON_A:"jump",JOY_BUTTON_B:"dodge",JOY_BUTTON_X:"cut",JOY_BUTTON_Y:"cast",
	JOY_BUTTON_LEFT_SHOULDER:"guard",JOY_BUTTON_RIGHT_SHOULDER:"use",JOY_BUTTON_RIGHT_STICK:"lock",
	JOY_BUTTON_DPAD_UP:"ride",JOY_BUTTON_DPAD_DOWN:"sink",JOY_BUTTON_DPAD_LEFT:"heal",
	JOY_BUTTON_DPAD_RIGHT:"burst",JOY_BUTTON_START:"pause",JOY_BUTTON_BACK:"map"}
const SCREENS = ["map","pause","book","photo","hide"]
var touch := OS.has_feature("mobile")
var pad := false
var buttons := {}
var fingers := {}
var joystick := -1
var camera := -1
var origin := Vector2.ZERO
var offset := Vector2.ZERO
var look := Vector2.ZERO
var pressed := {}
var active := {}
var sensitivity := 1.0

func clear() -> void:
	fingers.clear()
	active.clear()
	pressed.clear()
	joystick=-1
	camera=-1
	look=Vector2.ZERO
	offset=Vector2.ZERO

func set_button(key: String,on: bool) -> String:
	if key=="":
		return ""
	if not on:
		active.erase(key)
		return ""
	if key in SCREENS:
		return key
	if not active.has(key):
		pressed[key]=true
	active[key]=true
	return ""

func feed(e: InputEvent,extent: Vector2) -> String:
	if e is InputEventKey and not e.echo:
		pad=false
		var code: int = e.physical_keycode if e.physical_keycode else e.keycode
		return set_button(KEYS.get(code,""),e.pressed)
	if e is InputEventJoypadButton:
		pad=true
		return set_button(PAD.get(e.button_index,""),e.pressed)
	if e is InputEventJoypadMotion:
		if absf(e.axis_value)>.28:
			pad=true
		if e.axis==JOY_AXIS_TRIGGER_RIGHT:
			return set_button("cut",e.axis_value>.48)
		if e.axis==JOY_AXIS_TRIGGER_LEFT:
			return set_button("guard",e.axis_value>.48)
	if e is InputEventMouseButton and not touch:
		return set_button({MOUSE_BUTTON_LEFT:"cut",MOUSE_BUTTON_RIGHT:"guard",MOUSE_BUTTON_MIDDLE:"lock"}.get(e.button_index,""),e.pressed)
	if e is InputEventMouseMotion and not touch:
		look+=e.screen_relative*.0025
	if e is InputEventScreenTouch:
		touch=true
		if e.pressed:
			for key: String in buttons:
				var hit: Array=buttons[key]
				if e.position.distance_to(hit[0])<hit[1]:
					fingers[e.index]=key.get_slice("_",0)
					return set_button(fingers[e.index],true)
			if e.position.x<extent.x*.438 and joystick<0:
				origin=e.position
				joystick=e.index
			elif camera<0:
				camera=e.index
		else:
			if joystick==e.index:
				joystick=-1
				offset=Vector2.ZERO
			if camera==e.index:
				camera=-1
			if fingers.has(e.index):
				var key: String=fingers[e.index]
				fingers.erase(e.index)
				if not fingers.values().has(key):
					return set_button(key,false)
	if e is InputEventScreenDrag:
		if e.index==joystick:
			offset=((e.position-origin)/94.).limit_length()
		elif e.index==camera:
			look+=e.relative*.0038
	return ""

func _axis(device: int,x: JoyAxis,y: JoyAxis) -> Vector2:
	var v:=Vector2(Input.get_joy_axis(device,x),Input.get_joy_axis(device,y))
	if v.length()<.19:
		return Vector2.ZERO
	return v.normalized()*minf(1.,(v.length()-.19)/.81)

func frame(dt: float) -> Intent:
	var sample:=Intent.new()
	sample.move=Vector2(int(active.has("east"))-int(active.has("west")),int(active.has("north"))-int(active.has("south")))
	sample.move+=offset*Vector2(1,-1)
	if pad and not Input.get_connected_joypads().is_empty():
		var id:=Input.get_connected_joypads()[0]
		sample.move+=_axis(id,JOY_AXIS_LEFT_X,JOY_AXIS_LEFT_Y)*Vector2(1,-1)
		look+=_axis(id,JOY_AXIS_RIGHT_X,JOY_AXIS_RIGHT_Y)*dt*2.44
	sample.move=sample.move.limit_length()
	sample.look=look*sensitivity
	sample.held=active
	sample.actions=pressed
	pressed={}
	look=Vector2.ZERO
	return sample
