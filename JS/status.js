/* World > Status effects. All associations are keyed by registry ID, never translated name. */
(() => {
  'use strict';
  const [registry,mods,refs,goods]=window.AtlasStatusData;
  const {pair,label,add}=window.WZText;
  add({'药品与食品':'Medicine & food','药品 / 食品 / 饮品':'Medicine / Food / Drinks','物品、效果或 ID':'Item, effect or ID','全部营养':'All nutrients','营养筛选':'Nutrient filter','补水':'Hydration','谷物':'Grains','蛋白质':'Protein','水果':'Fruit','蔬菜':'Vegetables','糖类':'Sugars','状态效果':'Status effects','增益 / 减益 / 触发与解除':'Buffs / Debuffs / Sources and cures',
    '效果、物品、怪物或 ID':'Effect, item, mob or ID','所有模组':'All mods','种效果':'effects'});
  const base='#/world/effects', lso='legendarysurvivaloverhaul:';
  // Keep the registry intact for old links. Classify by pack configuration,
  // never by missing source data or a translated effect name.
  const room='#/blackroom/effects',hero='minecraft:hero_of_the_village';
  const records=registry.map(r=>{
    if(r.id===hero)return {...r,kind:'restricted',info:['原版需要赢得村庄袭击。5.11.23 的常规生存流程不触发。','Requires a raid victory. Unavailable in normal 5.11.23 survival.']};
    if(r.id.startsWith('apocalypsenow:'))return {...r,kind:'x'};
    if(r.id==='minecraft:bad_omen')return {...r,
      info:['饮用下方酒品可以获得此效果。整合包限制了原版村庄和袭击相关生物的生成。','The wine below grants this effect. Vanilla villages and raid mobs are restricted in this pack.'],
      gain:['饮用下方酒品。','Drink the wine below.'],clear:null};
    return r;
  });
  const archived=r=>r.kind==='x'||r.kind==='restricted';
  const rows=records.filter(r=>!archived(r)),hidden=records.filter(archived).sort((a,b)=>Number(b.id===hero)-Number(a.id===hero));
  const byId=new Map(records.map(r=>[r.id,r]));
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const types={'+':['增益','Buff'],'-':['减益','Debuff'],'~':['特殊','Special'],m:['地图限制','Map rule'],restricted:['常规生存不触发','Unavailable in survival'],x:['配置关闭','Disabled'],'?':['待核实','Unverified']};
  const mobTags={infection:['感染基础概率','Base infection chance'],attack:['攻击','Attack'],pot:['攻击药水','Offensive potion'],
    buff:['自身或同伴','Self or allies'],potbuff:['增益药水','Buff potion'],burst:['爆发','Burst']};
  const limb=[lso+'hard_falling',lso+'vulnerability',lso+'headache','minecraft:slowness','minecraft:mining_fatigue','minecraft:weakness'];
  const disease=['hordes:infected','hordes:immunity','spore:mycelium_ef','zombie_extreme:infection','apocalypsenow:infection'];
  const matched=(r,k)=>[...(r.food||[]),...(r.items||[])].includes(k);
  const normalFilters={text:'',tab:'all',mod:''},roomFilters={text:'',tab:'all',mod:''};
  const href=r=>base+'/'+encodeURIComponent(r.id);
  const kind=r=>r.kind||'?';
  const ns=r=>r.id.split(':')[0];
  const tone=r=>({'+':'good','-':'bad','~':'special',x:'off',restricted:'off',m:'off'}[kind(r)]||'unknown');
  const name=r=>pair(r.zh,r.en);
  const caption=r=>kind(r)==='restricted'?pair('不触发','Inactive'):pair(types[kind(r)]);
  const badge=r=>'<span class="fx-badge">'+caption(r)+'</span>';
  const summary=r=>r.info?pair(r.info):r.kind==='x'?pair('整合包已关闭此项。','Disabled by the pack.'):
    r.kind==='m'?pair('地图功能限制。','Restricts map features.'):pair('仅收录登记信息。','Registry entry only.');
  function icon(r) {
    return '<span class="fx-icon" title="'+esc(label(r.zh,r.en))+'" aria-hidden="true">'+(r.icon?'<img src="data:image/png;base64,'+r.icon+'" alt="">':
      esc(({'+':'+','-':'−',x:'×',m:'⌖'})[kind(r)]||'·'))+'</span>';
  }
  function mobInfo([,tag,n,level]) {
    return pair(mobTags[tag])+(tag==='infection'?' · '+n+'%':n!=null?' · '+n+' s'+(level?' · '+(['','I','II','III','IV','V'][level]||level):''):'');
  }
  function pill(r,extra=''){
    return '<a class="fx-pill '+tone(r)+'" href="'+href(r)+'">'+icon(r)+'<span>'+name(r)+(extra?'<small>'+extra+'</small>':'')+'</span></a>';
  }
  function related(type,id) {
    const links=[];
    for(const r of rows){
      if(type==='mob'){
        for(const e of r.mobs||[])if(e[0]===id)links.push(pill(r,mobInfo(e)));
      }else if(matched(r,id))links.push(pill(r,r.food?.includes(id)?pair('使用获得','On use'):caption(r)));
    }
    const extra=type==='item'&&stock.has(id)?'<a class="fx-pill" href="'+supplyHref(stock.get(id))+'">'+pair('药品与食品','Medicine & food')+' ›</a>':'';
    if(!links.length)return extra?'<div class="fx-related">'+extra+'</div>':'';
    return '<section class="fx-related"><a href="'+base+'">'+pair('状态效果','Status effects')+' ›</a><div class="fx-pills">'+extra+links.join('')+'</div></section>';
  }
  const special={
    [lso+'hard_falling']:'断腿 摔伤 骨折 腿伤 脚伤 fracture broken leg',
    'minecraft:nausea':'辐射 辐射病 荒地 剂量 radiation hazardous',
    'hordes:infected':'咬伤 病毒 尸变 解药 cure infection',
    [lso+'painkiller']:'吗啡 麻醉 morphine'
  };
  function search(query,hit,row,out) {
    if(hit(query,'药品 食品 食物 治疗 医疗 补水 饮料 饮品 medicine food drinks'))
      out.push(row('药品与食品','世界 · 5.11.23',depot));
    for(const s of goods)if(hit(query,s.zh+' '+s.en+' '+s.id))out.push(row(s.zh,'药品与食品 · '+folders[s.group][0],supplyHref(s)));
    if(hit(query,'状态效果 效果 增益 减益 buff debuff status effects 骨折 治疗 辐射'))
      out.push(row('状态效果','世界 · 5.11.23',base));
    if(hit(query,'小黑屋 关闭效果 不触发 Black Room disabled effects'))
      out.push(row('小黑屋 · 状态效果','5.11.23',room));
    for(const r of records)if(hit(query,[r.zh,r.en,r.id,special[r.id]].join(' ')))
      out.push(row(r.zh,(archived(r)?'小黑屋 · ':'状态效果 · ')+mods[ns(r)],href(r),()=>icon(r)));
  }
  function keywords(r,api){
    const terms=[r.zh,r.en,r.id,mods[ns(r)],special[r.id],...types[kind(r)],...(r.info||[]),...(r.gain||[]),...(r.clear||[])];
    for(const key of [...(r.items||[]),...(r.food||[])])terms.push(key,...refs[key].slice(0,2));
    for(const [key] of r.mobs||[]){
      const m=api.findMonster(key);
      terms.push(key,m?.name,m?.en,...(refs[key]||[]));
    }
    return terms.join(' ').toLowerCase();
  }
  // Keep cards only while this page is mounted. Sorting and clearing a filter
  // can then reuse the same elements, images and translated text.
  function cardList(grid,render,empty){
    const cards=new Map();
    let previous;
    return found=>{
      if(previous && previous.length===found.length && found.every(([item],i)=>previous[i][0]===item))return;
      previous=found;
      if(!found.length){grid.innerHTML='<p>'+empty+'</p>';return}
      const missing=found.filter(([item])=>!cards.has(item));
      if(missing.length){
        const holder=document.createElement('div');
        holder.innerHTML=missing.map(([item])=>render(item)).join('');
        Array.from(holder.children).forEach((card,i)=>cards.set(missing[i][0],card));
      }
      grid.replaceChildren(...found.map(([item])=>cards.get(item)));
    };
  }
  function bindQuery(input,state,update){
    const apply=()=>{
      if(state.text===input.value)return;
      state.text=input.value;
      update();
    };
    input.oninput=e=>{if(!e.isComposing)apply()};
    input.oncompositionend=apply;
  }
  function catalog(el,api,inRoom=false){
    const state=inRoom?roomFilters:normalFilters;
    const entries=inRoom?hidden:rows;
    const namespaces=new Set(entries.map(ns));
    function preview(r){
      const extra={
        [limb[0]]:label('摔伤 +20% / 级','Fall +20% / Lv'),[limb[1]]:label('非摔伤 +20% / 级','Non-fall +20% / Lv'),[limb[2]]:label('头部 ≤ 50%','Head ≤ 50%'),
        [lso+'painkiller']:'◷ 90 s',[lso+'painkiller_addiction']:'◷ 180 s',[lso+'temperature_immunity']:'◷ 5 min',
        'minecraft:nausea':'☢ > 500 mSv','hordes:immunity':'◷ 120 / 180 s'
      }[r.id];
      const inputs=r.id===disease[0]?r.items.slice(0,2):[...new Set([...(r.food||[]),...(r.items||[])])];
      const mobs=[...new Set((r.mobs||[]).map(e=>e[0]))];
      const examples=inputs.slice(0,3).map(k=>api.itemIcon(k,refs[k][0],null,26));
      for(const k of mobs){
        if(examples.length>=3||r.id===disease[0])break;
        const m=api.findMonster(k);
        if(m)examples.push(api.mobThumb(m,28,'fx-mob'));
      }
      return (extra?'<div class="fx-number">'+extra+'</div>':'')+
        (examples.length?'<div class="fx-preview">'+examples.join('')+(mobs.length?'<small>'+pair('怪物','Mobs')+' '+mobs.length+'</small>':'')+'</div>':'');
    }
    const groups=inRoom?[
      ['all',['全部','All'],()=>true],['restricted',types.restricted,r=>r.kind==='restricted'],['x',types.x,r=>r.kind==='x']
    ]:[
      ['all',['全部','All'],()=>true],['-',['减益','Debuffs'],r=>r.kind==='-'],['+',['增益','Buffs'],r=>r.kind==='+'],
      ['mob',['怪物关联','Mobs'],r=>r.mobs],['food',['饮食','Food & drink'],r=>r.food],
      ['other',['其他与未核实','Other & unverified'],r=>!['+','-'].includes(r.kind)]
    ];
    const index=entries.map(r=>[r,keywords(r,api)]);
    el.innerHTML='<section class="fx"><div class="fx-tools"><div class="fx-line">'+
      '<input type="search" autocomplete="off" placeholder="效果、物品、怪物或 ID" aria-label="效果、物品、怪物或 ID">'+
      '<select aria-label="所有模组"><option value="">所有模组</option>'+
      Object.entries(mods).filter(([id])=>namespaces.has(id)).sort((a,b)=>a[1].localeCompare(b[1])).map(([id,title])=>'<option value="'+esc(id)+'">'+esc(title)+'</option>').join('')+'</select></div>'+
      '<div class="fx-filters">'+groups.map(([k,t])=>'<button data-fx="'+k+'">'+pair(t)+'</button>').join('')+
      '<a class="fx-room" href="'+(inRoom?base:room)+'">'+(inRoom?pair('返回状态效果','Back to effects'):pair('小黑屋','Black Room')+' · '+hidden.length)+' ›</a></div></div>'+
      (inRoom?'<p class="fx-note">'+pair('5.11.23 · 收录已关闭和常规生存不触发的效果。点开查看原因。','5.11.23 · Disabled effects and those unavailable in normal survival. Open an entry for details.')+'</p>':'')+
      '<div class="fx-line fx-count"><span role="status"></span><button type="button">'+pair('重置筛选','Reset filters')+'</button></div>'+
      '<div class="fx-grid"></div></section>';
    const root=el.querySelector('.fx'),input=root.querySelector('input'),select=root.querySelector('select'),grid=root.querySelector('.fx-grid');
    const update=cardList(grid,r=>'<a class="fx-card '+tone(r)+'" href="'+href(r)+'"><div class="fx-line">'+icon(r)+
        '<strong>'+name(r)+'</strong></div>'+preview(r)+'<footer>'+badge(r)+'<span>'+esc(ns(r)==='legendarysurvivaloverhaul'?'LSO':mods[ns(r)])+'</span>'+'<i>›</i></footer></a>',
      pair('没有匹配项。试试重置筛选或搜索物品 ID。','No matches. Reset filters or try an item ID.'));
    input.value=state.text;
    select.value=state.mod;
    function paint(){
      const match=groups.find(g=>g[0]===state.tab)[2],words=state.text.toLowerCase().trim().split(/\s+/);
      const found=index.filter(([r,text])=>(!state.mod||state.mod===ns(r))&&match(r)&&words.every(w=>text.includes(w)));
      for(const b of root.querySelectorAll('[data-fx]'))b.setAttribute('aria-pressed',String(b.dataset.fx===state.tab));
      root.querySelector('[role=status]').innerHTML=found.length+' / '+entries.length;
      update(found);
    }
    bindQuery(input,state,paint);
    select.onchange=()=>{state.mod=select.value;paint()};
    for(const b of root.querySelectorAll('[data-fx]'))b.onclick=()=>{state.tab=b.dataset.fx;paint()};
    root.querySelector('.fx-count button').onclick=()=>{state.text=input.value=state.mod=select.value='';state.tab='all';paint();input.focus()};
    paint();
  }
  const section=(zh,en,html)=>'<section class="fx-panel"><h2>'+pair(zh,en)+'</h2>'+html+'</section>';
  const para=(zh,en)=>'<p>'+pair(zh,en)+'</p>';
  function injury(r){
    if(!limb.includes(r.id))return '';
    let html='';
    if(r.id===limb[0])html=section('骨折等级 · 腿部剩余生命','Fracture level · remaining leg health',
      '<table><thead><tr><th>'+pair('受伤部位','Injury')+'</th><th>50%</th><th>25%</th></tr></thead><tbody>'+
      '<tr><th>'+pair('单腿','One leg')+'</th><td>I · +20%</td><td>II · +40%</td></tr>'+
      '<tr><th>'+pair('双腿','Both legs')+'</th><td>II · +40%</td><td>III · +60%</td></tr></tbody></table>'+
      para('表中加成为额外摔落伤害。双腿行按两腿都达到该档读取，档位不相加。脚伤可能造成缓慢。','Percentages are extra fall damage. Read the two-leg row when both meet the threshold. Do not add tiers. Injured feet can cause Slowness.'));
    return html+section('其他伤情','Related injuries','<div class="fx-pills">'+[...limb,lso+'painkiller'].filter(k=>k!==r.id).map(k=>pill(byId.get(k))).join('')+'</div>');
  }
  function advice(r){
    if(r.id===hero)return section('收录原因','Why it is here',
      para('五种原版村庄结构和掠夺者前哨站均已禁用。主世界与深渊也限制村民、掠夺者等生物生成。饮用酒品获得不祥之兆，仍无法按原版流程赢得袭击。','All five village structures and pillager outposts are disabled. Villagers and pillagers have spawn restrictions in both dimensions. Bad Omen from wine does not restore the normal raid progression.')+
      '<div class="fx-pills">'+pill(byId.get('minecraft:bad_omen'))+'</div>');
    const off=ns(r)==='apocalypsenow';
    if(off)return section('整合包配置','Pack settings',
      para('Apocalypse Now 的效果总开关已关闭。断腿与当前肢体系统的骨折是两个不同条目。','Apocalypse Now effects are switched off. Broken Leg and the active injury system’s fracture are separate entries.')+
      '<div class="fx-pills">'+pill(byId.get(limb[0]))+pill(byId.get(disease[0]))+'</div>');
    if(!r.info)return section('登记信息','Registry record',
      para('5.11.23 收录了这个 ID。尚未核实常规生存中的触发和解除方式。','This ID is registered in 5.11.23. Survival triggers and removal have not been verified.'));
    const source=r.gain?para(...r.gain):r.food?para('食用或饮用下列物品。','Consume one of the items below.'):
      r.mobs?para('见下方怪物与触发方式。','See mob interactions below.'):para('常规获取途径待核实。','Survival sources unverified.');
    let end=r.clear?para(...r.clear):'';
    if(ns(r)==='minecraft'&&!r.id.includes('instant_')&&r.id!=='minecraft:saturation')
      end+=para('原版限时效果通常可等倒计时结束或喝牛奶清除。牛奶也会清除增益，持续来源可能再次施加。','Most timed vanilla effects expire or clear with milk. Milk removes buffs too. An active source can reapply the effect.');
    if(!end)end=r.food||r.mobs?para('限时效果可查看剩余时间，避免再次触发。尚未核实专用解除物品。','For timed effects, check remaining time and avoid reapplication. No specific cure verified.'):para('专用解除方式待核实。','Specific removal method unverified.');
    let html='<div class="fx-advice">'+section('如何获得或触发','Sources and triggers',source)+section('解除与持续时间','Removal and duration',end)+'</div>'+injury(r);
    if(r.id==='minecraft:nausea')html+=section('荒地辐射 · 累计剂量','Wasteland · radiation dose',
      para('盖革计数器测环境，辐射剂量计看体内。累计超过 500 mSv 会反胃，超过 2,000 mSv 会持续受伤。','Use the Geiger counter for the environment and the dosimeter for your dose. Above 500 mSv causes nausea. Above 2,000 mSv causes ongoing damage.')+
      para('离开辐射区，移走背包中的放射源，剂量会逐步下降。药丸降低 250 mSv。抗性药丸只减少后续摄入，每层 5%，最多四层。','Leave the area and remove radioactive items to let your dose fall. Pills remove 250 mSv. Resistance pills reduce new exposure by 5% per stack, up to four.'));
    return html;
  }
  const healing={plaster:[1.5,5,1],bandage:[2,5,3],medkit:[4,10,8],tonic:[1,5,8],healing_herbs:[0.5,10,1]};
  function supplies(r,api){
    const keys=[...new Set([...(r.food||[]),...(r.items||[])])];
    if(!keys.length)return '';
    const items=keys.map(k=>{
      const [zh,en,craft]=refs[k],loot=api.itemIndex.has(k),sources=supplySources(k,api);
      const treatment=k.startsWith(lso)&&healing[k.slice(lso.length)];
      const note=r.food?.includes(k)?pair('使用获得','On use'):treatment?'+'+treatment[0]+' HP · '+treatment[1]+' s':k===lso+'morphine'?pair('临时止痛','Pain relief'):esc(k);
      return '<div class="fx-ref">'+api.itemIcon(k,zh,null,36)+'<div><strong>'+pair(zh,en)+'</strong><small>'+note+'</small>'+
        (stock.has(k)?'<a href="'+supplyHref(stock.get(k))+'">'+pair('详情','Details')+' ›</a>':'')+
        (loot?'<button data-item-id="'+esc(k)+'">'+pair('掉落','Loot')+' ›</button>':'')+
        (sources.sell.length?'<a href="'+esc(sources.sell.length>1&&stock.has(k)?supplyHref(stock.get(k)):sources.sell[0].url)+'">'+pair('NPC 购买','Buy')+' ›</a>':'')+
        (sources.rewards.length?'<a href="'+esc(sources.rewards[0].url)+'">'+pair('委托','Quest')+' ›</a>':'')+
        (craft?'<a href="#/me/recipes/'+encodeURIComponent(k)+'">'+pair('配方','Recipe')+' ›</a>':'')+'</div></div>';
    });
    return section('关联物品','Related items','<div class="fx-refs">'+items.join('')+'</div>');
  }
  function creatures(r,api){
    if(!r.mobs)return '';
    const html=[];
    for(const ally of [false,true]){
      const entries=r.mobs.filter(([,tag])=>['buff','potbuff'].includes(tag)===ally);
      if(!entries.length)continue;
      const cards=entries.map(e=>{
        const k=e[0],m=api.findMonster(k);
        const title=m?pair(m.name,m.en):pair(refs[k]||[k]);
        return (m?'<a href="#/monster/'+encodeURIComponent(k)+'" class="fx-ref">'+api.mobThumb(m,40,'fx-mob'):'<div class="fx-ref">')+
          '<div><strong>'+title+'</strong><small>'+mobInfo(e)+'</small>'+(!m?'<small>'+esc(k)+'</small>':'')+'</div>'+(m?'</a>':'</div>');
      });
      const note=r.id===disease[0]?para('百分比是配置中的基础感染概率。装备等条件会影响实际风险。','Base infection chances from pack settings. Equipment and other factors may change the risk.'):
        para('下列效果可能来自攻击或随机效果池，不保证每次触发。','These are possible effects, including random pools. They do not trigger on every hit.');
      html.push(section(ally?'怪物给自身或同伴的增益':'可能施加给你的怪物',ally?'Monster buffs for self or allies':'Mobs that can afflict you',
        note+'<div class="fx-refs">'+cards.join('')+'</div>'));
    }
    return html.join('');
  }
  function detail(r,api){
    const others=disease.includes(r.id)?disease:r.id.startsWith(lso+'painkiller')?[lso+'painkiller',lso+'painkiller_addiction',limb[0]]:
      [lso+'frostbite','spore:frostbite'].includes(r.id)?[lso+'frostbite','spore:frostbite']:[];
    const sources=[mods[ns(r)],'5.11.23'];
    if(ns(r)==='legendarysurvivaloverhaul'||limb.includes(r.id))sources.push('legendarysurvivaloverhaul-common.toml','body_damage');
    if(ns(r)==='hordes')sources.push('hordes-common.toml','infection_entities.json','immunity_items.json');
    if(r.id===hero||r.id==='minecraft:bad_omen')sources.push('structurify.json','incontrol/spawn.json');
    if(ns(r)==='apocalypsenow')sources.push('Apocalypse Now Config.toml');
    if(r.mobs&&ns(r)!=='hordes')sources.push('Spore');
    if(r.id==='minecraft:nausea')sources.push('Hazardous');
    return '<article class="fx '+tone(r)+'"><header class="fx-hero">'+icon(r)+'<div><div class="fx-line"><h1>'+name(r)+'</h1>'+badge(r)+
      '</div><code>'+esc(r.id)+'</code><p>'+summary(r)+'</p></div></header>'+advice(r)+
      (others.length?section('容易混淆的效果','Related effects','<div class="fx-pills">'+others.filter(k=>k!==r.id&&!archived(byId.get(k))).map(k=>pill(byId.get(k))).join('')+'</div>'):'')+
      supplies(r,api)+creatures(r,api)+'<footer class="fx-note">'+pair('依据','Sources')+' · '+esc([...new Set(sources)].join(' · '))+'</footer></article>';
  }
  function render(id,api){
    const r=byId.get(id);
    const title=r?label(r.zh,r.en):label('状态效果','Status effects');
    api.renderTopbar({back:r?(archived(r)?room:base):'#/world',title,sub:r?mods[ns(r)]:'5.11.23'});
    document.title=title+' · '+label('亡者世界','DeceasedCraft');
    if(r)api.view.innerHTML=detail(r,api);
    else catalog(api.view,api);
  }

  // The five diet tracks are independent. Never add their percentages together.
  const depot='#/world/supplies';
  const stock=new Map(goods.map(s=>[s.id,s]));
  const supplyHref=s=>depot+'/'+encodeURIComponent(s.id);
  const folders={med:['药品','Medicine'],food:['食品','Food'],drink:['饮品','Drinks']};
  const nutrients={
    '蛋白质':['Protein','cooked_beef','#d36e52'],'谷物':['Grains','wheat','#d19b31'],
    '蔬菜':['Vegetables','carrot','#659e44'],'水果':['Fruit','apple','#dc5781'],'糖类':['Sugars','sugar','#8b7adc']
  };
  const remedies={
    'minecraft:golden_apple':['hordes:infected','hordes:immunity'],
    'minecraft:enchanted_golden_apple':['hordes:infected','hordes:immunity'],
    'minecraft:honey_bottle':['minecraft:poison'],
    'minecraft:milk_bucket':['minecraft:bad_omen','minecraft:wither'],
    'hazardous:pills':['minecraft:nausea'],'hazardous:resistance_pills':['minecraft:nausea'],
    [lso+'morphine']:[lso+'painkiller',lso+'painkiller_addiction']
  };
  const counterexamples={
    'minecraft:pufferfish':['minecraft:poison','minecraft:nausea','minecraft:hunger'],
    'minecraft:rotten_flesh':['minecraft:hunger'],'minecraft:chicken':['minecraft:hunger'],
    'minecraft:poisonous_potato':['minecraft:poison'],'minecraft:spider_eye':['minecraft:poison']
  };
  const medical=s=>s.group==='med'||remedies[s.id];
  const treatment=s=>s.id.startsWith(lso)&&healing[s.id.slice(lso.length)];
  const foodsState={tab:'all',diet:'',text:''};
  function connections(s) {
    return [...new Set([...(treatment(s)?limb:[]),...(remedies[s.id]||[]),
      ...Object.keys(s.effects||{}),...(counterexamples[s.id]||[])])].map(id=>byId.get(id));
  }
  function meter(mark,value,limit,color,unit,access){
    const full=esc(access+' '+value+unit);
    return '<div class="fx-meter" aria-label="'+full+'" title="'+full+'"><span>'+mark+'</span>'+
      '<span class="fx-track" style="--fill:'+color+'"><i style="width:'+Math.min(100,value*100/limit)+'%"></i></span><b>+'+value+unit+'</b></div>';
  }
  function waterDrop(){
    return '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path fill="#479edb" d="M9 1h2v4h2v3h2v3h2v5h-2v2H5v-2H3v-5h2V8h2V5h2z"/><path fill="#c3eeff" d="M6 11h2v3h2v2H6z"/></svg>';
  }
  // 1.20.1 HUD sprites. The smallest dose in the pack is a quarter heart.
  function healthPanel([hp,seconds,charges]){
    const all=charges===8;
    const reach=all?pair('全身','Full body'):pair('选 '+charges+' 处','Choose '+charges);
    const hearts=Array.from({length:Math.ceil(hp/2)},(_,i)=>{
      const quarters=Math.min(4,Math.round((hp-2*i)*2));
      return '<i class="fx-life q'+quarters+'"></i>';
    }).join('');
    const body='<span class="fx-steve" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
    return '<div class="fx-heal'+(all?' fx-whole':'')+'">'+body+
      '<div class="fx-dose"><div><span class="fx-hearts" aria-hidden="true">'+hearts+'</span><b>+'+hp+' HP</b></div>'+
      '<div><span class="fx-reach">'+reach+'</span><span class="fx-seconds">◷ '+seconds+' s</span></div></div></div>';
  }
  function stat(s,api,full=false){
    const care=treatment(s);
    if(care)return healthPanel(care);
    if(s.id===lso+'morphine')return '<div class="fx-care">'+icon(byId.get(lso+'painkiller'))+'90 s '+icon(byId.get(lso+'painkiller_addiction'))+'180 s</div>';
    if(s.id==='hazardous:pills')return '<div class="fx-care">☢ '+pair('剂量','Dose')+' <b>−250 mSv</b></div>';
    if(s.id==='hazardous:resistance_pills')return meter('☢',5,20,'#86b04e','%',label('辐射抗性','Radiation resistance'))+'<div class="fx-care">× 4 <b>◷ 10 min</b></div>';
    let html=s.water!=null?meter(waterDrop(),s.water,20,'#479edb','',label('补水','Hydration')):'';
    const diet=Object.entries(s.diet||{}).sort((a,b)=>b[1]-a[1]);
    for(const [n,num] of diet){
      const [en,item,color]=nutrients[n];
      html+=meter(api.itemIcon('minecraft:'+item,n,null,20)+(full?pair(n,en):''),num,15,color,'%',label(n,en));
    }
    return html;
  }
  function detailNote(s){
    if(s.id===lso+'morphine')return para('止痛 90 秒，180 秒内无法再次使用。不恢复肢体生命。','Suppresses injury penalties for 90s. Cannot be reused for 180s. No limb healing.');
    if(treatment(s))return para('按 H 查看伤势。每个受治部位各恢复上方数值。','Press H to inspect injuries. Healing is per treated body part.');
    if(s.id==='hazardous:pills')return para('减少已累积的辐射剂量。','Lowers accumulated radiation dose.');
    if(s.id==='hazardous:resistance_pills')return para('减少后续辐射摄入，最多叠至 20%。','Reduces future exposure by up to 20%.');
    if(s.id.endsWith('golden_apple'))return para('解除病毒感染。免疫时间为 '+(s.id.includes('enchanted')?180:120)+' 秒。','Cures the Hordes virus. Immunity lasts '+(s.id.includes('enchanted')?180:120)+'s.');
    if(s.id==='minecraft:milk_bucket')return para('清除常规原版状态，包括增益。肢体伤势和体内辐射需单独处理。','Clears ordinary vanilla effects, including buffs. Treat injuries and radiation separately.');
    if(s.id==='minecraft:honey_bottle')return para('可解除中毒。','Clears Poison.');
    if(s.id===lso+'purified_water_bottle')return para('锅中煮水可得纯净水。直接喝普通水瓶仅补水 2 点，有 50% 概率干渴 15 秒。','Boil water in a pot. An untreated vanilla water bottle restores 2 hydration with a 50% risk of Thirst for 15s.');
    if(s.id==='farmersdelight:melon_juice')return para('瞬间恢复少量生命。','Immediately restores a little health.');
    return '';
  }
  const supplySources=(id,api)=>api.links.supplySources(id);
  function vendor(n){
    return '<img class="fx-face" width="42" height="42" loading="lazy" src="'+esc(n.portrait||n.thumb||n.image)+'" alt="">';
  }
  function exchange(s,api,sources){
    const {sell,spend,rewards}=sources;
    function card({n,row,url}){
      const part=(pay)=>'<span class="fx-pay" title="'+esc(pay?row.currencyName:row.name)+'">'+
        api.links.sideIcon(row,pay,32)+'<b>×'+(pay?row.price:row.count)+'</b></span>';
      return '<a href="'+esc(url)+'" class="fx-offer">'+vendor(n)+'<span class="fx-vendor"><strong>'+pair(n.name,n.en)+'</strong><small>'+esc(n.spot)+'</small></span>'+
        '<span class="fx-flow">'+part(true)+'<b>→</b>'+part(false)+'</span></a>';
    }
    const deals=(entries,zh,en)=>entries.length?section(zh,en,'<div class="fx-sales">'+entries.map(card).join('')+'</div>'):'';
    return deals(sell,'NPC 购买','Buy from NPCs')+
      (rewards.length?section('委托奖励','Quest rewards','<div class="fx-sales">'+rewards.map(({n,q,t,url})=>
        '<a href="'+esc(url)+'" class="fx-offer">'+vendor(n)+'<span class="fx-vendor"><strong>'+pair(q.title)+'</strong><small>'+pair(n.name,n.en)+'</small></span>'+
        '<span class="fx-pay">'+api.itemIcon(s.id,s.zh,null,32)+'<b>×'+t.n+'</b></span></a>').join('')+'</div>'):'')+
      deals(spend,'交给 NPC 换取','Spend at NPCs');
  }
  function product(s,api){
    const sources=supplySources(s.id,api);
    const stats=stat(s,api,true),note=detailNote(s),loot=api.itemIndex.get(s.id);
    const sectionLinks=(ids,title,en)=>ids.length?section(title,en,'<div class="fx-pills">'+ids.map(key=>pill(byId.get(key),esc(s.effects?.[key]||''))).join('')+'</div>'):'';
    const care=treatment(s)?limb:remedies[s.id]||[];
    const where=[];
    for(const src of loot?.sources||[]){
      const b=src.b;
      if(b?.name&&!where.some(x=>x.id===b.id))where.push(b);
      if(where.length>=4)break;
    }
    return '<article class="fx"><header class="fx-hero">'+api.itemIcon(s.id,s.zh,null,72)+'<div><h1>'+name(s)+'</h1><code>'+esc(s.id)+'</code>'+pair(folders[s.group])+'</div></header>'+
      (stats||note?'<section class="fx-panel fx-values">'+stats+note+'</section>':'')+
      '<section class="fx-panel fp"><div class="fx-pills fx-get">'+(loot?'<button data-item-id="'+esc(s.id)+'">'+pair('掉落来源','Loot')+' ›</button>':'')+'</div>'+
      (where.length?'<div class="fx-pills fx-places">'+where.map(b=>'<a href="'+esc(api.links.buildingUrl(b.id))+'">'+api.buildingThumb(b,56)+'<span>'+esc(b.name)+'</span></a>').join('')+'</div>':'')+
      exchange(s,api,sources)+(!loot&&!sources.sell.length&&!sources.rewards.length?para('暂未收录直接掉落或购买记录。','No direct loot or purchase indexed.'):'')+'</section>'+
      sectionLinks(care.filter(k=>!Object.hasOwn(s.effects||{},k)),s.group==='med'?'相关症状':'可解除',s.group==='med'?'Related symptoms':'Clears')+
      sectionLinks(Object.keys(s.effects||{}),'使用后获得','On use')+
      sectionLinks(counterexamples[s.id]||[],'食用风险','Risks')+
      '<footer class="fx-note">5.11.23 · '+pair('物品提示与整合包配置','Item tooltips and pack settings')+'</footer></article>';
  }
  function foodCard(s,api,{sell,rewards}){
    const partners=[...new Set([...sell,...rewards].map(o=>o.n))];
    const stats=stat(s,api);
    const chips=connections(s).slice(0,4).map(r=>{
      const cure=remedies[s.id]?.includes(r.id)&&!Object.hasOwn(s.effects||{},r.id);
      const risk=counterexamples[s.id]?.includes(r.id);
      const tag=cure?(s.group==='med'?pair('关联','Related'):pair('解除','Clears')):risk?pair('风险','Risk'):'';
      return tag?'<span class="fx-direction '+(risk?'risk':'relief')+'">'+tag+icon(r)+'</span>':icon(r);
    }).join('');
    return '<a class="fx-card fx-product" href="'+supplyHref(s)+'"><div class="fx-product-art">'+api.itemIcon(s.id,s.zh,null,60)+'</div>'+
      '<strong>'+name(s)+'</strong>'+stats+
      (chips&&!treatment(s)&&s.id!==lso+'morphine'?'<div class="fx-preview">'+chips+'</div>':'')+
      '<footer>'+(partners.length?'<span class="fx-faces">'+partners.map(vendor).join('')+'</span>':'')+'<span>'+esc(s.id.startsWith(lso)?'LSO':s.id.split(':')[0])+'</span><i>›</i></footer></a>';
  }
  function pantry(el,api){
    const st=foodsState;
    const tabs={all:['全部','All'],...folders,sell:['NPC 购买','Buy from NPCs'],rewards:['委托奖励','Rewards'],cure:['治疗与解毒','Remedies'],fx:['有效果','Effects']};
    const offers=new Map(goods.map(s=>[s.id,supplySources(s.id,api)]));
    const list=goods.map(s=>[s,[...Object.values(offers.get(s.id)).flat().flatMap(({n,q})=>[n.name,n.en,n.spot,...(q?.title||[])]),s.id,s.zh,s.en,...Object.keys(s.diet||{}).flatMap(k=>[k,nutrients[k]?.[0]]),...connections(s).flatMap(r=>[r.zh,r.en,r.id]),
      s.id.startsWith('hazardous:')?'辐射 防辐射 radiation':'',s.water?'补水 饮水 hydration':''].join(' ').toLowerCase()]);
    el.innerHTML='<section class="fx"><div class="fx-tools"><div class="fx-line"><input type="search" aria-label="物品、效果或 ID" placeholder="物品、效果或 ID">'+
      '<select aria-label="营养筛选"><option value="">全部营养</option>'+Object.entries(nutrients).map(([n])=>'<option value="'+n+'">'+n+'</option>').join('')+'<option value="water">补水</option></select></div>'+
      '<div class="fx-filters">'+Object.entries(tabs).map(([key,t])=>'<button data-fx="'+key+'">'+pair(t)+'</button>').join('')+
      '</div></div>'+
      '<div class="fx-line fx-count"><span role="status"></span><button>'+pair('重置筛选','Reset filters')+'</button></div>'+
      '<details class="fx-more"><summary>'+pair('读图说明','Reading the bars')+'</summary>'+
      para('每颗红心代表每处恢复 2 HP。金色标签表示自选部位，绿色史蒂夫表示全身治疗。','One heart equals 2 HP per treated part. Gold means you select the parts. Green Steve means full-body healing.')+
      para('水滴表示补水量。满条分别为 20 点补水、15% 营养或 20% 辐射抗性。','Drops indicate hydration. Full bars represent 20 hydration, 15% per nutrient or 20% radiation resistance.')+
      '</details><div class="fx-grid"></div></section>';
    const root=el.querySelector('.fx'),input=root.querySelector('input'),select=root.querySelector('select');
    const update=cardList(root.querySelector('.fx-grid'),s=>foodCard(s,api,offers.get(s.id)),pair('没有匹配项。','No matches.'));
    input.value=st.text;
    select.value=st.diet;
    function draw(){
      const words=st.text.toLowerCase().trim().split(/\s+/);
      const value=s=>st.diet==='water'?s.water:s.diet?.[st.diet];
      const found=list.filter(([s,text])=>(st.tab==='all'||s.group===st.tab||offers.get(s.id)[st.tab]?.length||(st.tab==='fx'&&s.effects)||(st.tab==='cure'&&medical(s)))&&
        (!st.diet||value(s))&&words.every(w=>text.includes(w)));
      if(st.diet)found.sort(([a],[b])=>value(b)-value(a));
      for(const b of root.querySelectorAll('[data-fx]'))b.setAttribute('aria-pressed',String(b.dataset.fx===st.tab));
      root.querySelector('[role=status]').textContent=found.length+' / '+goods.length;
      update(found);
    }
    bindQuery(input,st,draw);
    select.onchange=()=>{st.diet=select.value;draw()};
    for(const b of root.querySelectorAll('[data-fx]'))b.onclick=()=>{st.tab=b.dataset.fx;if(st.tab==='med')st.diet=select.value='';draw()};
    root.querySelector('.fx-count button').onclick=()=>{st.text=input.value=st.diet=select.value='';st.tab='all';draw();input.focus()};
    draw();
  }
  function suppliesPage(id,api){
    const s=stock.get(id),title=s?label(s.zh,s.en):label('药品与食品','Medicine & food');
    api.renderTopbar({back:s?depot:'#/world',title,sub:'5.11.23'});
    document.title=title+' · '+label('亡者世界','DeceasedCraft');
    if(s){
      api.view.innerHTML=product(s,api);
      const panel=api.view.querySelector('.fp');
      SupplyPlan.mount(panel,s,api,panel.innerHTML);
    }
    else pantry(api.view,api);
  }
  function archive(api){
    const title=label('小黑屋 · 状态效果','Black Room · Status effects');
    api.renderTopbar({back:base,title,sub:'5.11.23'});
    document.title=title;
    catalog(api.view,api,true);
  }
  window.AtlasStatus={render,archive,archiveCount:hidden.length,related,search,count:rows.length,suppliesPage,goodsCount:goods.length};
})();
