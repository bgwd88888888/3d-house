extends "res://world/showcase.gd"
const Trial=preload("res://behaviour/trial.gd")
const Guardians=preload("res://world/guardians.gd")
const General=preload("res://actors/warden.gd")
const ANCHORS:=["Head","Crown","Mask"]
var index:=0

func exhibit(id: int) -> void:
	index=id
	angle=PI+[.621,-.467,.42][id]
	close_up=false
	mount(General.new() if id==2 else Guardians.create(Trial.ROLES[id]))

func _frame(dt: float) -> void:
	model.pose(clock,dt,0.,"idle",0.,0,0.)
	var focus:=Vector3(0,[2.15,3.07,2.69][index],0)
	var joint: Vector3=model.pivot.to_global(model.bone_at(ANCHORS[index]))
	joint.y+=[.28,.15,.157][index]
	focus=focus.lerp(joint,zoom)
	compose(focus,lerpf(1.08,.28,zoom),lerpf([11.59,14.6,11.76][index],[6.16,6.25,5.05][index],zoom))
