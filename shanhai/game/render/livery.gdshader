shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform sampler2D coat : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D details : hint_normal, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D orm : hint_default_white, filter_linear_mipmap_anisotropic, repeat_disable;
uniform float bump;
uniform float minimum;
uniform float metals;
uniform bool portrait;
uniform bool frost;
uniform bool beast;
uniform bool bronze;
instance uniform float reaction = 0.;
instance uniform float blink = 0.;
instance uniform float spirit = 0.;
instance uniform vec2 sight = vec2(0.);

// A gaze change only affects the exposed iris and sclera. Keep the lash line
// and tear ducts anchored to the head as the upper lid passes over them.
vec2 pupil(vec2 uv) {
	vec2 scale=vec2(1024.,1536.);
	vec2 pixel=uv*scale;
	float u=(abs(pixel.x-515.)-166.)/86.;
	float v=pixel.y;
	float opening=674.+37.*u*u-14.*u;
	float closing=735.-19.*u*u-14.*u;
	float inside=smoothstep(opening-2.,opening+12.,v)*(1.-smoothstep(closing-8.,closing+3.,v));
	inside*=1.-smoothstep(.39,.929,abs(u));
	return uv-sight*vec2(15.,-7.1)*inside/scale;
}

vec3 eyelids(vec3 dye,vec2 uv,float fraction) {
	float u=(abs(uv.x*1024.-515.)-166.)/86.;
	float v=uv.y*1536.;
	if(abs(u)>1.42 || v<627. || v>768. || fraction<=.001) return dye;
	float opening=674.+37.*u*u-14.*u;
	float closing=735.-19.*u*u-14.*u;
	float ridge=mix(opening,closing,fraction);
	float weight=smoothstep(.0,.26,fraction)*(1.-smoothstep(.85,1.25,abs(u)));
	float shape=smoothstep(633.,660.+13.*u*u,v)*(1.-smoothstep(ridge-3.,ridge+7.,v));
	vec3 skin=textureLod(coat,vec2(uv.x,(648.+.133*(v-692.))/1536.),1.1).rgb;
	skin*=vec3(.973,.887,.86)*(.85+.12*smoothstep(640.,690.,v));
	float crease=exp(-abs(v-ridge+19.)*.15);
	dye=mix(dye,skin*(1.-.16*crease),shape*weight);
	float rim=1.-smoothstep(2.3,8.,abs(v-ridge));
	return mix(dye,vec3(.042,.016,.008),rim*weight*.94);
}

void fragment() {
	vec2 dye_uv=portrait ? pupil(UV) : UV;
	vec3 dye = texture(coat,dye_uv).rgb;
	vec2 surface = texture(orm,UV).gb;
	float metal = surface.y*metals;
	ALBEDO = dye;
	ROUGHNESS = mix(minimum, .82, surface.x*.8);
	METALLIC = metal;
	SPECULAR = portrait ? .21 : .33;
	NORMAL_MAP = texture(details,UV).rgb;
	NORMAL_MAP_DEPTH = bump;
	RIM = beast ? .29 : .14;
	RIM_TINT = .45;
	if (portrait) {
		float chin=1.-smoothstep(.773,.846,UV.y)*.27;
		float cheek=smoothstep(.08,.4,abs(UV.x-.5));
		if (frost) {
			vec2 iris=(vec2(abs(dye_uv.x-.503),dye_uv.y)-vec2(.162,.455))*vec2(1.,1.5);
			float blue=1.-smoothstep(.023,.033,length(iris));
			dye=mix(dye,dye.bgr*vec3(1.,1.47,1.36),blue*.78);
			dye*=vec3(.93,.99,1.095);
		}
		dye=eyelids(dye,UV,blink);
		ALBEDO=dye*chin*(.862-.16*cheek);
		EMISSION = dye * vec3(.134,.117,.111);
	} else if (bronze) {
		float gilded=smoothstep(.04,.23,dye.r-dye.b);
		ALBEDO = dye*mix(vec3(.66,.74,.83),vec3(1.05,.90,.70),gilded);
		ROUGHNESS = mix(.34,.66,surface.x);
		EMISSION = dye*.034 + vec3(1.,.31,.085)*(gilded+.14)*reaction*reaction;
	} else if (beast) {
		float jade = smoothstep(.09,.32,dye.b-dye.r) * smoothstep(.14,.65,dye.g);
		EMISSION = dye*(.054 + jade*.47) + vec3(.97,.47,.19)*reaction*reaction;
	} else {
		EMISSION = dye * .055;
	}
	if(spirit>.01){
		float rim=pow(1.-abs(dot(VIEW,NORMAL)),2.);
		EMISSION+=vec3(.095,.443,.626)*(.044+rim*.94)*spirit;
	}
}
