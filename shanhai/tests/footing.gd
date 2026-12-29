extends SceneTree
## Check both fitted meshes against the floor and the authored combat contact frames.
const Hero=preload("res://actors/traveller.gd")
const Pilot=preload("pilot.gd")
const Rider=preload("res://behaviour/pilot.gd")
const Intent=preload("res://systems/intent.gd")
const Tutor=preload("res://behaviour/sword_spirit.gd")
var errors:=0

func expect(flag: bool,msg: String) -> void:
	if flag: return
	print("FAIL ",msg)
	errors+=1

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	for outfit in 2:
		var model:=Hero.new(outfit)
		root.add_child(model)
		for combo in 3:
			for state in ["ready","guard"]:
				cut(model,combo,state)
		chain(model)
		brace(model)
		forward(model)
		support(model)
		model.free()
	for difficulty in 3:
		parry(difficulty)
	print("FOOTING failures ",errors)
	quit(mini(1,errors))

func cut(model: Hero,combo: int,state: String) -> void:
	var dt:=1./60.
	var nearest:=INF
	var contact:=0.
	var height:=INF
	var worst:=0.
	var axis_error:=0.
	for j in 30: model.pose(j*dt,dt,0.,false,0.,0.,state,0.,0,0.)
	var elbow:=model.bone_at("ForeL")
	var steps:=roundi(Rider.CUT_LENGTH[combo]*60.)
	for j in steps:
		var part:=float(j)/steps
		var old:=model.blade_frame
		model.pose(1.+dt*j,dt,0.,false,0.,0.,"cut",part,combo,0.)
		if state=="guard" and part<.21:
			expect(elbow.distance_to(model.bone_at("ForeL"))<.14,"elbow snaps on counterattack")
			elbow=model.bone_at("ForeL")
		var glove:=model.skeleton.get_bone_global_pose(model.ids["HandR"])
		var shaft:=glove.affine_inverse()*model.sword.transform
		axis_error=maxf(axis_error,shaft.basis.z.angle_to(Vector3.BACK))
		expect(shaft.origin.distance_to(model.grasp.CENTRE)<.001,"hilt inside the closed glove")
		var edge:=model.pivot.transform*model.sword.transform*(Vector3.FORWARD*model.blade_length)
		height=minf(height,edge.y)
		var distance:=edge.distance_to(Vector3(.0,1.23,-1.78))
		if distance<nearest:
			nearest=distance
			contact=part
		worst=maxf(worst,model.blade_frame.angle_to(old))
	print(state," cut ",model.costume,"/",combo," height %.3f contact %.3f turn %.3f"%[height,contact,worst])
	expect(height>=.036,"blade floor")
	expect(axis_error<.001,"grip follows the blade")
	expect(worst<.641,"wrist discontinuity")
	expect(nearest<.612 and absf(contact-Rider.CONTACT[combo])<.045,"sweep at contact")

func chain(model: Hero) -> void:
	var dt:=1./60.
	var worst:=.0
	var wrist:=.0
	var previous:=Vector3.INF
	var head:=Vector3.INF
	for j in 30: model.pose(j*dt,dt,0.,false,0.,0.,"ready",0.,0,0.)
	for i in 6:
		var combo:=i%3
		var duration: float=Rider.CUT_LENGTH[combo]
		for j in ceili(duration*.775/dt):
			var part:=dt*j/duration
			model.pose(1.+i*.5+dt*j,dt,0.,false,0.,0.,"cut",part,combo,0.)
			var hand:=model.bone_at("HandR")
			var crown:=model.bone_at("Head")
			if j==0 and i>0:
				worst=maxf(worst,previous.distance_to(hand))
				expect(head.distance_to(crown)<.026,"head discontinuity")
			if previous.is_finite(): wrist=maxf(wrist,previous.distance_to(hand))
			head=crown
			previous=hand
	expect(worst<.081 and wrist<.35,"follow-through across cuts")
	print("chain ",model.costume," transition %.3f wrist %.3f"%[worst,wrist])

