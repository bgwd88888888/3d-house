// A small offline Metal renderer for the evaluated Blender shots.
#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#import <simd/simd.h>
#include <cstdio>
#include <vector>
#include <string>
#include <cmath>
#include <cassert>
#include <chrono>
using namespace std;
using Mat=simd_float4x4;
using Vec=simd_float4;
static id<MTLDevice> dev;
static id<MTLCommandQueue> queue;
static id<MTLLibrary> lib;
static string cache;
using Tex=id<MTLTexture>;
using Buffer=id<MTLBuffer>;
using Cmd=id<MTLCommandBuffer>;
using Pass=id<MTLRenderCommandEncoder>;
using PSO=id<MTLRenderPipelineState>;
struct Data { Mat camera,previous; Vec info,screen,anchor; };
struct Motion { Mat model,prev; };
struct Cut { int shot; float fov,pad[2]; Mat view; vector<Mat> objs; };
struct Mesh { Buffer buf; unsigned n; };
struct Sprite { Vec a,b,c; };
const MTLPixelFormat hdr=MTLPixelFormatRGBA16Float,vel=MTLPixelFormatRG16Float,depth=MTLPixelFormatDepth32Float;
static FILE* openFile(string name,bool must=true){
    FILE* f=fopen((cache+"/"+name).c_str(),"rb");
    if(!f&&must){perror(name.c_str()); exit(1);}
    return f;
}
static void get(FILE* f,void* p,size_t len){
    if(len && fread(p,1,len,f)!=len){fprintf(stderr,"Truncated bake\n");exit(1);}
}
static Tex image(int w,int h,MTLPixelFormat fmt,bool mip=false,bool external=false){
    auto d=[MTLTextureDescriptor texture2DDescriptorWithPixelFormat:fmt width:w height:h mipmapped:mip];
    d.usage=external?MTLTextureUsageShaderRead:MTLTextureUsageShaderRead|MTLTextureUsageRenderTarget;
    d.storageMode=external?MTLStorageModeShared:MTLStorageModePrivate;
    return [dev newTextureWithDescriptor:d];
}
static Tex msaa(int width,int height,MTLPixelFormat fmt){
    auto d=[MTLTextureDescriptor texture2DDescriptorWithPixelFormat:fmt width:width height:height mipmapped:NO];
    d.textureType=MTLTextureType2DMultisample;
    d.sampleCount=4;
    d.storageMode=MTLStorageModeMemoryless;
    d.usage=MTLTextureUsageRenderTarget;
    return [dev newTextureWithDescriptor:d];
}
static Tex source(const char* name,int w,int h,MTLPixelFormat format,int stride){
    Tex tex=image(w,h,format,true,true);
    FILE* f=openFile(name);
    vector<char> bytes(w*h*stride);
    get(f,bytes.data(),bytes.size()); fclose(f);
    [tex replaceRegion:MTLRegionMake2D(0,0,w,h) mipmapLevel:0 withBytes:bytes.data() bytesPerRow:w*stride];
    Cmd cb=[queue commandBuffer];
    auto enc=[cb blitCommandEncoder];
    [enc generateMipmapsForTexture:tex];[enc endEncoding];[cb commit];[cb waitUntilCompleted];
    return tex;
}
static PSO pipeline(NSString* v,NSString* f,bool alpha=false){
    auto p=[MTLRenderPipelineDescriptor new];
    p.vertexFunction=[lib newFunctionWithName:v];
    if(f) p.fragmentFunction=[lib newFunctionWithName:f];
    if([f isEqualToString:@"finish"])p.colorAttachments[0].pixelFormat=MTLPixelFormatBGRA8Unorm;
    else {
        p.depthAttachmentPixelFormat=depth;
        if(f){
            p.rasterSampleCount=4;
            p.colorAttachments[0].pixelFormat=hdr;
            p.colorAttachments[1].pixelFormat=vel;
        }
    }
    if(alpha){
        auto a=p.colorAttachments[0];
        a.blendingEnabled=YES;
        a.sourceRGBBlendFactor=MTLBlendFactorOne;
        a.destinationRGBBlendFactor=MTLBlendFactorOneMinusSourceAlpha;
        p.colorAttachments[1].writeMask=MTLColorWriteMaskNone;
    }
    NSError* err=nil;
    PSO result=[dev newRenderPipelineStateWithDescriptor:p error:&err];
    if(!result){NSLog(@"%@",err);exit(2);}
    return result;
}
static id<MTLDepthStencilState> zstate(bool write,bool reverse=true){
    auto d=[MTLDepthStencilDescriptor new]; d.depthCompareFunction=reverse?MTLCompareFunctionGreaterEqual:MTLCompareFunctionLessEqual; d.depthWriteEnabled=write;
    return [dev newDepthStencilStateWithDescriptor:d];
}
static Pass pass(Cmd cb,Tex col,Tex motion,Tex z,Tex mc=nil,Tex mv=nil){
    auto d=[MTLRenderPassDescriptor renderPassDescriptor];
    for(unsigned i=0;i<2;i++){
        Tex tx=i?motion:col;
        if(tx) {
            auto a=d.colorAttachments[i];
            a.texture=mc?(i?mv:mc):tx;
            a.loadAction=MTLLoadActionClear;
            a.storeAction=mc?MTLStoreActionMultisampleResolve:MTLStoreActionStore;
            if(mc)a.resolveTexture=tx;
        }
    }
    if(z){
        d.depthAttachment.texture=z;
        d.depthAttachment.loadAction=MTLLoadActionClear;
        d.depthAttachment.clearDepth=col?0:1;
        d.depthAttachment.storeAction=mc?MTLStoreActionDontCare:MTLStoreActionStore;
    }
    return [cb renderCommandEncoderWithDescriptor:d];
}
static void uniforms(Pass enc,Data& data){
    [enc setVertexBytes:&data length:sizeof(data) atIndex:1];
    [enc setFragmentBytes:&data length:sizeof(data) atIndex:1];
}
int main(int argc,char** argv){ @autoreleasepool {
    if(argc<4) return 1;
    cache=argv[1];
    int W=atoi(argv[2]),H=round(W*1608./3840/2)*2;
    dev=MTLCreateSystemDefaultDevice();
    queue=[dev newCommandQueue];
    NSError* err=nil;
    NSString* src=[NSString stringWithContentsOfFile:@"source/film.metal" encoding:NSUTF8StringEncoding error:&err];
    NSString* cue=[NSString stringWithContentsOfFile:[NSString stringWithUTF8String:(cache+"/cues").c_str()] encoding:NSUTF8StringEncoding error:&err];
    src=[src stringByReplacingOccurrencesOfString:@"// CUES" withString:cue];
    lib=[dev newLibraryWithSource:src options:nil error:&err];
    if(!lib){NSLog(@"%@",err);return 2;}
    PSO land=pipeline(@"model",@"surface"),sky=pipeline(@"fullscreen",@"environment"),pyro=pipeline(@"particle",@"plume",true),post=pipeline(@"fullscreen",@"finish"),shadow=pipeline(@"lightspace",nil);
    auto opaque=zstate(true),transparent=zstate(false),lightDepth=zstate(true,false);
    unsigned n,count;
    FILE* file=openFile("scene");
    get(file,&n,4);get(file,&count,4);
    vector<Mesh> meshes(n);
    for(auto& m:meshes){
        get(file,&m.n,4);m.buf=[dev newBufferWithLength:m.n*28 options:MTLResourceStorageModeShared];
        get(file,m.buf.contents,m.n*28);
    }
    vector<Cut> cuts(count);
    for(auto& c:cuts){
        get(file,&c.shot,4); get(file,&c.fov,4);get(file,c.pad,8);get(file,&c.view,64);
        c.objs.resize(n); get(file,c.objs.data(),n*64);
    }
    fclose(file);
    FILE* fx=openFile("fx",false);
    vector<vector<Sprite>> effects(count);
    if(fx){
        for(auto& e:effects){
            unsigned sz;get(fx,&sz,4); e.resize(sz);get(fx,e.data(),sz*sizeof(Sprite));
        }
        fclose(fx);
    }
    Tex env=source("sky",8192,4096,hdr,8),rock=source("rock",2048,2048,MTLPixelFormatRGBA8Unorm,4);
    Tex noise=source("noise",1024,1024,MTLPixelFormatRGBA8Unorm,4);
    Tex letters=source("text",2048,2048,MTLPixelFormatRG8Unorm,2);
    Tex lit=image(W,H,hdr,true),motion=image(W,H,vel),z=msaa(W,H,depth),mc=msaa(W,H,hdr),mv=msaa(W,H,vel),map=image(1536,1536,depth),output=image(W,H,MTLPixelFormatBGRA8Unorm);
    vector<int> order;
    for(int i=3;i<argc;i++) {
        int a=atoi(argv[i]),b=a+1;
        if(strchr(argv[i],':')) b=atoi(strchr(argv[i],':')+1);
        for(int j=a;j<b;j++)order.push_back(j);
    }
    auto tic=chrono::steady_clock::now();
    const int pool=3;
    struct Job {Cmd cb; Buffer read;};
    Job jobs[pool]={};
    for(auto& job:jobs)job.read=[dev newBufferWithLength:W*H*4 options:MTLResourceStorageModeShared];
    for(int i=0;i<int(order.size())+pool;i++) @autoreleasepool{
        Job& job=jobs[i%pool];
        if(i>=pool){
            [job.cb waitUntilCompleted];
            if(job.cb.error){NSLog(@"%@",job.cb.error);return 3;}
            if(fwrite(job.read.contents,1,W*H*4,stdout)!=W*H*4)return 4;
        }
        if(i>=order.size()) continue;
        if(i%96==0)fprintf(stderr,"%d / %zu  %.2fs\n",i,order.size(),chrono::duration<double>(chrono::steady_clock::now()-tic).count());
        int f=order[i];Cut& c=cuts.at(f);Cut& prev=cuts[f>0&&cuts[f-1].shot==c.shot?f-1:f];
        Mat camera=c.view;
        Vec origin=camera.columns[3]-camera.columns[2]*23.f;
        float nearest=10000, span=52;
        for(unsigned j=5;j<n;j++){
            Vec loc=c.objs[j].columns[3];
            if(loc.w==0) continue;
            float dist=simd_distance(loc,camera.columns[3]);
            if(dist<nearest){
                nearest=dist;origin=loc;
                span=dist<2?2.1f:((j>=7 && j<=11)?55.f:32.f);
            }
        }
        origin.w=span;
        Data data={camera,prev.view,{c.fov,prev.fov,float(c.shot),float(f)},{float(W),float(H),float(W)/H,0},origin};
        Cmd cb=job.cb=[queue commandBuffer];
        auto draw=[&](Pass enc,unsigned start) {
            for(unsigned j=start;j<n;j++){
                if(!c.objs[j].columns[3].w)continue;
                auto& m=meshes[j];
                Motion mo{c.objs[j],prev.objs[j].columns[3].w?prev.objs[j]:c.objs[j]};
                [enc setVertexBuffer:m.buf offset:0 atIndex:0];
                [enc setVertexBytes:&mo length:sizeof(mo) atIndex:2];
                [enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:m.n];
            }
        };
        Pass light=pass(cb,nil,nil,map);
        [light setRenderPipelineState:shadow];[light setDepthStencilState:lightDepth];
        [light setVertexBytes:&data length:sizeof(data) atIndex:1];
        draw(light,5);[light endEncoding];
        Pass scene=pass(cb,lit,motion,z,mc,mv);
        uniforms(scene,data);
        [scene setDepthStencilState:opaque];
        [scene setFragmentTexture:env atIndex:0];[scene setFragmentTexture:rock atIndex:1];
        [scene setFragmentTexture:noise atIndex:2];[scene setFragmentTexture:map atIndex:3];
        [scene setRenderPipelineState:sky];[scene drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];
        [scene setRenderPipelineState:land];draw(scene,c.shot>=19?5:0);
        auto& e=effects[f];
        if(!e.empty()){
            auto particles=[dev newBufferWithBytes:e.data() length:e.size()*sizeof(Sprite) options:MTLResourceStorageModeShared];
            [scene setDepthStencilState:transparent];[scene setRenderPipelineState:pyro];
            [scene setVertexBuffer:particles offset:0 atIndex:0];
            [scene drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:6 instanceCount:e.size()];
        }
        [scene endEncoding];
        auto dim=[cb blitCommandEncoder];
        [dim generateMipmapsForTexture:lit];[dim endEncoding];
        Pass finalPass=pass(cb,output,nil,nil);
        uniforms(finalPass,data);
        [finalPass setFragmentTexture:lit atIndex:0];[finalPass setFragmentTexture:motion atIndex:1];
        [finalPass setFragmentTexture:letters atIndex:2];
        [finalPass setRenderPipelineState:post];[finalPass drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];[finalPass endEncoding];
        auto read=[cb blitCommandEncoder];
        [read copyFromTexture:output sourceSlice:0 sourceLevel:0 sourceOrigin:MTLOriginMake(0,0,0) sourceSize:MTLSizeMake(W,H,1) toBuffer:job.read destinationOffset:0 destinationBytesPerRow:W*4 destinationBytesPerImage:W*H*4];[read endEncoding];
        [cb commit];
    }
    return 0;
}}
