shader_type sky;

uniform sampler2D clear_sky : source_color, filter_linear_mipmap;
uniform sampler2D dark_sky : source_color, filter_linear_mipmap;
uniform sampler2D night_sky : source_color, filter_linear_mipmap;
uniform float moon;
uniform float storm : hint_range(0,1);
uniform float flash;

void sky() {
	vec3 v = normalize(EYEDIR);
	float u = fract(atan(v.x,-v.z) / TAU + 0.509);
	float h = asin(clamp(v.y,-1.0,1.0));
	float e = smoothstep(0.0,0.038,min(u,1.0-u));
	float y = 0.498 - h * 0.665;
	vec2 uv = vec2(u,clamp(y,.01,.994));
	vec3 c = texture(clear_sky,uv).rgb;
	vec3 d = texture(dark_sky,uv).rgb;
	vec3 night=texture(night_sky,uv).rgb;
	if(e<.999){
		night=mix(texture(night_sky,vec2(.012,uv.y)).rgb,night,e);
		c = mix(texture(clear_sky, vec2(0.012,uv.y)).rgb, texture(clear_sky,vec2(u,uv.y)).rgb,e);
		d = mix(texture(dark_sky, vec2(0.012,uv.y)).rgb, texture(dark_sky,vec2(u,uv.y)).rgb,e);
	}
	float sun = max(0.,dot(v,normalize(vec3(.389,.292,-.874))));
	c += vec3(1.,.66,.35) * (pow(sun,21.)*.41 + pow(sun,490.)*1.18 + pow(sun,4700.)*5.);
	c = mix(c,vec3(.026,.157,.399),smoothstep(.49,1.3,h));
	d = mix(d,vec3(.019,.026,.044),smoothstep(.53,1.14,h));
	float light = max(0.,dot(v,normalize(vec3(.702,.286,-.57))));
	night = mix(night*1.42,vec3(.005,.009,.024),smoothstep(.63,1.413,h));
	night += vec3(.56,.61,.81)*pow(light,55.)*.07;
	vec3 col = mix(mix(c*1.09,night,moon),d*1.18,storm);
	col = mix(col,mix(vec3(.72,.76,.85),vec3(.054,.091,.164),max(storm*.796,moon)),smoothstep(.416,.85,-h));
	COLOR = col+flash*vec3(.69,.81,1.);
}
