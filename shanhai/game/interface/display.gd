extends "res://interface/paper.gd"
const Front = preload("res://interface/front.gd")
const Scroll = preload("res://interface/scroll.gd")
const Touch = preload("res://interface/touch.gd")
const Status = preload("res://interface/status.gd")
const Guide = preload("res://interface/guidance.gd")
const Feedback = preload("res://interface/feedback.gd")
const History = preload("res://behaviour/history.gd")
const Journey = preload("res://behaviour/journey.gd")
const Camera = preload("res://render/follow_cam.gd")
const Keys = preload("res://systems/controls.gd")
const MirrorPanel = preload("res://interface/mirror.gd")
const Trials=preload("res://interface/trials.gd")
const Replay=preload("res://behaviour/remembrance.gd")
const Remembrance=preload("res://interface/remembrance.gd")
const Trial=preload("res://behaviour/trial.gd")
const Records=preload("res://behaviour/records.gd")
const LINES := {
	4:["天门之外，山河有了心跳。","斩断十二道天锁，别让它沉下去。"],
	5:["狴犴守了这座殿一千年。","「剑客，你可知若鲲离去，谁来负山？」"],
	6:["最后一枚锁扣落入云海。","浮岛随风而起。原来，山也会飞。"]
}
var notice:=Feedback.new()
var journal: History
var game: Journey
var cam: Camera
var keys: Keys
var prefs: Dictionary
var portrait: Texture2D
var opponent:=0
var bests:={}
var new_best:=false
var close_up:=false
var flying:=false
var walking:=false
var sword_form:=""
var pad:=42.
var page:="title"
var has_save:=false
var note:=0
var hide_ui:=false
var has_photo:=false
var warning:=""
var warning_time:=0.
var fade_in:=0.

func change(next: String) -> void:
	if page=="photo": warning_time=0.
	page=next
	hide_ui=false
	clear_targets()
	keys.buttons.clear()

func alert(message: String) -> void:
	warning=message
	warning_time=2.45
	queue_redraw()

func _safe_margin() -> float:
	if not OS.has_feature("mobile"):
		return 45. if keys.touch else 38.
	var safe:=DisplayServer.get_display_safe_area()
	var width:=DisplayServer.screen_get_size().x
	var scale:=size.x/maxf(width,1)
	var gap:=maxf(float(safe.position.x),width-safe.end.x)
	return clampf(14+gap*scale,35.,144.)

func refresh(dt: float) -> void:
	time+=dt
	fade_in=maxf(0,fade_in-dt)
	pad=_safe_margin()
	if warning_time>0:
		warning_time=maxf(0,warning_time-dt)
		queue_redraw()
	if page=="play" and cam.cut<=0:
		notice.advance(dt)
	if page in ["play","title","map","loading","mirror","trials"] or fade_in>0:
		queue_redraw()

func _draw() -> void:
	targets.clear()
	if not keys:
		return
	match page:
		"play":
			if cam.cut>0:
				_cinema()
			elif not hide_ui:
				_gameplay()
		"title": preload("res://interface/cover.gd").draw(self,journal,has_save,keys.touch)
		"mirror": MirrorPanel.draw(self,portrait,prefs.costume,flying,close_up,sword_form,walking)
		"photo":
			if not hide_ui:
				preload("res://interface/photograph.gd").draw(self,keys.touch,game.duel.focus!=null,close_up,has_photo,pad)
		"trials": Trials.select(self,portrait,opponent,close_up,prefs.story,bests.get(Records.key(opponent,prefs.story),{}))
		"pause":
			if game is Trial: Trials.pause(self,opponent)
			elif game is Replay: Remembrance.pause(self)
			else: Front.pause(self,journal,game.race.live,game.duel.active)
		"recap": Remembrance.result(self,game)
		"map": Scroll.atlas(self,game)
		"book": Scroll.book(self,game,note)
		"settings": Front.settings(self,prefs)
		"help": Front.help(self)
		"dead","cleared":
			if game is Trial: Trials.result(self,game,page=="cleared",bests.get(Records.key(opponent,game.tier),{}),new_best)
			else: Front.dead(self,journal,game.encounter=="endless")
		"finale": Front.finale(self,journal)
		"confirm_new": Front.confirm(self,"新的旅程","将覆盖当前旅程，重新从听风台出发。","new_confirm")
		"confirm_cycle": Front.confirm(self,"下一周目","保留战绩和纪录，重置收集与修为。敌人会变强。","cycle_confirm")
		"loading":
			draw_rect(Rect2(Vector2.ZERO,size),Color("03070a"))
			diamond(size-Vector2(91,77),9.,GOLD,false)
			diamond(size-Vector2(91,77),4.,GOLD)
	if warning_time>0 and not hide_ui:
		var anchor:=Vector2(size.x*.5,78)
		glass(Rect2(anchor-Vector2(278,39),Vector2(556,70)))
		label_at(anchor+Vector2(0,4),warning,24,GOLD,1)
	if fade_in>0:
		draw_rect(Rect2(Vector2.ZERO,size),Color(.012,.028,.04,minf(1.,fade_in*2.6)))

func _gameplay() -> void:
	if not keys.touch and journal.stage<2 and (not game.duel.active or game.encounter=="tutor") and not game.race.live:
		if game.duel.active:
			preload("res://interface/fencing.gd").draw(self,game,pad,keys.pad,prefs.help)
		else:
			preload("res://interface/first_flight.gd").draw(self,game,cam,pad,keys.pad,prefs.help)
		notice.draw(self,cam,pad,game.duel.active,true)
		return
	if game.duel.active:
		Guide.combat(self,game,cam)
	elif journal.stage==4:
		Guide.pursuit(self,game,cam)
	else:
		Guide.waypoint(self,game,cam,pad)
	Status.gauges(self,game,keys,pad)
	if keys.touch:
		Touch.draw(self,keys,game,pad)
	elif prefs.help and (not notice.show_tips or notice.lesson<=0):
		Status.instructions(self,game,keys,pad)
	notice.draw(self,cam,pad,game.duel.active)

func _cinema() -> void:
	var t:=1.-cam.cut/cam.cut_duration
	if cam.cut_kind<4:
		preload("res://interface/titles.gd").shot(self,cam.cut_kind,cam.cut_duration-cam.cut,keys,pad)
		return
	draw_rect(Rect2(0,0,size.x,82),BLACK)
	draw_rect(Rect2(0,size.y-108,size.x,108),BLACK)
	var line: String=LINES[cam.cut_kind][int(t>.448)]
	label_at(Vector2(size.x*.5,size.y-49),line,27,IVORY,1)
	label_at(Vector2(pad+18,56),History.CHAPTER[cam.cut_kind],32,GOLD,0,true)
	label_at(Vector2(size.x-pad-20,53),"轻触跳过" if keys.touch else ("A  跳过" if keys.pad else "空格  跳过"),21,GREY,2)
