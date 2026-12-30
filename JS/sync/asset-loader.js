/* Version-local pages of media. Script tags also work inside the sandboxed Atlas frame.
   Only the requested image, sound or compressed model is decoded. */
(() => {
  'use strict';
  const index=/*ASSET_INDEX*/{};
  const base=new URL('banks/',document.currentScript.src);
  const pending=new Map(), cache=new Map();
  const limit=12;
  function receive(n,rows){
    if(!pending.has(n))return;
    if(cache.size===limit)cache.delete(cache.keys().next().value);
    cache.set(n,rows);
    pending.get(n).resolve(rows);
    pending.delete(n)
  }
  function page(n){
    if(cache.has(n))return Promise.resolve(cache.get(n));
    if(!pending.has(n)){
      let resolve,reject;
      const job=new Promise((ok,fail)=>{resolve=ok;reject=fail});
      pending.set(n,{job,resolve});
      const missing=()=>{
        if(pending.get(n)?.job===job){
          pending.delete(n);reject(new Error('Missing atlas media '+n))
        }
      };
      window.WZModules.requestScript(new URL(n+'.js',base)).then(missing,missing)
    }
    return pending.get(n).job
  }
  async function read(key){
    if(!Object.hasOwn(index,key))throw Error('Unknown resource '+key);
    const rows=await page(index[key]);
    if(!Object.hasOwn(rows,key))throw Error('Incomplete media page');
    return rows[key]
  }
  async function sound(url){
    const m=/(?:\/|^)(lab|control)\/([\w.-]+)\.(mp3|m4a)$/.exec(url);
    return m?'data:audio/'+(m[3]==='mp3'?'mpeg':'mp4')+';base64,'+await read(m[1]+'/'+m[2]):url
  }
  function register(pages){
    for(const [name,keys] of Object.entries(pages))for(const key of keys)index[key]=name
  }
  function manual(pages){
    register(pages);
    const icons=Object.create(null);
    for(const [name,keys] of Object.entries(pages)){
      for(const key of keys){
        icons[key.slice('art/md/'.length)]=key.slice('art/'.length)
      }
    }
    return icons
  }
  window.AtlasBanks={receive,read,sound,manual,register};
  const waiting=new WeakSet();
  function show(img){
    if(!img.isConnected||waiting.has(img)||!img.dataset.atlasImg)return;
    const key=img.dataset.atlasImg;
    waiting.add(img);
    read('art/'+key).then(bytes=>{
      if(img.dataset.atlasImg===key){
        img.src=(key.startsWith('vc/')?'data:image/png;base64,':'data:image/webp;base64,')+bytes;
        delete img.dataset.atlasImg
      }
    }).catch(()=>{img.alt=img.parentElement?.getAttribute('aria-label')||''}).finally(()=>waiting.delete(img))
  }
  const near='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries)if(isIntersecting){near.unobserve(target);show(target)}
  },{rootMargin:'320px'}):null;
  function bind(img){
    if(!near||img.loading!=='lazy')show(img);
    else near.observe(img)
  }
  function walk(root,fn){
    if(root.nodeType!==1)return;
    if(root.matches('img[data-atlas-img]'))fn(root);
    for(const img of root.querySelectorAll('img[data-atlas-img]'))fn(img)
  }
  new MutationObserver(records=>{
    for(const record of records){
      for(const el of record.addedNodes)walk(el,bind);
      if(near)for(const el of record.removedNodes)walk(el,img=>near.unobserve(img))
    }
  }).observe(document.body,{childList:true,subtree:true})
})();
