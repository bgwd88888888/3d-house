extends RefCounted

const CHAPTER := ["风起听风台","照影初试","三境寻音","天门重开","逐鲲断锁","风雷镇海","归去来兮","山海云游"]
const TITLES := ["旧梦","渡云","鸣玉","熔金","逐风","望乡","归帆","相思","来信","故人"]
const NOTES := [
	"师父把剑递给我那年，山还连着地，云还在头顶。",
	"钟声一响，石桥就会生长。桥尽头，有人等了一千年。",
	"水里三座亭，倒影却有四座。少的那座，叫归乡亭。",
	"炉灰里埋着一截铁索，刻的是我们照影院的印。",
	"仙鹤把云衔走一角。我看见一条游动的山脊。",
	"天门的背面写着一句小字，莫使人间再悬空。",
	"渡口的船缆还湿着。原来这里昨夜才离开海面。",
	"松针下藏着一封信，字迹和我的一模一样。",
	"你若听见天穹悲鸣，别拔剑。那是它在喊疼。",
	"我们把守护者唤作妖兽。可这些年，是谁驮着家园？"
]
var stage := 0
var checkpoint := 0
var seals := 0
var fragments := 0
var visited := 1
var victories := 0
var falls := 0
var deflects := 0
var time := 0.0
var record := 0.0
var best_wave := 0
var ranks := [0,0,0]
var ending := 0
var cycle := 1
var bonds := 0

func earned(id: int) -> bool:
	return bool(seals & (1<<id))

func found(id: int) -> bool:
	return bool(fragments & (1<<id))

func bonded(id: int) -> bool:
	return id in [8,9] and bool(bonds & (1<<(id-8)))

func medicine() -> int:
	return 4 if bonded(9) else 3

func count_bits(mask: int) -> int:
	var n := 0
	while mask>0:
		mask &= mask-1
		n += 1
	return n

func points() -> int:
	return count_bits(fragments)+count_bits(seals)*2+int(stage>=2)*2-ranks[0]-ranks[1]-ranks[2]

func improve(index: int) -> bool:
	if index<0 or index>2 or ranks[index]>=5 or points()<1:
		return false
	ranks[index] += 1
	return true

func max_health() -> float:
	return 132.0+ranks[1]*24

func strength() -> float:
	return 1.0+ranks[0]*.119

func tempo() -> float:
	return 1.0+ranks[2]*.156

func clock() -> String:
	var sec := int(time)
	return "%02d:%02d:%02d"%[sec/3600,sec/60%60,sec%60]

func data() -> Dictionary:
	return {"stage":stage,"checkpoint":checkpoint,"seals":seals,"fragments":fragments,
		"visited":visited,"victories":victories,"falls":falls,"deflects":deflects,"time":time,
		"record":record,"best_wave":best_wave,"ranks":ranks.duplicate(),"ending":ending,"cycle":cycle,"bonds":bonds}

func restore(info: Dictionary) -> void:
	for key in data():
		if key=="ranks":
			for i in 3:
				ranks[i] = int(info[key][i])
		else:
			set(key,info.get(key,0))

func next_cycle() -> void:
	cycle += 1
	stage = 0
	visited = 1
	checkpoint = 0
	seals = 0
	fragments = 0
	bonds = 0
	time = 0
	ranks = [0,0,0]
	ending = 0
