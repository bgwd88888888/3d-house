shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform sampler2D silk : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D filigree : filter_linear_mipmap_anisotropic, repeat_disable;
instance uniform float spirit : instance_index(2) = 0.;

void fragment() {
	float grain=texture(silk,UV*1.263).g;
	float cloud=1.-smoothstep(.21,.65,grain);
	vec2 pattern=vec2(fract(UV.x),1.-UV.y);
	float stitch=smoothstep(.048,.592,texture(filigree,pattern).r);
	float icy=smoothstep(-.031,.091,COLOR.b-COLOR.r);
	vec3 thread=mix(vec3(.742,.431,.118),vec3(.413,.719,.895),icy);
	vec3 base=COLOR.rgb*mix(.563,.793,grain);
	ALBEDO=mix(base,thread,.17*cloud+.731*stitch);
	ROUGHNESS=.605-.281*stitch;
	METALLIC=.018+.48*stitch;
	SPECULAR=.273;
	ANISOTROPY=.57;
	ANISOTROPY_FLOW=vec2(0.,1.);
	RIM=.238;
	RIM_TINT=.692;
	BACKLIGHT=base*.123;
	EMISSION=thread*.039*stitch+base*vec3(.052,.093,.163)*spirit;
}
