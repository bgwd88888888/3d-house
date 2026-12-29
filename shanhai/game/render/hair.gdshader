shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform bool silver;

float streaks(float pos, float freq) {
	float phase=pos*freq;
	float fade=1.-smoothstep(1.0,3.14,fwidth(phase));
	return sin(phase)*fade;
}
void fragment() {
	float u=UV.x + .004*sin(7.*UV.y) + .0021*sin(UV.y*17.+UV.x*8.);
	float variation=streaks(u,245.)*.18+streaks(u,379.)*.15+streaks(u,119.)*.13;
	float gloss=streaks(u,84.)*.076+variation*.07;
	vec3 tint=silver ? vec3(.93,.997,1.128) : vec3(.68,.82,.92);
	ALBEDO=COLOR.rgb*tint*(.95+variation*(silver ? .433 : 1.));
	if(silver) EMISSION=COLOR.rgb*vec3(.062,.084,.127);
	ROUGHNESS=.514+gloss;
	SPECULAR=.218+variation*.12;
	ANISOTROPY=.69;
	ANISOTROPY_FLOW=vec2(0.,1.);
	RIM=.16;
	RIM_TINT=.58;
}
