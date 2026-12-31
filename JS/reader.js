/* Lazy feature modules shared by the file:// guide and the all-in-one edition. */
(()=>{
 'use strict';
 const loads=new Map();
 const network=/^https?:$/.test(location.protocol);
 // The host gives this frame an opaque origin. WebKit blocks fetch under
 // connect-src 'self' there, even with CORS. Its native same-site script
 // loader is allowed by script-src and also works in iOS browser shells.
 const opaque=network&&window.origin==='null';
 const ua=navigator.userAgent;
 let nativeData=opaque&&/AppleWebKit\//.test(ua)&&
   (/iPhone|iPad|iPod/.test(ua)||!/(?:Chrome|Chromium)\//.test(ua));
 if(opaque)document.addEventListener('securitypolicyviolation',event=>{
   if(event.disposition==='enforce'&&event.effectiveDirective==='connect-src'&&
      event.blockedURI?.startsWith(location.origin+'/'))nativeData=true
 });
 // Abort stalled transfers before executing anything. Never race two script tags.
 async function download(url){
   const controller=new AbortController();
   const stop=()=>controller.abort();
   const deadline=setTimeout(stop,25000);
   let idle=setTimeout(stop,6500);
   try{
     const response=await fetch(url,{signal:controller.signal,redirect:'error'});
     if(!response.ok||!response.body||!/(?:java|ecma)script/i.test(response.headers.get('content-type')||'')){
       stop();throw Error('Invalid data '+url.pathname)
     }
     const reader=response.body.getReader(),chunks=[];
     for(;;){
       clearTimeout(idle);idle=setTimeout(stop,5000);
       const {done,value}=await reader.read();
       if(done)break;
       chunks.push(value)
     }
     if(!chunks.length)throw Error('Empty data '+url.pathname);
     return URL.createObjectURL(new Blob(chunks,{type:'text/javascript'}))
   }finally{clearTimeout(deadline);clearTimeout(idle)}
 }
 async function requestScript(src){
  const url=new URL(src,document.baseURI);
  const retry=network&&url.origin===location.origin&&/^https?:$/.test(url.protocol);
  // Only immutable data scripts that do not resolve paths via currentScript.
  const managed=retry&&window.AtlasBanks&&typeof AbortController!=='undefined'&&
    /\/(?:data\/(?:quick-craft|craft|vehicle-build|recipe-parts\/[\w-]+)|manual\/art|js\/banks\/[\w-]+)\.js$/.test(url.pathname);
  for(let attempt=0;;attempt++){
   const tag=document.createElement('script');
   let blob;
   try{
    if(managed&&!nativeData)blob=await download(url);
    await new Promise((ok,no)=>{
     tag.onload=ok;tag.onerror=()=>no(new Error('无法加载 '+url.pathname));
     tag.src=blob||url.href;document.head.appendChild(tag);
    });
    return
   }catch(e){
    if(!retry||attempt>=(managed?2:1)||navigator.onLine===false)throw e;
    await new Promise(resolve=>setTimeout(resolve,attempt?900:350));
    // Reuse the immutable CDN key first. Bypass a bad cache on the last try.
    if(!managed||attempt)url.searchParams.set('wzretry','1')
   }finally{
     tag.remove();tag.onload=tag.onerror=null;
     if(blob)URL.revokeObjectURL(blob)
   }
  }
 }
 function scriptPath(key){
  const target=key.startsWith('data/')?'../JS/data/'+key.slice(5)+'.js':
    key==='manual/art'?'../JS/manual/art.js':'../JS/'+key+'.js';
  return target+(window.WZ_STATION?'?wzrev='+window.WZ_STATION.revision:'')
 }
 function load(key){
  if(loads.has(key))return loads.get(key);
  const file=(key.startsWith('data/')?'':'js/')+key+'.js';
  const job=(async()=>{
   const url=window.WZPack?await WZPack.script(file):scriptPath(key);
   try{
    await requestScript(url)
   }catch(e){window.WZStationCheck?.();throw e}
   finally{
    if(url.startsWith('blob:'))URL.revokeObjectURL(url)
   }
  })().catch(e=>{loads.delete(key);throw e});
  loads.set(key,job);return job
 }
 // Delay raw recipes, drive parts and attack keyframes until they can be used.
 const documents={
   quick:['data/quick-craft','WZQuickCraft'],
   supply:['data/supply-models','WZSupplyArt'],craft:['data/craft','WZ_CRAFT'],manual:['manual/art','WZItemArt'],cars:['data/vehicle-build','VehicleBuild'],
   strikes:['data/lab-strikes','WZ_STRIKES'],voices:['data/lab-audio','WZ_VOICE_EVENTS'],
   art:['data/beta-art','WZ_ART']
 };
 const mounted=key=>!!window[documents[key][1]]||(key==='quick'&&!!window.WZ_CRAFT);
 // The packager splits the JSON payload, never executable source. Keep
 // successful blocks across retries and publish only a complete index.
 const blockCount=0; // replaced by package_site
 const blocks=new Map();
 let makeBook;
 function recipeBlock(n,text,factory){
   if(window.WZQuickCraft)return;
   blocks.set(n,text);
   if(factory)makeBook=factory
 }
 async function quickIndex(){
   const keys=Array.from({length:blockCount},(_,n)=>n?'data/recipe-parts/index-'+n:'data/quick-craft');
   await Promise.all(keys.map(async(key,n)=>{
     if(blocks.has(n))return;
     await load(key);
     if(!blocks.has(n)&&!window.WZQuickCraft){loads.delete(key);throw Error('Missing '+key)}
   }));
   if(window.WZQuickCraft)return;
   try{
     const data=JSON.parse(keys.map((_,n)=>blocks.get(n)).join(''));
     const [meta,,pool,,tiles]=data;
     function expand([values,extra]){
       values.forEach((value,i)=>{if(value!==null)extra[pool[i]]=value});
       return extra
     }
     meta.names=expand(meta.names);
     tiles.cells=expand(tiles.cells);
     window.WZQuickCraft=makeBook(data)
   }catch(e){keys.forEach(key=>loads.delete(key));throw e}
   finally{blocks.clear();makeBook=null}
 }
 async function readData(k){
    if(k==='quick'&&blockCount)await quickIndex();
    else await load(documents[k][0]);
    if(!mounted(k)){loads.delete(documents[k][0]);throw Error('无法读取 '+documents[k][0])}
 }
 function requireData(keys){
    if((keys.includes('craft')||keys.includes('quick'))&&!keys.includes('manual'))keys=[...keys,'manual'];
    const missing=keys.filter(k=>!mounted(k));
    if(!missing.length)return null;
    return Promise.all(missing.map(readData))
 }
 // Hubs and lists read the bundled guide. Only details that use recipes
 // should wait for the cookbook, vehicle schematics and item art index.
 const instant=new Set([
   '', 'loot','creatures','creatures/monsters','creatures/monsters/stats','monsters',
   'gear','gear/guns','gear/gun','gear/ammo','gear/guntable','gear/gunsmith',
   'world','world/vehicles','world/vehicle','world/vehicle-audit','world/changelog','world/difficulty',
   'settings','community','me/radio','me/faq'
 ]);
 function recipeDetail(id){
   const required=requireData(['quick','cars']);
   if(required)return required;
   const guide=window.WZQuickCraft;
   if(!id||window.WZ_CRAFT||!guide.has(id)||Object.hasOwn(guide.recipes,id))return null;
   if(!window.AtlasBanks)return requireData(['craft']);
   const key='data/recipe-parts/'+guide.part(id);
   return load(key).then(()=>{
     if(!Object.hasOwn(guide.recipes,id)){
       loads.delete(key);throw Error('Recipe missing: '+id)
     }
   })
 }
 function page(hash,favorites){
   const p=hash.split('?')[0].replace(/^#\/?/,'').replace(/\/$/,'');
   const detail=/^(?:me\/(?:recipes|materials|attachment)|item)(?:\/([^/]+))?$/.exec(p);
   if(detail){
     let id=detail[1];
     try{id=decodeURIComponent(id||'')}catch{/* Match the router's raw ID fallback. */}
     return recipeDetail(id)
   }
   if(p==='gear/enchantments')return window.WZEnchantments?null:load('enchantments');
   if(instant.has(p)||/^(?:loot\/tier|blackroom|world\/vehicles?\/group|world\/(?:factions|story|garage|parkour|machines|tech|build|security|defense))(?:\/|$)/.test(p))return null;
   if(/^(?:monster\/|creatures\/lab(?:\/|$))/.test(p))return requireData(['strikes','voices']);
   if(/^world\/supplies\//.test(p))return requireData(['craft']);
   if(/^world\/(?:effects|supplies)(?:\/|$)/.test(p))return requireData(['manual']);
   if(p==='me/textures')return requireData(['art']);
   if(/^loot\/(?:region|building|search)(?:\/|$)/.test(p)||
      /^gear\/(?:armor|trinkets?|melee|melee\/[^/]+|melee\/cat\/[^/]+)$/.test(p))return requireData(['manual']);
   if(/^(?:gear\/(?:gun|guns|ammo|armor|trinkets?)\/[^/]+|creatures\/(?:npcs|npc\/[^/]+)|world\/vehicles?\/[^/]+)$/.test(p))return requireData(['quick','cars']);
   if(p==='me'||/^me\/favorites(?:\/|$)/.test(p)){
     const has=k=>favorites?.[k]?.length;
     if(!['items','materials','trades'].some(has)){
       return ['pieces','armor','trinkets','melee','variants','machines','attachments'].some(has)?requireData(['manual']):null
     }
   }
   return requireData(['craft','cars'])
 }
 // Only postpone scene setup during a burst of navigation. Ordinary visits
 // start immediately. A single timer belongs to the current route.
 let lastChange=-Infinity,settleAt=0,sceneTimer=0;
 window.addEventListener('hashchange',event=>{
  const now=performance.now();
  // A busy 3D frame can delay delivery of the next navigation event.
  const leavingScene=/#\/world\/(garage|parkour|build|tech)(?:[/?]|$)/.test(event.oldURL);
  settleAt=now-lastChange<(leavingScene?500:185)?now+125:0;
  lastChange=now;
  clearTimeout(sceneTimer)
 });
 function beginScene(host,open){
  const delay=settleAt-performance.now();
  if(delay<=0){open();return}
  const hash=location.hash;
  clearTimeout(sceneTimer);
  sceneTimer=setTimeout(()=>{
   if(host.isConnected&&hash===location.hash)open()
  },delay)
 }
 let pendingHash='',serial=0;
 function after(hash,render,favorites){
    if(pendingHash===hash)return true;
    const tag=++serial;pendingHash='';
    const task=page(hash,favorites);
    const el=document.getElementById('wz-load-state');
    if(el)el.remove();
    if(!task)return false;
    const lang=window.WZPrefs?.state.lang;
    pendingHash=hash;
    const status=document.createElement('button');
    status.setAttribute('role','status');status.id='wz-load-state';status.type='button';status.disabled=true;
    status.textContent=lang==='en'?'Loading guide…':'正在读取图鉴…';
    const timer=setTimeout(()=>{if(tag===serial&&pendingHash===hash)document.body.append(status)},210);
    task.then(()=>{
      clearTimeout(timer);status.remove();if(tag!==serial)return;
      pendingHash='';
      if((location.hash||'#/loot')===hash)render()
    },()=>{
      clearTimeout(timer);if(tag!==serial)return;
      pendingHash='';status.disabled=false;
      status.textContent=lang==='en'?'Data unavailable. Retry':'图鉴资料未能读取，点击重试';
      status.onclick=()=>{status.remove();render()};document.body.append(status)
    });
    return true
 }


 const media={'wz-bulletin':'news','wz-orbit':'orbit','wz-relay':'relay','wz-claims':'claims','wz-ledger':'ledger','wz-prototype':'prototype','wz-sighting':'sighting','wz-breach':'breach','wz-sickness':'sickness','wz-nightfall':'nightfall','wz-missing':'missing','wz-parkour':'parkour','wz-lab':'fauna','wz-entity':'fauna','wz-arms':'armory','wz-building':'district'};
 // The website embeds the guide in a sandbox. Start native playback inside the
 // original click, without waiting for a data fetch or a WebGL module.
 class NewsCut extends HTMLElement {
  connectedCallback(){
   if(this.video)return;
   const {cover}=this,v=this.video=document.createElement('video');
   const en=window.WZPrefs?.state.lang==='en';
   const text=(zh,english)=>en?english:zh;
   v.controls=true;v.playsInline=true;v.preload='none';
   v.setAttribute('aria-label',cover.querySelector('.wire-rule span').textContent);
   const tools=document.createElement('div'),credit=document.createElement('small');
   tools.className='film-tools';
   credit.textContent=text('二创动画 · gfor14415　｜　Allegiance 版共同开发 · gfor14415 & davidOfficial2006',
     'Fan animation · gfor14415 ｜ Allegiance edition · gfor14415 & davidOfficial2006');
   tools.append(credit);
   const button=(title,action)=>{
    const btn=document.createElement('button');
    btn.type='button';btn.className='link-chip';btn.textContent=title;
    btn.onclick=action;tools.append(btn);return btn
   };
   const retry=button(text('重试播放','Retry video'),()=>{v.load();start()});
   retry.hidden=true;
   if(cover.dataset.film)button(text('实时渲染版','Real-time version'),()=>{
    const slot=document.createElement('div');
    slot.className='wire-slots film-slot';slot.append(cover);
    this.replaceWith(slot);cover.click()
   });
   // Some Atlas hosts return HTTP 200 for byte ranges. Leave streaming
   // alone by default and offer an explicitly requested, seekable copy.
   if(location.protocol!=='file:'&&window.fetch&&window.AbortController){
    const bufferLabel=text('完整载入后可拖动','Load fully to seek');
    const buffer=button(bufferLabel,async()=>{
     if(this.transfer){this.transfer.abort();return}
     const job=this.transfer=new AbortController();
     buffer.textContent=text('取消载入','Cancel loading');
     message(text('正在载入完整影片，可继续播放','Loading full video. Playback can continue.'));
     try{
      const response=await fetch(cover.dataset.video,{signal:job.signal,credentials:'omit'});
      if(!response.ok)throw Error('HTTP '+response.status);
      const blob=await response.blob();
      if(!this.isConnected||job.signal.aborted||this.transfer!==job)return;
      if(!blob.size||blob.size>25*1024*1024||!blob.type.startsWith('video/'))throw Error('Invalid video');
      const position=v.ended?0:v.currentTime,playing=!v.paused,rate=v.playbackRate;
      this.objectUrl=URL.createObjectURL(blob);
      v.src=this.objectUrl;
      v.currentTime=position;v.playbackRate=rate;
      buffer.hidden=true;
      message(text('已完整载入，可拖动进度条','Ready to seek'));
      if(playing)start()
     }catch(err){
      if(this.isConnected&&this.transfer===job){
       buffer.textContent=bufferLabel;
       message(job.signal.aborted?'':text('完整载入未成功，可继续顺序播放','Could not load the full video. Streaming is still available.'))
      }
     }finally{if(this.transfer===job)this.transfer=null}
    });
    buffer.classList.add('film-buffer');buffer.hidden=true;
    v.addEventListener('loadedmetadata',()=>{
     buffer.hidden=!!this.objectUrl||v.seekable.length>0&&v.seekable.end(0)>0
    })
   }
   const hint=document.createElement('small');
   hint.setAttribute('role','status');hint.hidden=true;
   const message=msg=>{hint.textContent=msg;hint.hidden=!msg};
   const start=()=>{
    retry.hidden=true;message('');
    v.play().catch(err=>{
     if(!this.isConnected||err.name==='AbortError'||v.error)return;
     message(text('请点视频内的播放键','Press play in the video controls'))
    })
   };
   v.onplaying=()=>{if(!this.transfer)message('')};
   v.onerror=()=>{
    if(!this.isConnected)return;
    retry.hidden=false;message(text('影片未能加载','Video unavailable'))
   };
   this.append(v,tools,hint);
   this.pauseHidden=()=>{if(document.hidden)v.pause()};
   document.addEventListener('visibilitychange',this.pauseHidden);
   if('IntersectionObserver' in window){
    this.observer=new IntersectionObserver(entries=>{
     if(!entries[entries.length-1].isIntersecting&&!document.fullscreenElement&&!document.pictureInPictureElement)v.pause()
    });
    this.observer.observe(v)
   }
   v.src=cover.dataset.video;start()
  }
  disconnectedCallback(){
   this.observer?.disconnect();
   document.removeEventListener('visibilitychange',this.pauseHidden);
   this.video.pause();this.video.removeAttribute('src');this.video.load();
   this.transfer?.abort();this.transfer=null;
   if(this.objectUrl)URL.revokeObjectURL(this.objectUrl);
   this.objectUrl=null;this.video=null;this.replaceChildren()
  }
 }
 customElements.define('wz-news-cut',NewsCut);
 // Leave text-only visits lightweight even after a previous visit registered the player.
 document.addEventListener('click',async event=>{
  const cover=event.target.closest?.('button.film-cover');
  if(!cover||cover.disabled)return;
  const {film,story}=cover.dataset;
  if(!/^新闻_[0-9]+$/.test(story))return;
  if(cover.dataset.video&&!cover.dataset.realtime){
   const player=document.createElement('wz-news-cut');
   player.cover=cover;cover.dataset.realtime='1';
   cover.parentElement.replaceWith(player);
   return
  }
  if(!Object.hasOwn(media,film))return;
  const label=cover.querySelector('strong'),english=window.WZPrefs?.state.lang==='en';
  cover.disabled=true;
  label.textContent=english?'Loading scene…':'正在加载场景…';
  try{
   await load('engine');
   if(!cover.isConnected)return;
   await load(media[film]);
   if(!cover.isConnected)return;
   if(!customElements.get(film))throw Error(film);
   const player=document.createElement(film);
   player.dataset.book=story;
   player.dataset.playRequested='';
   cover.parentElement.replaceWith(player)
  }catch(error){
   console.warn('Story player',error);cover.disabled=false;
   label.textContent=english?'Load failed · Retry':'加载失败 · 重新播放'
  }
 });
 const selectors=Object.keys(media).join(',');
 const pending=new WeakSet();
 function retry(el,fn,error){
  if(!el.isConnected)return;
  console.warn('图鉴资源',error);
  const button=document.createElement('button');
  button.className='btn';button.textContent='资源未载入，点此重试';
  button.onclick=()=>{button.remove();fn()};el.appendChild(button)
 }
 async function prepare(el){
  if(pending.has(el)||customElements.get(el.localName))return;
  pending.add(el);
  try{
   const section=media[el.localName];
   if(section!=='district')await Promise.all([load('engine'),(section==='fauna'||section==='armory')&&requireData(['strikes','voices'])]);
   if(!el.isConnected)return;
   if(section==='armory')await load('fauna');
   if(el.isConnected)await load(section)
  }catch(e){retry(el,()=>prepare(el),e)}
  finally{pending.delete(el)}
 }
 // The browser upgrades matching elements when their code arrives. A quick
 // navigation away never starts a renderer in the detached document.
 function observe(){
  const view=document.getElementById('view');
  if(!view)return;
  function inspect(node){
   if(node.nodeType!==1||!node.isConnected)return;
   if(media[node.localName])prepare(node);
   else if(node.childElementCount)for(const el of node.querySelectorAll(selectors))prepare(el)
  }
  inspect(view);
  const added=new MutationObserver(records=>{
   for(const record of records)for(const node of record.addedNodes)inspect(node)
  });
  added.observe(view,{childList:true,subtree:true});
  const overlay=document.getElementById('overlay');
  if(overlay){inspect(overlay);added.observe(overlay,{childList:true,subtree:true})}
 }
 const {rows,links,thumbs}=window.WZBookIndex,index=new Set(rows.map(e=>e.id));
 let active=null,releaseId,opening;
 const shell={rows,get stationPanels(){return window.WZOperators?.station?.index},has:id=>index.has(id),fort:id=>links[id],thumb:id=>thumbs[id],
  mount:(...args)=>beginScene(args[0],()=>mount('mount',args)),
  device:(...args)=>beginScene(args[0],()=>mount('device',args))};
 window.WorkshopBook=shell;
 function retire(){
  clearTimeout(releaseId);
  releaseId=setTimeout(()=>{
   if(active?.isConnected)return;
   const book=window.WorkshopBook;
   if(window.WZCreateWorkshop){
    delete window.WZCreateWorkshop;loads.delete('machine-book')
   }
   if(book!==shell){
    book.release();window.WorkshopBook=shell;
    if(!window.WZOpenWorkshop)loads.delete('machine-book')
   }
   if(window.WZSignal&&!active?.isConnected){
    window.WZSignal.release?.();delete window.WZSignal;loads.delete('signal')
   }
   if(window.WZOperators){
    window.WZOperators.station.release();
    delete window.WZOperators;loads.delete('operators')
   }
  },850)
 }
 async function mount(method,args){
  const host=args[0];
  active=host;clearTimeout(releaseId);
  host.setAttribute('aria-busy','true');
  try{
   if(method==='mount'&&args[2]?.view==='signal'){
    await Promise.all([load('engine'),load('operators'),load('signal')]);
    if(!host.isConnected||host!==active){if(!active?.isConnected)retire();return}
    window.WZSignal.mount(host,args[2]);return
   }
   if(method==='mount'&&args[2]?.view==='operate'){
    await load('operators');
    if(!host.isConnected||host!==active){if(!active?.isConnected)retire();return}
    window.WZOperators.mount(host,args[2]);
    return
   }
   if(window.WorkshopBook===shell){
    // The local book registers a factory. Defer its data and 3D initialization
    // until the renderer and operators are both available and the host is current.
    await Promise.all([load('engine'),load('operators'),load('machine-book')]);
    if(!host.isConnected||host!==active){if(!active?.isConnected)retire();return}
    if(window.WZCreateWorkshop&&window.WorkshopBook===shell){
     const create=window.WZCreateWorkshop;
     delete window.WZCreateWorkshop;
     create()
    }
    if(window.WZOpenWorkshop&&window.WorkshopBook===shell&&active?.isConnected){
     opening??=window.WZOpenWorkshop().finally(()=>{opening=null});
     await opening
    }
   }
   if(host!==active||!host.isConnected){if(!active?.isConnected)retire();return}
   if(window.WorkshopBook===shell)throw Error('机器手册未就绪');
   window.WorkshopBook[method](...args)
  }catch(e){retry(host,()=>mount(method,args),e)}
  finally{host.removeAttribute('aria-busy')}
 }
 function leave(){
  clearTimeout(sceneTimer);
  if(active){
   active.stopBook?.();delete active.stopBook;delete active.bookPosition;
   active=null;
   window.WZSignal?.release?.();
   window.WorkshopBook.release?.();
   window.WZOperators?.station.release();
   retire()
  }
  const frame=document.querySelector('#garage-frame iframe');
  if(frame){
   frame.releaseURLs?.();
   try{frame.contentWindow?.wzRetire?.()}catch(_){/* separate file origins */ }
  }
 }
 // A network warmup would compete with navigation for over 13 MiB.
 async function warmDetails(){
  if(network)return;
  const events=new AbortController();
  let quietAt=performance.now()+900;
  const hold=()=>{quietAt=performance.now()+550};
  for(const type of ['pointerdown','keydown','scroll','hashchange']){
   window.addEventListener(type,hold,{passive:true,capture:true,signal:events.signal})
  }
  function busy(){
   if(active?.isConnected||document.querySelector('#garage-frame,wz-parkour,button.film-cover:disabled'))return true;
   if(document.querySelector('wz-news-cut video'))return true;
   const film=document.querySelector(selectors);
   return film&&(film.dataset.ready!=='true'||film.shadowRoot?.querySelector('.playing'))
  }
  const idle=()=>new Promise(resolve=>{
   function check(deadline){
    if(document.hidden){document.addEventListener('visibilitychange',schedule,{once:true});return}
    if(performance.now()<quietAt||pendingHash||busy()||
       (deadline&&!deadline.didTimeout&&deadline.timeRemaining()<4)){setTimeout(schedule,350);return}
    resolve()
   }
   function schedule(){
    if(window.requestIdleCallback)requestIdleCallback(check,{timeout:750});
    else setTimeout(check,60)
   }
   schedule()
  });
  try{
   for(const k of ['craft','cars','manual']){
    await idle();
    const key=documents[k][0];
    if(mounted(k)||loads.has(key))continue;
    await readData(k)
   }
  }catch{
   // A real navigation can retry a missing local file.
  }finally{events.abort()}
 }
 window.addEventListener('load',warmDetails,{once:true});
 window.WZModules={recipeBlock,requestScript,observe,leave,load,requireData,after,beginScene};
})();
