(()=>{
'use strict';
// Compatibility path for older browsers without DecompressionStream.
 // Handles the fixed-header gzip files produced by bundle.py.
 function unpack(data){
  const length=new DataView(data.buffer,data.byteOffset,data.byteLength).getUint32(data.length-4,true);
  if(data[0]!==31||data[1]!==139||data[2]!==8||data[3]||length>32*1024*1024)throw Error('资源格式不兼容');
  let pos=10,n=0,bits=0,offset=0;
  const out=new Uint8Array(length);
  function peek(k){
   while(n<k){
    if(pos>=data.length)throw Error('数据块缺失');
    bits|=data[pos++]<<n;n+=8
   }
   return bits&((1<<k)-1)
  }
  function read(k){const v=peek(k);n-=k;bits>>>=k;return v}
  function table(widths){
   const counts=new Uint16Array(16),first=new Uint16Array(16);
   let max=0;
   for(const w of widths)if(w){counts[w]++;max=Math.max(max,w)}
   const map=new Uint16Array(1<<max);
   for(let w=1;w<=max;w++)first[w]=(first[w-1]+counts[w-1])<<1;
   widths.forEach((w,symbol)=>{
    if(!w)return;
    let code=first[w]++,rev=0;
    for(let i=0;i<w;i++){rev=rev*2+(code&1);code>>>=1}
    for(let i=rev;i<map.length;i+=1<<w)map[i]=(symbol<<4)|w
   });
   return ()=>{const v=map[peek(max)];if(!v)throw Error('无效编码');read(v&15);return v>>>4}
  }
  let last;
  do{
   last=read(1);const type=read(2);
   if(!type){
    read(n%8);const size=read(16);if((size^65535)!==read(16))throw Error('资源块大小错误');
    for(let i=0;i<size;i++)out[offset++]=read(8);
    continue
   }
   let literal,distance;
   if(type===1){
    literal=table(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));
    distance=table(Array(32).fill(5))
   }else if(type===2){
    const a=read(5)+257,b=read(5)+1,c=read(4)+4;
    const order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],w=Array(19).fill(0);
    for(let i=0;i<c;i++)w[order[i]]=read(3);
    const next=table(w),widths=[];
    while(widths.length<a+b){
     const id=next();
     if(id<16)widths.push(id);
     else{
      const count=id===16?3+read(2):id===17?3+read(3):11+read(7);
      const value=id===16?widths[widths.length-1]:0;
      for(let i=0;i<count;i++)widths.push(value)
     }
    }
    literal=table(widths.slice(0,a));distance=table(widths.slice(a))
   }else throw Error('数据块损坏');
   for(;;){
    const x=literal();
    if(x===256)break;
    if(x<256){out[offset++]=x;continue}
    const len=x-257,bitsL=(len>>>2)-1;
    const size=len===28?258:len<8?len+3:3+((4+(len&3))<<bitsL)+read(bitsL);
    const d=distance(),bitsD=(d>>>1)-1;
    const back=d<4?d+1:1+((2+(d&1))<<bitsD)+read(bitsD);
    if(back>offset||offset+size>length)throw Error('压缩块超出范围');
    for(let i=0;i<size;i++){out[offset]=out[offset-back];offset++}
   }
  }while(!last);
  if(offset!==length)throw Error('文件长度不一致');
  return out
 }

