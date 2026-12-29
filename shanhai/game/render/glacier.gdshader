shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform sampler2D veins: repeat_enable, filter_linear_mipmap;
uniform sampler2D facets: source_color, repeat_enable, filter_linear_mipmap_anisotropic;
varying vec3 world;
varying float height;

void vertex(){
	world = (MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	height = VERTEX.y;
}

void fragment(){
	vec3 wall = normalize(cross(dFdx(VERTEX),dFdy(VERTEX)));
	wall *= sign(dot(wall,VIEW));
	vec3 axis = normalize((INV_VIEW_MATRIX*vec4(wall,0.)).xyz);
	vec2 p = vec2(.71*world.x+.847*world.z, world.y);
	vec3 mineral = texture(facets,p*vec2(.32,.19)).rgb;
	vec3 noise = texture(veins,p*vec2(.09,.051)).rgb;
	vec2 streaks = texture(veins,p*vec2(.48,.103)+mineral.xy*.153).rg;
	float foam = smoothstep(.52,.87,noise.y*.74+mineral.r*.57+streaks.x*.23);
	float bubbles = smoothstep(.67,.98,mineral.r+noise.x*.12+streaks.y*.37);
	float snow = smoothstep(.31,.82,axis.y+.22*mineral.b+.12*noise.z);
	float base = 1.-smoothstep(-.19,.92,height+noise.x*.38);
	float rim = pow(1.-max(dot(wall,VIEW),0.),2.1);
	vec3 deep = mix(vec3(.018,.097,.166),vec3(.101,.424,.494),COLOR.b*.76+noise.z*.19);
	vec3 ice = mix(deep,vec3(.356,.653,.758),.64*foam+.68*bubbles+.21*rim);
	ice = mix(ice,vec3(.683,.849,.939),clamp(base+snow,0.,1.));
	ALBEDO = ice*(.67+mineral*.56);
	NORMAL = normalize(mix(wall,NORMAL,.095)+vec3(noise.xy-.5,0.)*.079);
	ROUGHNESS = .17+.41*snow+.19*bubbles;
	SPECULAR = .67;
	METALLIC = .173;
	EMISSION = ice*(.14+rim*.17+streaks.x*.083);
}
