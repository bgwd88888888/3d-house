extends Node3D
## The same ridge is seen from the sky and underfoot in the duel.
const Scenery = preload("res://world/props.gd")
const Whale = preload("res://actors/kun.gd")
const Atmosphere = preload("res://render/weather.gd")
const Light = preload("res://render/radiance.gd")
var beast := Whale.new()
var ridge := Node3D.new()
var altar := Node3D.new()
var deck := Node3D.new()
var aura: Node3D
var lanterns: Array[Node3D]=[]
var storm := false

func build(props: Scenery,weather: Atmosphere) -> void:
	add_child(beast)
	beast.position=Vector3(0,-18.35,12)
	add_child(ridge)
	add_child(deck)
	props.court(deck,-1)
	props.disk(deck,Vector3(0,-.022,0),14.293,"slab",1.66)
	for j in 5:
		var r := 12.+3*sin(float(j))
		var outcrop := props.place(ridge,"island"+str(j%2),Vector3(0,-1.21,-55+j*27),j*1.143)
		outcrop.scale=Vector3(r,6.6,r*1.45)
	for i in range(-3,5):
		if abs(i)<=1:
			continue
		var signum := 1.0 if (i%2==0) else -1.
		var p := Vector3(2.4*signum, -1.66, i*16.-1)
		var high := i in [-3,3]
		var rock := props.place(ridge,"peak0",p-Vector3.UP*5.66,i*2.25)
		rock.scale=Vector3(14,14.2 if high else 5.1,12.11)
		props.place(ridge,"tower" if high else "hall",p+Vector3.UP*(7.7 if high else .01),-.28*signum,1.19 if high else 1.21)
		for j in 5:
			var item := Vector3(signum*(7+j*.79),-.98,i*14.+3.22*j)
			props.scatter("pine"+str(j%2),item,float(i+j),Vector3.ONE*(.66+.21*j))
		weather.waterfall(ridge,p+Vector3(-13.6,.23,0),-PI/2,5,94)
		weather.waterfall(ridge,p+Vector3(12.6,-2.7,0),PI/2,4,81)
	props.flush(ridge)
	for i in range(12):
		var u:=i*PI/6
		var pos:=Vector3(sin(u)*13.32,0,cos(u)*13.32)
		if i in [0,6,11]:
			continue
		var pillar := CylinderMesh.new()
		pillar.height = 2.01+absf(cos(u*5.43))*1.73
		pillar.top_radius=.275
		pillar.bottom_radius=.361
		pillar.radial_segments=12
		var finish := StandardMaterial3D.new()
		preload("res://render/terrain.gd").material(finish,"lacquer")
		finish.albedo_color=Color("ae331d")
		var post:=Node3D.new()
		deck.add_child(post)
		post.position=pos
		lanterns.append(post)
		Light.item(post,pillar,Vector3.UP*pillar.height*.5,finish)
		var lantern := Light.gem(post,Vector3.UP*(pillar.height+.28),Vector3(.441,.833,.441),Light.AMBER)
		lantern.rotation.y=u
		Light.orbit(post,Vector3.UP*(pillar.height-.15),.329,Light.GOLD,.024)
	props.inscribe(props.place(deck,"gate",Vector3(0,-.056,-13.82),-.035,1.34),"负山殿")
	deck.add_child(altar)
	altar.position=Vector3(0,.02,-1)
	aura=Light.sigil(altar,Vector3.ZERO,3.6,Light.JADE)
	var halo := Light.orbit(altar,Vector3.UP*1.68,1.5,Light.GOLD,.031)
	halo.rotation.x=PI*.5
	Light.gem(altar,Vector3.UP*1.68,Vector3(.43,1.1,.43),Light.JADE)

func clear_view(eye: Vector3,focus: Vector3) -> void:
	for lamp in lanterns:
		var closest:=Geometry2D.get_closest_point_to_segment(Vector2(lamp.position.x,lamp.position.z),Vector2(eye.x,eye.z),Vector2(focus.x,focus.z))
		lamp.visible=closest.distance_squared_to(Vector2(lamp.position.x,lamp.position.z))>3.92

func animate(t: float,intensity: float,release := false) -> void:
	if position!=Vector3.ZERO:
		for lamp in lanterns: lamp.visible=true
	beast.pose(t,intensity)
	altar.visible=release
	altar.rotation.y=t*.4
	altar.get_child(2).position.y=1.55+sin(t*2)*.17
