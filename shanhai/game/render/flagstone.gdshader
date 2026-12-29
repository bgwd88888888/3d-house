shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
uniform sampler2D slate : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D detail : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D weather : filter_linear_mipmap, repeat_enable;
varying vec3 place;
void vertex(){
	place=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
void fragment(){
	vec2 p=place.xz;
	vec2 uv=p*.19;
	vec3 wear=texture(weather,p*.084).rgb;
	vec3 erosion=texture(weather,p*.278).rgb;
	vec3 stone=texture(slate,uv).rgb;
	float grain=texture(weather,p*.618).r;
	float water=smoothstep(.46,.61,wear.r*.71+erosion.b*.22+grain*.07);
	float crack=1.-smoothstep(.056,.177,stone.g);
	float moss=crack*smoothstep(.34,.7,wear.g*.69+erosion.r*.31);
	vec3 color=stone*vec3(.717,.827,.931)*(.829+.389*wear.b);
	color=mix(color,vec3(.076,.103,.026),moss*.82);
	color*=1.-water*.28;
	// Narrow bronze strips in the damp stone lead through both gate openings.
	float axis=abs(p.x);
	float band=max(.0,1.-smoothstep(.009,.019,abs(axis-2.178)));
	band+=.81*(1.-smoothstep(.003,.011,abs(axis-2.137)));
	band*=1.-smoothstep(-4.,6.,p.y);
	band*=smoothstep(1.4,1.58,-p.y);
	band*=clamp(1.-crack,0.,1.);
	ALBEDO=mix(color,vec3(.264,.137,.046),band);
	ROUGHNESS=mix(.72,.209,water)+.067*grain;
	METALLIC=.57*band;
	SPECULAR=.29+.21*water;
	NORMAL_MAP=texture(detail,uv*.92).rgb;
	NORMAL_MAP_DEPTH=(.469-.357*water);
	AO=1.-.212*crack;
}
