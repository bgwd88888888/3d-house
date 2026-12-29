shader_type spatial;
render_mode blend_mix, depth_draw_never, unshaded, cull_disabled;
uniform float amount=1.;
void fragment(){
	vec2 delta=UV*2.-1.;
	float rad=dot(delta,delta);
	float core=0.68*exp(-rad*9.0)+.34*exp(-rad*3.5);
	ALBEDO=vec3(.005,.009,.014);
	ALPHA=clamp(core*amount*(1.-smoothstep(.62,1.,rad)),0.,1.);
}
