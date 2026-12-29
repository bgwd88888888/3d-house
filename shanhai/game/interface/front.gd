extends RefCounted
const Art = preload("res://interface/paper.gd")
const Book = preload("res://behaviour/history.gd")
const REST = preload("res://assets/ui/home.png")
const DUEL = preload("res://assets/ui/thunder.png")

static func panel(ui: Art,title_text: String,width: float,height: float,back := true) -> Vector2:
	var origin:=(ui.size-Vector2(width,height))*.5
	ui.underlay(Rect2(Vector2.ZERO,ui.size),Color("030d15ae"))
	ui.glass(Rect2(origin,Vector2(width,height)))
	ui.label_at(origin+Vector2(57,78),title_text,51,Art.GOLD,0,true)
	ui.rule(origin+Vector2(56,108),width-112,Color("907956"))
	if back:
		ui.button(Rect2(origin+Vector2(width-194,27),Vector2(140,59)),"返回","back",false,23)
	return origin

static func pause(ui: Art,book: Book,wind: bool,battle: bool) -> void:
	var rows := [["继续旅程","back"]]
	if wind:
		rows.append(["重试逐风","race_reset"])
	elif not battle and book.stage not in [0,4,5,6]:
		rows.append(["山海舆图","map"])
	rows.append_array([["剑谱与残篇","book"],["行装照镜","mirror"],["留影","photo"],["游戏设置","settings"],["操作指南","help"],["返回存档点","respawn"],["保存并返回标题","title"]])
	pause_menu(ui,rows,Book.CHAPTER[book.stage]+"　·　"+book.clock())

static func pause_menu(ui: Art,rows: Array,footer: String) -> void:
	var height:=207.+rows.size()*62.
	var p:=panel(ui,"暂　歇",586,height,false)
	for i in rows.size():
		ui.button(Rect2(p+Vector2(68,130+i*62),Vector2(450,54)),rows[i][0],rows[i][1],false,25)
	ui.label_at(p+Vector2(293,height-35),footer,21,Art.GREY,1)

static func settings(ui: Art,options: Dictionary) -> void:
	var p:=panel(ui,"设　置",1014,840)
	var rows: Array=[
		["画面品质","quality",["流畅","均衡","高清","极致"][options.quality]],
		["昼夜光照","daylight",["自然流转","金霞","月夜"][options.daylight]],
		["挑战难度","story",["云游","问剑","破境"][options.story]],
		["音效音量","volume","%d %%"%options.volume],
		["配乐音量","music","%d %%"%options.music],
		["镜头灵敏度","sensitivity",str(options.sensitivity)],
		["入场自动锁敌","auto_lock","开" if options.auto_lock else "关"],
		["镜头震动","shake","开" if options.shake else "关"],
		["操作提示","help","开" if options.help else "关"],
		["放大文字","large","开" if options.large else "关"],
		["震动反馈","vibrate","开" if options.vibrate else "关"],
		["结契灵兽同行","companions","开" if options.companions else "关"]
	]
	for i in rows.size():
		var row: Array=rows[i]
		var y:=153+i*53
		ui.label_at(p+Vector2(76,y),row[0],25,Art.IVORY)
		ui.button(Rect2(p+Vector2(482,y-34),Vector2(84,49)),"−","dec_"+row[1],false,29)
		ui.label_at(p+Vector2(704,y),row[2],25,Art.GOLD,1)
		ui.button(Rect2(p+Vector2(842,y-34),Vector2(84,49)),"+","inc_"+row[1],false,27)
	ui.label_at(p+Vector2(507,805),"画质越高，耗电越快。难度会在下一场战斗生效。",22,Art.GREY,1)

