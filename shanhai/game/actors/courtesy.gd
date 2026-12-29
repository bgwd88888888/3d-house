extends RefCounted
## The gaze anticipates the gesture. The hands settle after the torso straightens.
const Story=preload("res://behaviour/prologue.gd")
const Map=preload("res://world/atlas.gd")
const Actor=preload("res://actors/traveller.gd")

static func _hold(t: float,start: float,top: float,leave: float,end: float) -> float:
	return smoothstep(start,top,t)*(1.-smoothstep(leave,end,t))

static func play(actor: Actor,kind: int,t: float,dt: float,other:=false,look:=Vector2.ZERO) -> void:
	var gaze:=look
	var bow:=0.
	var hands:=0.
	var invoke:=0.
	var concern:=.0
	var relief:=.0
	var salute_phase:=-1.
	var attention:=Vector2.ZERO
	match kind:
		Story.ARRIVAL:
			attention=Vector2(-.38,.73)*_hold(t,7.14,7.29,7.62,8.38)
			concern=.67*_hold(t,6.12,6.58,7.2,7.87)-.52*_hold(t,7.12,7.55,7.85,8.78)
			gaze.x=.574*_hold(t,4.,5.12,6.77,8.18)-.239*_hold(t,8.03,9.57,10.2,11.92)
			gaze.y=-.274*_hold(t,5.,6.63,7.31,8.42)+.127*_hold(t,7.55,8.49,9.6,11.3)
			bow=.061*_hold(t,5.46,6.39,7.15,8.53)
			invoke=.49*_hold(t,5.92,7.24,7.83,9.72)
		Story.ECHO:
			var direction:=Map.BELL-actor.position
			actor.rotation.y=lerp_angle(actor.rotation.y,atan2(-direction.x,-direction.z),_hold(t,0.,.61,2.61,4.35))
			gaze=Vector2(.252*(1.-smoothstep(.1,.64,t)),.152*_hold(t,.34,1.03,1.34,2.68))
			hands=.67*_hold(t,0.,.45,.57,.975)
			invoke=_hold(t,.51,1.08,1.38,2.31)
			bow=.093*_hold(t,.62,1.02,1.3,1.92)
		Story.DUEL:
			var moment:=t-2.926 if other else t
			salute_phase=clampf((moment-.137)/2.381,.0,1.)
			concern=.568*_hold(moment,1.52,1.93,2.97,3.6)
			attention.y=.44*_hold(moment,1.19,1.321,1.55,2.45)
			gaze=Vector2(.072*sin(moment*2.43),(-.152 if other else .081)-.127*_hold(moment,.2,.7,1.03,1.65))
			hands=_hold(moment,.21,.86,1.58,2.44)
			bow=(.129 if other else .183)*_hold(moment,.56,1.14,1.38,2.32)
		Story.REPLY:
			attention=Vector2(.264,.8)*_hold(t,.78,.95,1.43,2.56)
			concern=-.96*_hold(t,.34,1.124,1.417,2.555)
			relief=.86*_hold(t,1.31,2.46,3.54,5.16)
			gaze=Vector2(-.127+.26*smoothstep(1.53,2.49,t),-.284+.539*smoothstep(.85,2.62,t))
			bow=.067*(1.-smoothstep(.21,2.4,t))
			invoke=.48*_hold(t,.0,.4,1.22,2.77)
	var blend:=1.-exp(-dt*19.)
	actor.acting.source.bow_phase=salute_phase
	actor.expression.intent=gaze*Vector2(1.153,1.543)+attention
	actor.expression.concern=concern
	actor.expression.relief=relief
	actor.bow=lerpf(actor.bow,bow,blend)
	actor.glance=actor.glance.lerp(gaze,blend)
	actor.salute=lerpf(actor.salute,hands,blend)
	actor.invoke=lerpf(actor.invoke,invoke,blend)
