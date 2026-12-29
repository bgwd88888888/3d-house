shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#include "res://render/sightline.gdshaderinc"
uniform sampler2D bark : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D normal_tex : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
void fragment(){
	float fade=sightline(SCREEN_UV,length(VERTEX));
	float grain=fract(52.982*fract(dot(FRAGCOORD.xy,vec2(.06711056,.00583715))));
	if(fade<grain){discard;}
	ALBEDO=texture(bark,UV).rgb*COLOR.rgb;
	NORMAL_MAP=texture(normal_tex,UV).rgb;
	NORMAL_MAP_DEPTH=.7;
	ROUGHNESS=.75;
}
