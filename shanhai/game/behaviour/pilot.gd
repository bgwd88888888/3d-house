extends RefCounted

const History = preload("res://behaviour/history.gd")
const Map = preload("res://world/atlas.gd")
const CONTACT:=[.346,.326,.367]
const CUT_LENGTH:=[.461,.481,.642]
const EVADE_PROTECTION=.328
var journal: History
var pos := Map.START
var velocity := Vector3.ZERO
var yaw := 0.0
var pitch := -.12
var facing := 0.0
var bank := 0.0
var air := false
var lock := false
var cruise := false
var state := ""
var elapsed := 0.0
var duration := 0.0
var combo := 0
var chain := 0.0
var swing_queue := 0.0
var guard_queue:=0.
var closing_step:=0.
var invulnerable := 0.0
var impact := 0.0
var hp := 132.0
var mana := 48.0
var stamina := 100.0
var flasks := 3
var throw_cd := 0.0
var burst_cd := 0.0
var parry_cd := 0.0
var roll := Vector3.ZERO
var free_yaw := 0.0
var took_off := 0.0
var land := false
var arc_begin := Vector3.ZERO
var arc_end := Vector3.ZERO
var projectile := Vector3.ZERO
var outgoing := false
var fly_before := false
var strikes := 0
var air_time := 0.0

func _init(book: History) -> void:
	journal = book

func reset(position: Vector3) -> void:
	pos=position
	state=""
	air=false
	lock=false
	land=false
	cruise=false
	velocity=Vector3.ZERO
	yaw=0
	facing=0
	pitch=-.13
	stamina=100
	hp=journal.max_health()
	mana=maxf(mana,42)
	flasks=journal.medicine()
	impact=0
	burst_cd=0
	throw_cd=0
	parry_cd=0
	combo=0
	chain=0
	swing_queue=0
	guard_queue=0.
	closing_step=0.
	free_yaw=0
	took_off=0
	air_time=0
	invulnerable=.7

func begin(action: String,seconds: float) -> void:
	state=action
	duration=seconds
	elapsed=0
	strikes=0
	closing_step=0.

func cut_displacement(dt: float) -> Vector3:
	if state!="cut" or closing_step<=0.: return Vector3.ZERO
	var end: float=CONTACT[combo]*duration*.937
	var distance:=smoothstep(.0,end,elapsed)-smoothstep(.0,end,elapsed-dt)
	return Vector3(-sin(facing),0,-cos(facing))*distance*closing_step

func fraction() -> float:
	return clampf(elapsed/maxf(duration,.0001),0,1)

func direction() -> Vector3:
	return Vector3(-sin(yaw),0,-cos(yaw))

func aim() -> Vector3:
	return direction()*cos(pitch)+Vector3.UP*sin(pitch)

func face(dir: Vector3,snap := 1.0) -> void:
	if dir.x*dir.x+dir.z*dir.z>.0001:
		facing=lerp_angle(facing,atan2(-dir.x,-dir.z),snap)

func advance(dt: float) -> void:
	elapsed+=dt
	chain=maxf(chain-dt,0.)
	swing_queue=maxf(0,swing_queue-dt)
	guard_queue=maxf(0.,guard_queue-dt)
	took_off=maxf(0,took_off-dt)
	invulnerable=maxf(0,invulnerable-dt)
	impact=maxf(0,impact-dt*3.4)
	throw_cd=maxf(0,throw_cd-dt*journal.tempo())
	burst_cd=maxf(0,burst_cd-dt*journal.tempo())
	parry_cd=maxf(0,parry_cd-dt)
	free_yaw=maxf(0,free_yaw-dt)
	if state not in ["guard","evade","hurt"]:
		stamina=minf(stamina+dt*26,100)
	if state=="down":
		return
	if elapsed>=duration and state not in ["throw","jump","guard"]:
		state=""
	if state=="guard" and elapsed>4.0:
		elapsed=4

func usable() -> bool:
	return state in ["","guard","jump"] or (state=="cut" and fraction()>.56)

func heal() -> bool:
	if hp<=0 or flasks==0 or hp>=journal.max_health() or state=="hurt":
		return false
	hp=minf(journal.max_health(),hp+journal.max_health()*.53)
	flasks-=1
	return true

func gain(points: float) -> void:
	mana = minf(100,mana + points*journal.tempo())
