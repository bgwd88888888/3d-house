extends SceneTree
## A continuous rehearsal on the first island using only keyboard and mouse input.
const Driver=preload("overture.gd")
var input:=Driver.new()
var app:=input.app
var heading:=Vector2.ZERO
var previous:=""
var seen:={}
var captured:=0

func _initialize() -> void:
	record.call_deferred()

func look(t: float) -> void:
	var orbit:=2.384*smoothstep(4.62,7.73,t)-2.473*smoothstep(9.56,12.12,t)
	orbit+=1.012*smoothstep(12.95,15.76,t)-.652*smoothstep(15.98,18.55,t)
	var tilt:=.157*smoothstep(3.12,4.12,t)-.254*smoothstep(4.4,7.44,t)
	tilt+=.172*smoothstep(9.34,12.27,t)
	var offset:=Vector2(orbit,tilt)
	var turn:=InputEventMouseMotion.new()
	turn.screen_relative=(offset-heading)/(.0025*app.keys.sensitivity)
	heading=offset
	app._input(turn)

func move(frame: int) -> void:
	look(frame/60.)
	match frame:
		25:
			input.key(KEY_C,true)
			input.key(KEY_W,true)
		166: input.key(KEY_C,false)
		228: input.tap(KEY_SPACE)
		286: input.key(KEY_W,false)
		366: input.key(KEY_K,true)
		429: input.key(KEY_K,false)
		464: input.key(KEY_J,true)
		531: input.key(KEY_J,false)
		703:
			input.key(KEY_D,true)
			input.tap(KEY_SHIFT)
		723: input.key(KEY_D,false)
		766: input.key(KEY_S,true)
		885: input.key(KEY_C,true)
		974:
			input.key(KEY_S,false)
			input.key(KEY_C,false)

func sample(frame: int) -> void:
	var pilot:=app.game.rider
	var move_:=pilot.state
	if move_=="cut": move_+=str(pilot.combo)
	if move_=="": move_="stop" if pilot.velocity.length()<.3 else ("run" if pilot.velocity.length()>4. else "walk")
	if move_==previous: return
	previous=move_
	seen[move_]=true
	print("STEP %.3f "%(frame/60.),move_," ",pilot.pos)

func record() -> void:
	input.seed(1 if OS.get_cmdline_user_args().has("frost") else 0)
	root.add_child(app)
	app.set_process_input(false)
	Engine.max_fps=0
	for n in 90:
		await physics_frame
		if app.ui.page=="title" and n>=5: input.tap(KEY_ENTER)
		if app.ui.page=="play":
			input.tap(KEY_SPACE)
			input.tap(KEY_T)
			print("START ",n)
			break
	for frame in 1140:
		await physics_frame
		if app.ui.page!="play": break
		move(frame)
		sample(frame)
		captured+=1
	var complete:=captured==1140 and seen.size()==9 and input.story==app.storage.read("journey")
	print("STRIDE ",complete," ",seen.keys())
	app.audio.silence()
	await process_frame
	quit(0 if complete else 1)
