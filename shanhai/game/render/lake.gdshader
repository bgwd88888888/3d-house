shader_type spatial;
render_mode depth_draw_always,cull_disabled,diffuse_burley,specular_schlick_ggx;
uniform sampler2D noise: filter_linear_mipmap,repeat_enable;
uniform vec3 depths : source_color=vec3(.037,.258,.289);
uniform vec3 foam : source_color=vec3(.525,.852,.772);
uniform float lava;
uniform sampler2D basalt : source_color,filter_linear_mipmap_anisotropic,repeat_enable;
uniform sampler2D rough_rock : hint_normal,filter_linear_mipmap_anisotropic,repeat_enable;
varying vec3 world;
void vertex(){
	world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
void fragment(){
	vec2 p=world.xz;
	vec2 u=p*.069;
	vec2 speed=vec2(.051,-.019)*TIME;
	vec2 n=texture(noise,u+speed*.51).rg;
	float f=texture(noise,u*2.17+n*.43-speed*.5).r;
	float s=texture(noise,u*3.8-n*.66+speed*1.16).g;
	float t=texture(noise,p*.29+n*.17-speed).r;
	vec3 contour=normalize(vec3(.25*(n.x-f),.31*(s-t),1.));
	float rim=pow(1.-max(dot(VIEW,NORMAL),0.),3.);
	float peak=pow(abs(sin((f+n.x)*14.)*cos((s-t)*6.)),9.);
	float caustic=smoothstep(.76,.93,f*.71+.41*s)+peak*.41;
	vec3 base=mix(depths,foam,clamp(.12*n.y+.39*f+.16*s+.38*rim,0.,1.));
	ALBEDO=base+foam*caustic*.51;
	NORMAL_MAP=contour*.5+.5;
	METALLIC=.27;
	ROUGHNESS=.128+lava*.37;
	SPECULAR=.71;
	EMISSION=base*.071+foam*caustic*.071;
	if(lava>.5){
		vec2 uv=p*.115;
		vec3 stone=texture(basalt,uv).rgb;
		vec3 relief=texture(rough_rock,uv).rgb;
		float fissure=abs(texture(noise,uv*.91+relief.xy*.085).r-.517);
		float fault=1.-smoothstep(.001,.022+.012*sin(p.x*1.2+TIME*.67),fissure);
		float vein=1.-smoothstep(.0,.025,abs(texture(noise,uv*2.139).g-.584));
		float molten=clamp(fault+vein*.38+.08*peak,.0,1.);
		float glow=pow(1.-smoothstep(.0,.114,fissure),2.);
		vec3 fire=mix(vec3(.89,.039,.006),vec3(1.,.47,.028),molten*molten);
		ALBEDO=mix(stone*vec3(.59,.45,.37),fire,molten*.52);
		NORMAL_MAP=relief;
		ROUGHNESS=.72-molten*.39;
		EMISSION=fire*(molten*molten*2.79+.16*glow)*(f+.42);
	}
}
