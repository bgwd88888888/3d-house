extends RefCounted
## Cut numbers 4–6 are reserved for the later pursuit and finale.
const ARRIVAL=0
const DUEL=1
const ECHO=2
const REPLY=3
const RING=1.14
const VISION=4.36
const LENGTHS:=[11.9,6.84,4.42,6.6]
const PLACES:=["负山城","照影院","听风台","照影院"]
const CAPTIONS:=[
	[[.71,4.23,"三年前，鲲背上的城，一夜之间消失了。"],[4.55,6.24,"师父没能回来。"],[6.63,10.93,"他嘱咐过，剑一响，就来这里敲钟。"]],
	[[.37,3.02,"师父的剑……怎么在你手里？"],[3.44,6.47,"想见他？先接住这一剑。"]],
	[[1.72,4.16,"是照影院。有人在那头应我。"]],
	[[.31,2.96,"这道剑意……师父还活着！"],[3.32,6.32,"等我打开天门，接你们回家。"]]
]
const SOUNDS:=[[[6.18,"resonance"]],[[.48,"courtesy"],[3.42,"courtesy"]],[],[[.19,"resonance"]]]

static func passage(t: float) -> Transform3D:
	var angle:=t*.044
	var p:=Vector3(221.*cos(angle),117.+16.*sin(t*.174),-249.+177.*sin(angle))
	return Transform3D(Basis.from_euler(Vector3(.047*sin(t*.17),PI-angle,.079*cos(t*.18))),p)
