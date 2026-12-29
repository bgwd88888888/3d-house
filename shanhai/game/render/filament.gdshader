shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, fog_disabled, shadows_disabled;
uniform bool blade=false;

void fragment(){
	float crosswise=UV.x;
	float life=abs(UV.y);
	float k=crosswise*2.-1.;
	float coat=exp(-k*k*4.36)*.48;
	float hot=exp(-k*k*69.);
	if(blade && UV.y>=0.){
		float arc=abs(crosswise-.916);
		float width=.012+min(fwidth(crosswise),.04);
		float pearl=1.-smoothstep(.0,width,arc);
		float fibre=1.-smoothstep(.003,.011+width*.4,abs(crosswise-(.776-.092*(1.-life))));
		float tip=1.-smoothstep(.924,1.,crosswise);
		coat=tip*(pow(crosswise,1.86)*.85+.23*fibre+.33*exp(-arc*23.));
		hot=pearl*.83;
	}
	float fade=smoothstep(.0,.75,life);
	ALBEDO=mix(COLOR.rgb,vec3(1.),hot*.53)*(1.38+hot*1.68);
	ALPHA=min(1.,(coat+hot)*COLOR.a*fade);
}
