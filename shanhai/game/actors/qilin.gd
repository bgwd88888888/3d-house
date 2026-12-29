extends "res://actors/spirit.gd"
## Diagonal trot. The rear feet carry the weight during the telegraphed stomp.
func _init() -> void:
	bind_form(preload("res://assets/characters/qilin.glb"),4.66)

func animate(t: float) -> void:
	var breath:=sin(t*2.21)
	var kneel:=maxf(stagger,down)
	var rear:=gather*float(technique==3 or technique==1)
	var crouch:=gather-rear
	var swipe:=float(technique==0)*(gather*.312-strike*.571)
	var sink:=.014+.014*absf(sin(pace))*move+.069*crouch+.043*strike+.185*kneel
	var pitch:=.008*breath+.428*rear-.072*strike-.126*kneel
	slide("Rump",Vector3(.01*sin(pace)*move,-sink,.039*gather-.071*strike))
	turn("Rump",pitch,.019*sin(pace)*move,.011*sin(pace)+down*.75)
	turn("Withers",.02*breath+.086*rear-.146*crouch-.12*stagger+.046*hit,swipe*.5,move*.034*sin(pace))
	turn("Neck",.061*breath+.27*rear-.327*crouch-.422*strike-.519*kneel+.17*hit,swipe*.81,.026*sin(t*2.7))
	turn("Head",-.055*breath-.18*rear+.209*crouch-.26*strike-.49*kneel+.19*hit,swipe*.53+.126*sin(t*.97),-.081*cos(t*1.7))
	for i in 7:
		var f:=float(i)
		turn("Fan"+str(i),.063*sin(t*3.4-f*.74)+.078*strike,.132*cos(t*2.15-f*.59),.047*cos(t*3.8-f*.87))
	for s: int in [-1,1]:
		var side:="R" if s>0 else "L"
		for front in [true,false]:
			var key: String=("Front" if front else "Back")+side
			var signum:=1. if front else -1.
			var stride:=cos(pace)*s*signum*move
			var lift:=maxf(0,sin(pace)*s*signum)*move
			var tuck:=kneel*.921+crouch*.36+lift*.468+strike*.173
			var upper:=stride*.362+signum*tuck
			var lower:=-signum*tuck*1.74
			if front:
				upper+=.931*rear+.19*strike
				lower-=1.293*rear
			turn("Upper"+key,upper-pitch,0,s*.054*kneel)
			turn("Knee"+key,lower)
			turn("Hoof"+key,-upper-lower-.41*lift-.72*rear*float(front))
