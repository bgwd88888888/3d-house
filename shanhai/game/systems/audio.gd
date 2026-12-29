extends Node
## Crossfade sustained voices independently from one-shot sound effects.
const Story = preload("res://behaviour/journey.gd")
const MUSIC := ["peak","soar","bronze","returning","oath"]
const LOOPS := MUSIC+["cloud","wind","aerie"]
const LEVELS:={"peak":.52,"soar":.44,"bronze":.44,"returning":.686,"oath":.82}
const CUES := ["swing","strike","parry","impact","thunder","jade","bell","whale","takeoff","stone1","stone2","stone3","stone4","qilin","luan","guardian","silk","whip","settle","draw","edge","bind"]
const CALLS:={"qilin":"qilin","luan":"luan","boss":"guardian"}
var samples: Dictionary
var beds: Dictionary
var levels: Dictionary
var last_play: Dictionary
var channels: Array[AudioStreamPlayer]=[]
var clock:=0.
var last_foot:=-1
var track:="peak"
var action:="peak"
var delay:=0.
var coda:=0.
var lead:={}
var music:=.62
var foley:=.72
var limiter:=AudioEffectLimiter.new()

func _ready() -> void:
	for name_: String in LOOPS+CUES:
		var sound: AudioStreamOggVorbis=load("res://assets/audio/%s.ogg"%name_)
		if name_ in LOOPS:
			sound.loop=true
			if name_=="oath": sound.loop_offset=5.481
			var source:=_player()
			source.stream=sound
			source.volume_db=-80.
			beds[name_]=source
			levels[name_]=0.
		else:
			samples[name_]=sound
	for j in 17:
		channels.append(_player())
	limiter.ceiling_db=-1.23
	AudioServer.add_bus_effect(0,limiter)

func _exit_tree() -> void:
	for index in AudioServer.get_bus_effect_count(0):
		if AudioServer.get_bus_effect(0,index)==limiter:
			AudioServer.remove_bus_effect(0,index)
			break
	silence()

func silence() -> void:
	for player: AudioStreamPlayer in get_children():
		player.stop()
		player.stream=null

func _player() -> AudioStreamPlayer:
	var ob:=AudioStreamPlayer.new()
	add_child(ob)
	return ob

func configure(options: Dictionary) -> void:
	music=options.music*.01
	foley=options.volume*.01
	if foley<=0:
		for clip in channels:
			clip.stop()

func _sound(cue: String,level: float=0.,speed: float=1.,wait: float=.071) -> void:
	if foley<=0 or clock-last_play.get(cue,-3.)<wait:
		return
	last_play[cue]=clock
	for player in channels:
		if not player.playing:
			player.stream=samples[cue]
			player.volume_db=linear_to_db(foley)+level-3.
			player.pitch_scale=clampf(speed,.4,2.95)
			player.play()
			return

func select() -> void:
	_sound("jade",-9.,1.68)

func _intensity(game: Story) -> String:
	if not game:
		return "peak"
	if game.duel.active:
		return "oath" if game.encounter=="tutor" else "bronze"
	if game.logbook.stage in [0,1] or coda>0.: return "returning"
	if game.rider.air or game.race.live or game.logbook.stage==4:
		return "soar"
	return "peak"

func mix(game: Story,dt: float,paused: bool,foot: int=-1) -> void:
	clock+=dt
	if not paused: coda=maxf(0.,coda-dt)
	var target:=_intensity(game)
	if action!=target:
		action=target
		delay=.27 if action=="bronze" else 1.15
		if action in ["returning","oath"]: delay=0.
	delay-=dt
	if not game or delay<=0:
		track=target
	var speed:=0.
	if game and not paused:
		speed=32. if game.logbook.stage==4 else game.rider.velocity.length()
		if not game.rider.air:
			_steps(game,foot,speed)
			speed=0.
	for key: String in LOOPS:
		var amount:=0.
		if key==track:
			amount=music*LEVELS[key]
		elif key=="cloud":
			amount=foley*(.248 if game else .157)
		elif key=="aerie" and game and game.logbook.stage not in [4,5,6]:
			amount=foley*(.476 if not game.duel.active else .115)*(1.-smoothstep(1.,21.,speed))
		elif key=="wind":
			amount=foley*clampf(speed/83.,0.,.65)
		if paused:
			amount*=.41
		_bed(key,amount,dt)

