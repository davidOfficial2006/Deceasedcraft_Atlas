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
 // The host may relabel the last tab before this script runs.
 const tabNames={'区域':'Areas','生物':'Creatures','装备':'Equipment','世界':'World','基地':'Base','我的':'Me'};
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
    let en=Object.hasOwn(tabNames,key)&&el.closest('#tabbar')?tabNames[key]:english(key);if(!en||en===key)return s;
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
   if(!loading)loading=Promise.all([W.WZModules.load('names'),W.WZModules.load('english')]).then(()=>{
     failed=false;add(W.AtlasEnglish);
     for(const row of W.WZ_GUIDES?.story||[]){
       const book=W.AtlasStories?.[row.id];
       if(book){row.en=book.title;row.enText=book.text}
     }
   }).catch(()=>{failed=true}).finally(()=>{loading=false});
   return loading
 }
 function sync(){
   if(language===P.state.lang)return;
   language=P.state.lang;
   if(language!=='zh')ensure();
   sweep()
 }
 W.WZText={pair,label,item,english,lookup,search,get loaded(){return hasNames},get failed(){return failed},translate,add,root,retire,sync,ensure,get lang(){return language}};
 add({'生存手册':'Survival handbook','物品、配方与获取途径':'Items, recipes and sources','小黑屋':'Black Room','下架载具与受限物品':'Archived vehicles and restricted items','物品与获取途径':'Items and sources'});
 add({'世界势力':'World factions','背景':'Bio','人物背景 / 产品与项目 / 组织关系':'Profiles / Products / Relationships','世界势力 · 人物与产品':'World factions · People and products','份人物档案':'profiles'});
 function start(){root(D.body);if(language!=='zh')ensure()}
 if(D.body)start();else D.addEventListener('DOMContentLoaded',start,{once:true});
 W.addEventListener('hashchange',()=>requestAnimationFrame(retire));
})();
