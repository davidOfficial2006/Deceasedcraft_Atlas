(()=>{
 'use strict';
 const W=window,P=W.WZPrefs,D=document,H=D.documentElement;
 const captions={
  title:['显示与语言','Display & language'],lang:['语言','Language'],face:['字体','Typeface'],size:['字号','Text size'],
  pixel:['站内像素','Pixel'],system:['系统字体','System'],reset:['恢复默认','Reset'],done:['完成','Done'],
  demo:['沿着街道寻找补给','Look for supplies on the street'],
  quality:['演示画质','Scene quality'],auto:['自动','Auto'],lite:['流畅','Lite'],balanced:['均衡','Balanced'],high:['精细','High'],
  note:['只调整渲染清晰度，模型和教程步骤全部保留。','All models and steps are kept at every quality level.'],
  state:['当前','In use'],version:['版本与回档','Updates & recovery'],
  station:['基地管理台','Console'],restore:['整站替换 · 整合包对比 · 发布记录','Compare a release or game ZIP and review history'],
  source:['游戏配置','Game rules'],offline:['本机服务未启动','Local server offline'],
  how:['打开完整版中的「启动图鉴.cmd」即可使用管理台。','Run the launcher in the full edition to access the console.'],
  plus:['增大字号','Increase size'],minus:['减小字号','Decrease size'],
  close:['关闭设置','Close display controls']
 };
 function t(key){
  const [a,b]=captions[key]||[key,key];return P.state.lang==='en'?b:P.state.lang==='both'?a+' / '+b:a
 }
 function group(name,keys){
  return `<div class="dp-block"><b data-caption="${name}"></b><div class="dp-group is-${name}">${keys.map(k=>`<button type="button" data-choice="${name}" data-value="${k}" ${name==='lang'?'':'data-caption="'+k+'"'}>${name==='lang'?({zh:'中文',both:'中英对照',en:'English'})[k]:''}</button>`).join('')}</div></div>`
 }
 function html(compact=false){
   return `<section class="display-prefs" data-no-translate>
    <div class="dp-head"><h2 data-caption="title"></h2>${compact?'<button type="button" class="dp-close" data-pref="done">×</button>':''}</div>
    ${group('lang',['zh','both','en'])}
    <div class="dp-block dp-type"><div class="dp-head"><b data-caption="size"></b><output></output></div>
      <div class="dp-scale"><button type="button" data-pref="minus">A−</button><input type="range" min="90" max="145" step="5"><button type="button" data-pref="plus">A+</button></div>
    </div>
    ${group('face',['pixel','system'])}
    <div class="dp-sample" data-caption="demo"></div>
    ${group('quality',['auto','lite','balanced','high'])}
    <div class="dp-info"><span class="dp-state"></span>　<span data-caption="note"></span></div>
    <div class="dp-actions"><button type="button" data-pref="reset" data-caption="reset"></button>${compact?'<button class="dp-confirm" type="button" data-pref="done" data-caption="done"></button>':''}</div>
   </section>`
 }
 function admin(){
   const s=W.WZ_STATION;
   const content=s?`<p>v${s.version} · ${t('source')} ${s.pack} · #${s.revision}</p>
    <a href="/admin?tab=update" target="_blank" rel="noopener noreferrer"><b>${t('station')} ↗</b><span>${t('restore')}</span></a>`:`<p>${t('how')}</p>`;
   return `<section class="dp-admin" data-no-translate><h2>${t('version')}</h2>${content}</section>`
 }
 function draw(el){
   if(!el)return;
   for(const control of el.querySelectorAll('[data-choice]')){
     const pressed=P.state[control.dataset.choice]===control.dataset.value;
     control.setAttribute('aria-pressed',String(pressed))
   }
   for(const lab of el.querySelectorAll('[data-caption]')){
     const label=t(lab.dataset.caption);
     if(lab.textContent!==label)lab.textContent=label
   }
   const cur=P.state.size,input=el.querySelector('input');
   input.value=String(cur);input.setAttribute('aria-label',t('size'));input.setAttribute('aria-valuetext',cur+'%');
   el.querySelector('output').textContent=cur+'%';
   el.querySelector('[data-pref="minus"]').disabled=cur<=90;
   el.querySelector('[data-pref="plus"]').disabled=cur>=145;
   for(let id of ['minus','plus'])el.querySelector('[data-pref="'+id+'"]').setAttribute('aria-label',t(id));
   el.querySelector('.dp-close')?.setAttribute('aria-label',t('close'));
   el.querySelector('.dp-state').textContent=t('state')+' · '+t(P.profile())
 }
 function paint(){
   for(let el of D.querySelectorAll('.display-prefs'))draw(el);
   for(let el of D.querySelectorAll('.lang-btn')){
    el.textContent=({zh:'EN',en:'中',both:'双'})[P.state.lang];
    el.title=t('title');el.setAttribute('aria-label',t('title'));el.setAttribute('aria-haspopup','dialog')
   }
   const old=D.querySelector('.dp-admin');if(old)old.outerHTML=admin()
 }
 function wire(el){
    if(!el||el.dataset.bound)return;
    el.dataset.bound='1';
    el.addEventListener('input',e=>{if(e.target.type==='range')P.apply({size:Number(e.target.value)})});
    el.addEventListener('click',e=>{
      const button=e.target.closest('button');if(!button)return;
      const {choice,value,pref}=button.dataset;
      if(choice)P.apply({[choice]:value});
      else if(pref==='reset')P.apply(P.defaults);
      else if(pref==='done')el.closest('dialog')?.close();
      else if(pref==='plus'||pref==='minus')P.apply({size:P.state.size+(pref==='plus'?5:-5)})
    });
    draw(el)
 }
 function mount(){
    const el=D.getElementById('prefs-here');if(!el)return;
    el.innerHTML=html()+admin();wire(el.querySelector('.display-prefs'));W.WZOffline?.mount(el)
 }
 function open(anchor){
    const old=D.querySelector('dialog.wz-display');
    if(old){old.close();return}
    const dialog=D.createElement('dialog');dialog.className='wz-display';
    dialog.setAttribute('aria-label',t('title'));dialog.innerHTML=html(true);D.body.append(dialog);
    const focused=anchor||D.activeElement;
    dialog.addEventListener('close',()=>{dialog.remove();H.classList.remove('dp-locked');if(focused?.isConnected)focused.focus({preventScroll:true})},{once:true});
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    wire(dialog.querySelector('.display-prefs'));dialog.showModal();H.classList.add('dp-locked');
    dialog.querySelector('[data-choice=lang][aria-pressed=true]').focus({preventScroll:true})
 }
 Object.assign(P,{paint,open,mount});
 W.addEventListener('wz-display',paint);
 W.addEventListener('hashchange',()=>D.querySelector('dialog.wz-display')?.close())
})();
