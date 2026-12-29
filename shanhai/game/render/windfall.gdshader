shader_type spatial;
render_mode cull_disabled,diffuse_burley,shadows_disabled;
uniform float frost;
uniform float ember;
varying vec4 variation;

void vertex(){
	variation=INSTANCE_CUSTOM;
	float a=variation.x*TAU;
	float cyc=fract(variation.y+TIME*(.089+.116*variation.x));
	float travel=mix(1.-cyc,cyc,ember);
	float flying=step(.499,variation.z);
	float spin=a+TIME*(.79+2.39*variation.y);
	float twist=flying*sin(spin*.667)*1.4;
	float scale=smoothstep(0.,.077,cyc)*(1.-smoothstep(.87,1.,cyc));
	vec3 v=VERTEX * mix(1.,scale,flying);
	v.y+=abs(v.x)*.195;
	v.yz=mat2(vec2(cos(twist),sin(twist)),vec2(-sin(twist),cos(twist)))*v.yz;
	VERTEX=v;
	vec3 pos=MODEL_MATRIX[3].xyz;
	vec3 offset=vec3(sin(spin)*.65+sin(a+cyc*3.2)*2.3,travel*7.25,sin(spin*.71)*1.25);
	offset.y+=.23*(1.-cos(spin+pos.y));
	MODELVIEW_MATRIX[3]+=VIEW_MATRIX*vec4(offset*flying,0.);
}

void fragment(){
	vec2 v=UV*2.-1.;
	float size=1.-abs(v.y);
	float width=(.59+.312*variation.w)*pow(max(0.,size),.681);
	if(abs(v.x)>width) discard;
	float vein=1.-smoothstep(.023,.072,abs(v.x));
	float calyx=.85+vein*.27+.195*UV.y;
	ALBEDO=COLOR.rgb*calyx;
	ROUGHNESS=.79;
	SPECULAR=.21;
	BACKLIGHT=COLOR.rgb*.38;
	EMISSION=COLOR.rgb*(ember*3.95*step(.499,variation.z)+.226*frost+.053);
}
