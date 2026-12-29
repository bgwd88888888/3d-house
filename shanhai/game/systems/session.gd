extends Node
## Owns the save slot, transitions, and communication between game and presentation.
const Archive = preload("res://systems/archive.gd")
const Controls = preload("res://systems/controls.gd")
const Menu = preload("res://systems/menu_input.gd")
const Sound = preload("res://systems/audio.gd")
const Screen = preload("res://interface/display.gd")
const Book = preload("res://behaviour/history.gd")
const Journey = preload("res://behaviour/journey.gd")
const Trial=preload("res://behaviour/trial.gd")
const Replay=preload("res://behaviour/remembrance.gd")
const Story=preload("res://behaviour/prologue.gd")
const Records=preload("res://behaviour/records.gd")
const Showcase=preload("res://world/showcase.gd")
const Bestiary=preload("res://world/bestiary.gd")
const Field = preload("res://world/playfield.gd")
const Mirror = preload("res://world/mirror.gd")
const MirrorInput = preload("res://systems/mirror_input.gd")
const Still=preload("res://render/still.gd")
const LensInput=preload("res://systems/lens_input.gd")
const Album=preload("res://systems/album.gd")
var storage: Archive
var ui:=Screen.new()
var keys:=Controls.new()
var audio:=Sound.new()
var logbook:=Book.new()
var game: Journey
var field: Field
var mirror: Showcase
var still: Still
var framing: LensInput
var shooting:=false
var quitting:=false
var previous:="title"
var waiting:=""
var loading_frames:=0
var autosave:=0.
var frozen_buttons:={}
var axis_wait:=0.
var ring_pending:=false

func _init(prefix:=Archive.BASE) -> void:
	storage=Archive.new(prefix)

func _ready() -> void:
	add_child(audio)
	var layer:=CanvasLayer.new()
	add_child(layer)
	ui.keys=keys
	ui.prefs=storage.options
	ui.journal=logbook
	ui.bests=storage.read("records")
	ui.has_photo=DirAccess.dir_exists_absolute(Album.FOLDER)
	layer.add_child(ui)
	var state:=storage.read("journey")
	if not state.is_empty():
		logbook.restore(state)
		ui.has_save=true
	_apply()
	_switch("title")
	Engine.max_fps=60

func _switch(page: String) -> void:
	keys.clear()
	frozen_buttons.clear()
	if still:
		still.restore()
		still=null
		framing=null
	if page=="photo":
		still=Still.new(field,game)
		framing=LensInput.new()
		ui.close_up=false
		ui.fade_in=0
	if mirror:
		ui.portrait=null
		mirror.queue_free()
		mirror=null
	if page in ["mirror","trials"]:
		mirror=Mirror.new() if page=="mirror" else Bestiary.new()
		add_child(mirror)
		if mirror is Mirror:
			mirror.dress(storage.options.costume)
			mirror.drill.cue.connect(audio.event)
		elif mirror is Bestiary: mirror.exhibit(ui.opponent)
		ui.portrait=mirror.get_texture()
		ui.close_up=false
		ui.flying=false
		ui.walking=false
		ui.sword_form=""
	ui.change(page)
	if mirror: ui.selection=storage.options.costume if page=="mirror" else ui.opponent
	if field:
		field.visible=game!=null and page not in ["title","loading","finale","confirm_cycle","confirm_new","mirror"]
	if not keys.touch:
		Input.mouse_mode=Input.MOUSE_MODE_CAPTURED if page=="play" else Input.MOUSE_MODE_VISIBLE

func _apply() -> void:
	var prefs:=storage.options
	keys.sensitivity=.3+prefs.sensitivity*.014
	ui.large=prefs.large
	ui.notice.show_tips=prefs.help
	audio.configure(prefs)
	if game:
		game.duel.difficulty=prefs.story
		game.duel.focus_auto=prefs.auto_lock
	if field:
		field.configure(prefs)

func _save() -> void:
	if not game or game.logbook!=logbook:
		return
	if storage.write("journey",logbook.data()):
		ui.has_save=true
		autosave=38.
	else:
		ui.alert("存档写入失败，请检查剩余空间")

func _load_next(kind: String) -> void:
	waiting=kind
	loading_frames=2
	_switch("loading")

