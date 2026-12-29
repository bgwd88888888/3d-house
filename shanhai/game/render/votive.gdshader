shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
uniform sampler2D damask : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D linen : hint_normal, filter_linear_mipmap, repeat_enable;
void vertex() {
	vec3 p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	float fly=(1.-UV.y);
	float wind=TIME*2.86+p.x+.78*p.z;
	float fold=sin(wind+fly*7.6);
	float twist=sin(fly*4.1+wind*.613);
	VERTEX.x+=fly*fly*(-.317+.207*twist)+.057*fly*fold;
	VERTEX.z+=fly*(.211*fold+.12*twist+.176*(UV.x-.5)*cos(wind));
	VERTEX.y+=fly*fly*(.104+.073*cos(wind+2.3*UV.x));
	NORMAL=normalize(NORMAL+vec3(-.221*cos(wind)*fly,.342*fold*fly,0.));
}
void fragment(){
	vec2 xy=vec2(abs(UV.x-.5),UV.y);
	vec3 fiber=texture(damask,UV*vec2(.74,3.)).rgb;
	float frame=min(.5-xy.x,min(xy.y,1.-xy.y)*3.8);
	float trim=smoothstep(.029,.034,frame)-smoothstep(.049,.057,frame);
	trim+=1.-smoothstep(.004,.013,abs(frame-.074));
	vec2 p=(UV-vec2(.5,.754))*vec2(1.,5.41);
	float r=length(p);
	float a=atan(p.x,p.y);
	float gild=1.-smoothstep(.009,.017,abs(r-.327));
	gild+=1.-smoothstep(.011,.02,abs(r-.178-.055*cos(a*6.+r*10.)));
	gild+=1.-smoothstep(.035,.047,r);
	float thread=clamp(trim+gild,0.,1.);
	vec3 col=COLOR.rgb*(.46+fiber*1.34);
	ALBEDO=mix(col,vec3(.851,.508,.174),thread);
	METALLIC=.338*thread;
	ROUGHNESS=.66-.238*thread;
	SPECULAR=.253;
	RIM=.19;
	BACKLIGHT=col*.568;
	NORMAL_MAP=texture(linen,UV*vec2(.62,2.16)).rgb;
	NORMAL_MAP_DEPTH=.168;
}
