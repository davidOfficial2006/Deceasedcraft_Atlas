// Personal credit for the non-official fan animation, independent of the source attribution.
(()=>{
 if(window.__wzPersonalCredit)return;
 const palette={"green":["#b1e985","#ccf1b0"],"teal":["#72e5d8","#a3eee6"],"orange":["#ffab58","#ffc892"],"sky":["#8cd3ff","#b4e2ff"],"blue":["#9cbcff","#bfd3ff"],"amber":["#ffce60","#ffdf98"],"red":["#ff9580","#ffbaac"],"violet":["#c9abff","#dcc8ff"]};
 const maintainer=document.querySelector('meta[name="atlas-maintainer"]')?.content;
 function caption(){
  const en=(window.WZPrefs?.state.lang||document.documentElement.lang).startsWith('en');
  const artist=en?'Animation · gfor14415':'动画制作 · gfor14415';
  return maintainer?artist+'\n'+(en?'Atlas · ':'图鉴维护 · ')+maintainer:artist;
 }
 const watched=new WeakSet(),slots=new WeakMap();
 const selectors='canvas,svg[data-animate],svg:has(animate),svg:has(animateTransform)';
 const color=document.documentElement,low=matchMedia('(prefers-reduced-motion:reduce)');
 const fallback='amber';
 function layout(c){
  if(!c.isConnected)return;
  const p=c.parentElement;if(!p||p.localName==='canvas'||c.matches('.tdHUD')||p.id==='dashCluster'||p.closest('button,.popup,.icon,.poster'))return;
  let ink=slots.get(p),w=c.clientWidth,h=c.clientHeight;
  if(w<164||h<89){if(ink?.target===c)ink.style.setProperty('display','none','important');return}
  if(ink&&ink.target!==c&&ink.target.isConnected&&ink.target.clientWidth>w)return;
  if(!ink||!ink.isConnected){
   if(getComputedStyle(p).position==='static')p.style.position='relative';
   ink=document.createElement('span');
   ink.setAttribute('aria-hidden','true');ink.dataset.fanCredit='';ink.setAttribute('translate','no');
   ink.style.cssText='all:initial;position:absolute!important;inset:auto!important;overflow:visible!important;pointer-events:none!important;user-select:none!important;white-space:pre!important;z-index:4!important;text-shadow:0 1px 1px #081017,1px 0 1px #09172091,-1px 0 1px #09172066!important;opacity:.52!important;letter-spacing:0!important;font-weight:400!important;border:0!important;background:transparent!important;box-shadow:none!important';
   ink.style.setProperty('font-family','"Fusion Pixel","FusionPixel","Minecraft","Microsoft YaHei",monospace','important');
   slots.set(p,ink);credits.add(ink);p.appendChild(ink)
  }
  const label=caption();
  if(ink.textContent!==label)ink.textContent=label;
  ink.target=c;
  ink.style.setProperty('display','block','important');
  const px=Math.min(21,Math.max(10,Math.floor(w/(w>h?83:48))));
  ink.style.setProperty('font-size',px+'px','important');ink.style.setProperty('line-height','1.19','important');
  const pageColor=getComputedStyle(c).getPropertyValue('--tone').trim().toLowerCase();
  const [tone,lit]=Object.values(palette).find(pair=>pair[0]===pageColor)||palette[color.dataset.scene]||palette[fallback];
  if(p.getRootNode().host?.localName?.startsWith('wz-')&&getComputedStyle(c).fontFamily.includes('Fusion'))ink.style.setProperty('font-family',getComputedStyle(c).fontFamily,'important');
  if(ink.dataset.tone!==tone){
   ink.dataset.tone=tone;
   ink.style.removeProperty('color');
   ink.style.color=tone;
   if(ink.anim)ink.anim.cancel();
   if(!low.matches)ink.anim=ink.animate([{color:tone},{color:lit}],{duration:6000,direction:'alternate',easing:'ease-in-out',iterations:Infinity});
  }
  const x=c.offsetLeft,y=c.offsetTop,m=Math.max(5,Math.round(w*.018)),gap=Math.max(5,Math.round(h*.036));
  const box=ink.getBoundingClientRect(),ix=Math.ceil(box.width),iy=Math.ceil(box.height);
  if(ix>w-2*m||iy>h-2*gap){ink.style.setProperty('display','none','important');return}
  const left=w-m-ix;
  const candidates=[[left,gap],[m,gap],[left,h-gap-iy],[m,h-gap-iy]];
  const bounds=c.getBoundingClientRect(),blocks=[];
  const panel=p.matches('.pCanvas')?p.parentElement:p;
  for(const b of panel.querySelectorAll('button,input,select,output,[role=button],.tools,.caption,.subtitles,.lab-bar,.hud,.os-keys,.legend,.controls,.timer,.counter,.slate,.time,.stamp,#playMark,#viewSwitch,#status,#hint,#driveBar,#pilotPanel,#transmission,#dashCluster,.pCounter,.pActions,.pHelp,.pMark,.scState,.scLive,.tdCaption,.tdFieldKeys,.tdTip')){
   if(b===c||b.contains(c))continue;
   const r=b.getBoundingClientRect();
   if(r.width>0&&r.height>0&&r.height<h*.58)blocks.push([r.left-bounds.left,r.top-bounds.top,r.right-bounds.left,r.bottom-bounds.top])
  }
  // Reserve a consistent corner below the controls even when a key hint changes.
  if(panel.matches('.pStage,.tdField,#frame,#viewer')){
   const edge=left;
   const busy=blocks.filter(([l,t,r,b])=>r>edge-4&&t<h*.31&&b>0&&b<h*.49);
   let below=Math.max(gap,p.id==='viewer'?Math.min(h*.31,91):0,...busy.map(q=>q[3]+gap*.73));
   if(below+iy<h*.6)candidates.unshift([left,below])
  }
  for(const [,t,,bottom]of blocks)if(bottom>=gap&&bottom<h*.55)candidates.push([left,bottom+4],[m,bottom+4]);
  const spot=candidates.find(([left,top])=>top+iy<=h-gap&&blocks.every(([x1,y1,x2,y2])=>left>=x2+2||top>=y2+2||left+ix<=x1-2||top+iy<=y1-2));
  if(!spot){ink.style.setProperty('display','none','important');return}
  const [a,b]=spot;
  ink.style.setProperty('left',Math.round(x+a)+'px','important');ink.style.setProperty('top',Math.round(y+b)+'px','important')
 }
 // An infinite animation in a detached shadow tree remains on the document timeline.
 // The parent observer sees the host disappear, not the individual canvas.
 const credits=new Set();
 function prune(){
  for(const ink of credits){
   if(ink.isConnected&&ink.target?.isConnected)continue;
   ink.anim?.cancel();
   if(ink.target)sizes.unobserve(ink.target);
   if(ink.parentElement)slots.delete(ink.parentElement);
   ink.remove();ink.target=null;credits.delete(ink)
  }
 }
 const sizes=new ResizeObserver(entries=>{for(const e of entries)layout(e.target)});
 const upgrades=new Set();
 function upgrade(el){
   const tag=el.localName;
   if(tag?.includes('-')&&!customElements.get(tag)&&!upgrades.has(tag)){
    upgrades.add(tag);customElements.whenDefined(tag).then(()=>document.querySelectorAll(tag).forEach(o=>{if(o.shadowRoot)observe(o.shadowRoot)}))
   }
 }
 function visit(v){
  if(v.nodeType!==1&&v.nodeType!==11&&v.nodeType!==9)return;
  if(v.hasAttribute?.('data-fan-credit'))return;
  if(v.shadowRoot)observe(v.shadowRoot);else upgrade(v);
  if(v.matches?.(selectors)){sizes.observe(v);layout(v)}
  if(!v.childElementCount)return;
  for(const c of v.querySelectorAll(selectors)){sizes.observe(c);layout(c)}
  for(const c of v.querySelectorAll('*'))if(c.shadowRoot)observe(c.shadowRoot);else upgrade(c)
 }
 const mutations=new MutationObserver(list=>{
  for(const m of list){
   if(m.type==='attributes'){visit(m.target);continue}
   const host=m.target.getRootNode()?.host;
   if(host?.shadowRoot)observe(host.shadowRoot);
   for(const e of m.addedNodes)if(e.nodeType===1)visit(e)
  }
 });
 function observe(doc){
  if(watched.has(doc)){for(const el of doc.querySelectorAll(selectors))layout(el);return}
  if(!watched.has(doc)){
   watched.add(doc);
   // Keep the observer owned by this root so detached readers are collectable.
   new MutationObserver(list=>{
    if(credits.size&&list.some(m=>m.removedNodes.length))prune();
    for(const m of list){
     if(m.type==='attributes'){visit(m.target);continue}
     for(const n of m.addedNodes)if(n.nodeType===1&&n.isConnected)visit(n)
    }
   }).observe(doc,{subtree:true,childList:true,...(doc===document?{}:{attributes:true,attributeFilter:['data-scene']})});
   visit(doc)
  }
 }
 const mount=()=>{observe(document);mutations.observe(color,{attributes:true,subtree:true,attributeFilter:['data-scene']})};
 window.__wzPersonalCredit=caption();
 window.addEventListener('wz-display',()=>{window.__wzPersonalCredit=caption();visit(document)});
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',mount,{once:true});else mount()
})();

