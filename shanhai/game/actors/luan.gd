extends "res://actors/spirit.gd"
## Stroke leads at the shoulder and trails off the primary feathers.
func _init() -> void:
	bind_form(preload("res://assets/characters/luan.glb"),5.35)

func animate(t: float) -> void:
	var wave:=t*4.38
	var fold:=maxf(stagger,down)
	var fan:=float(technique==2)
	var pitch:=.046*sin(wave+.66)+.15*move+.47*strike-.186*gather+.49*fold-.084*hit
	var bank:=.041*sin(wave*.55)+(.31*gather-.54*strike)*float(technique==0)+.63*down
	var lift:=.043*sin(wave-.76)+.068+gather*(.08+.12*fan)-.19*strike-.389*fold
	slide("Breast",Vector3(.052*sin(wave*.5),lift,.118*gather-.252*strike))
	turn("Breast",pitch,.065*sin(wave*.46),bank)
	turn("Throat",-.41*pitch-.326*gather+.3*strike+.416*fold,-.224*sin(wave*.38),-bank*.43)
	turn("Crown",-.038-.38*pitch+.33*strike-.19*hit+.49*fold,.166*sin(wave*.38),-bank*.41)
	for s: int in [-1,1]:
		var side:="R" if s>0 else "L"
		var beat:=1.-.74*fold-.57*gather
		var arm:=.411*sin(wave)*beat-.16+.65*gather-.653*strike-.52*fold
		var elbow:=.324*sin(wave-.78)*beat-.129-.196*move-.491*fold+.13*gather
		var feather:=.17*sin(wave-1.49)*beat+.045-.219*fold
		turn("Wing"+side,.162+.14*cos(wave),s*(.17-.42*fold+.307*strike),s*arm)
		turn("Flap"+side,.09,s*(-.193-.29*fold-.18*gather),s*elbow)
		turn("Tips"+side,-.13,s*(.086-.32*fold),s*feather)
		turn("Claw"+side,-.28-.45*move+1.1*strike-.29*fold,.13*s,.15*s)
	for i in 7:
		var f:=float(i)
		var arch:=(-.244-.23*move-.63*fold+.19*gather) if i==0 else -.024-.058*move
		turn("Fan"+str(i),arch+.066*sin(wave-f*.613),.121*sin(wave*.42-f*.674),.052*cos(wave*.5-f*.49))
