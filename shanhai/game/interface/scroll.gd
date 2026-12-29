extends RefCounted
const Canvas=preload("res://interface/paper.gd")
const Front=preload("res://interface/front.gd")
const Story=preload("res://behaviour/journey.gd")
const Book=preload("res://behaviour/history.gd")
const Map=preload("res://world/atlas.gd")

static func atlas(ui: Canvas,game: Story) -> void:
	var origin:=Front.panel(ui,"山海舆图",1392,840)
	var state:=game.logbook
	preload("res://interface/chart.gd").draw(ui,game,origin)
	var side:=origin+Vector2(989,186)
	ui.label_at(side,"第 %d 周目"%state.cycle,24,Canvas.GREY)
	ui.label_at(side+Vector2(-4,64),Book.CHAPTER[state.stage],44,Canvas.GOLD,0,true)
	ui.rule(side+Vector2(0,99),306,Canvas.GOLD)
	for j in 3:
		ui.label_at(side+Vector2(0,156+47*j),["落星瀑　·　泉音","赤霄崖　·　烬火","栖鹤岭　·　流风"][j],23)
		ui.label_at(side+Vector2(304,156+47*j),"已得" if state.earned(j+2) else "未得",21,Canvas.TEAL if state.earned(j+2) else Canvas.GREY,2)
	ui.label_at(side+Vector2(0,327),"残篇 %d / 10     到访 %d / 10"%[state.count_bits(state.fragments),state.count_bits(state.visited)],23,Canvas.GOLD)
	if state.stage>=2:
		for id in [8,9]:
			var point:=side+Vector2(0,381+(id-8)*41)
			ui.label_at(point,["寒汀　·　麒麟","旧烽台　·　青鸾"][id-8],22)
			ui.label_at(point+Vector2(304,0),"已结契" if state.bonded(id) else "可挑战",21,Canvas.TEAL if state.bonded(id) else Canvas.GOLD,2)
	else:
		ui.label_at(side+Vector2(0,401),"试剑之后，群岛有灵兽等你。",21,Canvas.GREY)
	ui.label_at(origin+Vector2(52,806),"红箭指示方位　·　青点标记已得残篇　·　点选岛屿后使用引航",21,Canvas.GREY)
	ui.label_at(side+Vector2(0,468),"引航至　"+Map.NAMES[game.route.quest_id],22,Canvas.TEAL)
	ui.button(Rect2(side+Vector2(0,488),Vector2(306,62)),"追踪主线","go_main")

static func book(ui: Canvas,game: Story,selected: int) -> void:
	var p:=Front.panel(ui,"剑谱与残篇",1268,812)
	var b:=game.logbook
	var right:=p+Vector2(668,173)
	ui.label_at(p+Vector2(61,177),"可用修为　%d"%b.points(),30,Canvas.TEAL)
	ui.label_at(p+Vector2(62,219),"破阵、解封、拾取残篇可得修为",21,Canvas.GREY)
	for i in range(3):
		var pos:=p+Vector2(63,309+141*i)
		ui.label_at(pos,["剑　锋","丹　心","回　流"][i],36,Canvas.IVORY,0,true)
		ui.label_at(pos+Vector2(0,39),["提高剑招造成的伤害","提升气血上限","加快剑意积攒与招式冷却"][i],21,Canvas.GREY)
		for k in range(5):
			ui.diamond(pos+Vector2(161+k*31,-12),10.14,Canvas.GOLD,k<b.ranks[i])
		var caption: String="圆满" if b.ranks[i]>=5 else "修习"
		ui.button(Rect2(pos+Vector2(369,-40),Vector2(145,67)),caption,"perk_"+str(i),false,24)
	ui.label_at(p+Vector2(61,732),"气血 %d　 剑伤 %d %%　 回流 %d %%"%[b.max_health(),roundi(b.strength()*100),roundi(b.tempo()*100)],23,Canvas.GOLD)
	ui.label_at(right,"山海遗书　%d / 10"%b.count_bits(b.fragments),28,Canvas.GOLD)
	for i in 10:
		var at:=right+Vector2(107*(i%5),61+88*(i/5))
		ui.button(Rect2(at,Vector2(94,73)),Book.TITLES[i] if b.found(i) else "未得","note_"+str(i),selected==i,22)
	var found:=b.found(selected)
	ui.label_at(right+Vector2(0,312),"第 %d 页　·　%s"%[selected+1,Map.NAMES[selected]],23,Canvas.GREY)
	var verse: String=Book.NOTES[selected] if found else "尚未寻获。在岛上寻找金色的残篇。"
	var n:=ceili(verse.length()/18.)
	for j in n:
		ui.label_at(right+Vector2(0,371+j*42),verse.substr(18*j,18),25,Canvas.IVORY)
	var gifts:=[]
	if b.bonded(8): gifts.append("麒麟随行　弹反回春 · 归宗破势")
	if b.bonded(9): gifts.append("青鸾伴飞　多携一药 · 归宗增伤")
	for i in gifts.size():
		ui.label_at(right+Vector2(0,450+i*35),gifts[i],21,Canvas.GOLD)
	ui.rule(right+Vector2(0,505),506,Color("8e7d58"))
	ui.label_at(right+Vector2(0,559),"无尽试剑  %d 阵　　逐风  %s"%[b.best_wave,"%.1f 秒"%b.record if b.record else "未完成"],22,Canvas.TEAL)
