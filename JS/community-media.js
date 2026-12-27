/* Read-only radio on the guide origin. The console owns sign-in and publication. */
(()=>{
 'use strict';
 const W=window,online=!!W.WZ_STATION;
 const pair=(zh,en)=>W.WZText?.pair(zh,en)??(Array.isArray(zh)?zh[0]:zh);
 const label=(zh,en)=>W.WZText?.label(zh,en)??zh;
 const types={bulletin:['基地广播','Broadcasts'],gallery:['照片墙','Photo wall'],note:['图鉴批注','Notes'],archive:['新闻档案','News archive']};
 const esc=x=>String(x??'').replace(/[&"'<>]/g,c=>({'&':'&amp;','"':'&quot;',"'":'&#39;','<':'&lt;','>':'&gt;'})[c]);
 const time=x=>new Date(x*1000).toLocaleString(localStorage.getItem('wz_lang')==='en'?'en':'zh-CN',{dateStyle:'medium',timeStyle:'short'});
 function dispatch(m,self){
   const id=Number(m.id),photo=m.photo?`<button class="rb-photo" data-action="view-poster" data-img="/api/photo/${id}" aria-label="${esc(label('放大照片','Enlarge photo'))}"><img loading="lazy" decoding="async" src="/api/photo/${id}" alt=""></button>`:'';
   const link=m.route&&!self&&m.route.startsWith('#/')?`<button class="rb-link" data-go="${esc(m.route)}">${pair('查看关联页','Open guide')} ›</button>`:'';
   return `<article class="rb-message">
      <header><b>${pair('管理员','Administrator')}</b><time>${time(m.created)}</time></header>
      ${photo}${m.zh||m.en?`<p data-no-translate>${m.zh&&m.en&&W.WZText?pair(m.zh,m.en):esc(m.zh||m.en)}</p>`:''}${link}</article>`
 }
 async function read(category,before=0,route=''){
   const r=await fetch('/api/radio?'+new URLSearchParams({category,before,route}),{cache:'no-store',credentials:'omit'});
   if(!r.ok)throw Error(r.status);
   return r.json()
 }
 function page(host,A){
   const docs=W.WZ_GUIDES.story.filter(b=>b.chapter==='新闻');
   const icon=A.icon,detail=A.guideDetailHref;
   const params=new URLSearchParams(location.hash.split('?')[1]);
   const bands=online?['bulletin','gallery','note','archive']:['archive'];
   let band=bands.includes(params.get('channel'))?params.get('channel'):bands[0],serial=0;
   const tune=()=>`<div class="rb-signal" aria-hidden="true">${[3,2,6,10,7,4,8,6,3,4,7,10,6,2,3,7,5,2,4,3].map(height=>`<i style="--signal:${height}"></i>`).join('')}</div>`;
   const admin=online?`<a class="rb-console" href="/admin?tab=radio" rel="noopener noreferrer" target="_blank">${pair('管理员登录','Admin sign-in')}<span aria-hidden="true">↗</span></a>`:'';
   host.innerHTML=`<div class="rb-station">
      <section class="rb-hero">
        <div class="rb-line">${tune()} <span>${online?pair('本机电台','Local station'):pair('离线档案','Offline archive')}</span></div>
        <h1>${icon('radio',30)} ${pair('基地无线电','Base radio')}</h1>
        <div class="rb-desc">${online?pair('访客可以阅览。仅管理员可登录、发布和撤下内容。','Read-only for visitors. Only the administrator can sign in, publish and withdraw posts.'):pair('离线版收录 14 篇新闻。使用完整版中的「启动图鉴.cmd」连接本机电台。','Read 14 news stories offline. Run the launcher in the full edition to connect to the local station.')}</div>
        <div class="rb-controls">${admin}
         <button data-go="#/world/story">${pair('剧情与短片','Books and films')} ›</button>
        </div>
      </section>
      <div class="rb-line rb-switch">
        <div class="rb-bands">${bands.map(k=>`<button data-band="${k}">${pair(...types[k])}</button>`).join('')}</div>
        ${online?`<button id="rb-refresh">${pair('刷新','Refresh')}</button>`:''}
      </div>
      <div id="rb-log" aria-live="polite"></div>
   </div>`;
   const log=host.querySelector('#rb-log'),controls=[...host.querySelectorAll('[data-band]')];
   const filmTimes=Object.fromEntries(docs.map(v=>[v.id,A.film(v.id)?.length]));
   const news=limit=>`<div class="rb-records">${docs.slice(0,limit).map((b,i)=>`<button data-go="${esc(detail('story',b.id))}"><i>${String(i+1).padStart(2,'0')}</i><span>${W.WZText?pair(b.name,b.en):esc(b.name)}${filmTimes[b.id]?' <small>▶ '+filmTimes[b.id]+'</small>':''}</span>${icon('chevron',17)}</button>`).join('')}</div>`;
   async function load(before=0){
      const index=++serial;
      for(let b of controls)b.setAttribute('aria-pressed',String(b.dataset.band===band));
      if(band==='archive'){
        log.innerHTML=news(docs.length);return
      }
      if(!before)log.innerHTML=`<p class="rb-wait">${pair('正在接收…','Tuning in…')}</p>`;
      else log.querySelector('.rb-more')?.remove();
      try{
       const data=await read(band,before);
       if(index!==serial||!log.isConnected)return;
       if(!before)log.innerHTML='';
       if(!data.posts.length&&!before){
         log.innerHTML=`<p class="rb-wait">${pair('该频道暂无消息。可以先查阅往期新闻。','No messages here yet. Browse the archived reports below.')}</p>`+(A.cinema?A.cinema():news(3));
       }else{
         log.insertAdjacentHTML('beforeend',`<div class="rb-feed ${band}">${data.posts.map(m=>dispatch(m,false)).join('')}</div>`);
         if(data.before){
           log.insertAdjacentHTML('beforeend',`<button class="rb-more">${pair('更早的记录','Older posts')}</button>`);
           log.querySelector('.rb-more').onclick=()=>load(data.before);
         }
       }
      }catch{if(index===serial)log.innerHTML=`<p class="rb-wait">${pair('电台暂时离线，新闻档案仍可阅读。','Station unavailable. The archive is still available.')}</p>`+news(4)}
   }
   controls.forEach(b=>b.onclick=()=>{
     band=b.dataset.band;
     history.replaceState(history.state,'','#/me/radio?channel='+band);
     load()
   });
   const refresh=host.querySelector('#rb-refresh');if(refresh)refresh.onclick=()=>load();
   load()
 }
 function mount(){
   const host=document.getElementById('page-comments');if(!online||!host)return;
   const hash=location.hash.split('?')[0];
   const exact=location.hash.length>502?hash:location.hash;
   const href='/admin?tab=radio&route='+encodeURIComponent(exact);
   const actions=`<div class="rb-tools"><button data-go="#/me/radio?channel=note">${pair('全部批注','All notes')} ›</button><a class="rb-editor" target="_blank" rel="noopener noreferrer" href="${esc(href)}">${pair('管理员批注','Admin note')} ↗</a></div>`;
   host.hidden=false;host.innerHTML=actions;
   let before=0;
   async function pull(){
     const data=await read('note',before,hash);
     if(!data.posts.length||!host.isConnected||hash!==location.hash.split('?')[0])return;
     host.querySelector('.rb-more')?.remove();
     if(!before)host.innerHTML=`<div class="section-head"><div class="section-title">${pair('无线电批注','Radio notes')}</div>${actions}</div>`;
     host.insertAdjacentHTML('beforeend',data.posts.map(v=>dispatch(v,true)).join(''));
     before=data.before;
     if(before){
       host.insertAdjacentHTML('beforeend',`<button class="rb-more">${pair('更早的批注','Older notes')}</button>`);
       host.querySelector('.rb-more').onclick=()=>pull().catch(()=>{})
     }
   }
   pull().catch(()=>{})
 }
 W.WZRadio={page,mount,placeholder:()=>online?'<section id="page-comments" class="section" hidden></section>':''}
})();
