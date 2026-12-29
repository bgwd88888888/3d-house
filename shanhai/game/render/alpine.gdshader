shader_type spatial;
render_mode cull_disabled,diffuse_burley;
uniform sampler2D granite: source_color, filter_linear_mipmap_anisotropic,repeat_enable;
uniform sampler2D layers: source_color, filter_linear_mipmap_anisotropic,repeat_enable;
uniform sampler2D breaks: filter_linear_mipmap,repeat_enable;
varying vec3 world;
varying vec3 axis;
void vertex(){
	world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	axis=normalize(transpose(inverse(mat3(MODEL_MATRIX)))*NORMAL);
}
void fragment(){
	vec2 p=vec2(world.x+world.z*.711,world.y);
	vec3 projection=pow(abs(axis),vec3(3.3));
	projection/=max(dot(projection,vec3(1.)),.0001);
	vec3 base=projection.x*texture(layers,world.zy*vec2(.091,.063)).rgb+
		projection.y*texture(granite,world.xz*.097).rgb+
		projection.z*texture(layers,world.xy*vec2(.091,.063)).rgb;
	vec2 crest=texture(breaks,p*vec2(.018,.012)).rg;
	float erosion=.32*texture(breaks,p*vec2(.083,.018)).g+.74*crest.r;
	float moss=smoothstep(.508,.96,erosion+.45*max(axis.y,0.));
	float rain=smoothstep(.31,.81,crest.g+projection.y*.19);
	vec3 rock=mix(vec3(.413,.501,.59),vec3(.953,.814,.663),rain);
	ALBEDO=mix(base*rock,base*vec3(.269,.388,.231),moss)*COLOR.rgb*1.41;
	NORMAL=normalize(mat3(VIEW_MATRIX)*axis)*(FRONT_FACING ? 1. : -1.);
	ROUGHNESS=.77;
	SPECULAR=.19;
}
