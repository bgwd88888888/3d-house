shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, fog_disabled, shadows_disabled;

void vertex(){
	vec3 pos=MODELVIEW_MATRIX[3].xyz;
	vec2 axis=MODELVIEW_MATRIX[2].xy;
	float w=length(MODEL_MATRIX[0].xyz);
	float l=length(axis);
	vec2 aim=(l>.00001)?axis/l:vec2(0.,1.);
	float fade=smoothstep(.68,2.47,-pos.z);
	vec2 uv=VERTEX.xy;
	vec2 offset=aim*(max(l,1.13*w)*2.+w*1.5)*uv.y+vec2(aim.y,-aim.x)*w*3.3*uv.x;
	POSITION=PROJECTION_MATRIX*vec4(pos.xy+offset*fade,pos.z,1.);
	COLOR.a*=fade;
}

void fragment(){
	vec2 p=UV*2.-1.;
	float r=dot(p,p);
	float core=exp(-r*14.);
	float streak=exp(-r*4.2)*.24;
	ALBEDO=mix(COLOR.rgb,vec3(1.),core*.45)*(1.6+core*.811);
	ALPHA=COLOR.a*(core+streak)*(1.-smoothstep(.68,1.,r));
}
