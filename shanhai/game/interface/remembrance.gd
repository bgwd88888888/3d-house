extends RefCounted
const Paper=preload("res://interface/paper.gd")
const Front=preload("res://interface/front.gd")
const Replay=preload("res://behaviour/remembrance.gd")

static func pause(ui: Paper) -> void:
	var rows:=[["继续序章","back"],["行装照镜","mirror"],["留影","photo"],["游戏设置","settings"],
		["操作指南","help"],["重返听风台","revisit"],["返回标题","title"]]
	Front.pause_menu(ui,rows,"重温序章　·　主线存档不变")

static func result(ui: Paper,game: Replay) -> void:
	var h:=ui.size.y
	var p:=Vector2(ui.size.x*.123,h*.49)
	ui.fade(Rect2(0,0,ui.size.x*.81,h),Color("051420fa"))
	ui.label_at(p+Vector2(0,-233),"重 温 序 章　 /　 听 风 台",22,Paper.GOLD)
	ui.label_at(p+Vector2(-7,-127),"照影试剑",83,Paper.IVORY,0,true)
	ui.rule(p+Vector2(1,-88),461)
	var record:="最高 %d 连击　　%d 次弹反　　%s"%[game.best_chain,game.logbook.deflects,"无伤" if not game.wounds else "受击 %d 次"%game.wounds]
	ui.label_at(p+Vector2(0,-31),record,24,Paper.GOLD)
	ui.label_at(p+Vector2(0,22),"序章已结束，主线存档保持不变。",23,Paper.IVORY)
	ui.button(Rect2(p+Vector2(0,79),Vector2(344,62)),"续写前尘","continue",true,26)
	ui.button(Rect2(p+Vector2(0,154),Vector2(344,62)),"再玩一次","revisit",false,26)
	ui.button(Rect2(p+Vector2(0,229),Vector2(344,62)),"返回标题","title",false,26)