const {PI,cos,sin,abs,sqrt,max,min,round,ceil,floor}=Math;
const clamp=(x,a,b)=>max(a,min(b,x)),next=()=>new Promise(ok=>setTimeout(ok,0));
const incoming=new Map(),batches=new Map();
window.WZCity=(key,b)=>incoming.get(key)?.(b);
function readTown(key){
 if(!/^[a-z0-9_~\-]+$/.test(key))throw Error('建筑编号无效');
 if(batches.has(key))return batches.get(key);
 const get=(async()=>{
  let file;
  if(window.WZPack)file=await WZPack.blob('city-'+key);
  else{
   const res=await new Promise((ok,no)=>{
    const script=document.createElement('script');
    function done(v){incoming.delete(key);script.onload=script.onerror=null;script.remove();if(v)ok(v);else no(Error('建筑资源未载入 '+key))}
    incoming.set(key,done);
    script.onerror=script.onload=()=>done();
    script.src='../Models/district/'+key+'.js';document.head.appendChild(script);
   });
   const bin=atob(res),buf=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
   file=new Blob([buf])
  }
  return typeof DecompressionStream==='function'?new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():unpack(new Uint8Array(await file.arrayBuffer())).buffer
 })().finally(()=>batches.delete(key));
 batches.set(key,get);return get
}
let reserves=null,expiry,openCount=0;
async function cityLibrary(){
 if(reserves)return reserves;
 reserves=Promise.all([readTown('mesh'),readTown('tiles')]).then(([mesh,tiles])=>{
  const [texCount,nf,nm,nr]=new Uint32Array(mesh,0,4);
  const faces=new Int16Array(mesh,16,nf*24),idx=new Uint32Array(mesh,16+nf*48,nm+1),
   parts=new Uint32Array(mesh,20+nf*48+4*nm,nr),flags=new Uint8Array(mesh,mesh.byteLength-nm);
  const png=JSON.parse(new TextDecoder().decode(tiles));
  if(png.length!==texCount||idx[nm]!==nr)throw Error('建筑贴图与模型版本不符');
  return {faces,idx,parts,flags,nf,nm,png}
 }).catch(e=>{reserves=null;throw e});
 return reserves
}
async function buildAtlas(lib,used,alive){
 // Use only texture pages referenced by this structure. No permanent decoded-image cache.
 const {faces,parts,idx,png,nf}=lib,refs=new Set(),stillArt=new Set(),faceSet=new Set(),indices=new Int32Array(nf);
 for(const i of used)for(let j=idx[i];j<idx[i+1];j++){
  const q=parts[j];refs.add(faces[q*24]);faceSet.add(q);if(faces[q*24+3]&8)stillArt.add(faces[q*24])
 }
 const tiles=[],byId=new Map(),list=Array.from(refs);
 let total=0,wide=0;
 for(let i=0;i<list.length;i+=54){
  await Promise.all(list.slice(i,i+54).map(async id=>{
   const pic=new Image();pic.src='data:image/png;base64,'+png[id];await pic.decode();
   let w=pic.naturalWidth,h=pic.naturalHeight;
   if(h>w&&h%w===0&&!stillArt.has(id))h=w;
   const tile={id,pic,w,h};
   tiles.push(tile);byId.set(id,tile);total+=(w+8)*(h+8);wide=max(wide,w+8)
  }));
  if(!alive())return
 }
 tiles.sort((a,b)=>b.h-a.h||b.w-a.w||a.id-b.id);
 const cv=document.createElement('canvas');let width=256;
 while(width<max(wide,sqrt(total*1.25)))width*=2;
 let x=0,y=0,line=0;
 for(const e of tiles){
  if(x+e.w+8>width){x=0;y+=line;line=0}
  e.x=x+4;e.y=y+4;x+=e.w+8;line=max(line,e.h+8)
 }
 cv.width=width;cv.height=ceil((y+line)/8)*8;
 const ctx=cv.getContext('2d',{alpha:true});ctx.imageSmoothingEnabled=false;
 for(const {x,y,pic,w,h}of tiles){
  // Duplicate outer texels to prevent neighboring block colors entering the mip chain.
  ctx.drawImage(pic,0,0,w,h,x,y,w,h);
  for(const a of [0,1]){
   ctx.drawImage(pic,0,a*(h-1),w,1,x,y+(a?h:-4),w,4);
   ctx.drawImage(pic,a*(w-1),0,1,h,x+(a?w:-4),y,4,h);
   for(const b of [0,1])ctx.drawImage(pic,b*(w-1),a*(h-1),1,1,x+(b?w:-4),y+(a?h:-4),4,4)
  }
 }
 const tableWidth=1024,tableHeight=ceil(faceSet.size*6/tableWidth);
 const table=new Int16Array(tableWidth*tableHeight*4);let n=0;
 for(const id of faceSet){
  const a=id*24,offset=n*24,tile=byId.get(faces[a]);
  const {x,y,w,h}=tile;
  // Reserve the high three bits for axis-aligned normals. Both the sun and camera
  // can reject a whole facing without fetching any vertices. Inclined faces stay live.
  const side=faces[a+2],axis=side>>1,j=a+4+axis;
  const same=faces[j]===faces[j+3]&&faces[j]===faces[j+6]&&faces[j]===faces[j+9];
  indices[id]=n++|((same?1+side:0)<<28);
  for(let i=0;i<4;i++){
   const dst=offset+i*4,k=a+4+i*3;
   for(let j=0;j<3;j++)table[dst+j]=faces[k+j];
   table[dst+3]=i===0?faces[a+3]:i===1?faces[a+2]:0;
   table[offset+16+i*2]=round(8*(x+clamp(faces[a+16+2*i]/1024,0,1)*w));
   table[offset+17+i*2]=round(8*(y+clamp(faces[a+17+2*i]/1024,0,1)*h));
  }
 }
 return {cv,table,tableWidth,tableHeight,indices,texCount:refs.size}
}
function townCells(file){
 const [w,h,d,ground,...range]=new Uint16Array(file,0,10),layer=w*d,grid=new Uint16Array(file,20);
 if(grid.length!==layer*h)throw Error('建筑层数据不完整');
 const models=new Set();
 for(const v of grid)if(v&32767)models.add(v&32767);
 const floors=[];
 for(let i=0;i<h;i+=6)if(grid.subarray(layer*i,layer*min(h,i+6)).some(Boolean))floors.push((i-ground)/6);
 return {w,h,d,ground,layer,grid,range,models,floors}
}
function prepareSurface(cell,lib,indices,floorNo=null,soil=0,cap=6){
 const {w,h,d,ground,layer,grid,range}=cell,{faces,idx,parts,flags}=lib;
 const whole=floorNo===null,y0=whole?ground+soil:floorNo*6+ground,y1=whole?h:min(h,y0+cap),rows=y1-y0;
 const order=[1,-1,layer,-layer,w,-w],count=layer*rows,base=layer*y0;
 const ids=new Uint16Array(count),type=new Uint8Array(count),ceiling=new Uint16Array(layer),feet=new Uint16Array(layer);
 feet.fill(65535);
 let xlo=w,ylo=rows,zlo=d,xhi=0,yhi=0,zhi=0;
 const bounds=[];
 const extended=new Map();
 for(const m of cell.models){
  const ext=[0,0,0,1,1,1];
  for(let j=idx[m];j<idx[m+1];j++){
   const k=parts[j]*24+4;
   for(let vi=0;vi<12;vi+=3)for(let ax=0;ax<3;ax++){
    const v=faces[k+vi+ax]/2048;
    ext[ax]=min(v,ext[ax]);ext[ax+3]=max(v,ext[ax+3])
   }
  }
  if(ext.some((n,i)=>i<3?n<-.01:n>1.01))extended.set(m,ext)
 }
 let estimate=0;
 for(let i=0;i<count;i++){
  const v=grid[i+base],j=v&32767;
  if(!j)continue;
  ids[i]=j;type[i]=flags[j];
  const p=i%layer,y=floor(i/layer);
  if(type[i]&1)ceiling[p]=y+1;
  if(whole&&!(v&32768))continue;
  const x=p%w,z=floor(p/w);
  xlo=min(xlo,x);xhi=max(xhi,x+1);ylo=min(ylo,y);yhi=max(yhi,y+1);zlo=min(zlo,z);zhi=max(zhi,z+1);
  feet[p]=min(feet[p],y);estimate+=idx[j+1]-idx[j];
  const d0=extended.get(j);
  if(d0){
    const l=x+d0[0],r=x+d0[3],a=y+d0[1],b=y+d0[4],c=z+d0[2],d=z+d0[5];
    if(l<=xlo||r>=xhi||b>=yhi||a<=ylo||c<=zlo||d>=zhi)
      bounds.push(l,b,c,l,b,d,r,b,c,r,b,d,l,a,c,l,a,d,r,a,c,r,a,d);
    xlo=min(xlo,l);xhi=max(xhi,r);yhi=max(yhi,b);ylo=min(ylo,a);zlo=min(zlo,c);zhi=max(zhi,d)
  }
 }
 // The table holds one instanced quad per visible face, indexing shared model geometry.
 const opaque=new Uint32Array(2*estimate);
 // Solid and glass instances grow from opposite ends. Reserve their exact GPU size below.
 let at=0,ca=opaque.length;
 const step=[1,layer,w],ext=[w,rows,d],tmp=[0,0,0];
 const roof=new Uint16Array(layer);let blocks=0;

 for(let y=0,k=0;y<rows;y++)for(let z=0;z<d;z++)for(let x=0;x<w;x++,k++){
  const m=ids[k];if(!m||whole&&!(grid[base+k]&32768))continue;
  const f=type[k],kind=f>>1,p=z*w+x;
  roof[p]=max(roof[p],y+1);
  let hide=0,near=0;
  tmp[0]=x;tmp[1]=y;tmp[2]=z;
  for(let i=0;i<6;i++){
   const dir=i>>1;if(i&1?tmp[dir]<=0:tmp[dir]>=ext[dir]-1)continue;
   const n=k+order[i],v=type[n];if(v&1){hide|=1<<i;near++}
   else if(kind>=2&&v===f&&m===ids[n]&&kind!==1)hide|=1<<i
  }
  if(hide===63&&(f&1))continue;
  const shade=min(125,near*5+(ceiling[p]>y+2?26:0));
  const packed=x|(z<<8)|(y<<16)|(shade<<25);
  blocks++;
  for(let j=idx[m];j<idx[m+1];j++){
   const sc=parts[j],ao=sc*24,side=faces[ao+1];
   if(side>=0&&(hide&(1<<side)))continue;
   const id=indices[sc];
   if(kind===2){
    opaque[--ca]=id;opaque[--ca]=packed;continue
   }
   let vertexShade=0;
   if(side>=0&&(f&1)){
    // Minecraft-style corner occlusion. Ignore edges that cross a chunk boundary
    // only at the actual edge of the merged scene.
    const axis=side>>1,a=(axis+1)%3,b=(axis+2)%3,o=k+order[side];
    if(side&1?tmp[axis]>0:tmp[axis]<ext[axis]-1){
     for(let i=0;i<4;i++){
      const x1=faces[ao+4+i*3+a]>1024?1:-1,y1=faces[ao+4+i*3+b]>1024?1:-1;
      const da=x1*step[a],db=y1*step[b],useA=tmp[a]+x1>=0&&tmp[a]+x1<ext[a],useB=tmp[b]+y1>=0&&tmp[b]+y1<ext[b];
      const s=(useA?(type[o+da]&1):0)+(useB?(type[o+db]&1):0)+(useA&&useB?(type[o+da+db]&1):0);
      vertexShade|=s<<(20+i*2)
     }
    }
   }
   opaque[at++]=packed;opaque[at++]=id|vertexShade
  }
 }
 for(let z=0;z<d;z++)for(let x=0;x<w;x++){
  const p=z*w+x;if(!roof[p])continue;
  if(x===0||x===w-1||z===0||z===d-1||roof[p]!==roof[p+1]||roof[p]!==roof[p-1]||roof[p]!==roof[p+w]||roof[p]!==roof[p-w]||!x||!z){
   bounds.push(x,feet[p],z,x+1,feet[p],z+1,x,roof[p],z,x+1,roof[p],z+1,x,roof[p],z+1,x+1,roof[p],z)
  }
 }
 if(!blocks)throw Error('此层没有可展示的方块');
 return {opaque:opaque.subarray(0,at),clear:opaque.subarray(ca),blocks,quads:(opaque.length-ca+at)/2,bounds,box:[xlo,ylo,zlo,xhi,yhi,zhi],width:w,depth:d,whole}
}

