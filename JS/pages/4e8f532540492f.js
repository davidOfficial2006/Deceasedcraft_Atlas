/* A single set of preferences shared with the embedded garage and 3-D demonstrations. */
(()=>{
 'use strict';
 if(window.WZPrefs)return;
 const doc=document,root=doc.documentElement;
 const read=(key,def)=>{try{return localStorage.getItem('wz_'+key)||def}catch{return def}};
 const write=(key,value)=>{try{localStorage.setItem('wz_'+key,String(value))}catch{}};
 const choices={lang:['zh','both','en'],face:['pixel','system'],quality:['auto','lite','balanced','high']};
 const defaults={lang:'zh',size:100,face:'pixel',quality:'auto'};
 const state={...defaults};
 const bounded=(n,a,b)=>Math.min(b,Math.max(a,n));
 function normalize(key,v){
  if(key==='size')return bounded(Math.round((+v||100)/5)*5,90,145);
  return choices[key]?.includes(v)?v:defaults[key]
 }
 for(let k of Object.keys(state))state[k]=normalize(k,read(k,defaults[k]));
 const connection=navigator.connection,save=!!connection?.saveData;
 const ram=navigator.deviceMemory||0,cores=navigator.hardwareConcurrency||0;
 const mobile=matchMedia('(pointer:coarse)').matches||/Android|iP(hone|ad|od)/.test(navigator.userAgent);
 function automatic(){
   if(save||(ram&&ram<=3)||(cores&&cores<=4))return 'lite';
   if(!mobile&&ram>=8&&cores>=10&&matchMedia('(min-width:1150px)').matches)return 'high';
   return 'balanced'
 }
 const modes={
  lite:{limit:575000,max:1.12,shadow:512,antialias:false,blur:0},
  balanced:{limit:1480000,max:1.75,shadow:1024,antialias:true,blur:1},
  high:{limit:3100000,max:2.5,shadow:2048,antialias:true,blur:1}
 };
 const profile=()=>state.quality==='auto'?automatic():state.quality;
 const detail=()=>modes[profile()];
 function ratio(base,w,h,weight=1){
   if(!w||!h)return base;
   const p=profile(),m=modes[p];
   const cap=Math.sqrt(m.limit/Math.max(1,w*h*weight));
   const request=p==='high'?Math.min(Math.max((devicePixelRatio||1),1.24),base*1.46):base;
   return Math.max(.28,Math.min(request,m.max,cap))
 }
 function shadow(n){return Math.min(n,detail().shadow)}
 const callbacks=new Set(),watch=new WeakMap();
 function track(el,fn){
  if(!el||!fn)return;
  const row={el,fn};
  if(!watch.has(el))watch.set(el,new Set());
  watch.get(el).add(row);
  const ref=typeof WeakRef==='function'?new WeakRef(row):{deref:()=>row};
  callbacks.add(ref);
  return ()=>{callbacks.delete(ref);watch.get(el)?.delete(row)}
 }
 let resize=0;
 function refresh(){
   if(resize)return;
   resize=requestAnimationFrame(()=>{
    resize=0;
    for(let ref of callbacks){
     const row=ref.deref();
     if(!row?.el.isConnected){callbacks.delete(ref);continue}
     try{row.fn()}catch{}
    }
    window.dispatchEvent(new Event('resize'))
   })
 }
 function relay(){
   const target=doc.querySelector('#garage-frame iframe')?.contentWindow;
   if(target)target.postMessage({type:'wz-display',state:{...state}},'*')
 }
 function styles(){
   root.dataset.lang=state.lang;root.lang=state.lang==='en'?'en':'zh-CN';
   root.dataset.face=state.face;root.dataset.quality=profile();root.dataset.scale=String(state.size);
   root.style.setProperty('--wz-k',String(state.size/100));
   root.style.setProperty('--wz-ratio',String(state.size/100));
   root.style.setProperty('--wz-font',state.face==='pixel'?'"Fusion Pixel","Microsoft YaHei",monospace':'system-ui,"Microsoft YaHei","PingFang SC",sans-serif');
 }
 function apply(incoming,persist=true){
   const dirty=[];
   for(const k of Object.keys(state))if(Object.hasOwn(incoming,k)){
     const val=normalize(k,incoming[k]);
     if(val===state[k])continue;
     state[k]=val;dirty.push(k);if(persist)write(k,val)
   }
   if(!dirty.length)return;
   styles();window.WZText?.sync?.();
   dispatchEvent(new CustomEvent('wz-display',{detail:{...state,dirty}}));
   relay();if(dirty.some(k=>k!=='lang'))refresh()
 }
 styles();
 const api=window.WZPrefs={state,defaults,apply,profile,detail,ratio,shadow,track,refresh,relay,
   get balanced(){return profile()==='balanced'},get light(){return profile()==='lite'},
   get high(){return profile()==='high'},get mobile(){return mobile}};
 window.addEventListener('message',e=>{
  if(window!==parent&&e.source===parent&&e.data?.type==='wz-display'&&e.data.state)apply(e.data.state,false);
  if(e.source&&e.source===doc.querySelector('#garage-frame iframe')?.contentWindow&&e.data?.type==='wz-display-ready')relay()
 });
 if(window!==parent)parent.postMessage({type:'wz-display-ready'},'*');
 window.addEventListener('storage',e=>{
  if(!e.key?.startsWith('wz_'))return;
  const k=e.key.slice(3);if(Object.hasOwn(state,k))apply({[k]:e.newValue??defaults[k]},false)
 });
 window.addEventListener('pageshow',ev=>{
   if(ev.persisted)apply(Object.fromEntries(Object.keys(state).map(k=>[k,read(k,defaults[k])])),false)
 });
})();