func _enter() -> void:
	if waiting=="new":
		logbook=Book.new()
	elif waiting=="cycle":
		logbook.next_cycle()
	if not field:
		field=Field.new()
		add_child(field)
	match waiting:
		"challenge": game=Trial.new(ui.opponent)
		"revisit": game=Replay.new()
		_: game=Journey.new(logbook)
	ui.journal=game.logbook
	ui.cam=field.camera
	ui.game=game
	ui.note=0
	_apply()
	_resume(waiting in ["new","cycle","revisit"])
	waiting=""

func _resume(first: bool) -> void:
	_switch("play")
	ui.notice.reset()
	game.events.clear()
	game.resume()
	ring_pending=false
	field.camera.cut=0
	_consume()
	if first:
		_screen(Story.ARRIVAL)
	elif game.logbook.stage==4:
		ui.notice.learn("sky")
	elif game.logbook.stage==5:
		ui.notice.learn("boss")
	ui.fade_in=.53
	field.present(game,.0167)
	_save()

func _screen(kind: int) -> void:
	keys.clear()
	frozen_buttons.clear()
	field.camera.cinema(kind,Story.LENGTHS[kind])
	if kind==Story.ARRIVAL:
		audio.event(["passing"])
	if kind==Story.ECHO:
		ring_pending=true
		audio.event(["summon"])

func _ring() -> void:
	ring_pending=false
	field.effect(["bell",0])
	audio.event(["bell",0])

func _cut_ended() -> void:
	if ring_pending: _ring()
	if game is Replay and game.finished:
		_switch("recap")

func _score(previous_beat: float) -> void:
	var shot:=field.camera.cut_kind
	if shot<0 or shot>=Story.SOUNDS.size(): return
	var beat:=field.camera.cut_duration-field.camera.cut
	if ring_pending and beat>=Story.RING: _ring()
	for cue: Array in Story.SOUNDS[shot]:
		if previous_beat<cue[0] and beat>=cue[0]: audio.event([cue[1]])

func _consume() -> void:
	for event: Array in game.events:
		if event[0]=="save" and game.logbook!=logbook: continue
		if event[0]=="bell" and ["lesson","ride"] in game.events: continue
		field.effect(event)
		audio.event(event)
		ui.notice.event(event)
		match event[0]:
			"save": _save()
			"lost": _switch("dead")
			"cleared": _finish_trial(game)
			"lesson":
				if event[1]=="guard": _screen(Story.DUEL)
				elif event[1]=="ride": _screen(Story.ECHO)
			"finale":
				_switch("finale")
				ui.fade_in=.61
			"chapter":
				if event[1]==2: _screen(Story.REPLY)
				if ui.page=="play" and game.logbook.stage in [4,5,6] and game.clock>.01:
					field.camera.cinema(game.logbook.stage,6.72)
			"hit","parry","wound","break":
				_contact(event[0])
	game.events.clear()

func _finish_trial(attempt: Trial) -> void:
	var key:=Records.key(attempt.opponent,attempt.tier)
	var previous: Dictionary=ui.bests.get(key,{})
	ui.new_best=previous.is_empty() or attempt.elapsed_ms<previous.ms
	ui.bests[key]=Records.finish(previous,attempt)
	_switch("cleared")
	if not storage.write("records",ui.bests):
		ui.alert("试剑纪录未能写入本机")

func _contact(kind: String) -> void:
	if game.logbook.stage==4 and kind=="hit":
		return
	var power:=.19 if kind=="hit" else .51
	game.freeze=maxf(game.freeze,.026 if kind=="hit" else .077)
	if not storage.options.vibrate:
		return
	if keys.touch and OS.has_feature("mobile"):
		Input.vibrate_handheld(18 if kind=="hit" else 55,power)
	elif keys.pad and not Input.get_connected_joypads().is_empty():
		Input.start_joy_vibration(Input.get_connected_joypads()[0],power,power*.8,.092)

func _physics_process(dt: float) -> void:
	if ui.page!="play":
		return
	if field.camera.cut>0:
		game.clock+=dt
		return
	if game.freeze>0:
		frozen_buttons.merge(keys.pressed)
	var command:=keys.frame(dt)
	if game.freeze<=0 and not frozen_buttons.is_empty():
		command.actions.merge(frozen_buttons)
		frozen_buttons.clear()
	game.update(dt,command)
	_consume()
	if game.logbook==logbook:
		autosave-=dt
		if autosave<=0:
			_save()

