#include <metal_stdlib>
using namespace metal;
struct Frame { float4x4 cam,prev; float4 timing,size,focus; };
struct Model {float4x4 now,prior;};
struct Point {packed_float3 p,n; uchar4 ink;};
struct Vary {float4 clip [[position]];float3 at,n,local; float4 old; half3 paint; float kind [[flat]];};
struct Out {half4 rgb [[color(0)]];half2 flow [[color(1)]];};
struct Screen {float4 clip [[position]];float2 uv;};
constexpr sampler repeatS(coord::normalized,address::repeat,filter::linear,mip_filter::linear);
constexpr sampler edgeS(coord::normalized,address::clamp_to_edge,filter::linear,mip_filter::linear);
constant float pi=M_PI_F;
constant float3 sun=float3(.304,.950,.069);
constant float3 key=float3(.321,.876,.36);
constant float3 pale=float3(1,.65,.329);

float4 projection(float3 p,float4x4 m,float lens,float aspect){
    float3 t=p-m[3].xyz;
    float d=-dot(t,m[2].xyz);
    return float4(dot(t,m[0].xyz)/lens,dot(t,m[1].xyz)*aspect/lens,.029,d);
}
float3 beam(float2 uv,constant Frame& g){
    float2 s=(uv-.5)*float2(2,-2/g.size.z)*g.timing.x;
    return normalize(g.cam[0].xyz*s.x+g.cam[1].xyz*s.y-g.cam[2].xyz);
}
float2 velocity(float4 prev,float2 pos,constant Frame& g){
    float2 old=prev.xy/max(prev.w,.1)*float2(.5,-.5)+.5;
    return clamp(pos/g.size.xy-old,-.12,.12);
}
float3 dome(float3 d,texture2d<half> sky,float lod){
    float2 uv=float2(.6014+(atan2(d.x,d.y)-.31)/(2*pi),.5-asin(clamp(d.z,-.9999,.9999))/pi);
    float3 c=float3(sky.sample(repeatS,uv,level(lod)).rgb);
    c=pow(max(.001,c),float3(1.64))*.396*float3(.78,.855,1.033);
    return min(c,80.);
}
float3 air(float3 v){
    float d=saturate(dot(v,sun));
    return float3(.195,.249,.304)+float3(.219,.09,.016)*pow(d,5.)+pale*.74*pow(d,98.);
}
float3 haze(float3 rgb,float3 dir,float dist,constant Frame& g){
    float fall=g.timing.z>=19?.00034:.00049;
    float3 fog=air(dir);
    return mix(rgb,fog,1-exp(-fall*dist));
}
float hash(float2 uv){
    float3 p=fract(float3(uv.xyx)*float3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
}
vertex Screen fullscreen(uint id [[vertex_id]]){
    float2 uv=float2((id<<1)&2,id&2);
    return {float4(uv*float2(2,-2)+float2(-1,1),0,1),uv};
}
float3 storm(float3 d,constant Frame& g,texture2d<half> tex){
    float3 col=air(d)*.82;
    float3 pos=g.cam[3].xyz;
    float reach=(pos.z-922.)/max(.039,-d.z);
    float2 st=(pos.xy+d.xy*reach)/4840.;
    float2 dd=float2(.0034,.007);
    float4 noise=float4(tex.sample(repeatS,st));
    float2 warped=st*1.57+noise.gb*.041;
    float4 w=float4(tex.sample(repeatS,warped));
    float4 u=float4(tex.sample(repeatS,warped+dd));
    float t=noise.g*.47+w.g*.68;
    float lift=.57*(u.g-w.g)+.23*(noise.a-.5)+.16*(w.a-.5);
    float3 banks=mix(float3(.088,.122,.162),float3(.51,.566,.602),smoothstep(.22,.86,t));
    banks*=.71+lift*.91;
    banks+=float3(1,.552,.256)*smoothstep(.035,.286,lift)*(.49+.91*saturate(dot(sun,d)));
    return mix(col,banks,saturate(exp(-reach*.000154)*smoothstep(.0,.073,-d.z)));
}
fragment Out environment(Screen v [[stage_in]],constant Frame& g [[buffer(1)]],texture2d<half> sky [[texture(0)]],texture2d<half> tex [[texture(2)]]){
    float3 d=beam(v.uv,g);
    float3 c=dome(d,sky,max(.0,log2(8192.*g.timing.x*.35/g.size.x)));
    if(g.timing.z>=19){
        float3 alt=float3(d.xy,d.z*.74+.064);
        c=dome(normalize(alt),sky,.4);
        c=mix(storm(d,g,tex),c,smoothstep(-.061,.029,d.z));
        c+=pale*pow(saturate(dot(d,normalize(float3(.31,.95,.028)))),128.)*.72;
    }else{
        c=mix(air(d),c,smoothstep(-.086,.121,d.z));
        c+=pale*pow(saturate(dot(d,sun)),188.)*.53;
    }
    float4 old=projection(g.cam[3].xyz+10000.*d,g.prev,g.timing.y,g.size.z);
    return {half4(half3(c),1),half2(velocity(old,v.clip.xy,g))};
}
float3 shadowCoord(float3 p,constant Frame& g){
    float3 o=(p-g.focus.xyz)/g.focus.w;
    return float3(dot(o,float3(.939,-.344,0)),dot(o,float3(-.124,-.338,.933)),.5-dot(o,key)*.51);
}
vertex float4 lightspace(uint id [[vertex_id]],device const Point* pts [[buffer(0)]],constant Frame& g [[buffer(1)]],constant Model& obj [[buffer(2)]]){
    float3 tc=shadowCoord((obj.now*float4(pts[id].p,1)).xyz,g);
    return float4(tc*float3(2,2,1),1);
}
vertex Vary model(uint id [[vertex_id]],device const Point* pts [[buffer(0)]],constant Frame& g [[buffer(1)]],constant Model& obj [[buffer(2)]]){
    Point v=pts[id];
    float4 p=float4(v.p,1);
    float3 w=(obj.now*p).xyz;
    return {projection(w,g.cam,g.timing.x,g.size.z),w,(obj.now*float4(v.n,0)).xyz,v.p,projection((obj.prior*p).xyz,g.prev,g.timing.y,g.size.z),half3(v.ink.xyz)/255.h,float(v.ink.w)};
}
float rivet(float2 uv,float w){
    float2 f=abs(fract(uv+.5)-.5);
    float dist=min(f.x,f.y);
    float footprint=max(length(fwidth(uv)),.001);
    float value=1-smoothstep(.0,w+footprint*.44,dist);
    return value*saturate(.054/footprint);
}
float shadowing(float3 p,depth2d<float> map,constant Frame& g){
    constexpr sampler cmp(coord::normalized,filter::linear,address::clamp_to_edge,compare_func::less_equal);
    float3 uv=shadowCoord(p,g);
    if(any(abs(uv.xy)>.49))return 1;
    return map.sample_compare(cmp,uv.xy*float2(1,-1)+.5,uv.z-.00064);
}
// Stencil digits printed on the intake or aft fuselage.
float stencil(int num,float2 uv){
    if(any(uv<0)||any(uv>1))return 0;
    constexpr int masks[10]={119,36,93,109,46,107,123,37,127,111};
    int bits=masks[num];
    float2 d=abs(uv-float2(.5));
    int h=uv.y<.24?0:(uv.y>.76?6:3);
    int v=(uv.x<.5?1:2)+(uv.y<.5?0:3);
    float a=(bits&(1<<h)) ? 1-smoothstep(.054,.08,min(d.y,abs(d.y-.43))):0.;
    float b=(bits&(1<<v)) ? 1-smoothstep(.093,.125,abs(d.x-.387)):0.;
    return max(a*step(d.x,.446),b*step(d.y,.439))*step(.025,d.x);
}
float serial(float3 p,int number,float2 center,float h){
    float2 xy=float2((p.y-center.x)*sign(p.x),center.y-p.z)/h;
    xy.x+=.614;
    float2 uv=float2(xy.x/.727,xy.y+.5);
    uv.x+=.146*uv.y;
    return max(stencil(number/10,uv*float2(1.26,1)),stencil(number%10,(uv-float2(.955,0))*float2(1.26,1)));
}
fragment Out surface(Vary in [[stage_in]],constant Frame& g [[buffer(1)]],texture2d<half> sky [[texture(0)]],texture2d<half> rock [[texture(1)]],texture2d<half> tex [[texture(2)]],depth2d<float> map [[texture(3)]]){
    float3 p=in.at,l=in.local,n=normalize(in.n),d=p-g.cam[3].xyz;
    float dist=length(d);
    float3 ray=d/dist;
    if(dot(n,ray)>0)n=-n;
    float3 ref=reflect(ray,n);
    int m=int(in.kind+.4);
    float3 albedo=float3(in.paint*in.paint);
    float3 rgb;
    float3 fill=float3(.41,.512,.64)*(.291+.54*saturate(n.z*.65+.52));
    float3 direct=2.12*pale*saturate(dot(n,key));
    float3 glint=pale*pow(saturate(dot(ref,key)),79.);
    float facing=saturate(-dot(ray,n));
    float fresnel=.038+.962*pow(1-facing,4.);
    float f=g.timing.w;
    if(m==8){
        float2 ground=(p.xy+float2(.51,.87)*p.z)*.0018;
        float3 stone=float3(rock.sample(repeatS,ground).rgb);
        float3 grit=float3(rock.sample(repeatS,p.yx*.011).rgb);
        float3 texel=float3(tex.sample(repeatS,p.xy/3600).xyz);
        float3 grass=mix(float3(.035,.048,.037),float3(.097,.103,.057),texel.y);
        float3 cliff=stone*grit*.93;
        float slope=smoothstep(.57,.89,n.z+texel.z*.3-.14);
        albedo=mix(cliff,grass*(.04+1.8*grit.g),slope);
        float shadow=smoothstep(.12,.68,texel.g);
        float groove=.36+1.4*stone.g;
        rgb=albedo*(fill*(.54+groove*.29)+direct*(.042+shadow*.68))*groove;
    }else if(m==9){
        float2 water=p.xy*.0038+float2(.004,.0003)*f;
        float jitter=float(tex.sample(repeatS,water).g)-.5;
        float ripples=float(tex.sample(repeatS,p.xy*float2(.014,.065)).g)-.51;
        ref.xy+=jitter*float2(.2,.18);
        ref=normalize(ref);
        rgb=float3(.055,.092,.107)+dome(ref,sky,4)*(.1+.52*fresnel);
        rgb+=pale*pow(saturate(dot(ref,sun)),242.)*2.;
        rgb*=.94+.302*jitter+.34*ripples;
    }else if(m==10){
        float2 sf=float2(abs(n.x)>.5?p.y:p.x,p.z);
        float2 u=sf/float2(2.81,3.34);
        float2 cell=abs(fract(u)-.5);
        float noise=hash(floor(u));
        float light=step(.973,noise);
        float win=float(cell.x<.321 && cell.y<.317)*step(.13,noise);
        float3 grime=float3(rock.sample(repeatS,sf*.008).rgb);
        rgb=mix(albedo*(.52+grime)*(.86-abs(fract(u.y)-.5)*.29),float3(.021,.028,.031)*(.48+noise),win);
        rgb*=fill*.41+direct*.58;
        rgb+=pale*light*win*.39;
        rgb*=mix(.26,1.,saturate((p.z-3.)/25.));
    }else if(m==3){
        float3 refl=dome(ref,sky,2.1);
        float horizon=smoothstep(-.11,.28,ref.z);
        float3 land=float3(tex.sample(repeatS,ref.xy*.6).ggg)*float3(.136,.128,.087);
        rgb=albedo*.27+mix(land,refl,horizon)*(.13+.67*fresnel);
        rgb+=pale*14.*pow(saturate(dot(ref,sun)),601.);
        if(g.timing.z==7||g.timing.z==18||g.timing.z==27){
            float2 a=ref.xy*float2(12.,18.);
            float signal=step(.975,fract(a.y))*step(.62,fract(a.x))*smoothstep(-.11,-.4,ref.z);
            rgb+=float3(.04,.31,.185)*signal;
        }
    }else if(m==5||m==6){
        rgb=albedo*(m==5?(f>1224?1.31:5.6+1.6*sin(f*1.83)):7.);
    }else{
        float shadow=dist<140?shadowing(p,map,g):1.;
        float shine=1.;
        if(m==1||m==4||m==7){
            float2 uv=abs(n.z)>.57?l.xy:(abs(n.x)>.63?l.yz:l.xz);
            float2 a=uv*float2(.97,1.38);
            float3 wear=float3(tex.sample(repeatS,uv/13.).rgb);
            float3 speck=float3(rock.sample(repeatS,uv*.123).rgb);
            float seam=max(rivet(a,.012),.47*rivet(a*float2(.26,3.96),.009));
            float dotrow=step(.935,fract(a.x))*rivet(a*float2(.5,14.),.074);
            float patch=hash(floor(a));
            float grime=.78+.09*patch+.35*wear.g+.08*wear.r+.29*(speck.g-.45);
            float camo=smoothstep(.4,.51,wear.g+wear.b*.31-.19);
            if(m==4) albedo=mix(float3(.095,.181,.26),albedo,camo);
            if(m==1) albedo=mix(albedo*.67,albedo,camo);
            albedo*=grime*(1.-.54*seam-.59*dotrow);
            float2 badge=float2(abs(l.x)-4.64,l.y+(m==4?2.83:2.14));
            float r=length(badge);
            if(m!=7 && r<.433 && n.z>.6 && l.z>0){
                albedo=(r>.35 || r<.17)?(m==4?float3(.44,.049,.021):float3(.035,.052,.068)):float3(.47,.516,.487);
            }
            if((m==1&&f>=928)||(m==4&&f>=1108)||(m==7&&f>=284)){
                float2 hit=m==7?float2(-4.75,2):float2(m==1?-3.:3.,-2.);
                float dmg=length(l.xy-hit)+.84*wear.g-.36;
                albedo*=mix(.026,1.,smoothstep(.14,1.73,dmg));
                if(m==1 && l.x<-.68){
                    float2 side=float2(l.y,l.z);
                    float2 damage=side-float2(-.07,.04);
                    float scorch=saturate(1.1-length(damage*float2(.209,1.32))+.46*(speck.g-.44));
                    albedo*=1-.931*scorch;
                    for(int j=0;j<7;j++){
                        float2 cut=damage-float2(1.1-.49*j,.32-.11*j+.163*cos(j*4.074));
                        float r=length(cut*float2(.826,1))+(wear.r-.5)*.037;
                        if(r<.106)albedo=r>.079?float3(.226,.21,.197):float3(.003,.004,.004);
                    }
                    float scar=abs(damage.y-.21*damage.x-.046*sin(damage.x*6.)+.035*wear.r);
                    if(scar<.034&&abs(damage.x)<2.3)albedo*=.12;
                }
            }
            if(abs(n.x)>.57){
                float code=m==7 ? serial(l,14,float2(-4.1,-.258),1.04) : serial(l,m==4?90:47,float2(4.313,.01),.543);
                albedo=mix(albedo,m==4?float3(.59,.049,.026):float3(.029,.042,.058),.93*code);
                if(m==7&&l.z>5.8&&l.z<6.7&&l.y<0.)albedo*=.27;
            }
            shine=grime*(1-seam*.6);
        }
        float ao=m==2?.36:.63+.37*saturate(n.z+.26);
        if(dist<2.12 && (g.timing.z==7||g.timing.z==16||g.timing.z==18||g.timing.z==27)){
            float2 clothUV=(abs(n.y)>.58?l.xz:l.yz);
            float4 weave=float4(tex.sample(repeatS,clothUV*1.51));
            float3 speckle=float3(rock.sample(repeatS,clothUV*3.528).rgb);
            float texture=.76+.66*(weave.g-.48)+.48*speckle.r+.23*(weave.r-.51);
            albedo*=texture;
            shine*=.18;
            if(l.z<-.17)albedo*=.74+.21*sin(l.z*217.+weave.g*4.+l.x*37.);
        }
        rgb=albedo*(fill*ao+direct*shadow)*.94;
        rgb+=glint*shadow*shine*(m==2?1.52:.383);
        rgb+=float3(.49,.624,.696)*fresnel*.225*saturate(n.z+.5);
    }
    rgb=haze(rgb,ray,dist,g);
    if(g.timing.z>=19 && dist>680){
        float2 uv=p.xy*.00035;
        float2 b=float2(tex.sample(repeatS,uv).ga);
        float3 bed=float3(.32,.371,.446)*(.6+.73*b.x)+pale*(.95*b.y+.21)*(.38+.64*saturate(dot(sun,ray)));
        rgb=mix(rgb,bed,.68*smoothstep(650.,1550.,dist));
    }
    return {half4(half3(rgb),1),half2(velocity(in.old,in.clip.xy,g))};
}
// Depth-tested smoke, cloud banks, incandescent debris and light streaks.
struct Sprite {float4 a,b,c;};
struct Vapor {float4 clip [[position]]; float2 uv; float4 ink;float3 misc;};
vertex Vapor particle(uint vid [[vertex_id]],uint id [[instance_id]],constant Frame& g [[buffer(1)]],device const Sprite* fx [[buffer(0)]]){
    constexpr float2 corners[6]={{-1,-1},{1,-1},{1,1},{-1,-1},{1,1},{-1,1}};
    Sprite p=fx[id];
    float2 xy=corners[vid];
    float3 r=g.cam[0].xyz,up=g.cam[1].xyz,pos=p.a.xyz;
    float kind=p.b.w;
    if(kind==2||kind==4){
        float3 end=p.b.xyz;
        up=normalize(cross(end-pos,pos-g.cam[3].xyz));
        pos=mix(pos,end,xy.x*.5+.5)+up*xy.y*p.a.w;
    }else{
        pos+=p.a.w*(xy.x*r+xy.y*up*p.b.x);
    }
    return {projection(pos,g.cam,g.timing.x,g.size.z),xy,p.c,float3(kind,p.b.y,p.b.z)};
}
fragment half4 plume(Vapor v [[stage_in]],constant Frame& g [[buffer(1)]],texture2d<half> tex [[texture(2)]]){
    float2 xy=v.uv;
    float r=length(xy);
    int k=int(v.misc.x);
    float4 ink=v.ink;
    if(k==2||k==4){
        float power=pow(saturate(1-abs(xy.y)),k==4?2.:3.)*smoothstep(1.,.5,abs(xy.x));
        return half4(half3(ink.rgb*power*ink.w),k==4?half(ink.w*power):0.h);
    }
    if(r>1)discard_fragment();
    if(k==1){
        float power=exp(-r*r*5.8)*(1.-r);
        return half4(half3(ink.rgb*power*ink.w),0);
    }
    float seed=v.misc.y;
    float2 uv=xy*.13+float2(seed*.286,seed*.61+v.misc.z);
    float4 n=float4(tex.sample(repeatS,uv)),t=float4(tex.sample(repeatS,uv*2.13+.09*n.gb));
    float f=1.-r+.58*(n.g-.54)+.24*(t.g-.52)-.25*abs(t.b-.48);
    float alpha=saturate(f*2.3)*smoothstep(1.,.72,r)*ink.w;
    float relief=clamp((n.a+.33*t.a+.23*n.g+xy.y*.34+xy.x*.045),.29,1.81);
    float3 rgb=ink.rgb*relief;
    if(k==3){
        float temp=saturate(f+.22*n.g-.31*t.b);
        rgb=mix(float3(.039,.024,.022),ink.rgb*float3(1,.22,.044),smoothstep(.12,.42,temp));
        rgb=mix(rgb,ink.rgb*float3(4.1,2.21,.552),smoothstep(.39,.91,temp))*relief;
    }
    return half4(half3(rgb*alpha),half(alpha));
}

float3 exposed(float3 c){
    c=max(float3(0),c-.008);
    float3 a=c*(2.51*c+.03);
    float3 b=c*(2.43*c+.59)+.14;
    return saturate(a/b);
}
float3 typography(float3 color,int f,float2 uv,texture2d<half> atlas){
    int line=-1;
    // CUES
    float2 xy=uv*float2(3840,1608);
    if(line>=0 && abs(xy.x-1920)<1023&&abs(xy.y-1461)<66){
        float2 tc=(xy-float2(896,1461)+float2(0,67+134*line))/2048.;
        float2 m=float2(atlas.sample(edgeS,tc,level(0)).rg);
        color=mix(color*(1.-saturate(2.45*m.y)),float3(.965,.953,.925),m.x);
    }
    if(f>=1398){
        float fade=smoothstep(1398.,1409.,float(f));
        float2 pt=(xy-float2(1920,804))*(1.06-.071*fade)+float2(1024,1552);
        if(pt.y>1240&&pt.y<1860&&pt.x>0&&pt.x<2048){
            float2 m=float2(atlas.sample(edgeS,pt/2048.,level(0)).rg);
            color=mix(color*(1.-m.y*.66),pt.y>1620?float3(.93,.68,.4):float3(.96,.933,.86),m.x*fade);
        }
    }
    return color;
}
fragment half4 finish(Screen v [[stage_in]],constant Frame& g [[buffer(1)]],texture2d<half> lit [[texture(0)]],texture2d<half> flow [[texture(1)]],texture2d<half> text [[texture(2)]]){
    float2 uv=v.uv, xy=uv*2-1;
    float f=g.timing.w;
    float grain=hash(v.clip.xy+float2(f,3.4*f))-.5;
    int shot=int(g.timing.z);
    float lens=dot(xy,xy*float2(1,.33));
    uv+=xy*(lens-1.)*.003;
    float2 move=float2(flow.sample(edgeS,uv).xy);
    float2 delta=move*(shot==11?.23:.32);
    float speed=length(delta*g.size.xy);
    float3 c=float3(lit.sample(edgeS,uv,level(0)).rgb);
    if(speed>.68){
        half3 acc=half3(0);
        half w=0;
        for(int j=0;j<8;j++){
            float2 p=uv+delta*((j+.5+grain)/8.-.5);
            float2 nearFlow=float2(flow.sample(edgeS,p).xy);
            half weight=half(saturate(1.1-length(nearFlow-move)*55.));
            acc+=lit.sample(edgeS,p,level(.0)).rgb*weight;
            w+=weight;
        }
        c=(c+float3(acc))/(float(w)+1);
    }
    float3 bloom=0;
    for(int i=2;i<8;i++){
        float3 tail=float3(lit.sample(edgeS,uv,level(float(i))).rgb);
        bloom+=max(float3(0),tail-.85)*.059+tail*.007;
    }
    float3 d=beam(uv,g);
    c+=bloom;
    if(shot==7||shot==18||shot==27){
        float edge=smoothstep(.12,.45,abs(xy.x));
        float3 soft=float3(lit.sample(edgeS,uv,level(2.79)).rgb);
        c=mix(c,soft,edge*.54);
        c*=.73+.21*smoothstep(-.37,.21,xy.y);
    }
    if(shot==16 || shot==17 || shot==15){
        float fog=smoothstep(780.,827.,f)*(1-smoothstep(878.,922.,f));
        float3 fogCol=float3(.53,.619,.681)+float3(.148,.12,.094)*sin(uv.x*4+f*.12+sin(uv.y*7-f*.05));
        float mask=shot==16?smoothstep(.04,.28,.55-length(xy*float2(.37,.51)+float2(0,.23))):.47;
        c=mix(c,fogCol,fog*mask*.78);
    }
    if(shot==25||shot==26){
        float side=smoothstep(.71,.92,abs(xy.x+.11*xy.y+.04));
        float sill=smoothstep(.75,.82,xy.y+.12*xy.x*xy.x);
        c+=float3(.013,.03,.031)*(.5+xy.x*.41);
        c=mix(c,float3(.015,.018,.021)+.03*bloom,saturate(side+sill));
    }
    if(shot==16||shot==18){
        float warning=pow(.5+.5*sin(f*.78),3.);
        c+=float3(.15,.009,.001)*warning*saturate(xy.y+.41);
    }
    if(shot==23 || shot==24){
        c+=float3(.58,.22,.06)*exp(-abs(f-1172.)*.27);
    }
    float alignment=saturate(dot(d,sun));
    c+=pale*.155*pow(alignment,43.);
    float2 track=float2(dot(g.cam[0].xyz,sun),dot(g.cam[1].xyz,sun));
    float flare=saturate(dot(-g.cam[2].xyz,sun));
    float2 ray=(xy*float2(1.,-1./g.size.z)*g.timing.x);
    c+=float3(.87,.46,.25)*pow(flare,13.)*.13*exp(-abs(ray.y-track.y)*188.);
    c+=float3(.3,.48,.56)*pow(flare,10.)*.048*smoothstep(.041,.038,length(ray+.62*track));
    c*=max(.58,1.02-.248*lens);
    c=exposed(clamp(c,0.,100.)*(shot>=19?.862:.765));
    c=pow(c,float3(.459,.481,.504));
    c=mix(float3(dot(c,float3(.21,.72,.07))),c,1.03);
    c+=float3(.023,.043,.054)*(1-c);
    c*=smoothstep(0.,17.,f)*(1-.96*smoothstep(1394.,1411.,f));
    c+=grain*.031;
    c=typography(c,int(f),v.uv,text);
    c*=1-smoothstep(1430.,1439.,f);
    return half4(half3(c),1);
}
