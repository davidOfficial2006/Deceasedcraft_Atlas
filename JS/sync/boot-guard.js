// Installed before parser-blocking scripts. A new document preserves dependency
// order and prevents late scripts from executing twice in the same window.
(()=>{
  const url=new URL(location.href);
  if(!/^https?:$/.test(url.protocol)||url.searchParams.has('wzboot'))return;
  let timer;
  function finish(){
    clearTimeout(timer);
    window.removeEventListener('error',failed,true);
    window.removeEventListener('online',retry);
  }
  function retry(){
    finish();
    if(!navigator.onLine){window.addEventListener('online',retry,{once:true});return}
    url.searchParams.set('wzboot','1');
    url.hash=location.hash;
    location.replace(url.href);
  }
  function failed(event){
    const target=event.target;
    if(target instanceof HTMLScriptElement&&target.src&&!target.async&&!target.defer&&
       new URL(target.src).origin===location.origin)retry();
  }
  window.addEventListener('error',failed,true);
  window.addEventListener('wz-ready',finish,{once:true});
  timer=setTimeout(retry,30000);
})();