/* Local dictionaries only. Keep source text and option values when switching in place. */
(()=>{
 'use strict';
 if(window.WZText)return;
 const W=window,D=document,P=W.WZPrefs;
 const terms=new Map(),entries=new Map(),original=new WeakMap(),labels=new WeakMap();
 const roots=new Map(),zh=/[\u3400-\u9fff]/,attr=['placeholder','aria-label','title','alt'];
 const ignored='script,style,svg,code,pre,noscript,textarea,wz-pair,[data-no-translate],[contenteditable=true],.lang-btn,.story-text,.nf-subtitles,.cue.caption';
 const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
 const source=(v,t)=>Array.isArray(v)?[String(v[0]??''),v[1]||'']:[String(v??''),t||''];
 let language=P.state.lang,raf=0,hasNames=false,loading=false;
 function add(words,items){
   if(words)for(const [a,b] of Object.entries(words))if(a&&typeof b==='string'&&b&&a!==b)terms.set(a.trim(),b.trim());
   if(items){
     for(let [id,en] of Object.entries(items))if(en)entries.set(id,en);
     hasNames=true;
   }
   if(language!=='zh')schedule()
 }
 function item(id){return entries.get(id)||''}
 const mapped=new Map();let failed=false;
 function lookup(key){return terms.get(key)||entries.get(key)||''}
 function search(s){
    if(mapped.has(s))return mapped.get(s);
    const v=String(s).split(/[\s·，、｜]+/).map(w=>lookup(w)).filter(Boolean).join(' ').toLowerCase();
    if(mapped.size>17500)mapped.clear();
    mapped.set(s,v);return v
 }
 function duo(a,b){return !b||b===a||language==='zh'?a:language==='en'?b:a+' / '+b}
 function label(v,t){const [a,b]=source(v,t);return duo(a,b||english(a))}
 function pair(v,t){
   const [a,b]=source(v,t);
   if(!a)return esc(b);
   if(!b||a===b)return esc(a);
   return `<wz-pair><wz-zh lang="zh-CN">${esc(a)}</wz-zh><wz-en lang="en">${esc(b)}</wz-en></wz-pair>`
 }
 const counts={'种做法':'recipes','种配方':'recipes','条掉落':'drops','个容器':'containers','座建筑':'buildings','个区域':'regions','个动作':'moves','个部位':'slots','把枪械':'guns','篇教程':'tutorials','个物资点':'loot points','组配件':'slots','件套':'pieces','套':'sets','种':'types','把':'weapons','篇':'stories','条':'entries','枚':'rounds','项':'items','发':'rounds','层':'floors','处':'places','个':'items','款':'models','组':'groups','座':'buildings','台':'machines','秒':'s','件':'items','本':'books','格':'blocks','辆':'vehicles','只':'creatures','段动画':'animations','步':'steps','层建筑':'floors','物品':'items','建筑':'buildings','区域':'regions','人':'people','项配件':'parts','个配件':'attachments','个位置':'slots','张':'photos','家商店':'shops','名角色':'characters','人已探索':'explorers'};
 const word=(s)=>zh.test(s)?terms.get(s)||entries.get(s)||'':s;
 const edits={
   '个物资层':'loot floors','层建筑':'floors','台':'machines','只怪物':'mobs','套外观':'finishes','个插槽':'slots','种做法':'recipes','段':'scenes','件物品':'items','把枪':'guns','项物资':'supplies','个建筑':'buildings','个区域':'areas','条配方':'recipes','个任务':'quests','名':'people','种怪物':'mobs','种生物':'mobs','件材料':'items','秒':'s','点':'pts','张照片':'photos','格':'blocks','项交易':'trades','种配件':'parts','只':'mobs','列':'columns','种类型':'types','个部件':'parts'
 };
 Object.assign(counts,edits,{'处掉落来源':'loot sources','处掉落记录':'loot records','件配件':'attachments','个可用槽位':'open slots','个配置':'vehicle profiles','个涂装':'finishes','区块':'chunks','容器':'containers','实体':'entities','套可选':'options','级':'levels','阶':'stages','版':'releases','份':'entries','条完整教程':'courses','条资料':'entries','项基础属性':'base stats','台多方块逐层搭建':'layered multiblock guides'});
 function unit(n,v){return n!=='1'||['s','pts','people','supplies'].includes(v)?v:v.replace(/ies$/,'y').replace(/(ch|sh|x|s)es$/,'$1').replace(/s$/,'')}
 const variable=[
  [/^(\d{2})\s+([\u3400-\u9fffA-Z].+)$/,m=>terms.get(m[2])?m[1]+' '+terms.get(m[2]):''],
  [/^第\s*(\d+)\s*套外观$/,m=>'Finish '+m[1]],
  [/^可装\s*(\d+)\s*件$/,m=>m[1]+' compatible attachments'],
  [/^([\d.]+)\s*次\/秒$/,m=>m[1]+' hits/s'],
  [/^([+-]?\d+(?:\.\d+)?%)\s*(.+?)$/,m=>terms.get(m[2])?m[1]+' '+terms.get(m[2]):''],
  [/^([\u3400-\u9fff]{1,10})\s+([+-]?\d+(?:\.\d+)?)(%| s| kg| m)?$/,m=>terms.get(m[1])?terms.get(m[1])+' '+m[2]+(m[3]||''):''],
  [/^存储槽\s*(\d+)$/,m=>'Slot '+m[1]],
  [/^还有\s*(\d+)\s*张$/,m=>m[1]+' more'],
  [/^还有\s*(\d+)\s*座建筑可搜到，进入对应建筑页查看完整掉落。$/,m=>m[1]+' more buildings. Open a building to view its full loot table.'],
  [/^(.*)（效果参数\s*(\d+)）$/,m=>terms.get(m[1].trim())?terms.get(m[1].trim())+' (amplifier '+m[2]+')':''],
  [/^([^()]+?)\s+等$/,m=>terms.get(m[1].trim())?terms.get(m[1].trim())+' and more':''],
  [/^(正|负)\s*(\d+)\s*层$/,m=>m[1]==='负'?'B'+m[2]:'Floor '+m[2]],
  [/^第(\d+)行第(\d+)列[，,]\s*(.*)$/,m=>word(m[3])?'Row '+m[1]+', column '+m[2]+': '+word(m[3]):''],
  [/^第\s*(\d+)\s*(波|步|章|条|组|场|段|发|页|幕)$/,m=>({'步':'Step','波':'Wave','章':'Chapter','条':'Entry','组':'Group','场':'Scene','段':'Clip','发':'Round','页':'Page','幕':'Act'})[m[2]]+' '+m[1]],
  [/^(\d+(?:\.\d+)?)?\s*(左转|右转|上移|下移|抬头|低头)\s*(-?\d+(?:\.\d+)?)\s*°$/,m=>word(m[2])?word(m[2])+' '+m[3]+'°':''],
  [/^(\d+\s*\/\s*\d+)\s+(.+)$/,m=>word(m[2])?m[1]+' '+word(m[2]):''],
  [/^([0-9]+)\s*[×x]\s*(\d+)\s*格$/,m=>m[1]+' × '+m[2]+' blocks'],
  [/^宽\s*(\d+)\s*深\s*(\d+)\s*高\s*(\d+)$/,m=>m[1]+' W × '+m[2]+' D × '+m[3]+' H'],
  [/^(\d+(?:\.\d+)?)\s*(?:格|米)\/秒$/,m=>m[1]+' m/s'],
  [/^(?:当前|全部|共|已选|已装)\s*(\d[\d,.]*)\s*(.*)$/,m=>counts[m[2]]?m[1]+' '+unit(m[1],counts[m[2]]):''],
  [/^(?:打开\s*)(.+?)\s*的 3D 模型$/,m=>word(m[1])?'3D · '+word(m[1]):''],
  [/^(返回|收藏|移除收藏|标为备齐|放大查看|放大|取消收藏|演示|主|副|查看|跳转至|按住|轻点|松开)\s*(.+?)(?:原图)?$/,m=>word(m[2])?({'返回':'Back to','收藏':'Favorite','放大查看':'Zoom in on','放大':'Zoom in on','标为备齐':'Mark ready','跳转至':'Go to','移除收藏':'Unfavorite'}[m[1]]||word(m[1])||'')+' '+word(m[2]):''],
  [/^(.*?)(?:的)?配方$/,m=>word(m[1])?word(m[1])+' recipe':''],
  [/^(.+?)\s*((?:轻|重)?机枪|步枪|霰弹枪|狙击枪|手枪|冲锋枪|散弹枪|手枪弹|步枪弹|狙击枪弹)$/,m=>word(m[1])&&word(m[2])?word(m[1]).trim()+' '+word(m[2]):''],
  [/^([◎⌁▰╱◉▣▶✔◆·→←]\s*)(.+)$/,m=>word(m[2])?m[1]+word(m[2]):''],
  [/^(.+?)\s*([↕⇄›°])$/,m=>word(m[1])?word(m[1])+' '+m[2]:''],
  [/^(\S+)\s*(5\.11\.\d+)$/,m=>word(m[1])?word(m[1])+' '+m[2]:''],
  [/^([^a-zA-Z0-9]+?)\s*([+−\-×~<≥≤>＝=])\s*(\d[\d，,.\s\-–/%+×:~]*)\s*([\u4e00-\u9fff]*)$/,m=>{
     const a=terms.get(m[1].trim()),b=m[4]?counts[m[4]]||terms.get(m[4]):'';
     return a&&(!m[4]||b)?a+' '+m[2]+m[3].trim()+(b?' '+b:''):''
  }],
  [/^第\s*([0-9]+)\s*层$/,m=>'Floor '+m[1]],
  [/^地(?:下|底)\s*(\d+)\s*层$/,m=>'B'+m[1]],
  [/^([0-9]+)\s*号位$/,m=>'Slot '+m[1]],
  [/^(\d+)\s*\/\s*(\d+)\s*页$/,m=>'Page '+m[1]+' / '+m[2]],
  [/^(\d[\d,.]*(?:\s*\/\s*\d+)?)\s*([\u4e00-\u9fff]{1,6})$/,m=>counts[m[2]]?m[1]+' '+unit(m[1],counts[m[2]]):''],
  [/^([Tt]\d[\s·-]*)(.+)$/,m=>terms.has(m[2])?m[1]+terms.get(m[2]):''],
  [/^(.*?)(\s*[+−\-×~<≥≤>＝=]?\s*\d[\d，,.\s\-–/%+×:~]*)([\u4e00-\u9fff]*)$/,m=>{
     const a=terms.get(m[1].trim()),b=m[3]?counts[m[3]]||terms.get(m[3]):'';
     return a&&(!m[3]||b)?a+' '+m[2].trim()+(b?' '+b:''):''
  }],
  [/^([«›‹»▼▲↓↑✓✔➜✕◆·#★☆＋✦←→×〈〉〈\s]+)(.+)$/,m=>terms.has(m[2])?m[1]+terms.get(m[2]):''],
  [/^(.+?)([›‹»«↗→←×？！：:…·↓↑✓✔！\s]+)$/,m=>terms.has(m[1])?terms.get(m[1])+m[2]:''],
  [/^(.*?)([（(].+[）)])$/,m=>terms.has(m[1].trim())?terms.get(m[1].trim())+' '+m[2]:'']
 ];
 function english(key,small=false){
   if(!key||key.length>3900)return '';
   if(terms.has(key))return terms.get(key);
   let flat=key.replace(/\s+/g,' ').trim();
   if(terms.has(flat))return terms.get(flat);
   if(flat.length>480)return '';
   for(let [re,build]of variable){const m=flat.match(re);if(m){const val=build(m);if(val)return val}}
   if(!small){
    const parts=flat.split(/(\s+\/\s+|\s*[·丨｜|•＋+、，,；;：:]\s*|\s+→\s+|\s+×\s*)/);
    if(parts.length>1){
      let changed=false,unknown=false;
      for(let i=0;i<parts.length;i+=2){
        if(!zh.test(parts[i]))continue;
        const value=english(parts[i],true);
        if(value){parts[i]=value;changed=true}
        else unknown=true
      }
      if(changed&&(!unknown||language==='en'))return parts.join('').replace(/[，、]/g,', ').replace(/：/g,': ')
    }
   }
   return ''
 }
 function translated(s,el,isAttr){
    const key=s.trim();
    if(!key||language==='zh'||!zh.test(key))return s;
    let en=english(key);if(!en||en===key)return s;
    if(!isAttr&&language==='both'&&el.closest('.gs-socket,.gs-macro,#total,#info,#driveBar .keys,#bayBtn,#photoTime,.dr-options,.gs-switcher,.pMark,.field-ui,.pCounter,#garage-book,.gs-annotate,.gs-rail,#slotLayer,.named-hotspot,.ride-key,.dr-hotkeys')){
      if((!el.title||el.hasAttribute('data-wz-tip'))&&el.title!==key+' / '+en){el.title=key+' / '+en;el.setAttribute('data-wz-tip','')}
      return s
    }
    if(!isAttr){
      if(D.getElementById('guide-display')&&el.closest('button,#driveBar,#tools,#toolbar,#viewer,select,.slotTag,.top')){
        en=({'选车':'Pick','组装配件':'Parts','上一辆':'Prev','下一辆':'Next','第一人称':'1st','第三人称':'3rd','驾驶演示':'Guide','车身部件':'Body','自转':'Spin','存图':'Save','复位':'Reset','特写':'Focus','仅已装':'Fitted','驾驶':'Drive','上车点火':'Start','制作方法':'Build','暂停环境':'Freeze','键位':'Keys','查看档案':'Info','光照时段':'Time','未安装':'Empty','恢复默认':'Reset','撤销':'Undo','拆下':'Remove','发动机':'Engine','点击安装':'Fit','切换视角':'View','车轮':'Wheel','局部特写':'Focus','退出特写':'Back','维修车库':'Garage'})[key]||en
      }
      if(el.closest('section>.picture+*')&&el.closest('.cue'))return s;
      if(el.closest('.sections'))en=({'机器':'Machines','RS 科技':'RS','安防':'Security','沉浸工程':'IE','实操':'Practice'})[key]||en;
      if(el.closest('.lab-screen'))en=({'生命':'HP','对人':'Player','护甲':'Armor','攻击':'ATK','移速':'SPD','追踪':'Range'})[key]||en;
      if(el.closest('.field-stats,.field-home'))en=({'更新日志':'Notes','掉落条目':'Drops','建筑':'Sites'})[key]||en;
      if(el.closest('#viewSwitch,.aw-view,#driveBar,.view-switch'))en=({'第一人称':'1st','第三人称':'3rd','仅枪械':'Gun'})[key]||en;
      if(el.closest('#keys'))en=({'待机':'Idle','按住':'Hold','空格':'Space'})[key]||en;
      if(el.closest('.lab-head,.lab-travel,.lab-moves,.lab-row,.lab-settings'))en=({'生物观察室':'Lab','头目级':'Boss','看外景':'Field','疾飞':'Dash','飞行':'Fly','档案':'Info','攻击方式':'Attacks','攻击演示':'Attack'})[key]||en;
      if(el.closest('.gs-switch,.gs-actions'))en=({'换枪':'Swap','保存当前方案':'Save','枪械数值':'Stats','清空配件':'Reset','推荐方案':'Builds','导入码':'Import','分享码':'Share'})[key]||en;
      if(el.id==='garage-book')en=({'档案':'Info','车型':'Cars','选车':'Cars'})[key]||en;
      if(el.id==='place-model'&&key==='整栋与分层')en='3D floors';
      if(el.closest('.pDesk,.os-links,.pStage'))en=({'窗口演示':'GUI','单步':'Step','联播':'Auto','联播 ✓':'Auto ✓','联播 ○':'Auto ○'})[key]||en
    }
    let value=duo(key,en);
    if(language==='both'&&!isAttr){
      const tight=el.closest('.tabbar,.global-tools,.route-tools,.topbar-left,.nav-back,.back-text,.topbar-center,.at-line,.aw-hd,.guide-nav,.keycap,#slotLayer');
      if(tight&&!el.closest('.tabbar'))value=key;
      else if(el.closest('.tabbar,button,.lab-head,.lab-screen,.gs-actions,.field-stats,.field-front h1,.zone-badge,#viewSwitch,#move,#keys kbd')&&el.tagName!=='OPTION')value=key+'\n'+en;
      else if(en.length>60||key.length>18)value=key+'\n'+en
    }
    return s.replace(key,()=>value)
 }
 function replace(n){
   const el=n.parentElement,prev=original.get(n);
   if(!el||!n.isConnected||(!prev&&!el.hasAttribute('data-wz-tip')&&(!zh.test(n.nodeValue)||language==='zh'))||el.closest(ignored))return;
   const input=prev&&n.nodeValue===prev.value?prev.raw:n.nodeValue;
   const value=translated(input,el,false);
   if(language!=='both'&&el.hasAttribute('data-wz-tip')){el.removeAttribute('title');el.removeAttribute('data-wz-tip')}
   if(value!==input)original.set(n,{raw:input,value});else original.delete(n);
   if(el.hasAttribute('data-wz-lines')||(language==='both'&&value!==input&&value.includes('\n'))){
      el.toggleAttribute('data-wz-lines',language==='both'&&value!==input&&value.includes('\n'))
   }
   if(value!==n.nodeValue){
     if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.value;
     n.nodeValue=value
   }
 }
 function access(el){
   if(!el?.isConnected||el.closest(ignored))return;
   let saved=labels.get(el);
   for(let k of attr){
     const old=el.getAttribute(k);if(!old)continue;
     const previous=saved?.[k];
     const input=previous&&previous.value===old?previous.raw:old;
     if(!zh.test(input)||el.hasAttribute('data-wz-tip'))continue;
     const value=translated(input,el,true);
     if(old!==value){
       if(!saved){saved={};labels.set(el,saved)}
       saved[k]={raw:input,value};el.setAttribute(k,value)
     }
   }
 }
 function translate(node,force=false){
   if(!node||(!force&&language==='zh'))return;
   if(node.nodeType===3){replace(node);return}
   if(![1,9,11].includes(node.nodeType)||!node.isConnected)return;
   if(node.matches?.(ignored))return;
   const walker=D.createTreeWalker(node,NodeFilter.SHOW_TEXT);
   while(walker.nextNode())replace(walker.currentNode);
   if(node.nodeType===1)access(node);
   for(let el of node.querySelectorAll('[placeholder],[aria-label],[title],[alt]'))access(el)
 }
 function root(host){
   if(!host)return;
   if(roots.has(host)){
     if(!host.host||host.getElementById('wz-reading'))return;
     roots.get(host).disconnect();roots.delete(host)
   }
   if(host.host){
      host.host.dataset.reading=language;
      const fix=D.createElement('style');fix.id='wz-reading';
      fix.textContent=`:host,:host :where(*:not(svg,svg *)),:host ::placeholder{font-family:var(--wz-font,"Fusion Pixel","Microsoft YaHei",monospace)!important;letter-spacing:0!important}
        :host h1{min-width:0;max-width:100%;white-space:normal!important;overflow-wrap:anywhere;line-height:1.35!important}
        :host :is(button,select,option,textarea,input){max-width:100%;overflow-wrap:anywhere}
        :host .press-key,:host kbd{--wz-k:clamp(.96,var(--wz-ratio),1.15)}
        :host(:not([data-reading=zh])) :is(.shell,.layout,main,.cinema,.training,.layout aside,.run){max-width:100%!important;box-sizing:border-box!important}
        :host(:not([data-reading=zh])) :is(.shell,.layout,main,.cinema,.training,.layout aside){min-width:0!important}
        :host(:not([data-reading=zh])) .run{flex-shrink:0!important}
        :host(:not([data-reading=zh])) :is(.training header>div:first-child,.stamp,#status){min-width:0}
        :host(:not([data-reading=zh])) #count{white-space:nowrap}
        :host(:not([data-reading=zh])) :is(.pKeys,.pTitle,.pDesk,.techguide,.techguide button,.techguide button span,.imprint,.lineInfo,.proof,.imprint summary,.os-lane,.os-links,.machine,.factory,.body,.pStage,.stage,.catalog,.chapter,.timeline){min-width:0!important;max-width:100%!important;box-sizing:border-box;overflow-wrap:anywhere}
        :host(:not([data-reading=zh])) .pMark strong{max-width:min(180px,69vw);width:max-content;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;font-size:14px!important}
        :host(:not([data-reading=zh])) .imprint summary{display:flex!important;flex-wrap:wrap!important;gap:6px!important;height:auto!important;box-sizing:border-box!important}
        :host(:not([data-reading=zh])) .imprint summary :is(b,span){max-width:90%!important;min-width:0!important;flex-shrink:1!important;white-space:normal!important;overflow-wrap:anywhere;line-height:1.32}
        :host(:not([data-reading=zh])) .imprint summary span{flex-basis:85%!important}
        :host(:not([data-reading=zh])) .pStage .pHelp{transform:none!important;left:60px!important;right:7px!important;width:auto!important;max-width:max-content!important;box-sizing:border-box;line-height:1.25!important}
        :host(:not([data-reading=zh])) .pMark{max-width:95%!important}
        :host(:not([data-reading=zh])) :is(.pKeys button,.pTitle button){white-space:pre-line!important;height:auto!important;min-height:43px!important;padding:4px!important;min-width:0}
        @media(max-width:620px){
         :host(:not([data-reading=zh])) .training header{flex-wrap:wrap!important;gap:4px}
         :host(:not([data-reading=zh])) .training header h2{font-size:clamp(16px,4.7vw,19px)!important;line-height:1.3!important}
         :host(:not([data-reading=zh])) .training header>div:first-child{flex:1;overflow-wrap:anywhere!important}
         :host(:not([data-reading=zh])) :is(#keys,.looking,.keyboard,#jumpReview,#action,.scrub,.transport,.training header,.pTitle,.pDesk,.os-links){--wz-k:clamp(.95,var(--wz-ratio),1.1)}
         :host(:not([data-reading=zh])) #action{width:calc(100% - 20px)!important;max-width:calc(100% - 20px)!important;box-sizing:border-box;text-align:center}
         :host(:not([data-reading=zh])) #keys{display:flex;flex:1!important;min-width:0!important;max-width:100%;gap:3px!important}
         :host(:not([data-reading=zh])) #keys kbd{min-width:0!important;white-space:normal!important;overflow-wrap:anywhere!important;line-height:1.2!important;font-size:14px!important}
         :host(:not([data-reading=zh])) #jumpReview{max-width:28%!important;font-size:14px!important}
         :host(:not([data-reading=zh])) .shell :is(.pDesk .pTitle b,.pTitle span){white-space:normal!important;min-width:0!important}
         :host(:not([data-reading=zh])) .os-links{display:grid!important;grid-template-columns:1fr 1fr!important}
         :host(:not([data-reading=zh])) .os-links select{grid-column:1/-1!important;grid-row:1;width:100%}
        }
        :host(:not([data-reading=zh])) section:has(>.picture){max-width:100%;min-width:0;box-sizing:border-box}
        :host(:not([data-reading=zh])) section:has(>.picture) :is(footer,nav){display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;height:auto!important;max-width:100%;box-sizing:border-box}
        :host(:not([data-reading=zh])) section:has(>.picture) nav{grid-template-columns:repeat(2,minmax(0,1fr))!important}
        :host(:not([data-reading=zh])) section:has(>.picture) button{white-space:pre-line!important;min-width:0!important;min-height:43px;line-height:1.31!important;padding:4px!important}
        :host(:not([data-reading=zh])) section:has(>.picture) header b{min-width:0;white-space:normal}
        :host([data-reading=both]) [data-wz-lines]{white-space:pre-line!important;overflow-wrap:anywhere!important;line-height:1.23!important;min-width:0}
        :host([data-reading=both]) button[data-wz-lines]{height:auto!important}
        :host(:not([data-reading=zh])) :is(.os-links,.transport,.controls,.scrub,.factory,.layout,.stage,.keyboard,.looking){min-width:0!important;max-width:100%!important;box-sizing:border-box}
        :host(:not([data-reading=zh])) .os-links{height:auto!important;flex-wrap:wrap!important}
        :host(:not([data-reading=zh])) .os-links select{max-width:100%!important;min-width:0!important;flex:1 1 100px}
        :host(:not([data-reading=zh])) .os-links button{min-width:0;white-space:pre-line!important;line-height:1.3!important}
        :host(:not([data-reading=zh])) #viewSwitch{max-width:62%;gap:2px}
        :host(:not([data-reading=zh])) #viewSwitch button{font-size:clamp(14px,3.85vw,16px)!important;min-width:0;padding:4px 6px!important}
        :host(:not([data-reading=zh])) .stamp{max-width:35%;box-sizing:border-box;line-height:1.2!important}
        :host(:not([data-reading=zh])) #move{font-size:clamp(15px,4.1vw,18px)!important}
        :host(:not([data-reading=zh])) #action{font-size:clamp(15px,4.12vw,20px)!important;line-height:1.28!important}
        :host(:not([data-reading=zh])) :is(#motionLabel,#lookHint,#action){white-space:normal!important;overflow-wrap:anywhere!important}
        :host .sections button{height:auto!important;min-height:43px!important;text-align:center;line-height:1.26!important;white-space:normal!important;min-width:0!important}
        :host .imprint summary b{color:var(--fg,inherit)!important}
        :host .imprint summary span{color:var(--dim,inherit)!important}
        :host .imprint summary svg{flex-shrink:0!important}
        :host .scState{box-sizing:border-box;max-width:calc(100% - 140px)!important;font-size:calc(16px * clamp(.95,var(--wz-ratio),1.12))!important}
        :host .pStage{--wz-k:clamp(.98,var(--wz-ratio),1.15)}
        :host :is(#point,#lookHint,#motionLabel){overflow-wrap:anywhere;white-space:normal!important;line-height:1.26!important}
        :host #point{display:block;height:auto!important;margin-bottom:3px}
        :host .scrub{height:auto!important;min-height:54px!important}
        :host .scrub button{min-width:0;white-space:normal!important}
        :host .speeds{--wz-k:clamp(.98,var(--wz-ratio),1.08)}
        :host(:not([data-reading=zh])) :is(.sections,.factory,.transport .controls){height:auto!important;flex-wrap:wrap!important}
        :host(:not([data-reading=zh])) :is(.sections button,.factory button,.transport .controls button){height:auto!important;line-height:1.25!important;min-height:43px!important;min-width:0;white-space:normal!important}
        @media(max-width:780px){
          :host .sections{display:grid!important;grid-template-columns:.82fr 1.27fr .82fr 1.52fr .82fr!important;gap:4px!important;padding:4px!important}
          :host .shell .sections>button{--wz-k:1!important;font-size:clamp(14px,4.15vw,19px)!important;min-width:0!important;padding:7px 0!important;gap:0!important;align-self:stretch!important}
          :host :is(.sections svg,.sections i){display:none!important}
          :host(:not([data-reading=zh])) .sections{display:flex!important}
          :host(:not([data-reading=zh])) .sections button{flex:1 0 29%!important}
          :host :is(.imprint summary,.factory,.scrub,.transport,.speeds,#jumpReview,#keys,.pStage .pHelp,.pDesk button){--wz-k:clamp(.94,var(--wz-ratio),1.12)}
          :host .factory button{min-width:0!important;height:auto!important;line-height:1.27!important;white-space:normal!important}
          :host .pHelp{max-width:calc(100% - 73px);white-space:normal!important;font-size:15px!important;left:56px!important}
          :host .scState{max-width:calc(100% - 126px)!important}
          :host :is(.transport,.scrub,.speeds){height:auto!important}
          :host .scrub button{padding-inline:5px!important}
          :host #point{font-size:16px!important}
          :host .timeline{overflow:visible!important}
          :host #viewSwitch button{--wz-k:clamp(.96,var(--wz-ratio),1.12)}
          :host #lookHint{font-size:clamp(15px,4.85vw,20px)!important}
          :host(:not([data-reading=zh])) .scrub{display:grid!important;grid-template-columns:1fr 1fr!important}
          :host(:not([data-reading=zh])) .timeline{grid-column:1/-1!important;grid-row:1!important}
        }`;
      host.append(fix)
   }
   const observer=new MutationObserver(list=>{
     if(language==='zh')return;
     for(const m of list){
       if(m.type==='attributes'){access(m.target);continue}
       if(m.type==='characterData'){replace(m.target);continue}
       for(const n of m.addedNodes)if(n.isConnected)translate(n)
     }
   });
   roots.set(host,observer);watch(host,observer);translate(host)
 }
 function watch(el,ob){
   ob.disconnect();
   if(language!=='zh')ob.observe(el,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attr})
 }
 function retire(){
   for(const [el,ob] of roots)if(!el.isConnected){ob.disconnect();roots.delete(el)}
 }
 function sweep(){
   raf=0;retire();
   for(const [el,ob] of roots){if(el.host)el.host.dataset.reading=language;ob.disconnect();translate(el,true);watch(el,ob)}
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(sweep)}
 function ensure(){
   if(hasNames||!W.WZModules?.load)return;
   if(!loading)loading=W.WZModules.load('names').then(()=>{failed=false}).catch(()=>{failed=true}).finally(()=>{loading=false});
   return loading
 }
 function sync(){
   if(language===P.state.lang)return;
   language=P.state.lang;
   if(language!=='zh')ensure();
   sweep()
 }
 W.WZText={pair,label,item,english,lookup,search,get loaded(){return hasNames},get failed(){return failed},translate,add,root,retire,sync,ensure,get lang(){return language}};
 function start(){root(D.body);if(language!=='zh')ensure()}
 if(D.body)start();else D.addEventListener('DOMContentLoaded',start,{once:true});
 W.addEventListener('hashchange',()=>requestAnimationFrame(retire));
})();

window.WZText.add({"亡者图鉴":"Field Guide","亡者图鉴首页":"Guide home","亡者世界":"DeceasedCraft","生存图鉴":"Field Guide","探索区域":"Explore","全站搜索":"Search","区域":"Areas","生物":"Mobs","装备":"Gear","世界":"World","基地":"Base","社区":"Community","无线电":"Radio","无线电社区":"Radio","搜索":"Search","搜寻":"Search","搜索结果":"Results","查建筑掉落，选生存装备，规划搜刮路线。":"Find building loot, pick your gear and plan a supply run.","建筑":"Buildings","物品":"Items","生物图鉴":"Bestiary","生物分类":"Categories","怪物":"Monsters","装备图鉴":"Equipment","科技":"Technology","科技产线":"Production lines","枪械":"Firearms","枪械库":"Armory","改枪台":"Gunsmith","护甲套装":"Armor sets","近战武器":"Melee","近战兵器库":"Melee weapons","武器":"Weapons","载具":"Vehicles","载具设计台":"Garage","驾驶":"Drive","部件":"Parts","配件":"Attachments","弹药库":"Ammunition","饰品":"Accessories","跑酷":"Parkour","动作":"Actions","剧情":"Story","新闻":"News","机器":"Machines","教程":"Tutorials","更新":"Updates","更新日志":"Patch notes","版本改动":"Changes","版本":"Version","简介":"Overview","设置":"Settings","基地设置":"Base settings","我的基地":"My base","整合包常见问题":"Modpack FAQ","整合包":"Modpack","官方":"Official","原版":"Vanilla","非官方攻略 · 仅供参考":"Unofficial field guide","该资料仅供参考，所有资料以官方整合包数据为准":"Check the official modpack for the final in-game values.","返回":"Back","返回顶部":"Back to top","回到顶部":"Back to top","返回首页":"Home","首页":"Home","点击":"Click","拖动":"Drag","切换":"Switch","上一页":"Prev","下一页":"Next","上一步":"Prev","下一步":"Next","上一条":"Prev","下一条":"Next","上一篇":"Previous","下一篇":"Next","上一个":"Previous","下一个":"Next","上一层":"Down","下一层":"Up","上一句":"Previous line","下一句":"Next line","继续":"Resume","重新开始":"Restart","从头开始":"Restart","回到开头":"Restart","重置":"Reset","复位":"Reset","恢复":"Restore","放大":"Zoom in","缩小":"Zoom out","目录":"Index","关闭目录":"Close index","全屏":"Fullscreen","全屏切换":"Toggle fullscreen","退出全屏":"Exit fullscreen","视角":"View","第三人称":"Third person","第一人称":"First person","默认视角":"Default view","原始视角":"Default view","切换视角":"Switch camera","左右拖动查看":"Drag to rotate","拖动旋转":"Drag to orbit","拖动旋转 · 双指缩放":"Drag to orbit · Pinch to zoom","双指缩放":"Pinch to zoom","拖动旋转 · 双指缩放平移 · 双击特写":"Orbit, pinch or pan. Double tap for detail.","关闭":"Close","开启":"On","打开":"Open","关闭设置":"Close settings","关闭图片":"Close image","关闭搜索":"Close search","确定":"OK","完成":"Done","取消":"Cancel","保存":"Save","清空":"Clear","清除":"Clear","选择":"Select","移除":"Remove","删除":"Delete","收起":"Collapse","展开":"Expand","展开全部":"Expand all","全部":"All","所有":"All","其他":"Other","其它":"Other","无":"None","暂无":"None yet","有":"Yes","是":"Yes","否":"No","已选":"Selected","默认":"Default","自动":"Auto","手动":"Manual","当前":"Current","显示":"Display","隐藏":"Hide","操作":"Controls","基础操作":"Controls","说明":"Notes","更多":"More","详情":"Details","资料来源":"Sources","数据来源":"Sources","官方说明":"Official notes","来源":"Source","旧版":"Legacy","旧版档案":"Archive","待核对":"Unverified","旧版记录":"Archive","新增":"New","已删除":"Removed","已修改":"Updated","更新内容":"What's new","正常":"Normal","加载中…":"Loading…","正在载入…":"Loading…","模型加载中…":"Loading model…","重试":"Retry","常见问题":"FAQ","安装到手机":"Install on phone","安装与启动":"Installation","离线可用":"Offline ready","离线版":"Offline","全站搜索 (Ctrl+K)":"Search (Ctrl+K)","切换电脑/手机版":"Switch desktop and mobile layouts","切换浅色背景":"Use light mode","切换深色背景":"Use dark mode","显示与语言":"Display & language","字号":"Text size","字体":"Typeface","系统字体":"System","站内像素":"Pixel","恢复默认":"Reset","语言":"Language","画质":"Quality","流畅":"Lite","均衡":"Balanced","精细":"High","加入基地收藏":"Add to favorites","加入收藏":"Favorite","已收藏":"Saved","取消收藏":"Unfavorite","移出基地收藏":"Remove from favorites","基地收藏":"Favorites","收藏":"Favorite","我的收藏":"Favorites","最近查看":"Recently viewed","清空记录":"Clear history","浏览记录":"History","本地记录":"Local only","上一项":"Previous","下一项":"Next","列表视图":"List","卡片视图":"Cards","列表":"List","卡片":"Cards","筛选":"Filter","排序":"Sort","分类":"Categories","类型":"Type","标签":"Tags","同标签":"Same tags","名称":"Name","推荐":"Recommended","稀有度":"Rarity","普通":"Normal","简单":"Easy","困难":"Hard","难度":"Difficulty","地区":"Region","等级":"Level","性能":"Performance","生存机制":"Survival","装备与搜刮":"Gear and loot","音效":"Audio","音效 开":"Sound on","音效 关":"Sound off","音效开":"Sound on","音效关":"Sound off","关闭音效":"Mute sounds","开启音效":"Enable sounds","关闭全站音效":"Mute all sounds","开启全站音效":"Enable all sounds","打开全站音效":"Enable all sounds","已静音":"Muted","音量":"Volume","静音":"Mute","取消静音":"Unmute","配乐":"Music","末世原声":"Soundtrack","TqLxQuanZ · 官方配乐":"TqLxQuanZ · Official soundtrack","作者主页":"Creator page","点击播放":"Play","播放":"Play","暂停":"Pause","继续播放":"Resume","停止播放":"Stop","播放进度":"Playback position","重播":"Replay","收起播放器":"Hide player","打开原声播放器":"Open music player","上一首":"Previous track","下一首":"Next track","切换播放速度":"Playback speed","切换动画速度":"Animation speed","自动播放":"Autoplay","播放动画":"Play animation","暂停动画":"Pause animation","动画进度":"Progress","动画":"Animation","演示":"Demo","下一段":"Next scene","上一段":"Previous scene","实操":"Practice","第一篇":"Chapter one","一线生机":"A Glimmer of Hope","遗忘":"Forgotten","曾经的身影":"Familiar Shadows","我们的蜕变":"Our Transformation","曾经的我们":"Who We Were","残破":"Shattered","配方":"Recipe","配方来源":"Recipe source","制作配方":"Crafting","合成配方":"Recipes","合成配方库":"Recipe book","查看配方":"View recipe","查看合成用途":"Used in","合成用途":"Uses","用途":"Uses","合成材料":"Ingredients","制作材料":"Materials","材料":"Materials","材料清单":"Materials","产出":"Output","输入":"Input","输出":"Output","工作台":"Crafting table","无序":"Shapeless","有序":"Shaped","无序合成":"Shapeless crafting","有序合成":"Shaped crafting","序列装配":"Sequenced assembly","堆叠":"Stack","数量":"Count","重量":"Weight","容量":"Capacity","示例配方":"Example recipe","暂无合成配方":"No recipe recorded","更新通用配方":"Updated recipes","新增配方索引":"New recipes","可制作":"Craftable","制作":"Craft","装配":"Install","装备详情":"Equipment details","单件":"Single","正在装配模型…":"Loading model…","待机":"Idle","装入":"Insert","取下":"Remove","卸下":"Remove","安装":"Install","已安装":"Equipped","已装配":"Equipped","返回列表":"Back to list","确认":"Confirm","对比":"Compare","查看":"View","大":"Large","小":"Small","中":"Medium","中型":"Medium","大型":"Large","超大型":"Extra large","小型":"Small","伤害":"Damage","护甲":"Armor","速度":"Speed","上限":"Limit","双持":"Dual wield","开":"On","关":"Off","搜索名称、物品 ID 或关键词":"Search name, item ID or keyword","搜索图鉴":"Search guide","热门搜索与最近查找":"Popular and recent searches","交易委托":"Trades and jobs","人物委托":"NPC requests","清空历史":"Clear history","最近搜索":"Recent searches","热门搜索":"Popular searches","↑ ↓ 选择　Enter 打开　Esc 关闭":"↑ ↓ Select　Enter Open　Esc Close","搜索掉落物、建筑或物品 ID":"Search loot, buildings or IDs","搜索掉落物、建筑或物品ID":"Search loot, buildings or IDs","搜索掉落物、建筑或物品 ID…":"Find loot or buildings…","搜索掉落物、建筑或物品 ID...":"Find loot or buildings…","热门查找":"Popular","豹2A6":"Leopard 2A6 2000 obr.","2S17-2 1982 年型":"2S17-2 1982 obr.","2S9 Nona-S 1980年型":"2S9 Nona-S 1980 obr.","BMD-1 1969年型":"BMD-1 1969 obr.","BMD-1“眼镜蛇” 2002年型":"BMD-1 Cobra 2002 obr.","BMD-2 1985年型":"BMD-2 1985 obr.","BMD-2M 2012年型":"BMD-2M 2012 obr.","BMD-3 1985年型":"BMD-3 1985 obr.","BMD-4 2004年型":"BMD-4 2004 obr.","BMD-4M 2015年型":"BMD-4M 2015 obr.","BMP-2 140 2001年型":"BMP-2 140 2001 obr.","BMP-2 1980年型":"BMP-2 1980 obr.","BMP-2D 1981年型":"BMP-2D 1981 obr.","BMP-2M 1999年型":"BMP-2M 1999 obr.","BMP-2M 2004年型":"BMP-2M 2004 obr.","BRDM-2 1963年型":"BRDM-2 1963 obr.","BRDM-2 BM Bereg 2017年型":"BRDM-2 BM Bereg 2017 obr.","BRDM-2RXB 1963年型":"BRDM-2RXB 1963 obr.","BRDM-2“雷霆”2A28炮 2010年型":"BRDM-2 Grom 2A28 2010 obr.","BREM-D 1984年型":"BREM-D 1984 obr.","BTR-80 1985年型":"BTR-80 1985 obr.","BTR-80 2000年型":"BTR-80 2000 obr.","BTR-80A 1994年型":"BTR-80A 1994 obr.","BTR-80AM 1994年型":"BTR-80AM 1994 obr.","BTR-80BM“海岸” 2017年型":"BTR-80BM Bereg 2017 obr.","BTR-80M 2000年型":"BTR-80M 2000 obr.","BTR-80M 2020年型":"BTR-80M 2020 obr.","BTR-80S BPPY-1 KPVT 1994年型":"BTR-80S BPPY-1 KPVT 1994 obr.","BTR-80UP 2006年型":"BTR-80UP 2006 obr.","BTR-80“四重奏”M 2015年型":"BTR-80 Kvartet-M 2015 obr.","BTR-D 1974年型":"BTR-D 1974 obr.","BMD-1P 1979 年型":"BMD-1P 1979 obr.","9P148 Konkurs 1974 年型":"9P148 Konkurs 1974 obr.","9K31 Strela-1 1968 年型":"9K31 Strela-1 1968 obr.","CV-9035 1993年型":"CV-9035 1993 obr.","GAZ 虎式-M · Arbalet-DM":"Gaz Tiger-M Arbalet-DM 2010 obr.","GAZ 虎式-M 2010 年型":"Gaz Tiger-M 2010 obr.","HMMWV M1114 1994年型":"HMMWV M1114 1994 obr.","HMMWV M1114 1994年型，配备DSHK重机枪":"HMMWV M1114 DSHK 1994 obr.","HMMWV M1114 1994年型，配备M2勃朗宁重机枪":"HMMWV M1114 M2 Browning 1994 obr.","HMMWV M1114 1994年型，配备M2通用遥控武器站":"HMMWV M1114 M2 CROWS 1994 obr.","HMMWV M1114 1994年型，配备MK-19榴弹发射器":"HMMWV M1114 MK-19 1994 obr.","HMMWV M1167A1 1985年型":"HMMWV M1167A1 1985 obr.","HMMWV M1167A1 1985年型，配备DSHK重机枪":"HMMWV M1167A1 DSHK 1985 obr.","HMMWV M1167A1 1985年型，配备M2勃朗宁重机枪":"HMMWV M1167A1 M2 Browning 1985 obr.","HMMWV M1167A1 1985年型，配备M2通用遥控武器站":"HMMWV M1167A1 M2 CROWS 1985 obr.","HMMWV M1167A1 1985年型，配备MK-19榴弹发射器":"HMMWV M1167A1 MK-19 1985 obr.","M2A3 布雷德利 · BRAT 反应装甲":"M2A3 Bradley BRAT 2000 obr.","M2A3 布雷德利 2000 年型":"M2A3 Bradley 2000 obr.","M60A1 1972年型":"M60A1 (AOS) 1972 obr.","M6后卫 1996年型":"M6 Linebacker  1996 obr.","R-440“水晶-BD”空降终端卫星通信站 1974年型":"R-440 ODB Kristall-BD 1974 obr.","T-72A 1974年型":"T-72A 1974 obr.","T-72A 1975年型":"T-72A 1975 obr.","T-72A 1980年型":"T-72A 1980 obr.","T-72A 1983年型":"T-72A 1983 obr.","T-72AMT 2017年型":"T-72AMT 2017 obr.","T-72AV 1985年型":"T-72AV 1985 obr.","T-72B 1985年型":"T-72B 1985 obr.","T-72B Mangal Monster 2023年型":"T-72B Mangal Monster 2023 obr.","T-72B3 2011年型":"T-72B3 2011 obr.","T-72B3 2014年型":"T-72B3 2014 obr.","T-72B3 2016年型":"T-72B3 2016 obr.","乌拉尔-4320":"Ural-4320 1977 obr.","瓦塔-2":"SBA Varta 2015 obr.","瓦塔-2 · DShK":"SBA Varta DSHK 2015 obr.","瓦塔-2 · M2":"SBA Varta M2 Browning 2015 obr.","万国 MaxxPro":"International MaxxPro 2007","万国MaxxPro 2007年型，配备DSHK重机枪":"International MaxxPro 2007 DSHK","万国MaxxPro 2007年型，配备M2勃朗宁重机枪":"International MaxxPro 2007 M2 Browning","万国MaxxPro 2007年型，配备MK-19榴弹发射器":"International MaxxPro 2007 MK-19","豹2A5":"Leopard 2A5 1995 obr.","豹2A7HU":"Leopard 2A7HU 2018 obr.","豹2A7V":"Leopard 2A7V 2019 obr.","雷诺FT":"Renault FT","PZL.37B 麋鹿":"PZL.37B Los","武装飞艇":"Warship","M271 汽车运输半挂车":"M271 Car Trailer","M271-1 卡车运输半挂车":"M271-1 Truck Trailer","厢式货运半挂车":"Dry Van","罐式半挂车":"Tanker","船只拖车":"M89 Boat Trailer","Ecoline 厢式车":"Seed Flavored Ecoline","GMC 准将":"GMC Brigadier","侦察兵":"Scout","公路劫匪":"Highwayman","华览号":"Luxorama","卡古耶":"Cagouille","卫士消防指挥车":"Keeper Fire Chief","卫士警用越野车":"Police Keeper (Black)","卫士越野车":"Keeper","哈比卡车":"Harpy","四轮全地形车":"Quad","圆面包轿车":"Brotchen","地平线轿车":"Horizon","埃斯卡戈":"Escargot","堡垒牵引车":"Citadel","大众巴适":"VW Bussy","帝皇消防指挥车":"Emperor Fire Chief","帝皇警用轿车":"Police Emperor (Black)","帝皇轿车":"Emperor","征服者皮卡":"Conquest","征服者警用皮卡":"Police Conquest (Black)","探险者厢式车":"Cherry Red Adventure","探险者救护车":"Ambulance Adventure (Red)","探险者警车":"Police Adventure (Black)","旅行车":"Station Wagon","梅赛德斯":"Mercedes","消防车":"Fire Truck","牛蛙肌肉车":"Bullfrog","福特野马":"Ford Mustang","科迈罗":"Camaro","金粒三轮车":"Nugget","金粒警用三轮车":"Police Nugget (Black)","雪银摩托车":"Silver","双翼机":"Biplane","四旋翼直升机":"Quadrocopter","天鹰":"Black-Orange Skyhawk","旋翼机":"Gyrodyne","日食500":"Eclipse 500","橡木塞斯纳172":"Oak MC-172","火神":"Black-Red Vulcanair","福特三发":"Ford Trimotor","科曼奇":"Comanche","竹制浮筒飞机":"Bamboo Hopper","贝尔 206":"Bell 206","贝尔47G":"Bell 47G","货运飞艇":"Cargo Airship","飞艇":"Airship","海星号船艇":"Starfish","珊瑚号船艇":"Corallum","珊瑚号警用船艇":"Police Corallum (Black)","菲斯克小艇":"Fisker (Type A)","菲斯克小艇（B型）":"Fisker (Type B)","雷诺FT坦克履带":"Renault FT track","雷诺FT 37毫米炮塔":"Renault FT 37mm Turret","白色座位":"White Seat","黑色座位":"Black Seat","蓝色座位":"Blue Seat","棕色座位":"Brown Seat","灰色座位":"Grey Seat","粉色座位":"Pink Seat","黄色座位":"Yellow Seat","青色座位":"Cyan Seat","橄榄色座位":"Olive Seat","红色座位":"Red Seat","黑色车座":"Black Car Seat","棕色车座":"Brown Car Seat","红色车座":"Red Car Seat","白色车座":"White Car Seat","灰色车座":"Gray Car Seat","黄褐色车座":"Tan Car Seat","栗红色车座":"Maroon Car Seat","红色运动座椅":"Red Sport Seat","棕色运动座椅":"Brown Sport Seat","灰色运动座椅":"Gray Sport Seat","奶油色运动座椅":"Cream Sport Seat","咖啡色运动座椅":"Coffee Sport Seat","黑棕色运动座椅":"Black-Brown Sport Seat","米色运动座椅":"Beige Sport Seat","米色复古座椅":"Beige Vintage Seat","紫色复古座椅":"Purple Vintage Seat","蓝色复古座椅":"Blue Vintage Seat","棕色复古座椅":"Brown Vintage Seat","浅色复古座椅":"Light Vintage Seat","灰色复古座椅":"Gray Vintage Seat","绿色复古座椅":"Green Vintage Seat","桃色复古座椅":"Peach Vintage Seat","红色复古座椅":"Red Vintage Seat","栗色复古座椅":"Maroon Vintage Seat","空白箱子":"Blank Crate","白色箱子":"White Crate","蓝色箱子":"Blue Crate","红色箱子":"Red Crate","绿色箱子":"Green Crate","AMC 直列四缸汽车发动机":"AMC I4 Car Engine","底特律柴油卡车发动机":"Detroit Diesel Truck Engine","梅赛德斯 M102 直列四缸发动机":"M102 i4 Mercedes Engine","四轮全地形车发动机":"Quad Engine","出售告示牌":"Sale Sign","黑色出售告示牌":"Black Sale Sign","浮筒":"Pontoon","小型直升机滑橇":"Small Helicopter Skid","艾莉森 250 直升机发动机":"Allison 250 Helicopter Engine","中型直升机旋翼":"Medium Helicopter Rotor","辅助电池":"Auxiliary Batteries","灭火器":"Fire Extinguisher","荧光墨汁喷漆罐":"Glow Ink Spray Can","黑色喷漆罐":"Black Spray Can","蓝色喷漆罐":"Blue Spray Can","黄色喷漆罐":"Yellow Spray Can","红色喷漆罐":"Red Spray Can","贝尔206吊运装置":"Bell 206 Hoist","贝尔206探照灯":"Bell 206 Spotlight","骰子挂饰":"Dice Ornament","松树车载香片挂饰":"Pine Ornament","Sus挂饰":"Sus Ornament","蜗牛挂饰":"Snail Ornament","牛排挂饰":"Steak Ornament","爱心挂饰":"Heart Ornament","不死图腾挂饰":"Totem Ornament","钻石挂饰":"Diamond Ornament","绿宝石挂饰":"Emerald Ornament","金苹果挂饰":"Golden Apple Ornament","草方块挂饰":"Grass Block Ornament","TNT方块挂饰":"TNT Block Ornament","苦力怕挂饰":"Creeper Ornament","铁砧挂饰":"Anvil Ornament","金块挂饰":"Gold Block Ornament","金合欢原木挂饰":"Acacia Log Ornament","土豆挂饰":"Potato Ornament","下界之星挂饰":"Nether Star Ornament","头骨挂饰":"Skull Ornament","汽车挂饰":"Car Ornament","螺母挂饰":"Nuts Ornament","土星挂饰":"Saturn Ornament","飞行员墨镜挂饰":"Aviators Ornament","小猫挂饰":"Cat Ornament","时钟挂饰":"Clock Ornament","摇杆挂饰":"Joystick Ornament","GMC 标志挂饰":"GMC Ornament","极限模式心形挂饰":"Heartcore Ornament","魔方挂饰":"Rubix-Cube Ornament","仙人掌挂饰":"Cactus Ornament","黑色 1911 挂饰":"Black 1911 Ornament","1911 挂饰":"1911 Ornament","金色 1911 挂饰":"Golden 1911 Ornament","OCP黄油挂饰":"OCP Butter Ornament","八辐轮挂饰":"Octowheel Ornament","活塞挂饰":"Piston Ornament","小型车轮":"Small Wheel","小型车轮（旧版）":"Small Wheel (Legacy)","莱康明 O-360 航空发动机":"Lycoming O-360 Plane Engine","绿色烟雾罐":"Green Smoke Canister","多彩烟雾罐":"Polychromatic Smoke Canister","红色烟雾罐":"Red Smoke Canister","白色烟雾罐":"White Smoke Canister","蓝色烟雾罐":"Blue Smoke Canister","辅助油箱":"Auxiliary Fuel Tank","测试模块 1 号":"Testing Module No.1","中型车轮":"Medium Wheel","中型车轮（旧版）":"Medium Wheel (Legacy)","M1919 勃朗宁机枪":"M1919 Browning Machine Gun","炸弹架":"Bombrack","布里斯托水星发动机":"Bristol Mercury Plane Engine","贝尔47G外挂存储箱":"Bell 47G External Storage Crate","贝尔47G 外挂油箱":"Bell 47G External Fuel Tank","法兰克林 O-335 直升机发动机":"Franklin O-335 Helicopter Engine","小型直升机旋翼":"Small Helicopter Rotor","火箭发射巢":"Rocket Pod","大型车轮":"Large Wheel","大号轮毂（多孔款）":"Large Wheel (Holes)","大号轮毂（孔环款）":"Large Wheel (Hole Ring)","大号轮毂（辐条款）":"Large Wheel (Spokes)","大号轮毂（白壁胎）":"Large Wheel (Whitewall)","大号轮毂（白轮辋）":"Large Wheel (White Rim)","大号轮毂（锈迹款）":"Large Wheel (Rusty)","大号轮毂（辐条款 2）":"Large Wheel (Spokes 2)","大号轮毂（金色）":"Large Wheel (Gold)","大号轮毂（铜色）":"Large Wheel (Copper)","大号轮毂（经典款）":"Large Wheel (Legacy)","大号轮毂（暗黑款）":"Large Wheel (Dark)","大号轮毂（链条款）":"Large Wheel (Chained)","大号轮毂（警用款）":"Large Wheel (Police)","越野轮胎":"Offroad Wheel","复古轮胎":"Vintage Wheel","警用复古轮胎":"Police Vintage Wheel","薄荷绿复古轮胎":"Mint Vintage Wheel","蓝色复古轮胎":"Blue Vintage Wheel","Roost Air保险杠贴纸":"Roost Air Bumper Sticker","侦察兵皮卡车斗":"Scout Pickup Bed","AA 7.62毫米双联机枪":"AA 7.62mm Dual Machine-Gun","探照灯":"Spotlight","侦察兵硬顶":"Scout Hard-Top","侦察兵乙烯基软顶":"Scout vinyl roof","侦察兵皮卡车顶":"Scout Pickup Roof","侦察兵手套箱":"Glovebox Scout","牛角格栅饰品":"Horny Ornament","牛头骨格栅饰品":"Cow Skull Ornament","胡子格栅饰品":"Moustache Ornament","蜗牛格栅饰品":"Snail Ornament","船舶舵轮装饰":"Ships Helm Wheel Ornament","扳手方向盘装饰":"Wrench Steering Ornament","活板门方向盘装饰":"Trapdoor Steering Ornament","锯条方向盘装饰":"Sawblade Steering Ornament","链条方向盘装饰":"Chain Steering Ornament","金链方向盘装饰":"Golden Chain Steering Ornament","披萨方向盘装饰":"Pizza Steering Ornament","卡丁车方向盘装饰":"Kart Steering Ornament","经典方向盘装饰":"Classic Steering Ornament","操纵杆方向盘装饰":"Yoke Steering Ornament","绿色方块摇头装饰":"Green Cube Bobblehead Ornament","摇头蜗牛装饰":"Snail Bobblehead Ornament","摇头猫装饰":"Cat Bobblehead Ornament","帽子摇头装饰":"Hat Bobblehead Ornament","空白油罐车厢":"Blank Tanker Bed","黑色油罐车厢":"Black Tanker Bed","蓝色油罐车厢":"Blue Tanker Bed","绿色油罐车厢":"Green Tanker Bed","灰色油罐车厢":"Gray Tanker Bed","准将原木运输车厢":"Brigadier Logging Bed","准将自卸车厢":"Brigadier Dump Bed","开发者电钻":"Developer Drill","绿色准将运输厢":"Green Brigadier Transport Bed","棕色准将运输厢":"Brown Brigadier Transport Bed","黄褐色准将运输厢":"Tan Brigadier Transport Bed","灰色准将运输厢":"Grey Brigadier Transport Bed","准将箱形床":"Brigadier Box Bed","准将平板车厢":"Brigadier Flatbed","准将栏板车厢":"Brigadier Stakebed","普惠 610F 喷气式发动机":"Pratt & Whitney 610F Jet Engine","250公斤炸弹运输箱":"250kg Bomb Transport Crate","37毫米穿甲弹运输箱":"37mm AP Shell Transport Crate","37毫米高爆弹运输箱":"37mm HE Shell Transport Crate","37毫米近炸引信弹运输箱":"37mm Proxy Shell Transport Crate","火神航空相机":"Vulcanair Camera","70毫米火箭弹运输箱":"70mm Rocket Transport Crate","观察员机枪":"Observers Machine-Gun","PZL 37 内置炸弹挂架":"PZL 37 Built-in Bombrack","三联装炸弹挂架 (PZL-37麋鹿)":"Triple Bombrack (PZL37Los)","重型炸弹挂架 (PZL-37麋鹿)":"Heavy Bombrack (PZL37Los)","小型炸弹挂架（PZL.37 麋鹿）":"Bomblet Bombrack (PZL37Los)","福特 FE 428 V8 发动机":"Ford FE 428 V8 Engine","信号枪":"gunflaregun","§6彩带枪":"gunconfetti","天鹰手套箱":"Glovebox Skyhawk","消防水炮":"Firetruck Watercannon","埃斯卡戈i6发动机":"Escargot i6 Engine","公路劫匪V8引擎":"Highwayman V8 Engine","科迈罗V8发动机":"Camaro V8 Engine","自卸存储箱":"Dump Storage","巨型车轮":"Huge Wheel","桶":"Barrel","黑色桶":"Black Barrel","蓝色桶":"Blue Barrel","黄色桶":"Yellow Barrel","空白桶":"Blank Barrel","吊装束带":"Hoist Harness","小型双叶螺旋桨":"Small 2-Bladed Propeller","小型三叶螺旋桨（可变螺距）":"Small 3-Bladed Propeller (Dynamic Pitch)","大型双叶螺旋桨":"Large 2-Bladed Propeller","自卸漏斗逻辑":"Dump Hopper Logic","自卸丢弃逻辑":"Dump Dropper Logic","自卸放置逻辑":"Dump Placer Logic","AA 37毫米机关炮":"AA 37mm Autocannon","空白手提箱":"Blank Suitcase","种子风味节能线":"Ecoline (white)","华览号出租车":"Luxorama taxi","M2A3布雷德利2000年型，配备布雷德利反应装甲":"M2A3 Bradley 2000 with BRAT","M2A3布雷德利2000年型":"M2A3 Bradley 2000","BMD-1P 1979年型":"BMD-1P 1979","2S17-2 诺娜-S":"2S17-2 Nona-S","M2A3 布雷德利":"M2A3 Bradley","GAZ 虎式-M":"GAZ Tigr-M","2S25 章鱼-SD":"2S25 Sprut-SD","MT-LB 装甲输送车":"MT-LB APC","BMP-2M 步兵战车":"BMP-2M IFV","BMP-3 步兵战车":"BMP-3 IFV","M2 布雷德利步兵战车":"M2 Bradley IFV","虎式 TIGR-M":"TIGR-M","VARTA 装甲车":"VARTA","2S38 自行高炮":"2S38 SPAAG","豹 2A7V 主战坦克":"Leopard 2A7V MBT","T-72B3 主战坦克":"T-72B3 MBT","乌拉尔卡车":"Ural truck","载具模型":"Vehicles","载具模型库":"Garage","模型库":"Models","全部配置":"All builds","可组装":"Buildable","有档案":"With records","民用车辆":"Cars","军用车辆":"Military","民用飞机":"Aircraft","军用飞机":"Military air","船只":"Boats","拖车":"Trailers","搜索载具模型":"Find vehicle","制作方法":"How to build","外观":"Paint","组装步骤":"Assembly","安装位":"Mounts","车体通用材料":"Chassis materials","铜丝":"Copper wire","紧固件":"Fasteners","前大灯":"Headlight","蜂翼i3发动机":"Honeywing I3","外观附加材料":"Paint materials","做载具设计台":"Craft design bench","选车型与外观":"Choose the vehicle and finish","放置并检查安装位":"Place and inspect mounts","部件扫描仪":"Part scanner","装好后试用":"Test drive","模型安装位":"Mounts","工具与部件工作台":"Parts and tools","扳手":"Wrench","轮子工作台":"Wheel bench","发动机工作台":"Engine bench","台锯":"Table saw","特殊零件工作台":"Parts bench","载具车库":"Garage","正在载入模型…":"Loading model…","查看档案":"Records","MTS 部件制作":"MTS parts","搜车型 / 模组 ID":"Search models or IDs","车型分类":"Categories","所有分类":"All","载具列表":"Vehicles","查看模型":"View model","搜索与切换载具":"Find a vehicle","选车":"Vehicles","组装配件":"Customize","上一辆":"Previous","下一辆":"Next","模型预览":"Preview","光照时段":"Time of day","晨光":"Dawn","晴昼":"Day","夕照":"Dusk","行驶":"Drive","配件组装":"Parts","撤销":"Undo","仅已装":"Fitted","涂装":"Paint","侧面":"Side","俯视":"Top","自转":"Spin","显示或隐藏已装部件":"Toggle fitted parts","车身部件":"Body","存图":"Save view","车库":"Garage","外景":"Outdoors","局部特写":"Close-up","特写":"Focus","退出特写":"Back","全车":"Full view","整车":"Full view","点线尾选配件":"Tap a label to fit parts","下一组标注":"Next labels","上一组标注":"Previous labels","配件列表":"Parts","装配配件":"Fit part","返回整车":"Full view","车轮":"Wheels","履带":"Tracks","座椅":"Seat","后视镜挂件":"Mirror charm","格栅装饰":"Grille","仪表台摆件":"Dashboard","方向盘":"Steering wheel","车窗标牌":"Window sign","保险杠贴花":"Bumper decal","货箱":"Cargo","储罐":"Tank","附加装甲":"Extra armor","伪装网":"Camo net","附加伪装网":"Camo net","直升机滑橇":"Landing skid","滑橇":"Skid","车顶行李架":"Roof rack","前防撞杠":"Bull bar","皮卡货斗":"Truck bed","硬顶车篷":"Hardtop","皮卡顶篷":"Canopy","手套箱":"Glove box","大号车轮":"Large wheel","小号车轮":"Small wheel","中号车轮":"Medium wheel","重型车轮":"Heavy wheel","复古车轮":"Classic wheel","越野车轮":"Off-road wheel","储物箱":"Storage","油罐车厢":"Tanker","封闭货厢":"Box body","平板货台":"Flatbed","自卸货斗":"Tipper","栏板车厢":"Sideboard body","原木货架":"Log rack","运输车厢":"Transport bed","备用轮胎":"Spare tire","炮塔 / 挂架":"Turret / Mount","挂载件":"Mounts","行走部件":"Running gear","车厢":"Body","选配件":"Choose parts","已保存到本机":"Saved locally","仅本次有效":"Session only","该安装位为固定部件":"Fixed mount","固定件":"Fixed","点击安装":"Tap to fit","已装":"Fitted","可选":"Options","拆下":"Remove","应用整组":"Apply to group","子配件":"Sub-parts","暂无已装配件":"No fitted parts","独立飞行器":"Aircraft","模型加载失败，显示预览图":"Model unavailable. Showing preview.","图形资源不足，显示模型预览":"Low graphics memory. Showing preview.","驾驶演示":"Driving guide","从上车开始":"Start at door","从登机开始":"Start boarding","上车点火":"Start engine","缺电搭电":"Jump start","加油演示":"Refuel","观看换挡演示":"Watch shifting","演示按键与驾驶动作":"Watch controls","自动切换视角":"Auto camera","暂停驾驶演示":"Pause guide","演示速度":"Playback speed","挂入 1 挡":"First gear","空挡停车":"Neutral stop","制动减速":"Brake","松开油门":"Lift off throttle","停车":"Stop","转向变道":"Change lanes","加速行驶":"Accelerate","继续驾驶演示":"Resume guide","自动运镜":"Auto camera","固定视角":"Fixed view","观察位":"Observer","接管":"Take over","切换到手动驾驶":"Drive manually","退出驾驶":"Leave vehicle","退出":"Exit","电瓶":"Battery","油箱":"Tank","驾驶舱":"Cockpit","舵手位":"Helm","驾驶位":"Driver","登船就座":"Take the helm","进入驾驶舱":"Enter cockpit","上车就座":"Take the wheel","右键":"RMB","左键":"LMB","对准":"Aim at","脚踏蓄力":"Pedal to charge","放入燃料":"Insert fuel","给启动电瓶补电":"Charge starter battery","启动电瓶已充满":"Battery full","出发":"Go","跨接启动器":"Jump starter","跨接电缆":"Jumper cables","燃油泵":"Fuel pump","煤炭":"Coal","人力驱动":"Pedal power","燃料":"Fuel","有油，启动机带不动":"Fuel OK. Check battery.","电瓶低":"Low battery","油量足":"Fuel OK","按住左键":"Hold LMB","点左键":"Click","松开左键":"Release LMB","转速稳定，松开鼠标":"Stable RPM. Release.","打开控制面板":"Open control panel","打开磁电机":"Switch on magnetos","点旋钮右半边":"Click right side","按住启动按钮":"Hold starter","再按住旋钮右半边":"Hold right side","磁电机":"Magnetos","接通":"On","启动机转，发动机不着":"Cranks but won't start","电量足":"Battery OK","油箱空":"Empty tank","发动机已启动":"Engine on","自动启动中":"Starting","怠速":"Idle","打开载具物品栏":"Vehicle inventory","把煤炭放进燃料槽":"Place coal in the fuel slot.","燃料槽":"Fuel slot","供能":"Power","加满自动断开":"Stops when full","怠速稳定":"Idle stable","加速离港":"Depart","转舵航行":"Steer","减速收油":"Throttle down","停船":"Stop","踩踏蓄力":"Pedal","准备启动":"Prepare","引擎启动中":"Starting","松开驻车制动":"Release brake","抬头离地":"Rotate","加速滑跑":"Takeoff run","垂直起飞":"Lift off","离地爬升":"Climb","转向飞行":"Turn","航线巡飞":"Cruise","加油":"Refuel","检查动力":"Check power","装甲车顶部观察位":"Hatch view","纯色背景":"Solid","飞机":"Aircraft","直升机":"Helicopter","速度表":"Speedometer","发动机":"Engine","螺旋桨":"Propeller","挡位":"Gear","档位":"Gear","换挡":"Shift","换挡演示":"Shifting","升挡":"Shift up","降挡":"Shift down","空挡":"Neutral","倒挡":"Reverse","转速":"RPM","油门":"Throttle","加速":"Gas","刹车":"Brake","制动":"Brake","上升":"Climb","下降":"Descend","向左":"Left","向右":"Right","后退":"Reverse","倒车":"Reverse","减速":"Slow","悬停":"Hover","前进":"Forward","起飞":"Take off","飞行":"Fly","点火":"Ignition","接通点火":"Ignition","熄火":"Off","传动比":"Ratio","转速上限":"RPM limit","平路稳速":"Road speed","键位":"Keys","按键":"Keys","操作提示":"Controls","左 Shift":"L Shift","空格":"Space","驻车制动":"Parking brake","起落架制动":"Wheel brake","驻车 N":"Park N","巡航中":"Cruising","汽油":"Gasoline","柴油":"Diesel","乙醇":"Ethanol","增加油门":"Throttle up","增加升力":"Lift up","减小升力":"Lift down","收油":"Throttle down","压低机头":"Nose down","踩踏 / 前进":"Pedal","离开座位":"Leave seat","抬头减速":"Nose up","低头前进":"Nose down","左滚":"Roll left","右滚":"Roll right","向左偏航":"Yaw left","向右偏航":"Yaw right","收襟翼":"Flaps up","放襟翼":"Flaps down","刹车 / 倒退":"Brake / Reverse","鸣笛":"Horn","控制面板":"Control panel","网页换挡模式":"Shift mode","切换自动或手动换挡":"Toggle automatic shifting","手动挡":"Manual","自动挡":"Auto","油量":"Fuel","已启动":"Running","启动":"Start","驾驶教程":"Driving tutorial","手刹":"Handbrake","松驻车":"Unpark","仪表盘":"Dashboard","维修车库":"Garage","暂停环境":"Freeze","继续环境":"Resume","制作清单":"Parts list","动力":"Power","标注":"Labels","开关标注":"Toggle labels","查看部件":"View parts","配件位置":"Mounts","照明":"Light","组装":"Assembly","组装完成":"Complete","标注 · 开":"Labels on","标注 · 关":"Labels off","返回整枪":"Full view","车库环境":"Garage","车身":"Body","场景":"Scene","副驾":"Passenger","切换车库":"Change garage","驾驶中":"Driving"},{});