func _bed(key: String,amount: float,dt: float) -> void:
	var player: AudioStreamPlayer=beds[key]
	var rate:=3.05 if key in ["oath","returning"] else (1.68 if key in MUSIC else 3.74)
	var gain:=lerpf(levels[key],amount,1.-exp(-dt*rate))
	levels[key]=gain
	if gain<.0006:
		player.stream_paused=true
		return
	player.volume_db=linear_to_db(gain)
	if player.stream_paused:
		player.stream_paused=false
	if lead.has(key) and amount>0.:
		player.play(lead[key])
		lead.erase(key)
	elif not player.playing:
		player.play()

func _steps(game: Story,foot: int,speed: float) -> void:
	if foot==last_foot or foot<0: return
	last_foot=foot
	if speed<.59 or game.rider.state not in ["","guard"]: return
	_footfall(foot,speed)

func _footfall(foot: int,speed: float) -> void:
	var step_gain:=lerpf(-8.3,-3.1,smoothstep(.82,4.1,speed))
	_sound("stone%d"%randi_range(1,4),step_gain,randf_range(.89,1.07))
	if foot==1: _sound("silk",-13.,randf_range(1.29,1.59))

func event(e: Array) -> void:
	match e[0]:
		"footfall": _footfall(e[1],e[2])
		"scene": coda=0.
		"passing":
			lead["returning"]=0.
			_sound("whale",-5.79,.783)
		"chapter":
			if e[1]==2:
				coda=7.42
				lead["returning"]=25.17
		"summon": _sound("draw",-3.4,.841)
		"resonance":
			_sound("edge",-8.2,.521)
			_sound("jade",-3.95,.812)
		"courtesy":
			_sound("silk",-6.3,1.18)
			_sound("settle",-11.,.91)
		"reflection","sidestep":
			_sound("whip",-.2,.75)
			_sound("edge",-2.,.677)
			if e[0]=="reflection": _sound("bell",-2.8,1.083)
		"farewell":
			_sound("bind",-2.4,.692)
			_sound("bell",-4.37,1.38)
		"entry":
			if e[3]=="tutor":
				lead["oath"]=0.
				_sound("draw",.36,.91)
			if e[3] in CALLS:
				_sound(CALLS[e[3]],-1.7,.915 if e[3]=="luan" else 1.,1.18)
		"bell":
			_sound("bell",.62,[.83,.81,1.04,1.29][e[1]])
		"whale": _sound("whale",1.,.842)
		"depart": _sound("takeoff",-3.,1.13)
		"arrive","dust":
			_sound("stone2",-2.,.86)
			_sound("settle",-6.4,1.25)
		"hurl","evade","recall":
			_sound("swing",-5.,.91)
			_sound("whip",-4.2,1.46)
		"slash":
			_sound("swing",-3.6,[1.37,1.15,.864][e[2]])
			_sound("edge",-6.8,[1.12,1.31,.737][e[2]])
			_sound("silk",-7.,1.61)
		"ray": _sound("swing",-8.,1.68,.18)
		"hit":
			_sound("impact",-1.56,randf_range(.76,1.21))
			_sound("strike",-6.7,randf_range(.76,1.13),.158)
		"wound": _sound("impact",2.,.61)
		"block": _sound("strike",-8.,.75)
		"clash","break": _sound("parry",-1.2,.74)
		"parry":
			_sound("bind",-.786,.916)
			_sound("parry",-2.18,1.12)
			_sound("bell",-6.4,1.66)
		"shock":
			if e[4]=="luan":
				_sound("swing",-1.64,.69)
				_sound("jade",-7.1,1.58)
			elif e[4]=="qilin":
				_sound("impact",-.7,.58)
				_sound("parry",-4.61,1.41)
			elif e[2]>0:
				_sound("thunder",-3.92,1.22 if e[2]==2 else .91,1.1)
			else:
				_sound("impact",-1.21,.67)
		"swoosh","cast": _sound("swing",-1.47,.58)
		"bolt":
			if e[3]=="plume": _sound("strike",-6.2,1.61,.086)
			else: _sound("thunder",-7.,1.73,.58)
		"perfect": _sound("jade",0.,.84)
		"rage":
			_sound(CALLS[e[2]],-.65,.792,1.18)
			_sound("thunder",-5.4,.74)
		"fall": _sound("thunder",-6.,1.53,.67)
		"heal","page","gate": _sound("jade",0.,1.16)
		"seal","finale": _sound("bell",-.2,1.27)
		"unleash":
			_sound("thunder",-3.7,1.25)
			_sound("parry",.3,.86)
		"nova": _sound("swing",-3.,1.52)
		"lost": _sound("bell",-2.,.55)