func _process(dt: float) -> void:
	axis_wait-=dt
	if ui.page=="loading":
		loading_frames-=1
		if loading_frames<=0:
			_enter()
	elif ui.page=="play":
		var cutting:=field.camera.cut>0
		var previous_beat:=field.camera.cut_duration-field.camera.cut
		field.present(game,minf(.09,dt))
		if cutting:
			_score(previous_beat)
			if field.camera.cut<=0: _cut_ended()
	elif still:
		framing.tick(still,minf(.09,dt))
	elif mirror:
		mirror.advance(minf(.09,dt))
		if mirror is Mirror:
			ui.flying=mirror.flying
			ui.walking=mirror.drill.walking
			ui.sword_form=mirror.drill.title()
		ui.close_up=mirror.close_up
	ui.refresh(dt)
	var foot:=field.hero.feet.beat if field and ui.page=="play" else -1
	audio.mix(game if ui.page not in ["title","finale","confirm_new","confirm_cycle","loading"] else null,dt,ui.page not in ["title","play","finale"],foot)

func _input(event: InputEvent) -> void:
	if not is_node_ready() or shooting or ui.page=="loading":
		return
	if event is InputEventKey and event.pressed and event.keycode==KEY_F11 and not event.echo and not OS.has_feature("mobile"):
		var window:=get_window()
		window.mode=Window.MODE_WINDOWED if window.mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
		return
	if event is InputEventKey and event.pressed and event.keycode==KEY_V and not event.echo:
		if ui.page in ["title","pause"] or (ui.page=="play" and field.camera.cut<=0):
			_open("mirror")
		elif mirror is Mirror:
			activate("back")
		return
	if mirror and MirrorInput.handle(mirror,event):
		return
	if mirror is Mirror and event is InputEventKey and event.pressed and not event.echo and event.keycode in [KEY_J,KEY_W]:
		activate("mirror_steps" if event.keycode==KEY_W else "mirror_form")
		return
	if still:
		var cmd:=framing.action(still,event,ui.hide_ui)
		if cmd!="":
			if cmd!="handled": activate(cmd)
			return
	if ui.page=="play":
		if field.camera.cut>0:
			if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_P:
				_open("pause")
				return
			if field.camera.cut_kind==Story.ECHO and Menu.starts_flight(event):
				_skip()
			else:
				if Menu.skips(event): _skip()
				return
		var requested:=keys.feed(event,ui.size)
		if requested!="":
			_open(requested)
	else:
		if event is InputEventJoypadMotion and event.axis==JOY_AXIS_LEFT_Y and absf(event.axis_value)>.68 and axis_wait<=0:
			ui.step_selection(1 if event.axis_value>0 else -1)
			axis_wait=.223
		var cmd:=Menu.action(event,ui)
		if cmd!="":
			activate(cmd)

func _skip() -> void:
	field.camera.cut=0.
	field.camera.snap=true
	ui.fade_in=.251
	keys.clear()
	_cut_ended()

func _open(command: String) -> void:
	if game is Replay and command in ["map","book"]:
		ui.notice.announce("重温序章时，舆图与剑谱暂时收起",1.5)
		return
	if game is Trial and command in ["map","book"]:
		ui.notice.announce("试剑中无法翻阅剑谱或切换岛屿",1.41)
		return
	if command=="hide":
		ui.hide_ui=not ui.hide_ui
		ui.queue_redraw()
		return
	if command=="map" and (game.duel.active or game.race.live or game.logbook.stage in [0,4,5,6]):
		ui.notice.announce("此时无法切换引航目标",1.61)
		return
	previous=ui.page
	_switch(command)

