extends RefCounted
const Paper=preload("res://interface/paper.gd")
const Mirror=preload("res://interface/mirror.gd")
const Front=preload("res://interface/front.gd")
const Trial=preload("res://behaviour/trial.gd")
const NAMES:=["玄霜麒麟","碧羽青鸾","镇海狴犴"]
const PLACES:=["寒 汀","旧 烽 台","负 山 殿"]
const TACTICS:=["迎角格挡，踏雪时跃过冰环。","横穿落羽的间隙，追剑近身。","侧闪雷击，弹反巨斧，破势追斩。"]

static func select(ui: Paper,image: Texture2D,id: int,close_up: bool,difficulty: int,record: Dictionary) -> void:
	var p:=Mirror.stage(ui,image,close_up,true)
	ui.label_at(p+Vector2(0,-325),"山 海 试 剑　　/　　"+PLACES[id],24,Paper.GOLD)
	ui.rule(p+Vector2(0,-292),378)
	ui.label_at(p+Vector2(-9,-170),NAMES[id],92,Paper.IVORY,0,true)
	ui.label_at(p+Vector2(0,-102),TACTICS[id],24,Paper.IVORY)
	ui.label_at(p+Vector2(0,-54),["云游","问剑","破境"][difficulty]+"　·　满剑意开局　·　不影响主线",21,Paper.TEAL)
	if not record.is_empty():
		var mark:="　·　无伤" if record.wounds==0 else ""
		ui.label_at(p+Vector2(0,-18),"最快 %.2f 秒　·　%d 连击　·　%d 胜%s"%[record.ms*.001,record.streak,record.wins,mark],20,Paper.GOLD)
	for i in NAMES.size():
		var box:=Rect2(p+Vector2(0,3+i*75),Vector2(353,62))
		ui.button(box,NAMES[i],"opponent_%d"%i,false,25)
		if i==id:
			ui.diamond(box.position+Vector2(-22,31),6,Paper.GOLD)
			ui.diamond(box.position+Vector2(-22,31),11,Paper.GOLD,false)
	ui.button(Rect2(p+Vector2(0,254),Vector2(353,68)),"开 始 试 剑","challenge",true,28)
	Mirror.controls(ui,close_up)

static func pause(ui: Paper,id: int) -> void:
	var rows:=[["继续交手","back"],["重新挑战","challenge"],["更换对手","trials"],["行装照镜","mirror"],["留影","photo"],["游戏设置","settings"],["操作指南","help"],["返回标题","title"]]
	Front.pause_menu(ui,rows,"山海试剑　·　"+NAMES[id])

static func result(ui: Paper,game: Trial,win: bool,record: Dictionary,new_best: bool) -> void:
	ui.underlay(Rect2(Vector2.ZERO,ui.size),Color("071c29ca") if win else Color("1c0b0bd4"))
	var p:=ui.size*.5
	ui.label_at(p-Vector2(0,173),"山 海 试 剑　　/　　"+NAMES[game.opponent],26,Paper.GOLD,1)
	ui.label_at(p-Vector2(0,48),"胜　境" if win else "剑　息",107,Paper.GOLD if win else Color("ff9271"),1,true)
	ui.rule(p+Vector2(-332,3),664)
	var summary:="用时 %.2f 秒　　最高连击 %d　　弹反 %d　　受击 %d"%[game.elapsed_ms*.001,game.streak,game.logbook.deflects,game.wounds]
	ui.label_at(p+Vector2(0,57),summary,25,Paper.IVORY,1)
	if not record.is_empty():
		var speed:="刷新纪录" if win and new_best else "个人最快"
		var flawless:="　·　无伤取胜" if win and game.wounds==0 else ""
		ui.label_at(p+Vector2(0,109),"%s  %.2f 秒　·　累计 %d 胜%s"%[speed,record.ms*.001,record.wins,flawless],23,Paper.TEAL,1)
	ui.button(Rect2(p+Vector2(-417,158),Vector2(259,68)),"再战一次","challenge")
	ui.button(Rect2(p+Vector2(-129,158),Vector2(259,68)),"更换对手","trials")
	ui.button(Rect2(p+Vector2(159,158),Vector2(259,68)),"返回标题","title")
