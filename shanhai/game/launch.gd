extends Node
const Session = preload("res://systems/session.gd")
var resting: Session

func _ready() -> void:
	get_tree().auto_accept_quit=false
	var review:=OS.get_name()=="macOS" and "--review" in OS.get_cmdline_user_args()
	if review: _center_window()
	var session:=Session.new()
	add_child(session)
	if "--standby" in OS.get_cmdline_user_args():
		resting=session
		session.ui.refresh(0.)
		session.set_process(false)
		session.set_process_input(false)
		OS.low_processor_usage_mode=true
		get_window().window_input.connect(_wake)
	if review:
		await RenderingServer.frame_post_draw
		print("山海 · 坠天  ",session.ui.page,"  ",get_window().size,"  ",RenderingServer.get_video_adapter_name(),"  ",AudioServer.get_driver_name(),"  menu=",session.ui.targets.size(),"  standby=",resting!=null)

func _wake(event: InputEvent) -> void:
	if not event.is_pressed() or event.is_echo() or event is InputEventJoypadMotion: return
	if event is InputEventJoypadButton and not get_window().has_focus(): return
	get_window().window_input.disconnect(_wake)
	OS.low_processor_usage_mode=false
	resting.set_process_input(true)
	resting.set_process(true)
	resting=null

func _center_window() -> void:
	var window:=get_window()
	var rect:=DisplayServer.screen_get_usable_rect(window.current_screen)
	var unit:=clampi(int(minf(rect.size.x/16.,rect.size.y/9.)*.735),1,200)
	window.size=Vector2i(16,9)*unit
	window.position=rect.get_center()-window.size/2
	window.title="山海 · 坠天　　卷一　负山"
