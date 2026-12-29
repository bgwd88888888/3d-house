shader_type spatial;
render_mode unshaded, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
uniform sampler2D puff : source_color, filter_linear_mipmap;
uniform vec3 tint : source_color = vec3(1.0);
uniform float fade = 1.0;
void vertex(){
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(
		vec4(INV_VIEW_MATRIX[0].xyz*length(MODEL_MATRIX[0].xyz),0.),
		vec4(INV_VIEW_MATRIX[1].xyz*length(MODEL_MATRIX[1].xyz),0.),
		vec4(INV_VIEW_MATRIX[2].xyz,0.), MODEL_MATRIX[3]);
}
void fragment(){
	vec4 c = texture(puff,UV);
	ALBEDO = c.rgb * tint;
	float edge = min(min(UV.x,1.0-UV.x),min(UV.y,1.0-UV.y));
	ALPHA = c.a * fade * smoothstep(0.,.115,edge) * smoothstep(5.,37.,-VERTEX.z);
}
