extends RefCounted
## Telegraph -> commit -> recovery. Attacks stop tracking before impact.
const FORMS := {
	"boss":["镇海天将 · 狴犴",1.22,3250.],
	"priest":["引雷使",.525,188.],
	"guard":["铜甲卫",.61,296.],
	"tutor":["照影剑灵",.691,546.],
	"elite":["玄铁力士",.819,625.],
	"qilin":["寒汀 · 玄霜麒麟",1.04,1560.],
	"luan":["旧烽 · 碧羽青鸾",1.09,1290.]
}
var pos := Vector3.ZERO
var anchor := Vector3.ZERO
var target := Vector3.ZERO
var yaw := PI
var scale := 1.0
var hp := 0.
var maximum := 0.
var poise := 0.
var poise_limit := 0.
var speed := 0.
var hurt := 0.
var mode := "idle"
var clock := 0.
var length := 1.0
var pattern := 0
var attack := 0
var boss := false
var beast := false
var ranged := false
var angry := false
var fired := false
var id := 0
var kind := "铜甲卫"
var damage := 1.0
var role_name: String
var break_lock:=0.
var rally:=false
var hard:=false
var attacks:=0

func _init(index: int,where: Vector3,role: String,difficulty: int,cycle: int,factor: float) -> void:
	id=index
	role_name=role
	hard=difficulty==2
	pos=where
	anchor=pos
	beast=role in ["luan","qilin"]
	boss=role=="boss" or beast
	ranged=role=="priest"
	var form: Array=FORMS[role]
	kind=form[0]
	scale=form[1]
	maximum=form[2]*[.72,1.,1.32][difficulty]*factor*minf(2.52,1+(cycle-1)*.18)
	hp=maximum
	poise_limit=209 if boss else (112*scale if not ranged else 64.)
	if beast: poise_limit=158 if role=="qilin" else 121
	damage = [.54,.91,1.41][difficulty]*sqrt(factor)*minf(1.6,1+(cycle-1)*.085)
	pattern=index%3 if not boss else 0
	enter("idle",.62+.22*(index%3))

func enter(next: String,seconds: float) -> void:
	mode=next
	length=seconds
	clock=0
	fired=false

func phase() -> float:
	return clampf(clock/length,0,1)

func reach() -> float:
	return scale*3.95+.63

func radius() -> float:
	if attack==2: return 3.41 if boss else 2.6
	return reach()*1.62 if attack==3 else reach()

func move_name() -> String:
	if role_name=="qilin": return ["角挑","踏雪","霜雷","裂冰"][attack]
	if role_name=="luan": return ["振羽","俯冲","翎雨","风啸"][attack]
	return ["横扫","劈山","引雷","震地"][attack]

func choose(hero: Vector3) -> void:
	var seq := [0,1,0,2] if not boss else ([3,0,1,2,3,2,0] if angry else [0,1,2,0,3,1])
	if role_name=="qilin":
		seq=[1,0,3,1,2,3] if angry else [1,3,0,1,2]
	elif role_name=="luan":
		seq=[2,1,2,3,0] if angry else [2,0,1,2,3]
	attack = 2 if ranged else seq[pattern%seq.size()]
	pattern+=1
	attacks+=1
	target=hero
	var wind: float = [.785,1.18,1.36,1.11][attack]
	if beast: wind*=.94 if role_name=="luan" else 1.09
	enter("wind",wind*(.79 if angry else 1.0))

func step(dt: float,hero: Vector3,events: Array) -> bool:
	clock+=dt
	break_lock=maxf(0,break_lock-dt)
	hurt=maxf(0,hurt-dt*3.9)
	speed=0
	if hp<=0:
		return false
	if boss and not angry and hp<maximum*.5:
		angry=true
		attack=3
		target=hero
		events.append(["rage",pos,role_name])
		enter("wind",1.54)
		poise=0.
		break_lock=2.1
	var delta := hero-pos
	delta.y=0
	var d := delta.length()
	var n := delta.normalized()
	if mode in ["idle","hunt"] or (mode=="wind" and phase()<.61 and attack!=2):
		yaw=lerp_angle(yaw,atan2(-delta.x,-delta.z),1-exp(-dt*10.4))
		target=hero
	if mode=="hunt":
		if boss and d>9.31 and clock>.74:
			attack=2
			target=hero
			enter("wind",1.11)
			return false
		if ranged or d<reach()*.9 or (role_name=="luan" and d<8.21 and pattern%2==0):
			choose(hero)
			return false
		speed=(3.86 if boss else 2.32)* (1.38 if angry else 1.)
		if role_name=="qilin": speed*=1.38
		if role_name=="luan":
			n=n.rotated(Vector3.UP,.49*cos(pattern*PI))
			speed*=1.54
		pos+=n*dt*speed
		return false
	if mode=="wind" and phase()>=1:
		anchor=pos
		enter("strike",.529 if not angry else .417)
		events.append(["swoosh",pos,attack])
	elif mode=="strike":
		if beast and attack==1 and not fired:
			var gap:=target-anchor
			gap.y=0.
			pos=anchor+gap.normalized()*clampf(gap.length()-2.05,0,5.71)*smoothstep(0,.41,phase())
		elif attack in [0,1] and phase()<.41 and d>1.38*scale:
			pos+=(target-pos).normalized()*dt*4.6*scale
		if not fired and phase()>=.408:
			fired=true
			return true
		if phase()>=1:
			if (angry or hard and role_name=="elite") and attack==0 and not rally:
				rally=true
				attack=1
				target=hero
				enter("wind",.56)
			else:
				rally=false
				enter("recover",[.97,1.28,1.15,1.44][attack]*(.62 if angry else .91))
	elif mode in ["idle","recover","broken"] and phase()>=1:
		enter("hunt",1.)
	return false

func arc_limit() -> float:
	return [-.18,.405,-1.,-1.][attack]

func hits(hero: Vector3) -> bool:
	if attack==2:
		return Vector2(hero.x-target.x,hero.z-target.z).length()<radius()
	var delta := hero-pos
	if attack==3:
		return delta.length()<radius() and delta.y<.76
	if delta.length()>radius():
		return false
	var dot := delta.normalized().dot(Vector3(-sin(yaw),0,-cos(yaw)))
	return dot>arc_limit()

func break_posture(seconds: float) -> void:
	poise=0
	break_lock=seconds+(1.88 if boss else 1.04)
	enter("broken",seconds)

func multiplier() -> float:
	if mode=="broken":
		return 1.66
	if mode=="recover":
		return 1.19
	if boss:
		return .58 if not angry else .69
	if role_name=="elite":
		return .74
	return 1.
