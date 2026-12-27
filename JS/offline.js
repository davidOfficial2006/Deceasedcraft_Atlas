/* Web installs can fill in missing scenes on demand without front-loading every vehicle. */
(()=>{
 'use strict';
 if(window!==top||window.WZPack||window.WZ_STATION||!/^https?:$/.test(location.protocol)||!navigator.serviceWorker)return;
 const scope=navigator.serviceWorker;
 let current=null,state={},serial=0,timeout=0;
 const t=(a,b)=>window.WZText?.label(a,b)||a;
 function refresh(){
  const host=document.getElementById('wz-offline');
  if(!host)return;
  const {bytes=0,count=0,total=0,active=false,error=false,failed=0}=state;
  const n=Math.round(bytes/1048576),finished=total>0&&total===count;
  const text=finished?t('当前版本的资料已全部保存','This edition is fully cached'):
    error?t('暂时无法读取缓存。可重试或使用单文件版。','Cache unavailable. Retry or use the single file.'):
    failed?t('部分资料未保存，检查网络或可用空间后继续。','Some files are missing. Check your connection or storage.'):
    total?t('日常浏览只保存看过的资料。完整下载约 '+n+' MB，建议使用 Wi-Fi。','Regular browsing saves visited pages. Full download is about '+n+' MB. Wi-Fi recommended.'):
    t('正在核对可离线阅读的资料…','Checking saved files…');
  host.querySelector('h2').textContent=t('离线资料','Offline files');
  host.querySelector('p').textContent=text;
  const meter=host.querySelector('progress');
  meter.hidden=!total;meter.max=total||1;meter.value=count;
  host.querySelector('output').textContent=total?count+' / '+total:'';
  const btn=host.querySelector('button');
  btn.textContent=error?t('重试','Retry'):finished?t('已保存','Saved'):active?t('暂停下载','Pause'):t('补齐离线资料','Save offline');
  btn.disabled=finished||!current&&!error||!total&&!error;
  btn.dataset.actionOffline=active?'pause':error?'status':'start'
 }
 function post(action){
   current?.postMessage({kind:'wz-offline',action})
 }
 function read(){
   const tag=++serial;
   clearTimeout(timeout);
   timeout=setTimeout(()=>{if(tag===serial){state={error:true};refresh()}},11000);
   scope.ready.then(reg=>{
      if(tag!==serial)return;
      current=reg.active;post('status')
   }).catch(()=>{state={error:true};refresh()})
 }
 function mount(parent){
   if(parent.querySelector('#wz-offline'))return;
   const host=document.createElement('section');host.className='dp-admin';host.id='wz-offline';
   host.dataset.noTranslate='';
   host.innerHTML='<h2></h2><p></p><progress></progress><div class="dp-head"><output></output><button type="button"></button></div>';
   host.querySelector('button').addEventListener('click',e=>{
      const action=e.currentTarget.dataset.actionOffline;
      if(action==='status'){read();return}
      post(action);state.active=action==='start';refresh()
   });
   parent.append(host);refresh();read()
 }
 scope.addEventListener('message',e=>{
   if(e.source!==current||e.data?.kind!=='wz-offline')return;
   clearTimeout(timeout);state=e.data;refresh()
 });
 window.addEventListener('wz-display',refresh);
 window.WZOffline={mount}
})();
