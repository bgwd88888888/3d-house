shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
varying float light;

void vertex(){
	vec3 p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	float breeze=dot(p.xz,vec2(.813,.579))+TIME*1.734;
	float wind=sin(breeze)+.29*sin(breeze*1.85+TIME*1.49);
	float weight=clamp(VERTEX.y,0.,.76);
	VERTEX.xz+=mat2(MODEL_MATRIX[0].xz,MODEL_MATRIX[2].xz)*vec2(.32,.11)*wind*weight*weight;
	NORMAL=normalize(mix(NORMAL,vec3(0.,1.,0.),.58));
	light=(.84+.145*cos(dot(p.xz,vec2(2.37,.96)))+.09*sin(breeze*.85))*(.54+.66*smoothstep(.0,.26,weight));
}
void fragment(){
	ALBEDO=COLOR.rgb*light;
	ROUGHNESS=.843;
	SPECULAR=.179;
	BACKLIGHT=COLOR.rgb*vec3(.39,.348,.265);
}
