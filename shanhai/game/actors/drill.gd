extends RefCounted
## In the wardrobe each cut plays at two thirds speed, with time to see the follow-through.
const Travel=preload("res://behaviour/travel.gd")
const MOVES:=[
	["起势","ready",.82,0,-.12],["拂柳","cut",.719,0,.082],["回锋","cut",.753,1,.173],
	["断水","cut",.963,2,.316],["收势","ready",.69,2,.233],["架剑","guard",.973,0,.18],
	["撤步","evade",.65,0,-.281],["凝气","ready",.576,0,-.19],["归宗","burst",1.673,0,-.02],
	["收势","ready",.87,0,-.02],["归剑","",.936,0,.0]
]
const JOURNEY:=[
	["缓行","",2.423,Vector3.FORWARD*Travel.WALK_SPEED],
	["疾行","",1.481,Vector3.FORWARD*Travel.RUN_SPEED],
	["腾跃","jump",Travel.JUMP_TIME,Vector3.FORWARD*Travel.RUN_SPEED],
	["踏风","",.821,Vector3.FORWARD*Travel.SPRINT_SPEED],
	["收步","",.911,Vector3.ZERO],
	["横移","ready",1.274,Vector3.RIGHT*4.152],
	["撤身","ready",1.218,Vector3.BACK*3.936],
	["定身","",.904,Vector3.ZERO]
]
var running:=false
var walking:=false
var sequence:=MOVES
var velocity:=Vector3.ZERO
var distance:=Vector3.ZERO
var framing:=.0
var foot:=-1
var index:=0
var elapsed:=0.
var weight:=0.
signal cue(value: Array)

func start(on: bool,steps:=false) -> void:
	running=on
	walking=on and steps
	sequence=JOURNEY if walking else MOVES
	velocity=Vector3.ZERO
	distance=Vector3.ZERO
	foot=-1
	index=0
	elapsed=0.

func title() -> String:
	return sequence[index][0] if running else ""

func action() -> String:
	return sequence[index][1] if running else ""

func combo() -> int:
	return 0 if walking else MOVES[index][3]

func lift() -> float:
	if action()!="jump": return .0
	var t:=phase()*2.*Travel.TAKEOFF/Travel.GRAVITY
	return t*(Travel.TAKEOFF-.5*Travel.GRAVITY*t)

func overhead() -> float:
	if action()!="cut": return .0
	if combo()==1: return smoothstep(.31,1.,phase())
	if combo()==2: return 1.-smoothstep(.262,.872,phase())
	return .0

func footfall(beat: int) -> void:
	if not walking or beat<0 or foot==beat: return
	foot=beat
	if velocity.length()>.67 and action()!="jump":
		cue.emit(["footfall",beat,velocity.length()])

func advance(dt: float) -> void:
	weight=lerpf(weight,float(running),1.-exp(-dt*6.53))
	var target:=float(running)
	if walking: target=.625 if index in [1,2,3] else .157
	framing=lerpf(framing,target,1.-exp(-dt*6.53))
	if not running: return
	if walking:
		velocity=velocity.lerp(sequence[index][3],1.-exp(-dt*21.))
		distance+=velocity*minf(dt,.09)
	elapsed+=minf(dt,.09)
	if elapsed<sequence[index][2]: return
	elapsed-=sequence[index][2]
	index=(index+1)%sequence.size()
	if walking: return
	var move: Array=sequence[index]
	match move[1]:
		"cut": cue.emit(["slash",Vector3.ZERO,move[3]])
		"guard": cue.emit(["block",Vector3.ZERO])
		"evade": cue.emit(["evade",Vector3.ZERO])
		"burst": cue.emit(["unleash",Vector3.ZERO])

func phase() -> float:
	return elapsed/sequence[index][2]

func step() -> float:
	if walking or not running: return .0
	var previous: float=MOVES[posmod(index-1,MOVES.size())][4]
	return lerpf(previous,MOVES[index][4],smoothstep(.0,.67,phase()))*weight
