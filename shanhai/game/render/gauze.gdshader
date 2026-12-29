shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_never, diffuse_burley, specular_schlick_ggx;
uniform sampler2D silk : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D filigree : filter_linear_mipmap_anisotropic, repeat_disable;
uniform float density;
uniform float length_ratio;
instance uniform float spirit : instance_index(2) = 0.;

void fragment() {
	vec3 thread=texture(silk,UV*vec2(.683,length_ratio)).rgb;
	float cloud=1.-smoothstep(.212,.571,thread.g);
	float border=min(UV.x,1.-UV.x);
	float binding=1.-smoothstep(.014,.032,border);
	float stripe=1.-smoothstep(.006,.016,abs(border-.058));
	float leaf=smoothstep(.5,1.,UV.y);
	float stitch=texture(filigree,UV).r;
	float weave=mix(.147,.431,leaf)*cloud;
	float cold=smoothstep(-.054,.074,COLOR.b-COLOR.r);
	vec3 trim=mix(vec3(1.,.682,.296),vec3(.737,.894,1.),cold);
	vec3 hue=mix(COLOR.rgb,trim,clamp(.16*weave+.207*binding+stitch*.86,0.,1.));
	hue*=mix(.724,1.09,leaf);
	float rim=pow(1.-clamp(abs(dot(VIEW,NORMAL)),0.,1.),2.);
	float glint=binding*.47+stripe*.31+weave*.264+stitch*.994;
	ALBEDO=hue*(1.+.076*thread.g);
	ROUGHNESS=.496-.17*glint;
	SPECULAR=.229;
	METALLIC=.03+.259*glint;
	RIM=.283;
	RIM_TINT=.41;
	BACKLIGHT=hue*.29;
	EMISSION=hue*(.041+.081*rim+.071*glint)+trim*(.169*spirit+.164*stitch);
	float end_fade=1.-.563*smoothstep(.72,1.,UV.y);
	ALPHA=clamp((density+.111*rim+.375*glint)*end_fade+.309*stitch,.022,.859);
}
