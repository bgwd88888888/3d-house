extends Resource
## Joint layout written by art/motion/retarget.py, in the rider's local axes.
enum {CENTRE,PELVIS,TORSO,LOOK,ARM_R,FORE_R,ARM_L,FORE_L,HEEL_R,HEEL_L,KNEE_R,KNEE_L,COLLAR_R,COLLAR_L,STRIDE}
@export var clips: Dictionary[StringName,PackedVector3Array]

func read(key: StringName,phase: float,into: PackedVector3Array,weight:=1.,channels:=STRIDE) -> void:
	if weight<=.0001: return
	var rows:=clips[key]
	var end:=rows.size()/STRIDE-1
	var t:=clampf(phase,.0,1.)*end
	var index:=mini(floori(t),end-1)
	var start:=index*STRIDE
	for i in channels:
		var joint:=rows[start+i].lerp(rows[start+STRIDE+i],t-index)
		into[i]=joint if weight>=1. else into[i].lerp(joint,weight)
