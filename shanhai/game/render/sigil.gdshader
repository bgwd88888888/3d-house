shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, fog_disabled;
uniform vec4 hue: source_color = vec4(1.,.78,.22,1.);
uniform float charge;
uniform float mode;
uniform float sector = -1.;
uniform vec2 facing;
varying vec2 offset;

void vertex(){
	offset=(MODEL_MATRIX*vec4(VERTEX,0.)).xz;
}

void fragment(){
	vec2 v = UV*2.-1.;
	float r = length(v);
	float a = atan(v.y,v.x);
	float w = max(0.003,fwidth(r)*1.23);
	float outer = 1.-smoothstep(.007,.007+w,abs(r-.949));
	float inner = (1.-smoothstep(.001,.001+w,abs(r-.883)))*smoothstep(.0,.125,cos(a*13.+TIME*1.66));
	float teeth = pow(max(0.,cos(a*24.-TIME*2.33)),26.)*(1.-smoothstep(.0,.07,abs(r-.78)));
	float rune = (outer + inner + teeth)*.95;
	float aura = .28*exp(-abs(r-.921)*19.);
	float wind = sin(TIME*3.-r*5.)*.09;
	if(mode<.5){
		rune += (1.-smoothstep(.0,.044,abs(r-charge*.91)))*.52+(1.-smoothstep(charge*.95,charge*.95+.08,r))*(.112+.09*charge);
		if(sector>-.99){
			float delta=dot(offset/max(length(offset),.001),facing)-sector;
			float edge=1.-smoothstep(.004,.015+fwidth(delta),abs(delta));
			float visible=smoothstep(-.021,.0,delta);
			rune=rune*visible+edge*(1.-smoothstep(.94,.965,r))*.84;
			aura*=visible;
		}
	} else if(mode>1.5){
		rune = .29*exp(-r*3.)+.86*exp(-r*15.)+.59*exp(-abs(r-fract(TIME*.41)*.8)*20.)*(1.-r);
		aura = 0.;
	}
	ALBEDO = hue.rgb*(1.39+wind+charge*.74);
	ALPHA = clamp((rune+aura)*hue.a,0.,1.);
}
