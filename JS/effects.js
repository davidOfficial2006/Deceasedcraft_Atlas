/* Shared game-effect preference. Music has its own player and volume. */
(()=>{
 'use strict';
 if(window.WZSfx)return;
 const KEY='wz-sfx-enabled-v1',part=window.parent!==window;
 let enabled=true,active=!!navigator.userActivation?.hasBeenActive;
 try{enabled=localStorage.getItem(KEY)!=='0'}catch{}
 const list=new Set(),handlers=new WeakMap();
 const broadcast=(gesture=false)=>{
  for(const ref of list){
   const node=ref.deref(),watcher=node&&handlers.get(node);
   if(!node||!node.isConnected||!watcher){list.delete(ref);continue}
   try{if(gesture)watcher.activate?.(enabled);else watcher.listener(enabled,active)}catch(e){console.warn('音效设置',e)}
  }
 };
 function watch(node,listener,activate){
  const ref=window.WeakRef?new WeakRef(node):{deref:()=>node};
  for(const prev of list){
   const p=prev.deref();if(!p||p===node||!p.isConnected)list.delete(prev)
  }
  const watcher={listener,activate};handlers.set(node,watcher);list.add(ref);
  listener(enabled,active);
  return ()=>{if(handlers.get(node)===watcher)handlers.delete(node);list.delete(ref)}
 }
 function send(w,type,value){try{w?.postMessage({kind:'wz-effects-v1',type,value},'*')}catch{}}
 function set(next,local=true){
  next=!!next;
  if(local)try{localStorage.setItem(KEY,next?'1':'0')}catch{}
  if(next!==enabled){
   enabled=next;
   broadcast()
  }
  if(local&&part)send(parent,'set',enabled);
  for(const iframe of document.querySelectorAll('#garage-frame iframe'))send(iframe.contentWindow,'sync',enabled)
 }
 addEventListener('message',e=>{
  const message=e.data;if(message?.kind!=='wz-effects-v1')return;
  if(part&&e.source===parent&&message.type==='sync'&&typeof message.value==='boolean'){
   set(message.value,false);return
  }
  const child=document.querySelector('#garage-frame iframe')?.contentWindow;
  if(!child||child!==e.source)return;
  if(message.type==='read')send(child,'sync',enabled);
  if(message.type==='set'&&typeof message.value==='boolean')set(message.value)
 });
 addEventListener('storage',e=>{if(e.key===KEY)set(e.newValue!=='0',false)});
 if(part)send(parent,'read');
 const unlockEvents=['pointerdown','pointerup','touchend','keydown','click'];
 function unlock(e){
  if(!e.isTrusted)return;
  // A touch counts as activation on release. Keep the first listener until then.
  if(e.type==='pointerdown'&&e.pointerType!=='mouse')return;
  active=true;for(const k of unlockEvents)removeEventListener(k,unlock,true);
  // Do not replace SVG children under the pointer before its click is delivered.
  broadcast(true)
 }
 if(!active)for(const k of unlockEvents)addEventListener(k,unlock,{capture:true,passive:true});
 function speaker(button,en=false){
  if(!button)return;
  button.onclick=()=>set(!enabled);
  watch(button,on=>{
   if(button.dataset.sfx===String(on))return;
   button.dataset.sfx=String(on);
   button.title=en?(on?'Mute game effects':'Enable game effects'):(on?'关闭全站音效':'开启全站音效');
   button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(on));
   button.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z '+(on?'M16 8q4 4 0 8 M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>'
  })
 }
 window.WZSfx={get enabled(){return enabled},get active(){return active},set,watch,speaker}
})();
