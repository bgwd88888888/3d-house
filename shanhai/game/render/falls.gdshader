shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
uniform sampler2D noise_map: filter_linear_mipmap, repeat_enable;
uniform vec3 sunlight : source_color = vec3(1.);
void fragment(){
	float longwave = texture(noise_map,vec2(UV.x*1.61,UV.y*2.6-TIME*.453)).r;
	float spray = texture(noise_map,vec2(UV.x*3.83,UV.y*6.2-TIME*1.72)).g;
	float edges = smoothstep(.55,.16,abs(UV.x-.5)+.074*longwave);
	ALBEDO = mix(vec3(.32,.56,.69),vec3(.91,.98,1.),longwave*.86+spray*.44)*sunlight;
	ALPHA = smoothstep(.0,.032,UV.y)*smoothstep(1.,.39,UV.y)*edges*clamp(1.24*longwave+spray*.67-.13,.05,.88);
}