func activate(cmd: String) -> void:
	if cmd=="":
		return
	audio.select()
	match cmd:
		"back":
			if ui.page=="recap":
				_return_to("title")
				return
			if ui.page=="trials":
				_switch("title")
				return
			if game is Trial and ui.page in ["cleared","dead"]:
				_return_to("trials")
				return
			if ui.page in ["title","dead","finale"]:
				return
			_switch("play" if ui.page=="pause" else previous)
		"continue": _load_next("continue")
		"revisit": _load_next("revisit")
		"challenge": _load_next("challenge")
		"trials": _return_to("trials")
		"opponent_0","opponent_1","opponent_2":
			var choice:=int(cmd.right(1))
			if choice!=ui.opponent and mirror is Bestiary:
				ui.opponent=choice
				ui.selection=choice
				mirror.exhibit(choice)
		"new":
			if ui.has_save: _open("confirm_new")
			else: _load_next("new")
		"new_confirm": _load_next("new")
		"cycle": _open("confirm_cycle")
		"cycle_confirm": _load_next("cycle")
		"settings","book","map","help","mirror","photo","hide": _open(cmd)
		"subject","portrait","original":
			if cmd=="original": still.reset()
			else: still.compose(still.portrait if cmd=="subject" else not still.portrait,cmd=="subject")
			ui.close_up=still.portrait
			ui.queue_redraw()
		"capture": _capture()
		"album":
			if OS.shell_open(ProjectSettings.globalize_path(Album.FOLDER))!=OK: ui.alert("无法打开留影目录")
		"mirror_zoom": mirror.close_up=not mirror.close_up
		"mirror_pose":
			if mirror is Mirror: mirror.ride()
		"mirror_form","mirror_steps":
			if mirror is Mirror: mirror.rehearse(cmd=="mirror_steps")
		"wear_0","wear_1":
			var look:=int(cmd.right(1))
			if mirror is Mirror and storage.options.costume!=look:
				mirror.dress(look)
				ui.selection=look
				storage.options.costume=look
				if not storage.write("prefs",storage.options):
					ui.alert("行装保存失败")
				if field: field.configure(storage.options)
				if field and game: field.present(game,0.)
		"exit":
			_close()
		"race_reset":
			game.retry_race()
			_consume()
			_switch("play")
		"retry","respawn","roam":
			_resume(false)
		"title": _return_to("title")
		_:
			if cmd.begins_with("inc_") or cmd.begins_with("dec_"):
				_preference(cmd.substr(4),1 if cmd.begins_with("inc_") else -1)
			elif cmd.begins_with("go_"):
				game.route.pin=-1 if cmd=="go_main" else cmd.substr(3).to_int()
				game.route.choose()
				game.route.refresh(false)
				_switch("play")
			elif cmd.begins_with("note_"):
				ui.note=cmd.substr(5).to_int()
				ui.queue_redraw()
			elif cmd.begins_with("perk_"):
				_improve(cmd.substr(5).to_int())

func _capture() -> void:
	if not still or shooting: return
	shooting=true
	ui.visible=false
	await RenderingServer.frame_post_draw
	var path:=Album.write(get_viewport().get_texture().get_image())
	ui.visible=true
	shooting=false
	if path!="": ui.has_photo=true
	ui.alert("已保存至本机留影相册" if path!="" else "留影保存失败，请检查剩余空间")

func _return_to(page: String) -> void:
	_save()
	game=null
	ui.game=null
	ui.journal=logbook
	_switch(page)

func _improve(index: int) -> void:
	if not game or game.logbook!=logbook: return
	var hp:=logbook.max_health()
	if logbook.improve(index):
		game.rider.hp+=logbook.max_health()-hp
		_save()
		ui.alert("修习成功　·　尚余 %d 点修为"%logbook.points())
	else:
		ui.alert("已修至圆满" if logbook.ranks[index]>=5 else "修为不足，探索群岛可获得修为")

func _preference(key: String,direction: int) -> void:
	var prefs:=storage.options
	if prefs[key] is bool:
		prefs[key]=not prefs[key]
	elif key in ["quality","story","daylight"]:
		prefs[key]=posmod(prefs[key]+direction,4 if key=="quality" else 3)
	else:
		prefs[key]=clampi(prefs[key]+direction*5,0,100)
	if not storage.write("prefs",prefs):
		ui.alert("设置保存失败")
	_apply()
	ui.queue_redraw()

func _close() -> void:
	if quitting: return
	quitting=true
	set_process_input(false)
	set_process(false)
	set_physics_process(false)
	_save()
	Input.mouse_mode=Input.MOUSE_MODE_VISIBLE
	audio.silence()
	# Let the mixer retire stopped Vorbis playbacks before shutting down CoreAudio.
	await get_tree().create_timer(.204,true,false,true).timeout
	get_tree().quit()

func _notification(what: int) -> void:
	if not is_node_ready() or quitting:
		return
	if what==NOTIFICATION_WM_CLOSE_REQUEST:
		_close()
	elif what in [NOTIFICATION_APPLICATION_FOCUS_OUT,NOTIFICATION_APPLICATION_PAUSED]:
		if still: framing=LensInput.new()
		if game:
			_save()
		if ui.page=="play":
			_open("pause")
	elif what==NOTIFICATION_WM_GO_BACK_REQUEST:
		if ui.page=="play":
			if field.camera.cut>0: _skip()
			else: _open("pause")
		elif ui.page=="title": _close()
		elif ui.page!="loading": activate("back")
