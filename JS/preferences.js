/* A single set of preferences shared with the embedded garage and 3-D demonstrations. */
(()=>{
 'use strict';
 if(window.WZPrefs)return;
 const doc=document,root=doc.documentElement;
 const read=(key,def)=>{try{return localStorage.getItem('wz_'+key)||def}catch{return def}};
 const write=(key,value)=>{try{localStorage.setItem('wz_'+key,String(value))}catch{}};
 const choices={lang:['zh','both','en'],face:['pixel','system'],quality:['auto','lite','balanced','high']};
 const params=new URLSearchParams(location.search);
 let host=params.get('atlaslang');
 try{host||=JSON.parse(window.name||'{}').atlasLanguage}catch{}
 const forced=['zh','en','both'].includes(host)?host:null;
 const defaults={lang:'zh',size:100,face:'pixel',quality:'auto'};
 const state={...defaults};
 const bounded=(n,a,b)=>Math.min(b,Math.max(a,n));
 function normalize(key,v){
  if(key==='size')return bounded(Math.round((+v||100)/5)*5,90,145);
  return choices[key]?.includes(v)?v:defaults[key]
 }
 for(let k of Object.keys(state))state[k]=normalize(k,read(k,defaults[k]));
 if(forced||params.has('lang'))state.lang=normalize('lang',forced||params.get('lang'));
 const connection=navigator.connection,save=!!connection?.saveData;
 const ram=navigator.deviceMemory||0,cores=navigator.hardwareConcurrency||0;
 const mobile=matchMedia('(pointer:coarse)').matches||/Android|iP(hone|ad|od)/.test(navigator.userAgent);
 function automatic(){
   if(save||(ram&&ram<=3)||(cores&&cores<=4))return 'lite';
   if(!mobile&&ram>=8&&cores>=10&&matchMedia('(min-width:1150px)').matches)return 'high';
   return 'balanced'
 }
 const modes={
  lite:{limit:575000,max:1.12,shadow:512,antialias:false,blur:0},
  balanced:{limit:1480000,max:1.75,shadow:1024,antialias:true,blur:1},
  high:{limit:3100000,max:2.5,shadow:2048,antialias:true,blur:1}
 };
 const profile=()=>state.quality==='auto'?automatic():state.quality;
 const detail=()=>modes[profile()];
 function ratio(base,w,h,weight=1){
   if(!w||!h)return base;
   const p=profile(),m=modes[p];
   const cap=Math.sqrt(m.limit/Math.max(1,w*h*weight));
   const request=p==='high'?Math.min(Math.max((devicePixelRatio||1),1.24),base*1.46):base;
   return Math.max(.28,Math.min(request,m.max,cap))
 }
 function shadow(n){return Math.min(n,detail().shadow)}
 const callbacks=new Set(),watch=new WeakMap();
 function track(el,fn){
  if(!el||!fn)return;
  const row={el,fn};
  if(!watch.has(el))watch.set(el,new Set());
  watch.get(el).add(row);
  const ref=typeof WeakRef==='function'?new WeakRef(row):{deref:()=>row};
  callbacks.add(ref);
  return ()=>{callbacks.delete(ref);watch.get(el)?.delete(row)}
 }
 let resize=0;
 function refresh(){
   if(resize)return;
   resize=requestAnimationFrame(()=>{
    resize=0;
    for(let ref of callbacks){
     const row=ref.deref();
     if(!row?.el.isConnected){callbacks.delete(ref);continue}
     try{row.fn()}catch{}
    }
    window.dispatchEvent(new Event('resize'))
   })
 }
 function relay(){
   const target=doc.querySelector('#garage-frame iframe')?.contentWindow;
   if(target)target.postMessage({type:'wz-display',state:{...state}},'*')
 }
 function styles(){
   root.dataset.lang=state.lang;root.lang=state.lang==='en'?'en':'zh-CN';
   root.dataset.face=state.face;root.dataset.quality=profile();root.dataset.scale=String(state.size);
   root.style.setProperty('--wz-k',String(state.size/100));
   root.style.setProperty('--wz-ratio',String(state.size/100));
   root.style.setProperty('--wz-font',state.face==='pixel'?'"Fusion Pixel","Microsoft YaHei",monospace':'system-ui,"Microsoft YaHei","PingFang SC",sans-serif');
 }
 function apply(incoming,persist=true){
   const dirty=[];
   for(const k of Object.keys(state))if(Object.hasOwn(incoming,k)){
     const val=normalize(k,incoming[k]);
     if(val===state[k])continue;
     state[k]=val;dirty.push(k);if(persist)write(k,val)
   }
   if(!dirty.length)return;
   styles();window.WZText?.sync?.();
   dispatchEvent(new CustomEvent('wz-display',{detail:{...state,dirty}}));
   relay();if(dirty.some(k=>k!=='lang'))refresh()
 }
 styles();
 // Film quality is per player. Never overwrite a saved choice or the garage settings.
 function filmBudget(gl,resize,T){
  const maxLevel=()=>profile()==='high'?3:profile()==='balanced'?2:1;
  let selected=state.quality,level=maxLevel(),start=0,count=0,fast=0,fence;
  function reset(){start=count=fast=0}
  function release(){if(fence){gl.deleteSync(fence);fence=null}}
  function begin(forced){
   if(forced)reset();
   // Never wait synchronously or enqueue more film frames behind a busy GPU.
   if(fence&&!forced&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return false;
   release();
   if(forced||selected!=='auto')return true;
   const now=performance.now();
   if(!start){start=now;return true}
   const elapsed=now-start;
   ++count;
   if(elapsed<850||count<2)return true;
   const ms=elapsed/count;
   fast=ms<23?fast+1:0;
   const next=ms>38?Math.max(0,level-(ms>70?2:1)):fast>=5?Math.min(maxLevel(),level+1):level;
   count=0;start=now;
   if(next!==level){level=next;reset();resize(false)}
   return true
  }
  // Large static box batches span entire sets. When shadows are off, camera
  // culling cannot remove an off-screen caster needed by a visible surface.
  const batches=[],clip=new T.Matrix4(),frustum=new T.Frustum();
  let clipped=false;
  function boxes(mesh){
   if(mesh.count<96||mesh.material.transparent)return;
   const source=mesh.instanceMatrix.array.slice(),spheres=new Float32Array(mesh.count*4);
   const box=new T.Sphere(),matrix=new T.Matrix4();
   if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
   for(let i=0;i<mesh.count;i++){
    matrix.fromArray(source,i*16);
    box.copy(mesh.geometry.boundingSphere).applyMatrix4(matrix);
    box.center.toArray(spheres,i*4);spheres[i*4+3]=box.radius
   }
   batches.push({mesh,source,spheres,box})
  }
  function cull(renderer,camera,fine){
   const enabled=level===0&&!fine;
   renderer.shadowMap.enabled=!enabled;
   if(!enabled&&!clipped)return;
   clipped=enabled;
   if(enabled)camera.updateMatrixWorld();
   for(const {mesh,source,spheres,box} of batches){
    const attr=mesh.instanceMatrix;
    if(!enabled){
     attr.array.set(source);mesh.count=source.length/16;attr.needsUpdate=true;
     continue
    }
    let parent=mesh;
    while(parent&&parent.visible)parent=parent.parent;
    if(parent)continue;
    mesh.updateWorldMatrix(true,false);
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    frustum.setFromProjectionMatrix(clip);
    let count=0;
    for(let i=0;i<spheres.length;i+=4){
     box.center.fromArray(spheres,i);box.radius=spheres[i+3];
     if(!frustum.intersectsSphere(box))continue;
     for(let k=0;k<16;k++)attr.array[count*16+k]=source[i*4+k];
     count++
    }
    mesh.count=count;attr.needsUpdate=true
   }
  }
  return {begin,reset,release,boxes,cull,
   end(){if(gl.fenceSync)fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)},
   get level(){return level},
   ratio(base,w,h){
    if(selected!==state.quality){selected=state.quality;level=maxLevel();reset()}
    if(selected!=='auto')return ratio(base,w,h);
    level=Math.min(level,maxLevel());
    return Math.min(base,Math.sqrt([155000,330000,610000,990000][level]/(w*h)))
   },
   shadow(base){return selected==='auto'?Math.min(base,[256,384,512,1024][level]):shadow(base)},
   cadence(normal){return Math.max(normal,[.45,.24,.15,0][level])}
  }
 }
 function watchFilm(canvas,stop,signal){
  if(!window.IntersectionObserver)return;
  const observer=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)stop()
  });
  observer.observe(canvas);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
 }
 const api=window.WZPrefs={filmBudget,watchFilm,state,defaults,apply,profile,detail,ratio,shadow,track,refresh,relay,
   get balanced(){return profile()==='balanced'},get light(){return profile()==='lite'},
   get high(){return profile()==='high'},get mobile(){return mobile}};
 window.addEventListener('message',e=>{
  if(window!==parent&&e.source===parent&&e.data?.type==='wz-display'&&e.data.state)apply(e.data.state,false);
  if(e.source&&e.source===doc.querySelector('#garage-frame iframe')?.contentWindow&&e.data?.type==='wz-display-ready')relay()
 });
 if(window!==parent)parent.postMessage({type:'wz-display-ready'},'*');
 window.addEventListener('storage',e=>{
  if(!e.key?.startsWith('wz_'))return;
  const k=e.key.slice(3);if(Object.hasOwn(state,k))apply({[k]:e.newValue??defaults[k]},false)
 });
 window.addEventListener('pageshow',ev=>{
   if(ev.persisted)apply(Object.fromEntries(Object.keys(state).map(k=>[k,read(k,defaults[k])])),false)
 });
})();