const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in uvec2 aCell;
uniform highp isampler2D uMesh;
uniform mat4 uProj,uSun;
uniform vec2 uTexel;
out vec2 vUV;
out vec3 vPos,vShadow;
flat out vec3 vOrigin;
flat out vec3 vNormal;
flat out int vMaterial;
out float vOcclusion;
ivec4 sampleAt(int i){return texelFetch(uMesh,ivec2(i&1023,i>>10),0);}
void main(){
 uint code=aCell.x,ref=aCell.y;
 vec3 off=vec3(code&255u,(code>>16u)&511u,(code>>8u)&255u);
 vOrigin=off+vec3(.5);
 int i=int(ref&1048575u)*6,n=gl_VertexID;
 ivec4 pt=sampleAt(i+n);
 int axis=sampleAt(i+1).w;
 vMaterial=sampleAt(i).w;
 vNormal=vec3(0);vNormal[axis/2]=(axis&1)==1?-1.:1.;
 vPos=vec3(pt.xyz)*(1./2048.)+off;
 ivec4 uv=sampleAt(i+4+(n>>1));
 vUV=vec2((n&1)==0?uv.xy:uv.zw)*uTexel;
 vOcclusion=1.-float(code>>25u)/255.-.072*float((ref>>uint(20+n*2))&3u);
 gl_Position=uProj*vec4(vPos,1.);
 vShadow=(uSun*vec4(vPos,1.)).xyz*.5+.5;
}`;
const depthPass=`#version 300 es
precision highp float;
uniform sampler2D uArt;
in vec2 vUV;
void main(){if(texture(uArt,vUV).a<.36)discard;}`;
const colorPass=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uArt;
uniform highp sampler2DShadow uDepth;
uniform float uShadowSize,uFocus,uFog,uRoof;
uniform vec3 uInspect,uPadding;
uniform float uCut;
uniform vec3 uLight,uEye,uTint,uSky;
uniform vec2 uCenter;
uniform bool uGlass;
in vec2 vUV;
in vec3 vPos,vShadow;
flat in vec3 vOrigin;
flat in vec3 vNormal;
flat in int vMaterial;
in float vOcclusion;
out vec4 finalColor;
float illumination(float incidence){
 if(incidence<.01)return 0.;
 vec3 p=vShadow;
 if(any(lessThanEqual(p,vec3(0)))||any(greaterThanEqual(p,vec3(1))))return 1.;
 float b=(.6+.85*(1.-incidence))/uShadowSize;
 p.z-=b;
 vec2 a=vec2(.63,.29)/uShadowSize;
 return .25*(texture(uDepth,p+vec3(a,0.))+texture(uDepth,p-vec3(a,0.))+texture(uDepth,p+vec3(a.y,-a.x,0.))+texture(uDepth,p+vec3(-a.y,a.x,0.)));
}
void main(){
 // Peel back whole blocks between the eye and the subject only in close-up.
 // The subject may be a painting spanning four blocks in either axis.
 if(uCut>0.){
  vec3 d=vOrigin-uInspect;
  float near=dot(d,uEye);
  if(near>.18&&any(greaterThan(abs(d),uPadding))){
   vec3 side=abs(d-uEye*near);
   if(all(lessThan(side,uPadding+vec3(.79*uCut))))discard;
  }
 }
 vec4 sampleColor=texture(uArt,vUV,-.28);
 if(sampleColor.a<(uGlass?.045:.25))discard;
 int type=vMaterial&3;
 vec3 color=sampleColor.rgb;
 if(type==1)color*=vec3(.44,.72,.31);
 if(type==2)color*=vec3(.56,.77,.36);
 if(type==3)color*=vec3(.25,.58,.85);
 // ReactorFluidType inherits the water sheet. The material color is per fluid.
 if((vMaterial&16)!=0)color*=vec3(83.,135.,183.)/255.;
 if((vMaterial&32)!=0)color*=vec3(245.,0.,45.)/255.;
 if((vMaterial&64)!=0)color*=vec3(128.,199.,31.)/255.;
 float inc=max(0.,dot(uLight,vNormal));
 float day=illumination(inc)*inc;
 float y=clamp(vPos.y/uRoof,0.,1.);
 float ambient=.7+.11*vNormal.y+.04*vNormal.z+.055*y;
 float ao=clamp(vOcclusion,.37,1.);
 vec3 rgb=color*(mix(vec3(.84,.93,1.06),uSky,.18)*ambient*ao+uTint*day*.68);
 if((vMaterial&4)!=0)rgb=max(rgb,color*vec3(1.19,1.1,.91)+vec3(.045,.037,.028));
 if(type==3)rgb+=vec3(.055,.082,.105)*(.74+.26*sin(dot(floor(vPos.xz*8.),vec2(2.13,5.31))));
 if(uGlass){
  float glint=pow(1.-abs(dot(vNormal,uEye)),2.);
  rgb=mix(rgb,vec3(.60,.79,.88),.12+.4*glint+.1*y);
 }
 float haze=clamp(.49-dot(vec3(vPos.x-uCenter.x,vPos.y-.5*uRoof,vPos.z-uCenter.y),uEye)/uFog,0.,1.);
 rgb=mix(rgb,uSky,(.015+.085*haze*haze));
 if(uFocus>=0.){
  vec2 local=clamp(vPos.xz-vNormal.xz*.001,vec2(0.),uCenter*2.-.001);
  vec2 chunk=floor(local/16.);
  float num=chunk.x*round(uCenter.y*.125)+chunk.y;
  vec2 tile=mod(local,16.);
  if(abs(num-uFocus)<.25){
   rgb=mix(rgb,vec3(1.0,.67,.18),.14);
   if(min(min(tile.x,tile.y),min(16.-tile.x,16.-tile.y))<.24)rgb=mix(rgb,vec3(1.,.81,.28),.88);
  }else rgb=mix(rgb,vec3(dot(rgb,vec3(.25,.61,.14)))*vec3(.46,.58,.7),.72);
 }
 rgb=rgb/(1.+max(rgb-vec3(.88),0.)*.76);
 finalColor=vec4(rgb,uGlass?clamp(sampleColor.a*1.18+.12,.21,.96):1.);
}`;
const skyVS=`#version 300 es
precision highp float;
out vec2 vCoords;
void main(){
 vec2 at=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 vCoords=at;gl_Position=vec4(at,.99999,1.);
}`;
const skyFS=`#version 300 es
precision highp float;
in vec2 vCoords;
uniform vec3 uEye,uOrigin,uRight,uUp,uSky,uTint;
uniform vec4 uBounds;
uniform mat4 uSun;
uniform highp sampler2DShadow uDepth;
uniform float uGround,uShadowSize;
out vec4 finalColor;
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1091,.1033,.0973));p3+=dot(p3,p3.yzx+31.32);return fract((p3.x+p3.y)*p3.z);}
float ridge(vec2 p){return .59*hash(vec2(floor(p.x*18.),0.))+.39*hash(vec2(floor(p.x*51.),0.));}
void main(){
 vec3 ray=uOrigin+vCoords.x*uRight+vCoords.y*uUp;
 vec3 point=ray-uEye*((ray.y-uGround)/max(.035,uEye.y));
 vec2 area=(uBounds.zw-uBounds.xy),c=.5*(uBounds.xy+uBounds.zw);
 float extent=max(area.x,area.y);
 vec2 rel=(point.xz-c)/extent;
 float dist=length(rel);
 float mist=smoothstep(.36,2.55,dist);
 float horizon=.26-uEye.y*1.06;
 float band=smoothstep(horizon-.18,horizon+.4,vCoords.y);
 vec3 fog=mix(vec3(.85,.88,.84),uSky,.3);
 vec3 farColor=mix(fog,uSky,band*.76);
 vec2 v=vCoords+uEye.xz*.54;
 float upper=max(.0,vCoords.y-horizon);
 if(upper<.12*ridge(v)&&upper>0.)farColor=mix(farColor,uSky*.65,.27);
 float cloud=step(.7,hash(floor(vec2(v.x*3.2,v.y*11.))))*.53+step(.61,hash(floor(vec2(v.x*6.7,v.y*13.))))*.24;
 farColor=mix(farColor,vec3(.93,.94,.9),cloud*band*.47);
 float cell=hash(floor(point.xz))-.5;
 float grit=hash(floor(point.xz*12.))-.5;
 vec2 edge=min(fract(point.xz),1.-fract(point.xz));
 float line=1.-smoothstep(.008,.03+fwidth(point.x)*.25,min(edge.x,edge.y));
 vec3 ground=mix(vec3(.39,.48,.46),uSky,.22)+.025*cell+.023*grit-.035*line;
 vec2 gap=max(abs(point.xz-c)-.5*area,vec2(.0));
 float contact=exp(-5.*length(gap)/extent);
 ground=mix(ground,mix(fog,vec3(.39,.52,.59),.42),mist*.8);
 ground*=1.-.19*contact;
 vec3 sp=(uSun*vec4(point,1.)).xyz*.5+.5;
 if(all(greaterThanEqual(sp,vec3(0)))&&all(lessThanEqual(sp,vec3(1)))){
  sp.z-=.00023;
  float cover=texture(uDepth,sp);
  ground*=mix(vec3(.58,.66,.78),vec3(1.),cover);
 }
 float visible=smoothstep(.56,1.68,dist);
 vec3 col=mix(ground,farColor,visible);
 float fade=dot(vCoords,vCoords);
 finalColor=vec4(col*(1.025-.075*fade),1.);
}`;


const markerVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 site;
uniform mat4 uProj;
uniform float uPin;
void main(){
 gl_Position=uProj*vec4(site,1.);
 gl_PointSize=uPin;
}`;
const markerFS=`#version 300 es
precision highp float;
out vec4 finalColor;
void main(){
 vec2 p=abs(gl_PointCoord*2.-1.);
 float e=max(p.x,p.y);
 if(e>.93)discard;
 finalColor=vec4(e>.72?vec3(.08,.1,.12):e>.41?vec3(1.,.74,.21):vec3(1.,.98,.76),1.);
}`;


const palettes={
 suburb:[[.44,.68,.84],[1.,.92,.75]],
 office:[[.36,.6,.8],[1.,.91,.78]],
 hotel:[[.57,.62,.8],[1.08,.85,.68]],
 residential:[[.47,.72,.83],[1.,.95,.82]],
 retail:[[.62,.73,.8],[1.,.91,.71]],
 wasteland:[[.74,.62,.49],[1.06,.83,.6]],
 wild:[[.42,.67,.72],[1.,.93,.75]],
 street:[[.48,.68,.79],[1.,.95,.83]]
};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],scale=(a,s)=>a.map(v=>v*s);
function axes(yaw,pitch){
 const u=[cos(yaw),0,-sin(yaw)],v=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)],n=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
 return {u,v,n}
}
function projection(view,p,w,h,far){
 const {u,v,n}=view;
 return new Float32Array([u[0]/w,v[0]/h,-n[0]/far,0,u[1]/w,v[1]/h,-n[1]/far,0,u[2]/w,v[2]/h,-n[2]/far,0,-dot(u,p)/w,-dot(v,p)/h,dot(n,p)/far,1])
}
function program(gl,vs,fs){
 const sh=(type,body)=>{
  const s=gl.createShader(type);
  gl.shaderSource(s,body);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  return s
 };
 const p=gl.createProgram(),a=sh(gl.VERTEX_SHADER,vs),b=sh(gl.FRAGMENT_SHADER,fs);
 gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);gl.deleteShader(a);gl.deleteShader(b);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const loc={};
 function address(n){if(!(n in loc))loc[n]=gl.getUniformLocation(p,n);return loc[n]}
 return {p,use(){gl.useProgram(p)},int:(n,v)=>gl.uniform1i(address(n),v),float:(n,v)=>gl.uniform1f(address(n),v),vec:(n,v)=>gl['uniform'+v.length+'fv'](address(n),v),mat:(n,v)=>gl.uniformMatrix4fv(address(n),false,v)}
}
function driver(canvas,print){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:print||innerWidth>600,depth:true,stencil:false,preserveDrawingBuffer:print,powerPreference:'low-power'});
 if(!gl)throw Error('需要 WebGL 2');
 const color=program(gl,vertex,colorPass),depth=program(gl,vertex,depthPass),sky=program(gl,skyVS,skyFS),marker=program(gl,markerVS,markerFS);
 const pins=gl.createBuffer(),points=gl.createVertexArray();
 gl.bindVertexArray(points);gl.bindBuffer(gl.ARRAY_BUFFER,pins);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
 let qty=0;
 function mark(list,level,sel,limit,maxZ){
  qty=0;
  if(!list)return 0;
  const pos=[];
  for(const q of list){
   const x=q>>10,y=q&7,z=(q>>3)&127,part=(x>>4)*(maxZ>>4)+(z>>4);
   if(y>=limit||(sel>=0&&part!==sel))continue;
   pos.push(x+.5,y+.9,z+.5)
  }
  if(!pos.length)return 0;
  gl.bindBuffer(gl.ARRAY_BUFFER,pins);gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from(pos),gl.DYNAMIC_DRAW);
  qty=pos.length/3;return qty
 }
 const side=print?2048:(innerWidth>670?1536:1024);
 const textures=[];
 function tex(index,linear=false){
  const t=gl.createTexture();textures.push(t);gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST);
  return t
 }
 const art=tex(0),mesh=tex(1),shade=tex(2,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,side,side,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
 const frame=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shade,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('阴影缓冲区不可用');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const batch=()=>{
  const vao=gl.createVertexArray(),vbo=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.enableVertexAttribArray(0);
  gl.vertexAttribIPointer(0,2,gl.UNSIGNED_INT,8,0);gl.vertexAttribDivisor(0,1);
  gl.bindVertexArray(null);
  const spans=new Uint32Array(7);
  return {
   upload(buf){
    spans.fill(0);
    if(buf.length>64000){
     const groups=new Uint32Array(7),sorted=new Uint32Array(buf.length);
     for(let i=1;i<buf.length;i+=2)spans[buf[i]>>>28]++;
     for(let i=1;i<groups.length;i++)groups[i]=groups[i-1]+2*spans[i-1];
     for(let i=0;i<buf.length;i+=2){
      const q=buf[i+1]>>>28,k=groups[q];sorted[k]=buf[i];sorted[k+1]=buf[i+1];groups[q]+=2
     }
     buf=sorted
    }else spans[0]=buf.length>>1;
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW)
   },
   draw(eye){
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    for(let i=0,k=0;i<7;i++){
     const n=spans[i];if(!n)continue;
     if(!i||eye[(i-1)>>1]*(i%2?1:-1)>-.00001){
      gl.vertexAttribIPointer(0,2,gl.UNSIGNED_INT,8,8*k);gl.drawArraysInstanced(gl.TRIANGLE_FAN,0,4,n)
     }
     k+=n
    }
    gl.bindVertexArray(null)
   },
   destroy(){gl.deleteVertexArray(vao);gl.deleteBuffer(vbo)}
  }
 };
 const main=batch(),glass=batch();
 let scene,shadeView,shadow,extent,center,proj,uv,range,foot,value;
 function artUpload(atlas){
  const {table,tableWidth,tableHeight,cv}=atlas;
  uv=[.125/cv.width,.125/cv.height];
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,art);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,3);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mesh);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16I,tableWidth,tableHeight,0,gl.RGBA_INTEGER,gl.SHORT,table);
  cv.width=cv.height=1
 }
 function config(p){
  p.use();p.int('uMesh',1);p.int('uArt',0);p.int('uDepth',2);
  p.vec('uTexel',uv);p.float('uShadowSize',side);p.mat('uSun',shadow);
  p.vec('uLight',shadeView.n);p.vec('uSky',value[0]);p.vec('uTint',value[1])
 }
 function sun(turn){
  shadeView=axes(turn+.87,.89);
  shadow=projection(shadeView,center,extent*.64,extent*.64,extent*1.38);
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
  gl.viewport(0,0,side,side);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(.95,1.);
  config(depth);depth.mat('uProj',shadow);main.draw(shadeView.n);gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 }
 function set(s,region,yaw){
  main.upload(s.opaque);glass.upload(s.clear);
  const [a,b,c,x,y,z]=s.box;
  range=[a,c,x,z];foot=b-.035;
  center=[(a+x)/2,(b+y)/2,(c+z)/2];extent=Math.hypot(x-a,y-b,z-c);
  value=palettes[region]||palettes.suburb;
  scene={bounds:s.bounds,box:s.box,width:s.width,depth:s.depth,blocks:s.blocks,quads:s.quads};
  sun(yaw)
 }
 function fit(camera,aspect,margin=.915,exact=false){
  const {u,v}=axes(camera.yaw,camera.pitch);
  const points=scene.bounds;let l=1e5,r=-1e5,b=1e5,t=-1e5;
  for(let i=0;i<points.length;i+=3){
   const x=points[i]-center[0],y=points[i+1]-center[1],z=points[i+2]-center[2];
   const h=x*u[0]+z*u[2],k=x*v[0]+y*v[1]+z*v[2];
   l=min(l,h);r=max(r,h);b=min(b,k);t=max(t,k)
  }
  const dx=(l+r)/2,dy=(b+t)/2;
  camera.panX=0;camera.panY=0;
  camera.focus=center.map((v0,i)=>v0+u[i]*dx+v[i]*dy);
  camera.size=max((r-l)/aspect,t-b,.8)*.5/margin;
  if(!exact){
   const [x,y,z,a,c,d]=scene.box;
   camera.size=max(camera.size,Math.hypot(a-x,d-z)*.5/aspect/.97)
  }
  camera.zoom=1
 }
 function draw(camera,selected=-1){
  if(!scene||gl.isContextLost())return;
  const w=canvas.width,h=canvas.height,fov=camera.size/camera.zoom;
  const view=axes(camera.yaw,camera.pitch),right=scale(view.u,fov*w/h),up=scale(view.v,fov);
  const origin=camera.focus.map((v,i)=>v+right[i]*camera.panX+up[i]*camera.panY);
  proj=projection(view,origin,fov*w/h,fov,extent*2);
  gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  config(sky);sky.vec('uEye',view.n);sky.vec('uOrigin',origin);sky.vec('uRight',right);sky.vec('uUp',up);sky.vec('uBounds',range);sky.float('uGround',foot);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  config(color);color.mat('uProj',proj);color.vec('uEye',view.n);color.float('uFocus',selected);
  const frame=camera.inspect;
  color.float('uCut',frame?clamp(camera.zoom/frame.zoom*1.4-.35,0,1):0);
  if(frame){color.vec('uInspect',frame.center);color.vec('uPadding',frame.padding)}
  color.float('uFog',extent);color.float('uRoof',scene.box[4]);color.vec('uCenter',[scene.width*.5,scene.depth*.5]);
  color.int('uGlass',0);main.draw(view.n);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  color.int('uGlass',1);
  // A glass depth prepass keeps consecutive panes from darkening in upload order.
  gl.colorMask(false,false,false,false);glass.draw(view.n);gl.colorMask(true,true,true,true);
  gl.depthFunc(gl.EQUAL);glass.draw(view.n);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);
  if(qty){
   gl.disable(gl.DEPTH_TEST);marker.use();marker.mat('uProj',proj);
   const pixels=canvas.width/max(1,canvas.clientWidth);
   marker.float('uPin',clamp(h/(fov*3),7*pixels,14*pixels));gl.bindVertexArray(points);gl.drawArrays(gl.POINTS,0,qty);gl.bindVertexArray(null)
  }
 }
 function dispose(){
  gl.bindVertexArray(null);gl.useProgram(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);main.destroy();glass.destroy();
  gl.deleteBuffer(pins);gl.deleteVertexArray(points);gl.deleteFramebuffer(frame);textures.forEach(x=>gl.deleteTexture(x));[color,depth,sky,marker].forEach(x=>gl.deleteProgram(x.p));
  canvas.width=canvas.height=1;scene=null;gl.getExtension('WEBGL_lose_context')?.loseContext()
 }
 // Project a local point through the same matrix as the visible floor.
 function project(x,y,z){
   return [0,1].map(i=>proj[i]*x+proj[4+i]*y+proj[8+i]*z+proj[12+i])
 }
 return {artUpload,set,sun,fit,draw,dispose,mark,project,get isLost(){return gl.isContextLost()},get stats(){return scene&&[scene.quads,scene.blocks]},get error(){return gl.getError()}}
}
function townViewer(canvas,print=false){
 const device=driver(canvas,print);
 let dead=false,rev=0,model=null,indices=null,lib=null,zone=null,style={},selected=-1,level=null,cut=6,cutMin=1,cutMax=6;
 const camera={yaw:-.65,pitch:.46,zoom:1,size:10,focus:[8,3,8],panX:0,panY:0};
 clearTimeout(expiry);openCount++;
 async function open(key,region,options={}){
  const version=++rev,alive=()=>!dead&&rev===version;
  const [refs,raw]=await Promise.all([cityLibrary(),readTown(key)]);
  if(!alive())return;
  const cell=townCells(raw),atlas=await buildAtlas(refs,cell.models,alive);
  if(!alive())return;
  model=cell;lib=refs;indices=atlas.indices;zone=region;style=options;
  device.artUpload(atlas);
  setFloor(null,true);
  return {floors:cell.floors,w:cell.w,d:cell.d,range:cell.range,ground:cell.ground,textures:atlas.texCount}
 }
 function reset(){
  if(!model)return;
  camera.inspect=null;
  const [a,b,c,x,y,z]=model.range,tall=(y-b)/max(z-c,x-a);
  camera.yaw=style.yaw??-.66;
  camera.pitch=level===null?(style.pitch??clamp(.55-tall*.13,.23,.58)):1.02;
  device.fit(camera,canvas.width/canvas.height,style.margin,print);
  if(!print&&level!==null){
   // Floors share a common origin so stairwells stay aligned as the user steps down.
   const view=axes(camera.yaw,camera.pitch),x=model.w,z=model.d;
   camera.focus=[x*.5,2.35,z*.5];
   camera.size=max((abs(view.u[0])*x+abs(view.u[2])*z)*canvas.height/canvas.width,(abs(view.v[0])*x+abs(view.v[2])*z+5*abs(view.v[1])))*.55;
  }
 }
 function setFloor(floorNo,force=false,height=null,extended=false){
  if(!model||dead||(!force&&level===floorNo))return;
  const prev=level;level=floorNo;
  if(level!==null){
   const {ground,grid,layer,h}=model,y=level*6+ground;
   cutMin=1;cutMax=min(extended?max(6,height):6,h-y);
   for(;cutMin<cutMax&&!grid.subarray((y+cutMin-1)*layer,(y+cutMin)*layer).some(Boolean);cutMin++);
   for(;cutMax>cutMin&&!grid.subarray((y+cutMax-1)*layer,(y+cutMax)*layer).some(Boolean);cutMax--);
   cut=clamp(height??(level===model.floors.at(-1)&&level>0?cutMax:3),cutMin,cutMax)
  }
  const surface=prepareSurface(model,lib,indices,level,style.soil||0,cut);
  device.set(surface,zone,style.yaw??-.66);
  if(height===null&&(force||prev===null||level===null))reset()
 }
 function dispose(){
  if(dead)return;
  dead=true;model=indices=lib=null;device.dispose();openCount--;
  if(!openCount)expiry=setTimeout(()=>{if(!openCount)reserves=null},print?90000:1400)
 }
 return {camera,reset,open,setFloor,dispose,project:device.project,get slice(){return [cutMin,cutMax,cut]},cut(n){if(level!==null&&n!==cut)setFloor(level,true,n)},get stats(){return device.stats},get error(){return device.error},
  fit(margin=.91,exact=false){if(model)device.fit(camera,canvas.width/canvas.height,margin,exact)},
  draw(){if(model&&!dead)device.draw(camera,selected)},sun:device.sun,
  mark(value){return device.mark(value&&level!==null?style.loot?.[level]:null,level,selected,cut,model.d)},
  select(n){selected=n},get ready(){return !!model},get level(){return level}}
}

// The route sheet is lazy and released with this viewer. A loot table may be
// placed in several unrelated chunks, or in several kinds of cabinet.
async function routeSheet(key){
 const [labels,rooms]=JSON.parse(new TextDecoder().decode(await readTown('routes')));
 return [labels,...(rooms[key]||[{},[]])]
}
function routeGuide(root,engine,stage,canvas,meta,labels,tables,sights,ops){
 const camera=engine.camera,opts={signal:ops.signal},groups=[],lookup=new Map();
 function add(code,pts,table,kind){
  const g={code,pts,table,kind,i:groups.length};
  groups.push(g);
  if(!kind)for(const pt of pts){
    const [x,y,z]=pt;lookup.set((y+512)*16384+128*x+z,[g,pt])
  }
 }
 for(const [code,rows]of Object.entries(tables)){
  const info=root.roomInfo?.(code);
  if(info)add(code,rows.slice().sort((a,b)=>abs(floor(a[1]/6))-abs(floor(b[1]/6))||a[1]-b[1]||a[0]-b[0]||a[2]-b[2]),info,false)
 }
 const decor=new Map();
 for(const pt of sights){
  if(!decor.has(pt[4]))decor.set(pt[4],[]);
  decor.get(pt[4]).push(pt)
 }
 for(const [code,rows]of decor)add(code,rows,null,true);
 if(!groups.length)return;
 const wrap=document.createElement('div');
 wrap.className='town-scout';wrap.dataset.noTranslate='';
 wrap.innerHTML=`<div class="town-picker"><button type="button" data-scout="back">‹</button>
 <select></select><button type="button" data-scout="next">›</button>
 <button type="button" data-scout="close" hidden>×</button></div>
 <div class="town-card" hidden><span class="town-icon"></span><span class="town-label" aria-live="polite"></span>
 <button type="button" data-scout="read"></button></div>`;
 const panel=root.querySelector('.town-panel');
 panel.insertBefore(wrap,panel.firstChild);
 const marker=document.createElement('i');
 marker.className='town-reticle';marker.setAttribute('aria-hidden','true');marker.hidden=true;stage.append(marker);
 const sel=wrap.querySelector('select'),card=wrap.querySelector('.town-card'),ico=wrap.querySelector('.town-icon');
 const label=wrap.querySelector('.town-label'),btn=k=>wrap.querySelector('[data-scout="'+k+'"]');
 let selected=null,point=0,tween=0,prev=null,xy=null;
 const text=(z,e)=>window.WZText?.label(z,e)||z;
 const small=(z,e)=>window.WZText?.lang==='en'?e:z;
 function fill(){
   btn('back').title=btn('back').ariaLabel=text('上一处','Previous location');
   btn('next').title=btn('next').ariaLabel=text('下一处','Next location');
   btn('close').title=btn('close').ariaLabel=text('退出特写','Leave close-up');
   sel.ariaLabel=text('选择要定位的物资或陈设','Locate loot or an interior feature');
   const choices=[new Option(text('定位物资与陈设','Find loot or decor'),'-1')];
   for(const kind of [false,true]){
    const tag=document.createElement('optgroup');
    tag.label=kind?text('建筑陈设','Interior details'):text('掉落表','Loot tables');
    for(const g of groups)if(g.kind===kind){
     const n=g.pts.length,info=g.table,ref=labels[g.pts[0][4]];
     const name=kind?text(ref[1],ref[2]):text(info.name,info.en);
     const pos=kind?'':(' · '+(info.part!=null?'#'+info.part+' ':'')+text(info.floor));
     tag.append(new Option(name+pos+(n>1?' ×'+n:''),g.i))
    }
    if(tag.children.length)choices.push(tag)
   }
   sel.replaceChildren(...choices);sel.value=String(selected?.i??-1);
   showInfo()
 }
 function showInfo(){
  const on=!!selected;
  card.hidden=btn('close').hidden=!on;
  if(!on){marker.hidden=true;return}
  const g=selected,p=g.pts[point];
   const [k,z,e,author]=labels[p[4]],n=point+1+' / '+g.pts.length;
   const name=k.includes(':painting/')?[p[5]+' × '+p[6],author].filter(Boolean).join(' · '):g.kind?'X '+p[0]+'　Y '+p[1]+'　Z '+p[2]:text(z,e);
  label.textContent=name;
   if(g.pts.length>1){const cnt=document.createElement('small');cnt.textContent=n;label.append(cnt)}
  ico.innerHTML=root.routeIcon?.(k,z)||'';ico.hidden=!ico.firstChild;
  const read=btn('read');read.hidden=g.kind;
  if(g.table){
   read.textContent=small('掉落','Loot')+' '+g.table.count+' ›';
   read.ariaLabel=text('查看掉落','View drops')+' · '+text(g.table.name,g.table.en);
   read.title=read.ariaLabel
  }
 }
 function cancel(){cancelAnimationFrame(tween);tween=0}
 ops.signal.addEventListener('abort',cancel,{once:true});
 function anchor(){
   if(!selected)return;
   const [x,y]=engine.project(...xy);
   marker.hidden=abs(x)>.97||abs(y)>.96;
   if(!marker.hidden){
    marker.style.left=((x+1)*50).toFixed(2)+'%';marker.style.top=((1-y)*50).toFixed(2)+'%'
   }
 }
 function approach(dest,skip){
   cancel();
   const start={...camera},t=performance.now();
   if(skip||matchMedia('(prefers-reduced-motion: reduce)').matches){
    Object.assign(camera,dest);ops.mark();return
   }
   const delta=(dest.yaw-start.yaw)%(PI*2),turn=delta>PI?delta-PI*2:delta<-PI?delta+PI*2:delta;
   function animate(now){
    const a=clamp((now-t)/385,0,1),s=a*a*(3-2*a),u=1-s;
    camera.yaw=start.yaw+s*turn;camera.pitch=start.pitch*u+dest.pitch*s;
    camera.focus=start.focus.map((n,i)=>n*u+dest.focus[i]*s);
    camera.panX=start.panX*u;camera.panY=start.panY*u;
    camera.zoom=start.zoom*Math.pow(dest.zoom/start.zoom,s);
    if(a===1){Object.assign(camera,dest);tween=0}
    else tween=requestAnimationFrame(animate);
    ops.mark()
   }
   tween=requestAnimationFrame(animate)
 }
 function focus(g,n=0,instant=false){
   if(!g||!g.pts[n])return;
   cancel();
   const p=g.pts[n],[x,y,z,dir,ref,w=1,h=1]=p;
   const art=labels[ref][0].includes(':painting/'),f=floor(y/6),base=y-6*f;
   const old=engine.level;
   if(!selected)prev=ops.capture();
   const different=selected&&(f!==old||Math.hypot(x-xy[0],z-xy[2])>8);
   selected=g;point=n;sel.value=String(g.i);
   ops.clear();
   const cut=base+h;
   engine.setFloor(f,true,cut,true);
   if(old!==f||different)engine.reset();
   const aspect=canvas.width/canvas.height,reach=art?max(w/aspect,h)*.76+1.05:max(1,1/aspect)*2.82;
   const zoom=clamp(camera.size/reach,1,110);
   const centre=[x+.5,base+h*.5,z+.5],yaw=dir===4?-.54:dir*PI/2;
   const pad=dir%2===0?[w*.5,h*.5,.5]:[.5,h*.5,w*.5];
   const dest={focus:centre.slice(),yaw:yaw+(art?0:.32),pitch:art?.105:.69,panX:0,panY:0,zoom};
   if(art){
    dest.focus[0]-=sin(yaw)*.445;dest.focus[2]-=cos(yaw)*.445
   }
   xy=[x+.5,base+(art?h+.19:1.04),z+.5];
   marker.classList.toggle('art',art);
   camera.inspect={center:centre,padding:pad,zoom};
   if(different){camera.focus=centre.slice();camera.zoom=max(1,zoom*.57);camera.yaw=dest.yaw-.32;camera.pitch=dest.pitch+.17}
   showInfo();ops.sync();
   approach(dest,instant)
 }
 function find(code){
   const g=groups.find(g=>g.code===code);if(g)focus(g)
 }
 function shift(v){
   if(!selected){const g=v>0?groups[0]:groups.at(-1);focus(g,v>0?0:g.pts.length-1);return}
   const i=point+v;
   if(i>=0&&i<selected.pts.length){focus(selected,i);return}
   const g=groups[(groups.length+v+selected.i)%groups.length];
   focus(g,v>0?0:g.pts.length-1)
 }
 function stop(restore=false){
   cancel();
   if(!selected)return;
   const had=prev;
   selected=null;prev=null;xy=null;sel.value='-1';camera.inspect=null;
   showInfo();ops.restore(had,restore);ops.sync()
 }
 function hit(clientX,clientY){
   if(selected||engine.level===null)return false;
   const rect=canvas.getBoundingClientRect(),points=meta.loot?.[engine.level]||[];
   let best=window.matchMedia('(pointer: coarse)').matches?20:14,out;
   const selectedPart=ops.part();
   for(const code of points){
     const x=code>>10,z=(code>>3)&127,y=code&7;
     if(y>=engine.slice[2]||(selectedPart>=0&&(x>>4)*(meta.depth>>4)+(z>>4)!==selectedPart))continue;
     const [u,v]=engine.project(x+.5,y+.9,z+.5);
     const d=Math.hypot((u+1)*rect.width*.5+rect.left-clientX,(1-v)*rect.height*.5+rect.top-clientY);
     if(d>best)continue;
     const l=lookup.get((6*engine.level+y+512)*16384+128*x+z);
     if(l){best=d;out=l}
   }
   if(!out)return false;
   focus(out[0],out[0].pts.indexOf(out[1]));return true
 }
 sel.onchange=()=>+sel.value<0?stop(true):focus(groups[+sel.value]);
 btn('close').onclick=()=>stop(true);
 btn('back').onclick=()=>shift(-1);
 btn('next').onclick=()=>shift(1);
 btn('read').onclick=()=>{if(selected?.table)root.dispatchEvent(new CustomEvent('town-room',{detail:selected.code}))};
 window.addEventListener('wz-display',fill,opts);
 fill();
 return {anchor,find,stop,hit,cancel,refit(){if(selected)focus(selected,point,true)},get active(){return !!selected}}
}

const busyKeys=new Set(['+','=','-','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','PageUp','PageDown']);
function floorLabel(n,last){
 if(n===null)return '整栋外观';
 if(n<0)return '地下 '+(-n)+' 层';
 if(n===0)return '地面层';
 return (n===last?'顶部':'正 '+n+' 层')+' · +'+n*6+' 格'
}
customElements.define('wz-building',class extends HTMLElement{
 connectedCallback(){
  if(this._entry)return;
  const key=this.dataset.key,meta=window.WZ_DISTRICT[key],region=this.dataset.region;
  if(!meta)return;
  const entry=this._entry=new AbortController(),opts={signal:entry.signal};
  const root=this,q=s=>root.querySelector(s),live=()=>root.isConnected&&!entry.signal.aborted;
  const img='../Images/web/district/'+key+'.webp';
  const parts=JSON.parse(this.dataset.parts||'[]');
  const layers=meta.basement>0||meta.height+meta.soil>6||!!meta.loot;
  let pins=this.dataset.pins==='1';
  root.innerHTML=`<div class="town-stage">
    <img alt="" src="`+img+`" decoding="async" class="town-load"><canvas tabindex="0" aria-label="拖动旋转，滚轮缩放。方向键转动，Home 复位，PageUp 和 PageDown 切换楼层"></canvas>
    <div class="town-wait" role="status">正在读取方块…</div>
    <div class="town-osd"><span class="town-coord"></span><span class="town-scale"></span></div>
    <label class="town-depth" hidden>剖切 <input aria-label="保留的方块高度" type="range" min="1" max="6" step="1"><output>3 格</output></label>
    <button type="button" data-town="spots" hidden>物资点</button>
    <div class="town-controls">
    <button type="button" data-town="more" title="放大" aria-label="放大">＋</button>
    <button type="button" data-town="less" title="缩小" aria-label="缩小">−</button>
    <button type="button" data-town="top">俯看</button>
    <button type="button" data-town="reset">复位</button></div></div>
    <div class="town-panel">
    <div class="town-floor" hidden><button data-town="outside" type="button">外观</button><button data-town="down" aria-label="下一层" type="button">▼</button><select aria-label="查看楼层"></select><button data-town="up" aria-label="上一层" type="button">▲</button></div>
    <div class="town-parts" hidden><label>标记</label><select aria-label="标记有掉落的区块"></select><button data-town="loot" type="button">查掉落 ›</button></div>
    <div class="town-foot"><span>拖动旋转 · 双指缩放平移 · 双击特写</span><span>5.11.23 · 失落城市</span></div></div>`;
  const stage=q('.town-stage'),canvas=q('canvas'),status=q('.town-wait'),floorBox=q('.town-floor'),chunkBox=q('.town-parts');
  const select=floorBox.querySelector('select'),partSel=chunkBox.querySelector('select');
  const which=s=>q('[data-town="'+s+'"]');
  const title=(a,b)=>window.WZText?.label(a,b)||a;
  const narrow=(a,b)=>window.WZText?.lang==='en'?b:a;
  const toolbar={
    reset:['复位','Reset','M4 5v6h6M4 10a8 8 0 1 1 1 6'],
    top:['俯看','Top view','M3 3h18v18H3zM3 12h18M12 3v18'],
    outside:['整栋外观','Exterior','M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5M12 12v10'],
    more:['放大','Zoom in','M4 12h16M12 4v16'],less:['缩小','Zoom out','M4 12h16']
  };
  for(const [id,[a,b,path]]of Object.entries(toolbar)){
   const btn=which(id);btn.dataset.noTranslate='';
   btn.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="'+path+'"/></svg>'+
    (['top','reset','outside'].includes(id)?'<span></span>':'')
  }
  function localControls(){
   for(const [id,[a,b]]of Object.entries(toolbar)){
    const btn=which(id);btn.ariaLabel=btn.title=title(a,b);
    const el=btn.querySelector('span');if(el)el.textContent=narrow(id==='outside'?'外观':a,b)
   }
   const depth=q('.town-depth');
   depth.dataset.noTranslate='';depth.firstChild.nodeValue=narrow('剖切','Cut');
   depth.querySelector('input').ariaLabel=title('保留的方块高度','Visible layers');
   which('loot').dataset.noTranslate='';which('loot').textContent=narrow('查掉落 ›','Loot ›');
   for(const el of [q('.town-coord'),which('spots'),select,partSel])el.dataset.noTranslate='';
  }
  localControls();
  let engine,camera,frame=0,dots=new Map(),drag=null,values=[],last=0,selected=-1,gesture=null,prevClick=null,watch=null,detachSize,fullScale=1,levelFrame=0,latest=null;
  let effective=1,guide;
  function fail(e){
   if(!live())return;
   console.warn('建筑外观',e);
   root.classList.remove('town-ready');root.classList.add('town-still');
   stage.appendChild(status);status.textContent='当前显示高清外观图';
   const retry=document.createElement('button');retry.type='button';retry.textContent='重载 3D';
   retry.onclick=()=>{root.disconnectedCallback();root.connectedCallback()};status.appendChild(retry);
   root.querySelector('.town-foot span').textContent='可关闭窗口继续查看建筑资料';
  }
  function resize(refit=false){
   if(!live()||!stage.clientWidth)return;
   const w=stage.clientWidth,h=stage.clientHeight;
   fullScale=(window.WZPrefs?.ratio(min(window.devicePixelRatio||1,1450/w,1320/h,sqrt(1450000/(w*h))),w,h,1)??min(window.devicePixelRatio||1,1450/w,1320/h,sqrt(1450000/(w*h))));
   const s=effective*fullScale,nw=max(1,round(w*s)),nh=max(1,round(h*s));
   if(nw!==canvas.width||nh!==canvas.height){
    const was=canvas.width/canvas.height;
    canvas.width=nw;canvas.height=nh;
    if(engine?.ready&&refit&&abs(was-w/h)>.05){
     if(guide?.active)guide.refit();else engine.fit()
    }
   }
  }
  function paint(){
   frame=0;if(!live()||!engine?.ready)return;
   engine.draw();root.drawLandmark?.(engine);guide?.anchor();q('.town-scale').textContent=camera.zoom>=2?+(camera.zoom.toFixed(1))+'×':round(camera.zoom*100)+'%'
  }
  function mark(){if(live()&&!frame)frame=requestAnimationFrame(paint)}
  function sync(){
   const f=engine.level,ix=values.indexOf(f);
   select.value=f===null?'outside':String(f);
   which('up').disabled=f===null?!values.includes(0)&&!values.some(v=>v>0):ix>=values.length-1;
   which('down').disabled=f===null?!values.length:ix<=0;
   const spot=which('spots'),n=engine.mark(pins);
   spot.hidden=f===null||!meta.loot?.[f]||guide?.active===true;
   spot.setAttribute('aria-pressed',pins?'true':'false');
   spot.ariaLabel=spot.title=pins?title('隐藏物资点','Hide loot markers'):title('显示物资点','Show loot markers');
   spot.textContent=pins?String(n):narrow('物资','Loot');
   if(pins&&n===0&&!spot.hidden)spot.title=title('当前切面无标记','No markers in this cut');
   which('outside').setAttribute('aria-pressed',f===null?'true':'false');
   const [lo,hi,v]=engine.slice,depth=q('.town-depth input');
   depth.parentNode.hidden=f===null||lo>=hi||guide?.active===true;depth.min=lo;depth.max=hi;depth.value=v;
   q('.town-depth output').textContent=v+' / '+hi;
   const zone=selected>=0?'#'+selected+' · ':'';
   q('.town-coord').textContent=zone+(f===null?meta.width+' × '+meta.depth:f<0?'B'+(-f):f===0?narrow('地面层','Ground'):narrow('正 '+f+' 层','F'+f));
   mark()
  }
  function jump(n){
   if(n!==null&&!values.includes(n))return;
   if(guide?.active)guide.stop();
   latest=n;if(levelFrame)return;
   levelFrame=requestAnimationFrame(()=>{
    levelFrame=0;if(!live())return;
    try{engine.setFloor(latest);sync()}catch(e){fail(e)}
   })
  }
  function step(dir){
   const v=levelFrame?latest:engine.level;
   if(v===null){
    const base=values.includes(0)?values.indexOf(0):0;
    jump(values[max(0,base+(dir<0?-1:0))])
   }else jump(values[clamp(values.indexOf(v)+dir,0,values.length-1)])
  }
  function zoom(value,u=0,v=0){
   guide?.cancel();
   const z=clamp(value,.62,guide?.active?max(12,(camera.inspect?.zoom||1)*3):12),k=z/camera.zoom;
   camera.panX=clamp((camera.panX+u)*k-u,-z*1.35,z*1.35);
   camera.panY=clamp((camera.panY+v)*k-v,-z*1.35,z*1.35);
   camera.zoom=z;mark()
  }
  function coords(x,y){
   const rect=canvas.getBoundingClientRect();
   return [(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height]
  }
  function rotate(dx,dy){
   guide?.cancel();
   camera.yaw+=dx;camera.pitch=clamp(camera.pitch+dy,.05,PI/2-.001);mark()
  }
  function measure(){
   const [a,b]=Array.from(dots.values());
   return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:a
  }
  function begin(e){
   if(!engine.ready||dots.size>1||e.button>2)return;
   guide?.cancel();
   e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   dots.set(e.pointerId,{x:e.clientX,y:e.clientY});
   drag=measure();drag.pan=!!(e.shiftKey||e.button>0);
   gesture=dots.size===1?{x:e.clientX,y:e.clientY,time:performance.now(),moved:false}:null;
   canvas.classList.add('moving')
  }
  function move(e){
   if(!dots.has(e.pointerId))return;
   e.preventDefault();dots.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const m=measure(),dx=(m.x-drag.x)/canvas.clientWidth,dy=(m.y-drag.y)/canvas.clientHeight;
   if(gesture&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>4)gesture.moved=true;
   if(dots.size===2||drag.pan){
    if(dots.size===2&&m.d>2&&drag.d>2)zoom(camera.zoom*m.d/drag.d,...coords(drag.x,drag.y));
    camera.panX=clamp(camera.panX-dx*2,-camera.zoom*1.35,camera.zoom*1.35);
    camera.panY=clamp(camera.panY+dy*2,-camera.zoom*1.35,camera.zoom*1.35);
    mark()
   }else rotate(-dx*4,dy*2.5);
   m.pan=drag.pan;drag=m
  }
  function end(e){
   if(!dots.delete(e.pointerId))return;
   if(gesture&&!gesture.moved&&e.type==='pointerup'&&performance.now()-gesture.time<360&&e.button===0){
    if(pins&&guide?.hit(e.clientX,e.clientY))prevClick=null;
    else if(prevClick&&gesture.time-prevClick.time<380&&Math.hypot(prevClick.x-gesture.x,prevClick.y-gesture.y)<28){
     if(guide?.active)guide.stop();
     if(camera.zoom>1.45)engine.fit();else zoom(2.4,...coords(e.clientX,e.clientY));mark();prevClick=null
    }else prevClick=gesture
   }
   gesture=null;drag=measure();
   if(!dots.size)canvas.classList.remove('moving')
  }
  async function boot(){
   root.classList.remove('town-still');
   const detail=routeSheet(key).catch(e=>{console.warn('建筑定位',e);return null});
   resize();engine=townViewer(canvas);camera=engine.camera;
   const m=await engine.open(key,region,meta);
   if(!live()||!m)return;
   values=m.floors;last=values.at(-1);
   const names=()=>{
    const cur=engine.level;
    select.replaceChildren(new Option(title('整栋外观','Exterior'),'outside'));
    for(const n of [...values].reverse())select.add(new Option(title(floorLabel(n,last),n<0?'B'+(-n):n===0?'Ground':(n===last?'Top':'F'+n)+' · +'+(n*6)),''+n));
    select.value=cur===null?'outside':String(cur);
    if(parts.length){
     partSel.replaceChildren(new Option(title('全部区块','All chunks'),'-1'));
     for(const [i,n]of parts)partSel.add(new Option('#'+i+' · '+n+' '+narrow('容器',n===1?'container':'containers'),''+i));
     partSel.value=String(selected)
    }
   };
   names();
   window.addEventListener('wz-display',()=>{localControls();names();sync()},opts);
   select.onchange=()=>jump(select.value==='outside'?null:+select.value);
   floorBox.hidden=!layers||!values.length;
   if(parts.length){
    chunkBox.hidden=false;
    partSel.onchange=()=>{const n=+partSel.value;guide?.stop();partSel.value=String(n);selected=n;engine.select(selected);sync()};
   }
   let cut=0;
   q('.town-depth input').oninput=e=>{
    cut=+e.target.value;
    if(levelFrame)return;
    levelFrame=requestAnimationFrame(()=>{levelFrame=0;if(live()){engine.cut(cut);sync()}})
   };
   if(thisNode.dataset.floor&&values.includes(+thisNode.dataset.floor))engine.setFloor(+thisNode.dataset.floor);
   if(thisNode.dataset.part&&parts.some(([n])=>n===+thisNode.dataset.part)){
    selected=+thisNode.dataset.part;partSel.value=String(selected);engine.select(selected)
   }
   root.focusLandmark?.(engine,partSel);
   if(!parts.length&&root.dataset.from==='region'){
    chunkBox.hidden=false;partSel.hidden=true;chunkBox.querySelector('label').textContent='搜刮资料'
   }
   root.addEventListener('click',e=>{
    const key=e.target.closest('[data-town]')?.dataset.town;
    if(!key)return;
    if(['locate','reset','top','loot'].includes(key))guide?.stop();
    if(key==='locate'){root.focusLandmark?.(engine,partSel);sync()}
    if(key==='reset'){engine.reset();mark()}
    if(key==='top'){camera.pitch=PI/2-.001;camera.yaw=0;engine.fit();mark()}
    if(key==='more'||key==='less')zoom(camera.zoom*(key==='more'?1.35:1/1.35));
    if(key==='spots'){pins=!pins;sync()}
    if(key==='outside')jump(null);
    if(key==='up'||key==='down')step(key==='up'?1:-1);
    if(key==='loot')root.dispatchEvent(new CustomEvent('town-select',{detail:selected}))
   },opts);
   canvas.addEventListener('keydown',e=>{
    if(!busyKeys.has(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='Home'){guide?.stop();engine.reset()}else if(e.key==='PageUp'||e.key==='PageDown')step(e.key==='PageUp'?1:-1);
    else if(e.key.startsWith('Arrow'))rotate(e.key==='ArrowRight'?.13:e.key==='ArrowLeft'?-.13:0,e.key==='ArrowUp'?.10:e.key==='ArrowDown'?-.10:0);
    else zoom(camera.zoom*(e.key==='-'?.82:1.2));mark()
   },opts);
   canvas.addEventListener('pointerdown',begin,opts);canvas.addEventListener('pointermove',move,opts);
   for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end,opts);
   canvas.addEventListener('contextmenu',e=>e.preventDefault(),opts);
   canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(camera.zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?14:1),-130,130)*.00175),...coords(e.clientX,e.clientY))},{...opts,passive:false});
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(live())fail(Error('显存已重置'))},opts);
   sync();paint();root.classList.add('town-ready');status.remove();
   watch=new ResizeObserver(()=>{resize(true);mark()});watch.observe(stage);detachSize=window.WZPrefs?.track(stage,()=>{resize(false);mark()});
   root.dataset.ready='1';root.dataset.quads=engine.stats[0]
   const extra=await detail;
   if(!extra||!live())return;
   const ops={
    signal:entry.signal,mark,sync,part:()=>selected,
    capture:()=>({pins,selected,level:engine.level,cut:engine.slice[2],camera:{...camera,focus:camera.focus.slice()}}),
    clear(){
     cancelAnimationFrame(levelFrame);levelFrame=0;selected=-1;partSel.value='-1';engine.select(-1);pins=false;
    },
    restore(prev,back){
     const f=back?prev.level:engine.level;
     pins=prev.pins;selected=prev.selected;partSel.value=String(selected);engine.select(selected);
     engine.setFloor(f,true,back&&f!==null?prev.cut:null);
     if(back)Object.assign(camera,prev.camera);else engine.reset()
    }
   };
   guide=routeGuide(root,engine,stage,canvas,meta,...extra,ops);
   if(root.dataset.bin)guide?.find(root.dataset.bin);
   root.dataset.routed=String(!!guide)
  }
  const thisNode=root;
  this._stop=()=>{entry.abort();cancelAnimationFrame(frame);cancelAnimationFrame(levelFrame);detachSize?.();watch?.disconnect();dots.clear();engine?.dispose();engine=null;root.removeAttribute('data-ready')};
  boot().catch(fail)
 }
 disconnectedCallback(){this._stop?.();this._stop=this._entry=null}
});

if(window.WZCityProof)window.WZTown=townViewer;
})();