static func help(ui: Art) -> void:
	var p:=panel(ui,"御剑心诀",1264,824)
	var rows: Array=[
		["移动与视角","W A S D  ·  鼠标","左摇杆  ·  右摇杆","左侧移动，右侧转向"],
		["交互 / 自动引航","E","RB","点亮的行动提示"],
		["起飞 / 收剑","F","十字键上","飞  /  落"],
		["跳跃 / 升降","空格  /  C","A  /  十字键下","跃  /  升  /  降"],
		["闪避 / 加速","Shift","B","闪  /  疾"],
		["连斩 / 格挡","左键  /  右键","X  /  LB","斩  /  守"],
		["掷剑 / 追剑","Q  ·  再按 Q","Y  ·  再按 Y","剑  ·  再点剑"],
		["万剑归宗 / 用药","R  /  H","十字键右  /  左","诀  /  药"],
		["切换锁定","Tab  /  中键","按下右摇杆","锁"],
		["地图 / 剑谱 / 暂停","M  /  B  /  Esc","返回  /  开始菜单","图  /  卷  /  停"]
	]
	for j in 4:
		ui.label_at(p+Vector2([65,339,647,939][j],156),["招式","键鼠","手柄","触控"][j],24,Art.GOLD)
	for i in rows.size():
		for j in 4:
			ui.label_at(p+Vector2([65,339,647,939][j],203+i*44),rows[i][j],22,Art.IVORY if j==0 else Art.GREY)
	ui.rule(p+Vector2(58,638),1144,Color("95724d"))
	ui.label_at(p+Vector2(66,685),"金色预警将满时格挡可弹反。红色招式须闪避，震地也可跳过。长按攻击自动连斩。",23,Art.IVORY)
	ui.label_at(p+Vector2(66,731),"地面按住 C 慢行，御剑时按 C 下降。靠近岛面再收剑。追鲲时自动前进，控制上下左右。",22,Art.TEAL)
	ui.label_at(p+Vector2(66,779),"V  行装照镜　　G  留影　　T  隐藏界面　　F11  全屏　　手柄与触控可从暂停菜单进入留影。",22,Art.GOLD)

static func confirm(ui: Art,title_text: String,detail: String,key: String) -> void:
	var p:=panel(ui,title_text,834,357,false)
	ui.label_at(p+Vector2(417,185),detail,24,Art.IVORY,1)
	ui.button(Rect2(p+Vector2(105,242),Vector2(277,65)),"取消","back")
	ui.button(Rect2(p+Vector2(447,242),Vector2(277,65)),"确定",key)

static func dead(ui: Art,book: Book,arena: bool) -> void:
	ui.underlay(Rect2(Vector2.ZERO,ui.size),Color("110708c9"))
	var p:=ui.size*.5
	ui.label_at(p-Vector2(0,99),"剑  息",103,Color("eb7655"),1,true)
	var message:="无尽试剑 · 最佳 %d 阵"%book.best_wave if arena else "在存档点重聚剑意，已收集的残篇和修为保留"
	if book.stage==1 and book.checkpoint==1: message="金光收拢时按下格挡，可破剑势。红光亮起时闪避。"
	ui.label_at(p-Vector2(0,22),message,25,Art.IVORY,1)
	ui.button(Rect2(p+Vector2(-319,68),Vector2(295,72)),"重新试剑" if book.stage==1 and book.checkpoint==1 else "再度启程","retry")
	ui.button(Rect2(p+Vector2(24,68),Vector2(295,72)),"返回标题","title")

static func finale(ui: Art,book: Book) -> void:
	ui.background(REST)
	ui.fade(Rect2(0,0,ui.size.x*.92,ui.size.y),Color("04121dfb"))
	var p:=Vector2(ui.size.x*.106,ui.size.y*.47)
	ui.label_at(p+Vector2(0,-201),"山  海    /    负  山    ·    卷  终",26,Art.GOLD)
	ui.label_at(p+Vector2(-5,-78),"云归故里" if book.ending==2 else "长风有信",89,Art.IVORY,0,true)
	ui.label_at(p,"巨鲲轻轻一翻身，万千灯火，便有了归处。",26)
	ui.label_at(p+Vector2(0,53),"我终于记起那封信。寄信人与收信人，原来都是我。" if book.ending==2 else "风从水面吹来，把未读完的信送回了群山。",24,Art.GREY)
	ui.rule(p+Vector2(0,101),638,Art.GOLD)
	ui.label_at(p+Vector2(0,153),"历时 %s　·　斩敌 %d　·　弹反 %d　·　残篇 %d/10"%[book.clock(),book.victories,book.deflects,book.count_bits(book.fragments)],23,Art.IVORY)
	ui.label_at(p+Vector2(0,218),"已开放照影院无尽试剑、天门重战与自由云游",22,Art.TEAL)
	ui.button(Rect2(p+Vector2(0,269),Vector2(277,73)),"返回群山","roam")
	ui.button(Rect2(p+Vector2(307,269),Vector2(277,73)),"下一周目","cycle")
