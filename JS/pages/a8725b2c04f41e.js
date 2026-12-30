
    if (/^https?:$/.test(location.protocol)) {
      const manifest = document.createElement("link");
      manifest.rel = "manifest";
      manifest.href = "./manifest.webmanifest";
      document.head.appendChild(manifest);
    }

// Recover transient failures once, retaining the host's version query.
if(/^https?:$/.test(location.protocol))(()=>{
  const retried=new WeakMap();
  let missing=false;
  window.addEventListener('error',event=>{
    const el=event.target;
    if(el instanceof HTMLScriptElement&&el.src&&!el.async&&document.readyState==='loading'){
      missing=true;
      return
    }
    const prop=el instanceof HTMLImageElement&&!el.srcset?'src':
      el instanceof HTMLLinkElement&&el.rel==='stylesheet'?'href':'';
    if(!prop||!el[prop]||navigator.onLine===false)return;
    const original=el[prop],url=new URL(original);
    if(url.origin!==location.origin||!/^https?:$/.test(url.protocol)||url.searchParams.has('wzretry')||retried.get(el)===original)return;
    retried.set(el,original);
    url.searchParams.set('wzretry','1');
    setTimeout(()=>{
      if(el.isConnected&&el[prop]===original)el[prop]=url.href
    },450+Math.random()*350)
  },true);
  document.addEventListener('DOMContentLoaded',()=>{
    if(!missing||document.getElementById('wz-boot-retry'))return;
    const button=document.createElement('button');
    button.type='button';button.id='wz-boot-error';
    button.textContent=window.WZPrefs?.state.lang==='en'?'Incomplete download. Reload':'资源加载不完整，点击重新加载';
    button.onclick=()=>location.reload();
    document.body.append(button)
  },{once:true})
})();
