shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
uniform sampler2D seal: source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D base_nm: hint_normal,filter_linear_mipmap_anisotropic,repeat_enable;
uniform sampler2D noise_map:filter_linear_mipmap,repeat_enable;
uniform float wet = .12;
uniform int island;
uniform sampler2D grain: source_color, filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 world;
varying vec2 local;
void vertex(){
	world = (MODEL_MATRIX * vec4(VERTEX,1.)).xyz;
	local = VERTEX.xz;
}

float cracks(vec2 p){
	vec2 distances=vec2(8.);
	for (int y=-1; y<=1; y++) {
		for (int x=-1; x<=1; x++) {
			vec2 cell=vec2(float(x),float(y));
			vec2 id=floor(p)+cell;
			vec3 hash=fract(vec3(id.xyx)*vec3(.1543,.1721,.1357));
			hash+=dot(hash,hash.yzx+33.33);
			vec2 center=cell+.09+.82*fract((hash.xx+hash.yz)*hash.zy);
			vec2 point=fract(p)-center;
			float d=dot(point,point);
			distances=vec2(min(distances.x,d),max(distances.x,min(distances.y,d)));
		}
	}
	float border=distances.y-distances.x;
	return 1.-smoothstep(.001,.006+fwidth(border)*.8,border);
}
void fragment() {
	vec2 p = world.xz * .19;
	vec3 pigment = texture(seal, UV).rgb;
	float metal = smoothstep(.036,.35,pigment.r-pigment.b);
	float silt = texture(noise_map, p*.219).r * .73 + texture(noise_map,p*.57).g*.27;
	float pool = smoothstep(.28,.58,silt*wet);
	float edge = smoothstep(.22,.74,texture(noise_map,p*2.754).r);
	vec3 mineral = mix(vec3(.94,1.,1.12),vec3(1.29,1.16,.98),edge);
	vec3 dry = pigment * mineral * mix(1.01,1.61,silt);
	ALBEDO = mix(dry, dry*vec3(.39,.49,.55),pool*.66);
	METALLIC = .054+metal*.793;
	ROUGHNESS = mix(mix(.82,.34,metal),.143+edge*.073,pool);
	SPECULAR = .26+pool*.25;
	NORMAL_MAP = texture(base_nm,p).rgb;
	NORMAL_MAP_DEPTH = mix(.277,.046,pool);
	EMISSION = pigment*metal*vec3(.37,.21,.12)*wet;
	if (island==8 || island==18){
		vec3 rock=texture(grain,p*1.76).rgb;
		vec2 drift=texture(noise_map,p*.489).rg;
		vec2 warp=drift*.034+rock.xy*.007;
		float line=cracks(p*1.615+warp);
		float vein=cracks(p*4.157+warp*1.96);
		float snow=smoothstep(.36,.69,.52*silt+.4*drift.x+.22*edge+.32*rock.r-.15);
		if (island==18){
			snow=.73+.27*snow;
			metal=0.;
		} else {
			snow=clamp(snow*.72+smoothstep(9.21,12.17,length(local)+drift.y)*.53-metal*.48,0.,1.);
		}
		float fracture=clamp(line*.769+vein*.335,0.,1.)*(1.-snow);
		vec3 depths=mix(vec3(.029,.119,.195),vec3(.161,.404,.481),.82*drift.y+.22*edge);
		vec3 opaque=mix(depths,vec3(.526,.73,.79),metal*.87+fracture*.59);
		vec3 powder=vec3(.577,.703,.812)*(.71+.789*rock);
		ALBEDO=mix(opaque,powder,snow);
		EMISSION=vec3(.147,.453,.506)*(.06+fracture*.52+metal*.115);
		METALLIC=.36*(1.-snow);
		ROUGHNESS=mix(.223+.14*edge,.83,snow);
		NORMAL_MAP_DEPTH=.129+snow*.242;
		SPECULAR=.54;
	} else if(island==3){
		vec3 basalt=texture(grain,p*.932).rgb;
		float vein=abs(texture(noise_map,p*.422+basalt.rg*.093).g-.55);
		float ember=1.-smoothstep(.002,.017,vein);
		float heat=(.64+.18*sin(TIME*1.43+5.*silt)+.29*edge)*smoothstep(6.,12.,length(local)+silt);
		ALBEDO=mix(basalt*vec3(.229,.154,.141),dry*vec3(.88,.43,.215),metal);
		EMISSION=vec3(1.,.187,.037)*(.135*metal+heat*(1.243*ember+.16*(1.-smoothstep(.0,.113,vein))));
		ROUGHNESS=.65-.37*metal;
	} else if(island==9 || island==5){
		float verdigris=smoothstep(.18,.69,silt*.74+.41*edge);
		vec3 patina=island==9 ? vec3(.048,.247,.223) : vec3(.102,.168,.321);
		vec3 alloy=mix(vec3(.528,.296,.138),patina,verdigris*.77);
		ALBEDO=mix(mix(dry*.58,patina,.48*verdigris),alloy,metal);
		EMISSION=patina*metal*(.159+.47*verdigris);
		METALLIC=.21+metal*.53;
		ROUGHNESS=.447+.191*edge-.156*metal;
	}
}
