float sightline(vec2 screen_uv, float metres) {
	vec2 offset=(screen_uv-vec2(.443,.516))*vec2(1.61,.94);
	float window=smoothstep(.133,.372,length(offset));
	return smoothstep(.65,1.96,metres)*mix(window,1.,smoothstep(4.66,6.33,metres));
}
