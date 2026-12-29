extends RefCounted
const Paper = preload("res://interface/paper.gd")
const Book = preload("res://behaviour/history.gd")
const Map = preload("res://world/atlas.gd")
const LESSONS = {
	"ride":"御剑已开　·　可自行起飞，也可用引航飞向照影院",
	"guard":"压近敌人，长按连斩。金色提示收拢时格挡可弹反",
	"rune":"三枚天印散在群山，可在舆图上选择顺序。剑谱可提升修为",
	"ward":"引雷使会在远处落雷，掷剑后再按一次可追至敌前",
	"qilin":"麒麟踏雪后冰环会向外扩散，贴近时格挡，冰环到脚边时跳起",
	"luan":"青鸾的羽阵会依次落下，沿着两翼垂直的方向闪避",
	"wind":"穿过青色光环，转动镜头调整航向。尽量贴近环心",
	"sky":"自动前进，移动避雷。长按攻击御剑，施展剑诀可清空雷矢",
	"boss":"弹反或打满架势可破防。红圈闪避，震地起跳"
}
var message := ""
var life := 0.
var color := Paper.IVORY
var prompt := ""
var lesson := 0.
var save_time := 0.
var damage: Array=[]
var show_tips := true

func reset() -> void:
	life=0
	lesson=0
	damage.clear()
	save_time=0

func announce(value: String,seconds:=2.4,tint:=Paper.IVORY) -> void:
	message=value
	life=seconds
	color=tint

func learn(key: String) -> void:
	prompt=LESSONS[key]
	lesson=6.9

func event(item: Array) -> void:
	match item[0]:
		"note": announce(item[1])
		"hit":
			var k:=damage.size()%3
			damage.append([item[1],str(item[2]),.842,Vector2(-58-23*k if k%2 else 60+20*k,12*k)])
		"page": announce("山海遗书　·　"+Book.TITLES[item[1]]+"　　修为 +1",3.2,Paper.TEAL)
		"seal": announce("天印归位　·　"+Map.NAMES[item[1]]+"　　修为 +2",3.1,Paper.TEAL)
		"rage": announce({"qilin":"寒汀结霜　·　小心双重冰环","luan":"疾风骤起　·　避开羽阵"}.get(item[2],"狴犴震怒　·　惊雷将至"),2.87,Color("ff9d79"))
		"perfect": announce("踏 风　·　剑意回流",.89,Paper.TEAL)
		"parry": announce("完 美 弹 反",.87,Paper.GOLD)
		"break": announce("破 势",.89,Paper.TEAL)
		"lesson":
			if item[1]=="guard": life=0.
			learn(item[1])
		"visit": announce("初至　·　"+Map.NAMES[item[1]],2.,Paper.GOLD)
		"chapter":
			if item[1]==3:
				announce("三印归一　·　天门已开",3.,Paper.GOLD)
			elif item[1]==2:
				announce("试剑已成　·　修为 +2",3.,Paper.GOLD)
		"save": save_time=1.75

func advance(dt: float) -> void:
	life=maxf(0,life-dt)
	lesson=maxf(0,lesson-dt)
	save_time=maxf(0,save_time-dt)
	for i in range(damage.size()-1,-1,-1):
		damage[i][2]-=dt
		if damage[i][2]<=0:
			damage.remove_at(i)

func draw(ui: Paper,camera: Camera3D,pad: float,fighting: bool,compact:=false) -> void:
	if life>0:
		var p:=ui.size*Vector2(.5,(.218 if compact else .814) if fighting else .276)
		var opacity:=minf(1.,life*3)
		var width:=message.length()*(29 if ui.large else 26)+72.
		ui.fade(Rect2(p-Vector2(width*.5,34),Vector2(width*.5,65)),Color(.03,.06,.09,.81*opacity),false,true)
		ui.fade(Rect2(p-Vector2(0,34),Vector2(width*.5,65)),Color(.03,.06,.09,.81*opacity))
		ui.label_at(p+Vector2(0,8),message,25,Color(color,opacity),1)
	if compact: return
	if show_tips and lesson>0:
		var p:=Vector2(ui.size.x*.5,ui.size.y-60)
		var k:=minf(lesson*2,1.)
		var width:=prompt.length()*(26 if ui.large else 23)+52.
		ui.draw_rect(Rect2(p-Vector2(width*.5,36),Vector2(width,58)),Color(.025,.066,.071,.73*k))
		ui.label_at(p,prompt,22,Color(Paper.IVORY,k),1)
	if save_time>0:
		var tint:=Color(Paper.IVORY,minf(1.,save_time*1.2))
		ui.diamond(Vector2(pad+27,247),6.,tint,false)
		ui.label_at(Vector2(pad+47,254),"进度已保存",19,tint)
	for hit in damage:
		if camera.is_position_behind(hit[0]):
			continue
		var t: float=hit[2]
		var pos:=camera.unproject_position(hit[0])
		pos+=hit[3]+Vector2.UP*(.842-t)*104.
		ui.label_at(pos,hit[1],30+int(t*9),Color(Paper.GOLD if int(hit[1])>=40 else Paper.IVORY,minf(1.,t*3)),1)
