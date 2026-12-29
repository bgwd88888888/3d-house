extends SceneTree
## Input-only routes through the tutorial, including players who just hold the mouse.
const Pilot=preload("pilot.gd")
const Intent=preload("res://systems/intent.gd")
const Tutor=preload("res://behaviour/sword_spirit.gd")
var errors:=0

func _initialize() -> void:
	for tier in 3:
		for style in ["advance","stand","counter"]:
			duel(tier,style)
		interrupt_cut(tier)
		first_prompt(tier)
	print("LESSON failures ",errors)
	quit(mini(1,errors))

func duel(tier: int,style: String) -> void:
	var p:=Pilot.new(tier)
	p.press("use")
	if not p.sail(1,false): errors+=1; return
	var spirit:=p.game.duel.focus as Tutor
	var farthest:=0.
	var closest:=INF
	var start:=p.clock
	var saw_red:=false
	var landed:=0
	for i in 5400:
		if p.game.dead or not p.game.duel.active: break
		var gap:=p.a.pos.distance_to(spirit.pos)
		var cmd:=Intent.new()
		if style=="counter": cmd=p.swordplay(true,true)
		else:
			if style=="advance" and gap>2.31: cmd.move.y=1.
			cmd.held["cut"]=true
		var hits:=p.hits
		if spirit.mode=="wind" and spirit.attack==3: saw_red=true
		p.tick(cmd)
		if p.hits>hits and p.a.state=="cut":
			landed+=1
			farthest=maxf(farthest,gap)
			closest=minf(closest,gap)
	print("%d %s %.2fs hit %d cuts %d parry %d wound %d hp %d range %.2f-%.2f red %s stage %d"%[tier,style,(p.clock-start)/60.,p.hits,landed,p.book.deflects,p.damage,p.a.hp,closest,farthest,saw_red,p.book.stage])
	if not (p.book.stage==2 or p.game.dead): errors+=1
	if not saw_red or landed==0 or closest<1.65 or farthest>2.36: errors+=1
	if style=="counter" and (p.book.stage!=2 or p.book.deflects==0): errors+=1
	if style=="advance" and tier<2 and p.book.stage!=2: errors+=1

func interrupt_cut(tier: int) -> void:
	var cases:=0
	var parries:=0
	for offset in range(0,85,4):
		var p:=Pilot.new(tier)
		p.press("use")
		if not p.sail(1,false): errors+=1; return
		var spirit:=p.game.duel.focus as Tutor
		var tap:=false
		for i in 412:
			var cmd:=Intent.new()
			if i>=offset: cmd.held["cut"]=true
			if not tap and spirit.to_contact()<=.254:
				tap=true
				cmd.actions["guard"]=true
				cases+=1
			p.tick(cmd)
			if p.book.deflects>0:
				parries+=1
				break
			if p.damage>0 or spirit.attacks>1: break
	print("interrupt tier ",tier," deflected ",parries,"/",cases)
	if parries!=cases or cases==0: errors+=1

func first_prompt(tier: int) -> void:
	var p:=Pilot.new(tier)
	p.press("use")
	if not p.sail(1,false): errors+=1; return
	var spirit:=p.game.duel.focus as Tutor
	var reacted:=0
	var evaded:=false
	for i in 2800:
		if not p.game.duel.active or p.game.dead: break
		var cmd:=Intent.new()
		cmd.held["cut"]=true
		if spirit.respond_now() and reacted!=spirit.attacks:
			reacted=spirit.attacks
			var key:="guard" if spirit.attack<2 else "dodge"
			cmd.actions[key]=true
			evaded=evaded or key=="dodge"
		p.tick(cmd)
	print("prompt tier ",tier," parry ",p.book.deflects," evaded ",evaded," damage ",p.damage)
	if p.damage>0 or not evaded or p.book.deflects==0 or p.book.stage!=2: errors+=1
