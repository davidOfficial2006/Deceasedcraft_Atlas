/* The address bar, the in-page Back button and the phone's Back gesture
   all refer to the same visit. No URL outside this guide is used as a parent. */
'use strict';
window.WZTrail=({read,redraw,hash,active,close,search,view,ui})=>{
 const key='wz_visit_v2',slots=new Map();
 let mark=null,captured=null,generation=0,lock=0,replacing=null,restoring=false,shown=false;
 const stamp=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
 const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
 try{
  history.scrollRestoration='manual';
  for(const [id,x] of JSON.parse(sessionStorage.getItem(key)||'[]'))slots.set(id,x)
 }catch{}
 function set(data,path,add=false){
  try{
   history[add?'pushState':'replaceState']({...history.state,wzVisit:data},'',path||location.href);
   return true
  }catch{return false}
 }
 const store=()=>{
  while(slots.size>40)slots.delete(slots.keys().next().value);
  try{sessionStorage.setItem(key,JSON.stringify([...slots]))}catch{}
 };
 function stateFor(path){
  const [a,b]=path.slice(1).split('?')[0].split('/').slice(1);
  let fields=[];
  if(a==='loot')fields=b==='region'?['regionQuery']:b==='building'?['buildingPart']:['lootQuery'];
  if(a==='gear')fields=['guideQuery','guideGroup','library','meleeCategory','meleeSort'];
  if(a==='creatures'||a==='monsters')fields=['monsterQuery','monsterLevel','monsterRegion','monsterPage','sporeOrder','fungalThreat','monsterZone','monsterCat','statFilter','guideQuery','guideGroup'];
  if(a==='world'||a==='machines')fields=['machineQuery','machineCat','buildingQuery','guideQuery','guideGroup','storyBrowse','garageTab','vehicleSearch'];
  if(a==='me')fields=b==='favorites'?['savedQuery']:['crafts','materialQuery'];
  const small={};
  for(const field of fields)if(ui[field]!=null)small[field]=clone(ui[field]);
  return small
 }
 function save(){
  const route=active();if(!mark||!route)return;
  const panel=view();
  const pos={path:route,top:Math.max(0,scrollY),ui:stateFor(route)};
  const focus=document.activeElement;
  if(focus&&panel.contains(focus)){
   const dest=focus.closest('[data-go]')?.dataset.go;
   if(dest)pos.dest=dest
  }
  if(captured?.path===route)pos.dest=captured.dest;
  if(pos.dest){
   const card=Array.from(panel.querySelectorAll('[data-go]')).find(x=>x.dataset.go===pos.dest&&x.getClientRects().length);
   if(card){const t=card.getBoundingClientRect().top;if(t>=0&&t<innerHeight)pos.gap=t}
  }
  const horizontal=[...panel.querySelectorAll('.kit-tabs,.chip-row,.guide-tabs,.garage-tabs,.story-tabs,.route-groups')];
  if(horizontal.length)pos.x=horizontal.map(n=>Math.round(n.scrollLeft));
  if(panel.querySelector('.kit-tabs.expanded'))pos.expanded=true;
  if(panel.querySelector('.dispatch-more[aria-expanded="true"]'))pos.wireOpen=true;
  const opened=[...panel.querySelectorAll('details')].map((d,i)=>d.open?i:-1).filter(i=>i>=0);
  if(opened.length)pos.details=opened.slice(0,20);
  const inner=read?.();
  if(inner!=null)pos.inner=inner;
  slots.delete(mark.id);slots.set(mark.id,pos);store()
 }
 function enter(path){
  generation++;clearTimeout(lock);lock=0;
  const last=active();
  const state=history.state?.wzVisit;
  if(last&&last!==path&&!replacing)save();
  else if(last===path&&mark&&!replacing)save();
  captured=null;
  if(replacing)mark=replacing;
  else if(state?.id&&(!mark||last===path||state.id!==mark.id))mark=state;
  else{
   const parent=mark&&last&&last!==path?{id:mark.id,path:last,title:mark.layer==='search'?'搜索结果':document.title.split(' · ')[0].slice(0,38),layer:mark.layer}:null;
   mark={id:stamp(),parent};
   if(!set(mark))mark.parent=null
  }
  replacing=null;
  const pos=slots.get(mark.id);
  restoring=!!pos&&pos.path===path;
  if(restoring)Object.assign(ui,clone(pos.ui));
  shown=false;
  return restoring
 }
 function openSearch(){
  if(mark?.layer!=='search'||shown)return;
  shown=true;
  search(mark.find||{})
 }
 function restore(path){
  const panel=view(),snap=restoring?slots.get(mark.id):null,ticket=++generation;
  const target=snap?.top||0;
  const automatic=!!snap||!/[?&](trade|piece)=/.test(path);
  if(snap?.expanded)panel.querySelector('.kit-expand[aria-expanded="false"]')?.click();
  if(snap?.wireOpen)panel.querySelector('.dispatch-more[aria-expanded="false"]')?.click();
  if(snap?.details){
   const toggles=panel.querySelectorAll('details');
   for(const n of snap.details)if(toggles[n])toggles[n].open=true
  }
  if(snap?.x){
   const bars=panel.querySelectorAll('.kit-tabs,.chip-row,.guide-tabs,.garage-tabs,.story-tabs,.route-groups');
   snap.x.forEach((x,i)=>{if(bars[i])bars[i].scrollLeft=x})
  }
  const back=document.querySelector('#topbar .back-btn');
  if(back&&mark?.parent?.title){
   back.title='返回'+mark.parent.title;
   back.setAttribute('aria-description',back.title)
  }
  let card;
  if(snap?.dest)card=Array.from(panel.querySelectorAll('[data-go]')).find(x=>x.dataset.go===snap.dest&&x.getClientRects().length);
  function sync(){
   if(generation!==ticket||active()!==path||!automatic)return;
   let y=target;
   if(card?.isConnected&&Number.isFinite(snap?.gap))y=scrollY+card.getBoundingClientRect().top-snap.gap;
   if(Math.abs(scrollY-y)>1)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'})
  }
  sync();
  if(target||card){
   requestAnimationFrame(()=>{
    sync();if(ticket!==generation)return;
    if(card&&matchMedia('(pointer:fine)').matches)card.focus({preventScroll:true});
    [90,260,610].forEach(ms=>setTimeout(sync,ms))
   })
  }
  openSearch()
 }
 function replace(path,back=false){
  const parent=mark?.layer?{id:mark.id,path:active(),title:document.title.split(' · ')[0].slice(0,38)}:mark?.parent;
  const next={id:stamp(),parent:back?null:parent||null};
  if(!set(next,path)){location.replace(path);return}
  replacing=next;redraw()
 }
 function go(path,mode){
  if(!path||typeof path!=='string')return;
  if(mode==='sibling'||mark?.layer==='panel'||mark?.layer==='range'){if(mark?.layer)save();replace(path);return}
  // Opening a film from a district or the radio starts a new visit even if
  // it is the same film the reader had open before following the local wire.
  const fromWire=path.startsWith('#/world/story/')&&
     (active()?.startsWith('#/loot/region/')||active()?.split('?')[0]==='#/me/radio');
  if(!fromWire&&!mark?.layer&&mark?.parent?.path===path&&!mark.parent.layer){pop(path);return}
  if(hash()===path){
   if(mark?.layer)pop();
   else if(location.hash===path)redraw();
   else location.hash=path;
   return
  }
  location.hash=path
 }
 function pop(fallback){
  if(lock)return;
  if(!mark?.parent&&!mark?.layer){
   if(fallback&&fallback!==hash())replace(fallback,true);
   return
  }
  const id=mark.id;
  lock=setTimeout(()=>{
   lock=0;
   if(mark?.id===id&&fallback&&fallback!==hash())replace(fallback,true)
  },750);
  history.back()
 }
 function layer(kind){
  if(!mark||active()!==hash())return;
  if(mark.layer===kind){shown=true;return}
  const next={...mark,layer:kind};
  if(set(next,null,!mark.layer)){mark=next;shown=true}
 }
 function closeLayer(){
  const live=mark;
  if(!live?.layer)return;
  shown=false;
  queueMicrotask(()=>{if(mark===live&&!shown&&hash()===active()&&history.state?.wzVisit?.layer)pop()})
 }
 function finder(find){
  if(mark?.layer!=='search')return;
  mark={...mark,find};set(mark)
 }
 addEventListener('popstate',()=>{
  clearTimeout(lock);lock=0;
  if(!active()||hash()!==active())return;
  const state=history.state?.wzVisit;
  if(!state||state.id!==mark?.id)return;
  const previous=mark;
  mark=state;shown=false;
  if(previous?.layer==='station'&&!state.layer){
   view().querySelectorAll('#machine-book,#machine-reader,#machine-single').forEach(h=>h.dispatchEvent(new Event('wz-panel-return')));
   return
  }
  if(previous?.layer==='range'&&!state.layer){
   view().querySelector('wz-arms[data-field]')?.dispatchEvent(new Event('wz-field-return'));
   return
  }
  if(state.layer==='search')openSearch();
  else if(state.layer!=='panel')close(true)
 });
 document.addEventListener('wz-panel-open',()=>layer('station'));
 document.addEventListener('wz-panel-close',()=>{if(mark?.layer==='station')closeLayer()});
 document.addEventListener('wz-field-open',()=>layer('range'));
 document.addEventListener('wz-field-close',()=>{if(mark?.layer==='range')closeLayer()});
 function interrupt(){generation++}
 for(const evt of ['wheel','touchstart','pointerdown','keydown'])addEventListener(evt,interrupt,{passive:true,capture:true});
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('[data-go]');
  if(link&&view().contains(link))captured={path:active(),dest:link.dataset.go}
 },true);
 addEventListener('pagehide',save);
 return {enter,restore,save,go,back:pop,layer,closeLayer,finder,current:()=>slots.get(mark?.id)?.inner}
};
