shader_type spatial;
render_mode cull_disabled;
uniform sampler2D paper : filter_linear_mipmap,repeat_enable;
uniform bool lantern;
varying vec3 p;

void vertex(){
	p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
float bars(float u,float thickness){
	float d=abs(fract(u+.5)-.5);
	float aa=max(.01,fwidth(u)*.72);
	return 1.-smoothstep(thickness-aa,thickness+aa,d);
}
void fragment(){
	float thread=texture(paper,p.xy*1.4+p.zy*1.3).r;
	float flicker=.977+sin(TIME*2.31+dot(p.xz,vec2(.87,1.58)))*.022;
	float height=1.-abs(UV.y*2.-1.);
	float fill=(.66+.52*height)*(.86+.25*thread);
	if(lantern){
		float rib=bars(UV.y*17.,.081);
		float seam=bars(UV.x*12.,.033);
		float shade=1.-max(.386*rib,seam*.625);
		vec3 silk=mix(vec3(.66,.035,.009),vec3(1.,.31,.045),height*.813);
		ALBEDO=silk*shade;
		EMISSION=silk*shade*flicker*fill*1.887;
	}else{
		float border=smoothstep(.228,.304,abs(UV.y-.527));
		float x=UV.x*8.;
		float y=UV.y*8.;
		float lath=max(bars(x+y,.042),bars(x-y,.042));
		float grid=max(bars(x*2.,.036),bars(y,.032));
		float shade=1.-mix(grid*.434,lath*.934,border);
		float warm=.66+.23*cos(dot(p.xz,vec2(.766,.596))+1.4*thread);
		vec3 dye=mix(vec3(.38,.049,.009),vec3(1.,.45,.111),warm*fill);
		ALBEDO=dye*shade*.742;
		EMISSION=dye*shade*flicker*fill*(.218+.153*warm);
	}
	ROUGHNESS=.861;
	SPECULAR=.176;
}
