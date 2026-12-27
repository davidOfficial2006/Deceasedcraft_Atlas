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
  let selected=state.quality,level=maxLevel(),start=0,count=0,longest=0,last=0,fast=0,slow=0;
  const queue=[];
  function reset(){start=last=count=longest=fast=slow=0}
  function release(){while(queue.length)gl.deleteSync(queue.shift())}
  function begin(forced){
   if(forced){reset();release();return true}
   // Let the GPU finish the preceding frame while the CPU prepares the next.
   // If both slots are occupied, keep the audio clock and skip only this draw.
   if(queue.length===2){
    if(gl.clientWaitSync(queue[0],0,0)===gl.TIMEOUT_EXPIRED)return false;
    gl.deleteSync(queue.shift())
   }
   if(selected!=='auto')return true;
   const now=performance.now();
   if(!start){start=last=now;return true}
   longest=Math.max(longest,now-last);last=now;
   const elapsed=now-start;
   if(++count<3||elapsed<900)return true;
   // Discard one transient shader/scene upload. At a 30 Hz cap a steady
   // 33 ms interval is sufficient to climb back to the original quality.
   const ms=(elapsed-longest)/(count-1);
   fast=ms<35?fast+1:0;
   slow=ms>39?slow+1:0;
   const next=slow>=2?Math.max(0,level-1):fast>=4?Math.min(maxLevel(),level+1):level;
   count=longest=0;start=now;
   if(next!==level){level=next;reset();resize(false)}
   return true
  }
  // Only opaque, fixed batches register here. Restore the full set for
  // shadow passes, since offscreen blocks can cast a visible shadow.
  const batches=[],clip=new T.Matrix4(),matrixView=new T.Matrix4(),frustum=new T.Frustum();
  function boxes(mesh){
   if(mesh.count<96||mesh.material.transparent||Array.isArray(mesh.material))return;
   const source=mesh.instanceMatrix.array.slice(),spheres=new Float32Array(mesh.count*4);
   const box=new T.Sphere(),matrix=new T.Matrix4();
   if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
   for(let i=0;i<mesh.count;i++){
    matrix.fromArray(source,i*16);
    box.copy(mesh.geometry.boundingSphere).applyMatrix4(matrix);
    box.center.toArray(spheres,i*4);spheres[i*4+3]=box.radius
   }
   const indices=new Uint32Array(mesh.count);
   for(let i=0;i<indices.length;i++)indices[i]=i;
   batches.push({mesh,source,spheres,box,indices})
  }
  function visible(node){
   while(node&&node.visible)node=node.parent;
   return !node
  }
  function cull(renderer,camera,fine){
   camera.updateMatrixWorld();
   clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   for(const {mesh,source,spheres,box,indices} of batches){
    if(!visible(mesh))continue;
    const attr=mesh.instanceMatrix;
    if(fine||(renderer.shadowMap.needsUpdate&&mesh.castShadow)){
     if(mesh.count!==indices.length){
      attr.array.set(source);mesh.count=indices.length;attr.needsUpdate=true;
      for(let i=0;i<indices.length;i++)indices[i]=i
     }
     continue
    }
    mesh.updateWorldMatrix(true,false);
    frustum.setFromProjectionMatrix(matrixView.multiplyMatrices(clip,mesh.matrixWorld));
    let count=0,dirty=false;
    for(let j=0;j<indices.length;j++){
     const i=j*4;
     box.center.fromArray(spheres,i);box.radius=spheres[i+3];
     if(!frustum.intersectsSphere(box))continue;
     if(indices[count]!==j){
      indices[count]=j;dirty=true;
      for(let k=0;k<16;k++)attr.array[count*16+k]=source[j*16+k]
     }
     count++
    }
    mesh.count=count;
    if(dirty)attr.needsUpdate=true
   }
  }
  // Repeated props (street lamps, debris, machinery) can have animated
  // parents. Keep their transforms and visibility, draw equal cubes together.
  function prepare(scene,stage,cube,hold){
   const groups=[];
   for(const root of stage){
    const update=root.updateMatrixWorld;
    root.updateMatrixWorld=function(force){if(this.visible)update.call(this,force)};
    const props=new Map();
    root.traverse(o=>{
     if(o.geometry!==cube||o.children.length||o.layers.mask!==1||o.renderOrder||
        o.isSkinnedMesh||o.instanceColor||o.instanceMatrix?.count>16||o.customDepthMaterial)return;
     const m=o.material;
     if(!m.isMeshLambertMaterial||m.transparent||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return;
     const key=m.id*4+2*o.castShadow+Number(o.receiveShadow);
     if(!props.has(key))props.set(key,[]);
     props.get(key).push(o)
    });
    for(const nodes of props.values()){
     if(nodes.length<8)continue;
     const n=nodes.reduce((a,o)=>a+(o.isInstancedMesh?o.instanceMatrix.count:1),0);
     const batch=hold(new T.InstancedMesh(cube,nodes[0].material,n));
     batch.castShadow=nodes[0].castShadow;batch.receiveShadow=nodes[0].receiveShadow;
     batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
     scene.add(batch);groups.push({root,nodes,batch})
    }
   }
   if(!groups.length)return;
   const local=new T.Matrix4(),world=new T.Matrix4();
   // Three has already updated the world matrices here, before either pass.
   scene.onBeforeRender=(renderer,_,camera)=>{
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {root,nodes,batch} of groups){
     batch.visible=false;
     if(!root.visible)continue;
     let n=0;
     const shadows=renderer.shadowMap.needsUpdate&&batch.castShadow;
     for(const o of nodes){
      if(o.material!==batch.material){o.layers.enable(0);continue}
      o.layers.disableAll();
      if(!visible(o)||(!shadows&&!frustum.intersectsObject(o)))continue;
      if(!o.isInstancedMesh){batch.setMatrixAt(n++,o.matrixWorld);continue}
      for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,local);batch.setMatrixAt(n++,world.multiplyMatrices(o.matrixWorld,local))
      }
     }
     batch.count=n;batch.visible=n>0;
     if(n)batch.instanceMatrix.needsUpdate=true
    }
   }
  }
  // Split the two depth passes across different frames. Cuts, seeks,
  // newly allocated maps and frame export still refresh both immediately.
  let sunAt=-1,keyAt=-1;
  function shadows(renderer,sun,key,time,interval,force){
   const a=sun.shadow,b=key.shadow;
   a.autoUpdate=b.autoUpdate=false;
   const full=force||!a.map||!b.map||time<sunAt||time<keyAt;
   const period=Math.max(interval,[.32,.20,.135,0][level]);
   // If a frame took longer than an entire cycle, serve the older
   // light first so the other shadow cannot get stuck on a slow GPU.
   if(full||(time-sunAt>=period&&(selected!=='auto'||keyAt>=sunAt))){
    a.needsUpdate=true;sunAt=time;
    if(full||selected!=='auto'){b.needsUpdate=true;keyAt=time}
   }else if(selected==='auto'&&keyAt<=sunAt&&time-sunAt>=period*.5){
    b.needsUpdate=true;keyAt=time
   }
   renderer.shadowMap.needsUpdate=a.needsUpdate||b.needsUpdate
  }
  return {begin,reset,release,boxes,cull,prepare,shadows,
   end(){if(gl.fenceSync){const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(f)queue.push(f)}},
   get level(){return level},
   ratio(base,w,h){
    if(selected!==state.quality){selected=state.quality;level=maxLevel();reset()}
    if(selected!=='auto')return ratio(base,w,h);
    level=Math.min(level,maxLevel());
    return Math.min(devicePixelRatio||1,2.38,Math.sqrt([575000,825000,1150000,1650000][level]/(w*h)))
   },
   shadow(base){return selected==='auto'?Math.min(base,[512,640,896,1280][level]):shadow(base)}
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
