shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform sampler2D cloth : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D linen : hint_normal, filter_linear_mipmap_anisotropic;
uniform bool winter;
instance uniform float spirit : instance_index(2) = 0.;
void fragment() {
	vec3 thread=texture(cloth,UV).rgb;
	vec3 n=texture(linen,UV*vec2(.97,1.73)).xyz;
	float shine=winter ? smoothstep(.29,.85,thread.g) :
		smoothstep(.08,.25,thread.r-thread.b)*smoothstep(.13,.38,thread.g);
	ALBEDO=thread*(winter ? vec3(.82,.93,1.11) : vec3(1.04,1.115,1.236));
	ROUGHNESS=.648-shine*.276;
	METALLIC=.04+.38*shine;
	SPECULAR=.271;
	NORMAL_MAP=n;
	NORMAL_MAP_DEPTH=.101+shine*.08;
	ANISOTROPY=.48;
	ANISOTROPY_FLOW=vec2(0.,1.);
	RIM=.294;
	RIM_TINT=.594;
	BACKLIGHT=thread*.146;
	EMISSION=thread*vec3(.028,.061,.134)*spirit;
}
