shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#include "res://render/sightline.gdshaderinc"
uniform sampler2D leaves : source_color, filter_linear_mipmap;
uniform vec3 warm : source_color;
uniform float cutoff = .38;
uniform float flex = .114;
varying vec3 ground;
void vertex(){
	ground = (MODEL_MATRIX * vec4(VERTEX,1.)).xyz;
	float phase = ground.x*.38+ground.z*.54+TIME*1.91;
	float flutter = sin(TIME*4.+ground.y*1.2+ground.x*.78);
	vec3 movement = vec3(sin(phase),flutter*.56,cos(phase*.64)) * flex;
	VERTEX += movement * (.61+.38*UV.y) * smoothstep(.4,4.9,VERTEX.y);
	NORMAL = normalize(mix(NORMAL,vec3(0.,1.,0.),.42));
}
void fragment(){
	vec4 c=texture(leaves,UV);
	float dapple=.82+.14*sin(ground.z*1.61+ground.x*2.36)+.09*cos(ground.x*1.14-ground.y*2.);
	ALBEDO=c.rgb*COLOR.rgb*warm*dapple;
	float near_eye=distance(ground,CAMERA_POSITION_WORLD);
	ALPHA=c.a*sightline(SCREEN_UV,near_eye);
	ALPHA_SCISSOR_THRESHOLD=cutoff;
	ROUGHNESS=.84;
	SPECULAR=.165;
	BACKLIGHT=c.rgb*vec3(.34,.28,.19);
}