func brace(model: Hero) -> void:
	var dt:=1./60.
	var error:=0.
	var step:=0.
	var previous:=Vector3.INF
	for i in 222:
		var guarded:=i>=30 and i<192
		var v:=Vector3.ZERO
		if i>=64 and guarded:
			v=Vector3.FORWARD.rotated(Vector3.UP,TAU*(i-64)/128.)*2.41
		model.position+=v*dt
		model.pose(i*dt,dt,v.length(),false,.0,.0,"guard" if guarded else "ready",.0,0,.0,v)
		var palm:=model.skeleton.get_bone_global_pose(model.ids.HandL)
		if i>=30: step=maxf(step,palm.origin.distance_to(previous))
		previous=palm.origin
		if not guarded or i<46: continue
		var hilt:=model.sword.transform*(Vector3.BACK*model.grasp.OFFSET)
		error=maxf(error,hilt.distance_to(palm*model.grasp.SUPPORT))
	print("brace ",model.costume," hand ",step," grip ",error)
	expect(step<.146,"off hand snaps during guard transition")
	expect(error<.001,"off hand leaves the grip while moving")

func forward(model: Hero) -> void:
	var feet:=[INF,INF]
	var dt:=1./60.
	var last:=Vector3.INF
	var stride:=0.
	for j in 240:
		var air:=j>=96 and j<180
		var speed:=5.71 if not air else 12.7
		model.pose(j*dt,dt,speed,air,.0,.0,"",0.,0,0.)
		var blade:=model.pivot.transform*model.sword.transform
		var tip:=blade*(Vector3.FORWARD*model.blade_length)
		expect(tip.y>.034,"blade through ground when mounting or dismounting")
		expect(absf(blade.basis.x.normalized().dot(blade.basis.z.normalized()))<.001,"skewed blade")
		for side in 2:
			var p:=model.pivot.transform*model.bone_at("Foot"+["L","R"][side])
			if j>21 and j<95: feet[side]=minf(feet[side],p.y)
			expect(p.is_finite(),"finite IK position")
		if last.is_finite() and j in range(96,203):
			stride=maxf(stride,last.distance_to(model.sword.position))
		last=model.sword.position
	var base:=.122 if model.costume==1 else .091
	for y: float in feet: expect(absf(y-base)<.019,"stance height")
	expect(stride<.387,"sword release")
	print("run ",model.costume," feet ",feet," transfer ",stride)

func support(model: Hero) -> void:
	var pilot:=Pilot.new()
	pilot.press("use")
	if not pilot.sail(1,false):
		errors+=1
		return
	var a:=pilot.a
	var previous: Array[Vector3]=[Vector3.INF,Vector3.INF]
	var floor_y:=.122 if model.costume==1 else .091
	var drift:=.0
	var contacts:=0
	var cuts:=0
	for i in 1500:
		if not pilot.game.duel.active or pilot.game.dead: break
		pilot.tick(pilot.swordplay(true,true))
		model.position=a.pos
		model.rotation.y=a.facing
		var state:="ready" if a.state=="" else a.state
		model.pose(i/60.,1./60.,a.velocity.length(),false,.0,.0,state,a.fraction(),a.combo,.0,model.basis.inverse()*a.velocity)
		if state=="cut": cuts+=1
		for k in 2:
			var ankle:=model.pivot.to_global(model.bone_at("Foot"+["R","L"][k]))
			var last:=previous[k]
			previous[k]=ankle
			if state!="cut" or maxf(ankle.y,last.y)-a.pos.y>floor_y+.014: continue
			contacts+=1
			drift=maxf(drift,Vector2(ankle.x-last.x,ankle.z-last.z).length())
	print("support ",model.costume," contacts ",contacts," cuts ",cuts," slip ",drift)
	expect(cuts>0 and contacts>cuts*.62,"ground contact during cuts")
	expect(drift<.02,"planted foot slides in a lunge")

func parry(tier: int) -> void:
	var pilot:=Pilot.new(tier)
	pilot.press("use")
	pilot.press("use")
	var first:=false
	var second:=false
	var tap:=false
	var previous:=pilot.a.pos.y
	var step:=.0
	for i in 1450:
		var p:=pilot.a.pos
		step=maxf(step,absf(p.y-previous))
		previous=p.y
		if absf(p.z+15.)<.43: first=p.y<2.79 and p.y>.5
		if absf(p.z+66.)<.43: second=p.y<11.62 and p.y>8.6
		var foe:=pilot.game.duel.focus as Tutor
		var cmd:=Intent.new()
		if foe and not tap and foe.to_contact()<=.328:
			tap=true
			cmd.actions["guard"]=true
		pilot.tick(cmd)
		if pilot.book.deflects>0 or pilot.damage>0: break
	expect(first and second and pilot.route.current==1,"gate clearance")
	expect(step<.29,"flight height continuity")
	expect(tap and pilot.book.deflects==1 and not pilot.damage,"one-frame deflection")
	print("tier ",tier," parry ",pilot.book.deflects," wounds ",pilot.damage," flight step ",step)
