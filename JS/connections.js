/* Shared, read-only relationships across the field guide. Uses stable IDs for deep links. */
(() => {
'use strict';
window.WZConnect=function createAtlas(A) {
 const {esc,icon,go,guideDetailHref:detail,itemIndex,craftIcon,craftHref,itemIcon,buildingThumb,guideBuildingImage,supplyDest,favStar,mobModel}=A;
 const W=window,G=W.WZ_GUIDES,D=W.WZ_DATA,extra=W.WZ_LINKS||{},people=W.WZ_PEOPLE||{},enc=encodeURIComponent;
 const inventory=W.WZ_SUPPLY||{},gunsmith=W.WZ_GUNSMITH;
 const show=(s,t)=>W.WZText?.pair?.(s,t)??esc(Array.isArray(s)?s[0]:s);
 const text=(s,t)=>W.WZText?.label?.(s,t)??(Array.isArray(s)?s[0]:s);
 const bookData=()=>W.WZ_CRAFT||W.WZQuickCraft;
 const hasRecipe=id=>bookData()?.has?.(id)??Object.hasOwn(bookData()?.recipes||{},id);
 const buildingMap=new Map(),vendors=new Map(),stock=new Map(),notes=new Map(),locations=new Map(),quests=new Map(),topic=new Map(),catalog=new Map(),monsters=new Map(),quick=new Map();
 const collect=(map,key,value)=>{if(!key)return;let rows=map.get(key);if(!rows)map.set(key,rows=[]);rows.push(value)};
 for (const region of D.regions)for(const b of region.buildings)buildingMap.set(b.id,b);
 const buildingUrl=key=>{const b=buildingMap.get(key);return b?'#/loot/building/'+enc(b._region.id)+'/'+enc(key):''};
 const itemUrl=(id,nbt)=>'#/item/'+enc(id)+(nbt?'?nbt='+enc(nbt):'');
 const art=(src,cls='link-avatar',alt='')=>!src?'':`<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" class="${cls}">`;
 const btn=(url,content,cls='link-chip')=>url?`<button type="button" class="${cls}" data-go="${esc(url)}">${content}</button>`:'';
 const heading=(title,aside='')=>`<div class="link-head"><h2>${title}</h2>${aside}</div>`;
 const group=(title,content,cls='')=>content?`<section class="link-panel ${cls}">${title?heading(title):''}${content}</section>`:'';
 const series=(map,id,callback)=>map.get(id)?.map(callback).join('')||'';
 const addEntry=(id,type,record,href)=>{if(id&&!catalog.has(id))catalog.set(id,{type,record,href:href||detail(type,record.id)})};
 for(const type of ['guns','melee','ammo','trinkets','armor','defense'])for(const x of G[type]){
   if(type!=='defense')addEntry(x.id,type,x);
   if(type==='melee'||type==='trinkets')addEntry(x.iconItem,type,x);
   if(type==='armor')for(const p of x.recipes)addEntry(p.id,type,x,detail(type,x.id)+'?piece='+enc(p.id));
 }
 for(const att of Object.values(gunsmith.attachments))addEntry(att.id,'attachments',att,'#/me/attachment/'+enc(att.id));
 for(const x of G.monsters)for(const id of [x.handbookId,x.id,x.labKey,x.entityId])if(id)monsters.set(id,x);
 for(const x of G.monsterStats)if(!monsters.has(x.id))monsters.set(x.id,{...x,isStat:true});
 for(const [id,choices]of Object.entries(G.lootRefs||{}))for(const [nbt,target]of Object.entries(choices)){
   if(itemIndex.get(id)?.nbts.has(nbt))quick.set(target[1],[id,nbt]);
 }

 const contacts=W.WZ_CONTACTS||{},actors=contacts.actors||{},idsToNpc=new Map(G.npcs.map(n=>[n.id,n]));
 const exact=new Map(),outfits=new Map(),offers=[],regionMap=new Map(D.regions.map(r=>[r.id,r]));
 const radar='deceasedcraft:survivor_radar',radio='deceasedcraft:soldier_radio';
 const book='minecraft:enchanted_book',potion='minecraft:potion',door='securitycraft:keycard_lv5',keycard='zombie_extreme:magnetic_card';
 const npcUrl=(id,section='')=>detail('npcs',id)+(section?'?tab='+section:'');
 const stageUrl=(n,i)=>npcUrl(n.id,'brief')+'&stage='+i;
 const tradeUrl=(n,t)=>npcUrl(n.id)+'?trade='+enc(t.tradeKey);
 const marketUrl='#/creatures/npcs?market=1';
 const picture=(n)=>art(n?.portrait||n?.thumb);
 const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n]||String(n);
 const enchantKey=(id,level)=>id+'@'+level;
 const keyOf=(id,variant,level)=>id===book&&variant?enchantKey(variant,level||1):variant||id;
 const addRecord=(map,key,base,val)=>{
   collect(map,key,val);
   if(key!==base)collect(map,base,val)
 };
 const register=(base,id,nbt)=>{
   if(!id||!itemIndex.get(base)?.nbts.has(nbt))return;
   exact.set(base+'\u0000'+nbt,id);
   quick.set(id,[base,nbt]);
 };
 const registerBook=(id,lvl)=>{
   const name=contacts.names?.[id]?.[0];if(!name)return;
   register(book,enchantKey(id,lvl),'附魔:\n  - '+name+' '+roman(lvl));
 };
 register(potion,'minecraft:healing','药水: 治疗');
 for(const n of G.npcs){
   if(n.buildingId)collect(locations,n.buildingId,n);
   const actor=actors[n.id];
   if(actor){
     const seen=new Set();
     for(const [k] of actor.guns.concat(actor.melee))seen.add(k);
     for(const [suit] of actor.armor)for(const k of suit)seen.add(k);
     for(const k of seen){const slot=catalog.get(k);if(slot?.type==='armor')seen.add(slot.record.id);collect(outfits,k,n)}
   }
   if(n.trade)for(const row of n.trade.items){
      const key=keyOf(row.id,row.variantId);
      if(row.id===book)registerBook(row.variantId,1);
      const pay=keyOf(row.currencyItem,row.currencyVariantId),offer={n,row,key,pay};
      addRecord(vendors,key,row.id,offer);
      addRecord(stock,pay,row.currencyItem,offer);
      offers.push(offer)
   }
   if(people[n.id])people[n.id].quests.forEach((q,index)=>{
      for(const reward of [false,true])for(const t of reward?q.rewards:q.tasks){
        if(!t.id)continue;
        if(t.ench)registerBook(...t.ench[0]);
        const k=reward&&t.id===door&&t.label?door+'@portal':keyOf(t.id,t.variant||t.ench?.[0][0],t.ench?.[0][1]);
        addRecord(quests,k,t.id,{n,q,t,index,reward});
      }
   });
 }
 for(const note of G.story)for(const bid of new Set((note.sources||[]).map(a=>a[0]))){
    collect(notes,bid,note);
    const rid=buildingMap.get(bid)?._region.id;
    if(rid&&!topic.get(rid)?.includes(note))collect(topic,rid,note);
 }

 const displayName=id=>contacts.names?.[id]?.[0]||itemIndex.get(id)?.name||catalog.get(id)?.record.name||bookData()?.titles?.[id]||bookData()?.names?.[id]||extra.legacy?.[id]||id;
 const localized=(id,zh='')=>contacts.names?.[id]||[zh||displayName(id),W.WZText?.item?.(id)||''];
 const labelHtml=(id,fallback)=>show(localized(id,fallback));
 const titled=(zh,en,pair)=>show(zh+' · '+pair[0],en+' · '+pair[1]);
 const bookLabel=(id,lvl=1)=>localized(id).map(s=>s+' '+roman(lvl));
 const priceKey=(t,pay)=>pay?t.currencyVariantId||t.currencyItem:t.variantId||t.id;
 const sideName=(t,pay=false)=>!pay&&t.id===book?bookLabel(t.variantId):localized(priceKey(t,pay),pay?t.currencyName:t.name);
 const labelSet=(v)=>Array.isArray(v)?v.join(' '):v||'';
 const hits=(s,term)=>String(term||'').toLowerCase().trim().split(/\s+/).every(w=>String(s).toLowerCase().includes(w));
 function tradeSearch(n,t,side=''){
   const sale=[t.id,t.variantId,t.name,...sideName(t),t.id===book?'升级组件 Upgrade Parts':''],cost=[t.currencyItem,t.currencyVariantId,t.currencyName,...sideName(t,true)];
   return [n.name,n.en,n.spot,n.region,...n.specialty||[],...side==='pay'?[]:sale,...side==='get'?[]:cost].filter(Boolean).join(' ')
 }
 function toObject(id,variant='',fallback='',level=1){
   if(id===radio)return npcUrl('npc_jacksonsoldier');
   const k=keyOf(id,variant,level);
   if(catalog.has(k))return catalog.get(k).href;
   if(quick.has(k))return itemUrl(...quick.get(k));
   if(itemIndex.has(k))return itemUrl(k);
   if(hasRecipe(k))return craftHref(k);
   if(variant&&id!==book&&id!==potion&&itemIndex.has(id))return itemUrl(id);
   if(bookData()&&A.materials?.(k))return '#/me/materials/'+enc(k);
   if(A.resume&&(vendors.has(k)||quests.has(k)))return sourceUrl(k);
    return fallback;
 }
 function tradeIcon(id,variant,name,src,size=46){
   const pick=variant&&quick.get(keyOf(id,variant));
   if(pick)return itemIcon(pick[0],name,pick[1],size);
   if(contacts.icons?.[id])return art(contacts.icons[id],'link-ico');
   if((!variant||id===book||id===potion)&&Number.isInteger(inventory.ids?.[id]))return itemIcon(id,name,'',size);
   if(src)return art(src,'link-ico');
   const entity=catalog.get(variant||id)?.record;
   if(entity?.image?.startsWith('../Images/web/'))return art(entity.image,'link-ico');
   return craftIcon(variant||id,name,size);
 }
 function sideIcon(t,pay=false,size=46){
   return pay?tradeIcon(t.currencyItem,t.currencyVariantId,t.currencyName,t.currencyImage,size):tradeIcon(t.id,t.variantId,t.name,t.iconImage,size)
 }
 function tradeBadges(entries,selling,id){
   if(!entries?.length)return '';
   const direction=selling?show('可购入','Available from'):show('可换取','Spend on');
   const button=({n,row})=>{
      const label=selling?show('支付','Pay'):show('交出','Give');
      const receive=selling?show('买入','Buy'):show('换取','Receive');
      return btn(tradeUrl(n,row),picture(n)+`<span><b>${show(n.name,n.en)}</b>
       <small>${label} ${show(sideName(row,true))} ×${row.price}</small>
       <strong>${receive} ${show(sideName(row))} ×${row.count}</strong></span>`+sideIcon(row,!selling,40),'link-entry trade-partner')
   };
   const count=entries.length;
   if(count<=3)return '<div class="link-grid">'+entries.map(button).join('')+'</div>';
   // Large currencies can match over 100 offers. A filtered market keeps
   // every offer reachable without creating hidden rows, images and buttons.
   const traders=[...new Set(entries.map(x=>x.n))];
   return btn(marketUrl+'&'+(selling?'get':'pay')+'='+enc(id),
    '<span class="partner-portraits">'+traders.slice(0,3).map(picture).join('')+'</span>'+
    '<span><b>'+direction+' · '+count+' '+show('项交易','offers')+'</b><small>'+
    traders.length+' '+show('家商店','shops')+' · '+show('查看全部','View all')+'</small></span>'+icon('chevron',18),'link-entry partner-all');
 }
 // Separate rewards and purchases from items handed over as payment.
 function supplySources(id){
   return {
     sell:(vendors.get(id)||[]).map(({n,row})=>({n,row,url:tradeUrl(n,row)})),
     spend:(stock.get(id)||[]).map(({n,row})=>({n,row,url:tradeUrl(n,row)})),
     rewards:(quests.get(id)||[]).filter(t=>t.reward).map(({n,q,t,index})=>({n,q,t,url:stageUrl(n,index)}))
   };
 }
 function trades(id,allowPay=true){
   const cards=tradeBadges(vendors.get(id),true,id)+(allowPay?tradeBadges(stock.get(id),false,id):'');
   return group(show('可交易的幸存者','Trade partners'),cards,'shop-links')
 }
 function tasks(id,nbt=''){
   const html=series(quests,id,({n,q,t,index,reward})=>{
     if(nbt&&id===door&&(reward||t.matchTag))return '';
     const code=t.t==='kill'?show('击杀','Defeat'):reward?show('奖励','Reward'):t.submit?show('提交','Submit'):show('所需','Required');
     const what=t.ench?show(bookLabel(...t.ench[0])):t.label?show(t.label):t.variant?labelHtml(t.variant):'';
     return btn(stageUrl(n,index),picture(n)+`<span><b>${show(n.name,n.en)} · ${code} ${what} ×${t.n}</b><small>${show(q.title)}</small></span>`+icon('chevron',16),'link-entry')
   });
   return group(show('相关委托','Related requests'),html&&'<div class="link-grid">'+html+'</div>');
 }
 function equipmentLinks(id){
   const cards=series(outfits,id,n=>btn(npcUrl(n.id),picture(n)+show(n.name,n.en||'Jackson’s Soldier')+icon('chevron',14)));
   return cards?'<div class="link-strip inline-links"><small>'+show('携带者','Carried by')+'</small>'+cards+'</div>':''
 }
 function ordnance(id){
   const aa='mts:mtsofficialpack.aa_turret_762',round='mts:mtsofficialpack.bullet762';
   const casing='deceasedcraft:bullet_casing_762x54',cartridge='tacz:762x54';
   if(id===casing||id===cartridge){
     const alt=id===casing?cartridge:casing;
     const links=[round,alt].map(k=>btn(k===cartridge?toObject(k):hasRecipe(k)?craftHref(k):'',tradeIcon(k,null,displayName(k),null,40)+labelHtml(k))).join('');
     return links?group(show('同口径物品','Same calibre'),'<div class="link-strip">'+links+'</div><small>'+show('防空炮弹药和步枪弹是两种物品。','The AA ammunition and the rifle cartridge are separate items.')+'</small>'):''
   }
   const stats=extra.ordnance?.[id===aa?round:id];
   if(!stats)return '';
   const isAA=id===aa||id===round;
   const nums=[[show('弹量','Rounds'),stats.quantity],[show('直击伤害','Direct hit'),stats.damage],[show('穿甲','Penetration'),stats.armorPenetration],
   [show('爆炸伤害','Blast damage'),stats.blastDamage],[show('水平半径','Horizontal radius'),stats.blastRadiusXZ],[show('垂直半径','Vertical radius'),stats.blastRadiusY],[show('满伤半径','Full damage radius'),stats.maxDamageRadius],[show('方块破坏半径','Block destruction radius'),stats.blastStrengthRadiusXZ]];
   const facts=nums.filter(n=>n[1]!=null).map(([name,v])=>`<span><b>${v}</b>${name}</span>`).join('');
   const related=[aa,round,'deceasedcraft:bullet_casing_762x54'].filter(k=>k!==id&&hasRecipe(k));
   return group(isAA?show('防空炮塔 · 7.62×54','AA turret · 7.62×54'):show('载具弹药参数','Vehicle ordnance'),
     `<div class="link-stats">${facts}</div>`+(isAA?'<div class="link-strip">'+related.map(k=>btn(craftHref(k),craftIcon(k,displayName(k),42)+esc(displayName(k)))).join('')+'</div>':'')
     +`<small>${show('半径单位为格，数值取自 IV 弹药定义。','Radii in blocks. Values are from IV bullet definitions.')}</small>`,'ordnance');
 }
 function related(id,nbt='',page='item'){
   const target=extra.links?.[id]?.[nbt]||G.lootRefs?.[id]?.[nbt];
   const original=catalog.get(id);
   const raw=page==='guide'&&['melee','trinkets'].includes(original?.type)?original.record.iconItem||id:id;
   const k=target?.[1]||exact.get(id+'\u0000'+nbt)||raw;
   const cards=[],entry=catalog.get(k);
   if(target?.[0]==='story')cards.push(btn(detail('story',k),icon('book',19)+show('阅读剧情书','Read book')));
   if(target?.[0]==='buildings'&&buildingMap.has(k))cards.push(btn(buildingUrl(k),buildingThumb(buildingMap.get(k),48)+show('前往目的地','Destination')+' · '+esc(buildingMap.get(k).name)));
   // The park has a hotel-district advancement and guide photo, but no loot page.
   // Keep the pamphlet's stored NBT label intact for older links and bookmarks.
   if(target?.[0]==='buildings'&&k==='multi_sunkenmonumentpark'&&!buildingMap.has(k)){
     const name=show('渊沉纪念碑公园','Sunken Monument Park');
     const area=show('查看所在区域','View district')+' · '+districtLabel('hotel');
     cards.push(btn(regionUrl('hotel'),buildingThumb({id:k},52)+'<span><b>'+name+'</b><small>'+area+'</small></span>'+icon('chevron',14),'link-entry'))
   }
   if(entry&&page!=='guide')cards.push(btn(entry.href,icon('grid',19)+esc(entry.record.name)+' · '+show('图鉴','Guide')));
   if(page!=='craft'&&hasRecipe(k)&&k!==id)cards.push(btn(craftHref(k),icon('gear',19)+show('制作方法','Crafting')));
   if(page==='guide'&&!quick.has(k)&&itemIndex.has(k))cards.push(btn(itemUrl(k),icon('box',19)+show('查找掉落','Find loot')));
   if(page!=='item'&&quick.has(k))cards.push(btn(itemUrl(...quick.get(k)),icon('box',19)+show('查找掉落','Find loot')));
   if(entry?.type==='guns'&&page!=='guide')cards.push(btn('#/gear/gunsmith/'+enc(k),icon('gear',18)+show('进入改枪台','Gunsmith')));
   const dest=extra.dest?.[nbt];
   const facts=dest?`<small>${show('手册搜索半径','Pamphlet search radius')}　${dest[1]} ${show('格','blocks')}${buildingMap.has(dest[0])?'':show(' · 该目标没有独立战利品表',' · No separate loot table for this destination')}</small>`:'';
   return (cards.length||facts?`<div class="link-strip inline-links">${cards.join('')}${facts}</div>`:'')+ordnance(k)+trades(k)+tasks(k,nbt)+equipmentLinks(k)+groupHints(k)+(page==='craft'?iconEvidencePanel(id):'')+
     (k===radar?radarHelp():k===door&&!nbt?portalKeys():id===book?bookNote():plantLinks(k));
 }
 // Recipe groups are only available once the separate cookbook has loaded.
 let recipeRefs=null;
 // One observer for all recipe views. Resolve offline blob URLs only when the artwork is near the viewport.
 const sheetURL=hash=>{
   const file='../Images/web/craft-atlas/'+hash+'.webp';
   return W.WZPack?.url(file)||file
 };
 function tilePreview([sheet,step,col,row],name,cls,size){
   const span='<span class="'+cls+' craft-tile" style="width:'+size+'px;height:'+size+'px" role="img" aria-label="'+esc(name)+'">';
   const unit=100/(step-1),xy='background-size:'+(step*100)+'% '+(step*100)+'%;background-position:'+(col*unit)+'% '+(row*unit)+'%';
   if(!W.customElements||!W.IntersectionObserver){
      return span+'<i style="background-image:url(\''+esc(sheetURL(sheet))+'\');'+xy+'"></i></span>'
   }
   if(!W.customElements.get('wz-craft-pic')){
      const near=new IntersectionObserver(entries=>{
         for(const {target,isIntersecting}of entries)if(isIntersecting&&target.isConnected){
            near.unobserve(target);
            target.style.backgroundImage='url("'+sheetURL(target.dataset.sheet)+'")'
         }
      },{rootMargin:'320px'});
      W.customElements.define('wz-craft-pic',class extends HTMLElement{
         connectedCallback(){if(!this.style.backgroundImage)near.observe(this)}
         disconnectedCallback(){near.unobserve(this)}
      })
   }
   return span+'<wz-craft-pic data-sheet="'+sheet+'" style="'+xy+'"></wz-craft-pic></span>'
 }
 const materialHref=id=>'#/me/materials/'+enc(id);
 function formulaName(id){
   const c=bookData();
   return c?.titles?.[id]||c?.names?.[id]||displayName(id)
 }
 function formulaText(id){
   const z=formulaName(id),e=W.WZText?.lookup?.(z)||W.WZText?.item?.(id)||'';
   return show(z,e)
 }
 function searchNames(input,draw){
   const query=input?.value||'',dictionary=W.WZText;
   if(!dictionary||dictionary.loaded||dictionary.failed||!/^[^:]*[a-z][^:]*$/i.test(query))return;
   dictionary.ensure?.()?.then(()=>{
      if(dictionary.loaded&&input.isConnected&&input.value===query)draw()
   })
 }
 function formulaSearch(id){
   const c=bookData(),s=formulaName(id),old=c?.samples?.[id],key=c?.preferred?.[id]||old;
   return [s,id,c?.names?.[id],W.WZText?.item?.(id),W.WZText?.lookup?.(s),
      key,key&&formulaName(key),old,old&&formulaName(old)].filter(Boolean).join(' ')
 }
 // icon-evidence:begin
 // Information on compatibility recipes, legacy ingredient names and unresolved artwork.
 // The stored recipe IDs are unchanged, including the malformed VW bus override.
 function iconEvidence(id){
   switch(id){
     case 'alexsmobs:raw_catfish':
     case 'alexsmobs:flying_fish':
       return ['兼容图 · 5.11.23 未列装','Compatibility icon · not listed in 5.11.23',
         '图标取自 Alex’s Mobs 1.22.9 的同 ID 模型。5.11.23 模组清单未列出该模组，兼容配方能否使用请在游戏内查 JEI。',
         'The icon uses the matching item model from Alex’s Mobs 1.22.9. The mod is absent from the 5.11.23 mod list. Check JEI in game for recipe availability.'];
     case 'create_new_age:netherite_magnet':
       return ['兼容图 · 5.11.23 未列装','Compatibility icon · not listed in 5.11.23',
         '图标取自 Create New Age 1.1.2 的下界合金磁铁模型。5.11.23 保留了配方引用，模组清单未列出该模组。请在游戏内查 JEI。',
         'The icon uses the Netherite Magnet model from Create New Age 1.1.2. The 5.11.23 recipes reference the block, but the mod is absent from the mod list. Check JEI in game.'];
     case 'mts:oamp':
       return ['按车型显示 · 原 ID 异常','Vehicle reference · malformed ID',
         '覆盖配方写作 mts:oamp:enginevwbus:1。按 VW 巴士的默认部件和基础材料表，图标取自 mts:oamp.enginevwbus。保留原索引，实际制作请查 JEI。',
         'The recipe override reads mts:oamp:enginevwbus:1. The VW bus default part and base materials identify mts:oamp.enginevwbus. The icon follows that definition and the original index remains searchable. Check JEI before crafting.',
         'mts:oamp.enginevwbus'];
     case 'oredict:dyeGreen':
       return ['旧标签示例','Legacy tag example',
         '按沉浸式车辆的旧标签映射，dyeGreen 对应 #forge:dyes/green。图标展示原版绿色染料。',
         'Immersive Vehicles maps dyeGreen to #forge:dyes/green. The icon shows vanilla green dye.',
         '#forge:dyes/green'];
     case 'oredict:dustGlowstone':
       return ['旧标签示例','Legacy tag example',
         '按沉浸式车辆的旧标签映射，dustGlowstone 对应 #forge:dusts/glowstone。图标展示原版荧石粉。',
         'Immersive Vehicles maps dustGlowstone to #forge:dusts/glowstone. The icon shows vanilla glowstone dust.',
         '#forge:dusts/glowstone'];
     case 'deceasedcraft:utheric_graphite_electrode':
     case 'deceasedcraft:centro_graphite_electrode':
       return ['','',
         '整合包脚本为这种电极指定了独立贴图。本地资源中未找到对应文件，导出图仅含缺图标记，故保留名称和配方。',
         'The pack script assigns a dedicated texture to this electrode. It is absent from the local resources, and the exported icon is a missing-texture marker. The name and recipe remain available.'];
     case 'deceasedcraft:high_resistance_fiber':
       return ['物品 ID 待核对','Check item ID',
         '喷气背包配方引用 high_resistance_fiber，已注册的 resistant_fiber 使用另一物品 ID。请在游戏内查 JEI。',
         'The jetpack recipe references high_resistance_fiber. The registered resistant_fiber has a different item ID. Check JEI in game.'];
     case 'immersive_aircraft:lava_engine':
       return ['物品 ID 待核对','Check item ID',
         '护甲脚本引用 lava_engine。本地模组里有另一种 nether_engine，未确认两个 ID 能否通用。',
         'The armor script references lava_engine. The local mod includes nether_engine under a different ID. No mapping between these IDs was found.'];
   }
   if(id?.startsWith('mts:mtsofficialcombatpack.'))return ['','',
     '本机找到了战斗载具的配方配置，未找到此 ID 的模型和贴图。请在游戏内查 JEI 确认配方。',
     'Local files include combat pack recipe definitions, but no model or texture matching this ID. Check JEI in game for recipe availability.'];
   if(id?.startsWith('mts:mtsofficialpack.wheelvintage_'))return ['','',
     '本机只找到 oamp 前缀的复古车轮模型，未核实与此配方的 mtsofficialpack 前缀是否对应。',
     'Local vintage wheel models use the oamp prefix. Their relationship to this recipe’s mtsofficialpack ID is unverified.'];
 }
 function iconEvidenceLabel(id){
   const info=iconEvidence(id);
   return info?.[0]?'<br><small class="formula-proof">'+show(info[0],info[1])+'</small>':''
 }
 function iconEvidencePanel(id){
   const info=iconEvidence(id);
   if(!info)return '';
   const key=info[4],url=!key?'':hasRecipe(key)?craftHref(key):A.materials?.(key)?materialHref(key):'';
   return group(show('图标依据','Icon source'),'<small>'+show(info[2],info[3])+'</small>'+
      (url?'<div class="link-strip">'+btn(url,formulaText(key)+icon('chevron',15))+'</div>':''),'formula-evidence')
 }
 // icon-evidence:end
 function materialKey(id){
   const n=bookData()?.groups?.[id]?.length;
   if(n&&id.includes('|'))return n===1?show('1 种已确认材料','1 confirmed ingredient'):show(n+' 种材料任选其一','Choose one of '+n+' ingredients');
   return esc(id)+iconEvidenceLabel(id)
 }
 function materialReference(id,n=1,rec){
   const c=bookData();
   const fluid=c?.liquids?.[id];
   const liquid=fluid&&(id!=='#forge:milk'||rec&&/^(注液器|动力搅拌器)/.test(rec.station));
   const pic=liquid?fluid:c?.preferred?.[id]||c?.samples?.[id]||id;
   const v={name:formulaName(id),id:id[0]==='#'?'':id,tag:id[0]==='#'?id.slice(1):'',iconItem:pic,count:n};
   if(!c?.groups?.[id]?.length&&(id==='#forge:dyes/emerald'||id==='#cofh_core:crafting/locks'))v.unconfirmed=true;
   // Amounts in mixing, filling, and sequenced assembly are already in mB. In the
   // seven IE crafting recipes, one occupied fluid-ingredient slot consumes 1,000 mB.
   if(rec&&(liquid||literalFluids.has(id))){
     const slot=liquid&&/^immersiveengineering:crafting\//.test(rec.source||'')&&/^工作台/.test(rec.station);
     v.volume=(slot?1000:1)*n
   }
   return v
 }
 const literalFluids=new Set(['minecraft:water','minecraft:milk','minecraft:lava','create:honey','create:chocolate','create:tea','create:potion',
    'create_central_kitchen:dragon_breath','create_central_kitchen:hot_cocoa','immersiveengineering:acetaldehyde','immersiveengineering:creosote',
    'immersiveengineering:redstone_acid','immersiveengineering:phenolic_resin','fluid:slime_fluid','fluid:quicksand_fluid','fluid:powder_snow',
    'createbigcannons:molten_nethersteel','undergarden:virulent_mix_source','createdieselgenerators:gasoline']);
 function ingredient(raw,rec){
   if(!raw?.tag||raw.iconImage||!bookData()?.groups?.['#'+raw.tag])return raw;
   return {...raw,...materialReference('#'+raw.tag,raw.count||1,rec)}
 }
 // A sequenced recipe records one pass and separate total requirements.
 // Bind each operation to the ingredient ID after pack substitutions.
 const operations={'机械手':'create:deployer','注液器':'create:spout','机械压床':'create:mechanical_press','动力锯':'create:mechanical_saw'};
 function sequence(rec,materialID,craftPath){
   const simple=()=>'<ol class="process-steps">'+rec.steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>'+(rec.note?'<div class="recipe-note">'+esc(rec.note)+'</div>':'');
   const parts=rec.materials,detail=rec.note||'';
   if(!parts?.length||rec.station!=='序列装配'||!bookData())return simple();
   const loops=+(detail.match(/(?:共循环|弹壳走完) (\d+) 轮/)?.[1]||1);
   const start=detail.match(/^从(.+?)开始，依次加工(?:，共循环 \d+ 轮)?。(?:液体用量以 mB 计。)?\s*/);
   const special=/弹壳走完 3 轮.*每组 250 发/.test(detail);
   if(!start&&!special)return simple();
   const need=parts.map(t=>t.count||1),used=new Set();
   need[0]--;
   const tidy=s=>(s||'').replace(/ mB$/,'').replace(/（同标签）$/,'');
   const find=raw=>{
      let key=tidy(raw);
      // The KubeJS overrides replace Create electron tubes with IE electronic components.
      // The 1k RS part uses #forge:chests. The first legacy example was a Nether brick chest.
      const match=t=>tidy(bookData().names[materialID(t)]||t.name)===key;
      let i=parts.findIndex(match);
      if(i<0&&key==='电子管')i=parts.findIndex(t=>materialID(t)==='immersiveengineering:component_electronic');
      if(i<0&&key==='下界砖箱子')i=parts.findIndex(t=>materialID(t)==='#forge:chests');
      return i
   };
   const entry=(href,body,klass='')=>{
      const cls='assembly-link '+klass;
      return href&&href!==location.hash.split('?')[0]?btn(href,body,cls):'<span class="'+cls+'">'+body+'</span>'
   };
   const material=(i,value)=>{
      const t=parts[i],id=materialID(t),kept=rec.keep?.includes(id);
      const qty=kept?show('保留','Kept'):value?value.toLocaleString('en-US')+' mB':'';
      return entry(craftPath(t),craftIcon(t.iconItem||id,t.name,32)+'<span>'+formulaText(id)+(qty?'<small>'+qty+'</small>':'')+'</span>','assembly-item')
   };
   const cells=[];
   for(const s of rec.steps){
      const [op,raw]=s.split(' · '),machine=operations[op];
      if(!machine)return simple();
      const name=formulaName(machine);
      const unit=entry(hasRecipe(machine)?craftHref(machine):'',craftIcon(machine,name,34)+'<span>'+formulaText(machine)+'</span>','assembly-machine');
      let more='';
      if(raw){
        const i=find(raw.split(' ×')[0]);if(i<0)return simple();
        const n=op==='注液器'?Number(raw.match(/×(\d+) mB$/)?.[1]):0;
        if(!Number.isFinite(n))return simple();
        const keep=rec.keep?.includes(materialID(parts[i]));
        need[i]-=keep?Number(!used.has(i)):(n||1)*loops;
        used.add(i);
        more=material(i,n)
      }
      cells.push('<li><span class="assembly-no">'+(cells.length+1)+'</span>'+unit+more+'</li>')
   }
   // Never infer amounts if a later update changes the relationship between instructions and totals.
   if(need.some(n=>n!==0))return simple();
   let result='';
   if(special)result=show('产出 1 组防空炮弹药，共 250 发。','Produces 250 anti-aircraft rounds per batch.');
   else{
      const tail=detail.slice(start[0].length);
      if(tail.startsWith('产出概率为 ')){
         const items=tail.slice(6).replace(/。$/,'').split('，');
         result=show('产出概率','Output chances')+' · '+items.map(v=>'<span>'+esc(v)+'</span>').join(' / ')
      }else result=esc(tail)
   }
   return '<div class="assembly-flow" data-loops="'+loops+'"><div class="assembly-first"><b>'+show('起始材料','Start with')+'</b>'+material(0,0)+'</div>'+
     '<div class="assembly-line">'+show('依次加工','Run in order')+'<b>'+show('共 '+loops+' 轮',loops+(loops===1?' pass':' passes'))+'</b></div>'+
     '<ol>'+cells.join('')+'</ol>'+(result?'<div class="recipe-note">'+result+'</div>':'')+'</div><div class="assembly-total">'+show('合计所需','Total requirements')+'</div>'
 }
 function tagsFor(id){
   const c=bookData();
   if(!id||!c?.groups)return [];
   if(!recipeRefs){
      recipeRefs=new Map();
      for(const [group,choices] of Object.entries(c.groups)){
        for(const key of choices)collect(recipeRefs,key,group);
        const fluid=c.liquids[group];
        if(fluid&&!choices.includes(fluid))collect(recipeRefs,fluid,group)
      }
   }
   return recipeRefs.get(id)||[]
 }
 function groupHints(id){
   const options=tagsFor(id);
   if(!options.length)return '';
   const tags=options.map(tag=>btn(materialHref(tag),icon('book',17)+formulaText(tag))).join('');
   return '<details class="link-fold ingredient-groups"><summary>'+show('可替换材料与用途','Ingredient options and uses')+' · '+options.length+'</summary>'+
      '<div class="link-strip">'+tags+'</div></details>'
 }
 function tagQuery(term){
   // A search for a member can also find the recipe group accepting it.
   const c=bookData(),found=new Set();
   if(!term||!c?.groups)return found;
   const clean=term.trim().toLowerCase();
   if(clean.length<2&&!/[\u3400-\u9fff]/.test(clean))return found;
   for(const [tag,items]of Object.entries(c.groups)){
      if(items.some(id=>(id+' '+formulaName(id)+' '+(W.WZText?.item?.(id)||'')).toLowerCase().includes(clean)))found.add(tag)
   }
   return found
 }
 function materialPanels(view,m,guideThumb,groups){
   const c=bookData();
   const body=view.querySelector('.material-panels');
   if(!body||!c)return;
   const state=visit(view,'materials/'+m.id);
   const variants=c.groups?.[m.id]||[],fluid=c.liquids?.[m.id],sources=m.uses;
   if(!variants.length&&materialReference(m.id).unconfirmed)body.innerHTML=group(show('材料待核对','Unconfirmed ingredient'),'<small>'+show('整合包里没有找到此标签对应的物品。请先在游戏内 JEI 核对配方。','No matching item was found for this tag in the pack. Check the recipe in JEI first.')+'</small>');
   const examples=fluid&&!variants.includes(fluid)?[...variants,fluid]:variants;
   const grid=(mode,rows,title,hint,filter,row,limit=12)=>{
      if(!rows.length)return;
      const panel=document.createElement('section');
      panel.className='link-panel ingredient-block';
      const find=mode+'Term',cursor=mode+'Page';
      if(!Number.isInteger(state[cursor]))state[cursor]=0;
      const search=rows.length>limit?'<label class="contact-find">'+icon('search',20)+
        '<input type="search" maxlength="96" aria-label="'+esc(text(title))+'" placeholder="'+esc(text('输入名称或物品 ID','Search name or item ID'))+'"></label>':'';
      panel.innerHTML=heading(show(title),'<span class="formula-sum" aria-live="polite"></span>')+hint+search+
        '<div class="link-grid ingredient-options"></div><div class="ingredient-pager"></div>';
      const input=panel.querySelector('input'),host=panel.querySelector('.ingredient-options'),nav=panel.querySelector('.ingredient-pager'),count=panel.querySelector('.formula-sum');
      const draw=()=>{
        const q=input?.value.trim()||'';
        const current=q?rows.filter(item=>hits(filter(item),q)):rows;
        const total=Math.ceil(current.length/limit),page=state[cursor]=Math.max(0,Math.min(total-1,state[cursor]));
        count.textContent=q?current.length+' / '+rows.length:rows.length;
        host.innerHTML=current.slice(page*limit,page*limit+limit).map(row).join('')||'<p>'+show('没有匹配的条目','No matches')+'</p>';
        nav.hidden=total<=1;
        nav.innerHTML=total>1?'<button type="button" class="link-chip" data-page="-1" '+(!page?'disabled':'')+'>'+show('上一页','Previous')+'</button><b>'+(page+1)+' / '+total+'</b><button type="button" class="link-chip" data-page="1" '+(page===total-1?'disabled':'')+'>'+show('下一页','Next')+'</button>':''
      };
      nav.onclick=event=>{
         const b=event.target.closest('[data-page]');if(!b||b.disabled)return;
         state[cursor]+=Number(b.dataset.page);draw();
         panel.scrollIntoView({block:'start',behavior:'instant'})
      };
      if(input){
        input.value=state[find]||'';
        input.oninput=()=>{state[find]=input.value;state[cursor]=0;draw();searchNames(input,draw)}
      }
      body.append(panel);draw()
   };
   const option=id=>{
      const url=hasRecipe(id)?craftHref(id):itemIndex.has(id)?itemUrl(id):A.materials?.(id)?materialHref(id):'';
      const caption=id===fluid?show('流体','Fluid'):'';
      const main=craftIcon(id,formulaName(id),42)+'<span><b>'+formulaText(id)+'</b><small class="mono">'+esc(id)+'</small>'+caption+'</span>';
      return url?btn(url,main+icon('chevron',15),'link-entry tag-entry'):'<div class="link-entry tag-entry">'+main+'</div>'
   };
   const details=examples.length?'<small class="ingredient-intro">'+
      (m.id.includes('|')?show('任选一种即可。点击物品可查配方或出处。','Choose one item. Select it to check its recipe or source.'):m.id==='#forge:milk'?show('工作台和厨锅用物品。注液器和搅拌器用流体。','Crafting and cooking use items. The Spout and Mixer use fluid.'):
       fluid?show('按配方列出的 mB 用量准备流体。','Use the fluid volume shown in mB.'):
       show('点选物品可查配方或出处。可用范围以游戏内 JEI 为准。','Select an entry to check its recipe or source. See JEI in game for the full set.'))+'</small>':'';
   grid('choices',examples,['可选材料','Compatible ingredients'],details,formulaSearch,option);
   const useId=r=>{
      if(r.href?.startsWith('#/me/recipes/'))return decodeURIComponent(r.href.slice(13));
      if(r.type==='armor'&&r.href)return new URLSearchParams(r.href.split('?')[1]).get('piece')||'';
      return r.item?.iconItem||r.item?.id||''
   };
   const useText=r=>{
      const id=useId(r);
      return [r.item?.name,r.item?.en,r.sub,groups[r.type]?.title||'',id&&formulaSearch(id),r.via].filter(Boolean).join(' ')
   };
   const use=r=>{
      const id=useId(r),url=r.href||detail(r.type,r.item.id);
      const title=r.type?show(r.item.name,r.item.en)+(r.type==='armor'&&r.sub?' · '+esc(r.sub):''):formulaText(id);
      const caption=r.type?groups[r.type]?.title:r.sub;
      const pic=r.type&&r.type!=='armor'?guideThumb(r.item,44,r.type):id?craftIcon(id,formulaName(id),44):icon('book',22);
      const via=r.via?'<small>'+(r.via.includes('|')?show('可替换','Alternative'):show('标签','Tag'))+' · '+formulaText(r.via)+'</small>':'';
      return btn(url,pic+'<span><b>'+title+'</b><small>'+esc(caption||'')+'</small>'+via+'</span>'+icon('chevron',15),'link-entry usage-entry')
   };
   grid('usage',sources,['用于制作','Used to craft'],'',useText,use);
   if(!sources.length&&m.former?.length)body.insertAdjacentHTML('beforeend',group(show('旧版示例','Earlier example'),
     '<small>'+show('下列标签的材料示例已更新，点选标签查看当前选择。','The example for this tag has changed. Select it to see the current options.')+'</small><div class="link-strip">'+
     m.former.map(k=>btn(materialHref(k),formulaText(k))).join('')+'</div>'));
   if(m.retired?.length)body.insertAdjacentHTML('beforeend',group(show('已调整的标签','Changed ingredients'),
     '<small>'+show('5.11.23 已从以下标签移除此物品。','This item was removed from these ingredient tags in 5.11.23.')+'</small><div class="link-strip">'+
     m.retired.map(k=>btn(materialHref(k),formulaText(k))).join('')+'</div>'))
 }
 function archive(id){
   if(!extra.legacy?.[id]||itemIndex.has(id))return '';
   return `<div class="link-panel">${heading(esc(extra.legacy[id]))}<p>${show('旧版掉落记录。5.11.23 的建筑容器中未收录该物品。','Archived loot. This item is absent from 5.11.23 building tables.')}</p>${hasRecipe(id)?btn(craftHref(id),show('查看当前配方','Current recipe')):''}</div>`+trades(id)+tasks(id);
 }
 function story(item){
   const paragraphs=item.text.split('\n\n'),english=(item.enText||'').split('\n\n');
   let full='';
   if(english.length===paragraphs.length)full=paragraphs.map((t,i)=>'<p>'+show(t,english[i])+'</p>').join('');
   else full='<p>'+show(item.text,item.enText)+'</p>';
   const sources=(item.sources||[]).map(([bid,pi,fi,ci])=>{
    const b=buildingMap.get(bid),p=b?.parts[pi],f=p?.floors[fi],c=f?.containers[ci];
    if(!c)return '';
    const it=c.items.find(v=>extra.links?.[v[0]]?.[v[7]]?.[1]===item.id);
    if(!it)return '';
    return btn(supplyDest(b._region,{b,p,f,c,pi,fi,ci,it}),buildingThumb(b,56)+`<span><b>${esc(b.name)}</b><small>${p.part!=null?show('区块','Part')+' '+p.part+' · ':''}${esc(f.name)} · ${esc(c.name)}</small></span>`+icon('chevron',16),'link-entry');
   }).join('');
   return group(show('原文','Original text'),`<div class="link-byline">${show(item.author,item.authorEn)}</div><div class="story-copy">${full}</div>`,'source-document')
    +group(show('书本位置','Book locations'),sources&&'<div class="link-grid">'+sources+'</div>');
 }
 function books(list){
   return list.map(issue).join('');
 }
 function listing(bid,pos){
   const b=buildingMap.get(bid);
   if(!pos||!b)return buildingUrl(bid);
   const [pi,fi,ci,index]=pos,p=b.parts[pi],f=p?.floors[fi],c=f?.containers[ci],it=c?.items[index];
   return it?supplyDest(b._region,{b,p,pi,f,fi,c,ci,it}):buildingUrl(bid);
 }

 const regionUrl=id=>'#/loot/region/'+enc(id);
 const districtNames={suburb:'Suburban Residential',office:'Highrise Office',hotel:'Highrise Hotel',retail:'Retail District',residential:'Highrise Residential',wasteland:'Wasteland'};
 const districtLabel=id=>show(regionMap.get(id)?.name||id,districtNames[id]||'');
 const knownName=n=>show(n.name,n.en||({npc_jacksonsoldier:'Jackson’s Soldier',npc_ruunit:'RU unit',npc_usunit:'US unit',npc_pmcunit:'PMC unit'})[n.id]||'');
 const lineLabel=(id)=>{
   const data=people[id],m=data?.meeting;
   if(!m)return '';
   return m.floor===0?show('地面层','Ground'):m.floor<0?'B'+(-m.floor):'+'+m.floor+'F'
 };
 const homeLabel=(n)=>show(people[n.id]?.meeting?.spot||[n.spot||n.region||'','']);
 const pin=(n,more=false)=>{
   const m=people[n.id]?.meeting;
   if(!m||!A.openBuilding3D)return '';
   return `<button type="button" data-contact-pin="${esc(n.id)}" class="link-chip meet-pin">${icon('box',18)}<span>${more?show('查看生成点','Locate in 3D'):'3D'} · ${lineLabel(n.id)}</span></button>`
 };
 function neighborhood(b,omit){
   const locals=series(locations,b.id,n=>n.id===omit?'':'<div class="contact-local">'+
      btn(npcUrl(n.id),picture(n)+`<span><b>${knownName(n)}</b><small>${show(n.specialty)}</small></span>`+icon('chevron',16),'link-entry')+
      pin(n,true)+'</div>');
   const incidents=notes.get(b.id)||[];
   return (locals?'<div class="link-grid link-locals">'+locals+'</div>':'')+(incidents.length?
     `<details class="link-fold"><summary>${icon('book',18)} ${show('此处的剧情书','Books found here')} <b>${incidents.length}</b></summary><div class="link-grid">${books(incidents)}</div></details>`:'');
 }
 function residents(region){
   const list=G.npcs.filter(n=>n.regionId===region.id||actors[n.id]?.regionIds?.includes(region.id));
   const facing=list.map(n=>{
     const title=n.trade?homeLabel(n):show(n.faction,n.id==='npc_soldier'?'Mercenary':'Hostile');
     return btn(npcUrl(n.id),picture(n)+'<span><b>'+knownName(n)+'</b><small>'+title+'</small></span>'+icon('chevron',14),'link-entry')
   }).join('');
   return facing?'<details class="link-fold contacts-near"><summary>'+icon('users',18)+show('本区人物','Local characters')+' <b>'+list.length+'</b></summary><div class="link-grid">'+facing+'</div></details>':''
 }
 function radarHelp(){
   const list=G.npcs.filter(n=>n.trade).map(n=>btn(npcUrl(n.id,'file'),picture(n)+'<span><b>'+knownName(n)+'</b><small>'+homeLabel(n)+' · '+lineLabel(n.id)+'</small></span>','link-entry')).join('');
   return group(show('搜寻幸存者','Locate survivors'),
     '<ol class="field-steps"><li>'+show('手持雷达，右键使用。','Use the radar with right click.')+'</li><li>'+
     show('扫描半径 '+contacts.radar.radius.toLocaleString('en')+' 格，包含高度差。','Scans a radius of '+contacts.radar.radius.toLocaleString('en')+' blocks, including height.')+'</li><li>'+
     show('聊天栏按距离显示最近的 '+contacts.radar.count+' 个信号，按编号核对 XYZ 坐标。','Chat lists up to '+contacts.radar.count+' nearest signals. Match each signal number to its XYZ coordinates.')+'</li></ol>'+
     '<small>'+show('信号来自已登记的位置。未生成的据点不会显示，信号也无法确认人物是否仍在原地。','Signals use recorded locations. They do not reveal ungenerated sites or confirm that a survivor is still there.')+'</small>'+
     '<details class="link-fold"><summary>'+icon('users',18)+show('对照据点','Check the sites')+'</summary><div class="link-grid">'+list+'</div></details>')
 }

 const cloche='immersiveengineering:cloche',herbs='legendarysurvivaloverhaul:healing_herbs',catalyst='undergarden:catalyst';
 const herbGuide=(row)=>'#/world/build/operate/'+(row.seed.endsWith(':ice_fern_seeds')?'icefern':'sunfern');
 const sourceUrl=k=>'#/creatures/npcs?source='+enc(k);
 const bookNote=()=>'<small class="barter-note">'+show('整合包中叫「升级组件」，战利品按「附魔书」和附魔等级检索。','The pack calls these Upgrade Parts. In loot, search Enchanted Book and the enchantment level.')+'</small>';
 const portalNote=()=>contacts.blockedCatalyst?'<small class="barter-note">'+show('5.11.23 的尾声列出深园催化石奖励，但整合包已移除其制作配方和传送门激活标签。','The 5.11.23 epilogue lists a Catalyst reward. Its crafting recipe and portal activation tag are disabled in this pack.')+'</small>':'';
 function plantLinks(source){
   const plants=contacts.cloche;
   if(!plants?.length||![cloche,herbs].includes(source)&&!plants.some(p=>p.seed===source||p.leaf===source))return '';
   const machine=W.WZBookIndex?.thumbs?.ie_cloche;
   const cards=plants.map(row=>{
     const offer=offers.find(o=>o.row.id===row.seed);
     if(!offer)return '';
     const from=btn(tradeUrl(offer.n,offer.row),sideIcon(offer.row)+
       '<span><b>'+labelHtml(row.seed)+'</b><small>'+knownName(offer.n)+' · '+show(sideName(offer.row,true))+' ×'+offer.row.price+'</small></span>'+icon('chevron',16),'link-entry');
     const use=btn(herbGuide(row),art(contacts.icons[row.leaf],'link-ico')+
       '<span><b>'+labelHtml(row.leaf)+' ×'+row.count+'</b><small>'+show('操作演示','Try the controls')+' · '+row.ticks+' t</small></span>'+icon('chevron',16),'link-entry');
     return '<div class="plant-route">'+from+'<span aria-hidden="true">→</span>'+use+'</div>'
   }).join('');
   const to=source===herbs?cloche:herbs;
   return group(show('蕨类种植与制药','From ferns to healing herbs'),
      '<small>'+show('每种蕨芽分别放入以泥土为基质的园艺玻璃罩。两种叶片各取一份，可合成两份治愈草药。','Grow each type of fern on dirt in a Garden Cloche. Combine one leaf of each type to craft two Healing Herbs.')+'</small>'+
      '<div class="plant-list">'+cards+'</div><div class="link-strip">'+
      btn('#/world/build/course/herbs',art(machine,'link-ico')+show('完整演示','Full walkthrough'))+
      btn(craftHref(to),icon('book',16)+labelHtml(to))+'</div>','plant-guide')
 }
 function sourceRecord(key){
   const sale=vendors.get(key)?.[0],reward=quests.get(key)?.find(r=>r.reward);
   if(!sale&&!reward)return '';
   const t=sale?.row||reward.t;
   const name=sale?sideName(sale.row):t.label||t.ench&&bookLabel(...t.ench[0])||localized(t.variant||t.id);
   const variant=t.variantId||t.variant||t.ench?.[0][0];
   const item=tradeIcon(t.id,variant,name[0],t.iconImage,64);
   const face=`<div class="contact-summary">${item}<div><h1>${show(name)}</h1><span class="mono">${esc(t.id)}${variant?' · '+esc(variant):''}</span></div></div>`;
   const subtitle=t.id===book?bookNote()+btn(itemUrl(book),icon('box',17)+show('其他附魔的掉落','Loot for other enchantments')):'';
   const extra=t.id===catalyst?portalNote():[door,keycard].includes(t.id)?portalKeys():plantLinks(t.id);
   return '<section class="contact">'+face+subtitle+trades(key)+tasks(key)+extra+'</section>'
 }

 function portalKeys(){
   const base=idsToNpc.get('npc_jackson'),lab=idsToNpc.get('npc_dr.alto');
   const draw=(npc,id,zh,en)=>{
     const i=people[npc.id].quests.findIndex(q=>q.rewards.some(t=>t.id===id));
     const t=people[npc.id].quests[i]?.rewards.find(t=>t.id===id);
     return i<0?'':btn(stageUrl(npc,i),tradeIcon(id,null,displayName(id))+'<span><b>'+
       show(t.label||localized(id))+'</b><small>'+knownName(npc)+' · '+show(zh,en)+'</small></span>'+icon('chevron',16),'link-entry')
   };
   return '<details class="link-fold portal-stage"><summary>'+icon('book',18)+show('剧情中的两张密钥卡','The two story keycards')+'</summary>'+
     '<div class="link-grid">'+draw(base,door,'进入传送门区域','Access the portal area')+draw(lab,keycard,'激活传送门','Activate the portal')+'</div>'+
     '<p>'+show('奥尔托的委托会消耗一张五级安全卡，不区分标签。交付前先保留传送门的军用卡。','Alto’s request consumes a Level 5 Keycard regardless of its tags. Set aside the military access card before turning in a spare.')+'</p>'+portalNote()+'</details>'
 }
 document.addEventListener('click',e=>{
   const pin=e.target.closest('[data-contact-pin]');
   if(!pin)return;
   const n=idsToNpc.get(pin.dataset.contactPin),m=n&&people[n.id]?.meeting;
   if(!m||!A.openBuilding3D)return;
   const viewer=A.openBuilding3D(buildingMap.get(n.buildingId),true,m.floor,m.part,false);
   if(!viewer)return;
   let badge;
   viewer.focusLandmark=(engine,parts)=>{
     if(engine.level!==m.floor)engine.setFloor(m.floor);
     if(engine.level!==m.floor)return;
     if(Array.from(parts.options).some(o=>o.value===String(m.part))&&parts.value!==String(m.part)){
       parts.value=m.part;parts.dispatchEvent(new Event('change'))
     }
     if(engine.slice[2]<=m.y)engine.cut(m.y+1);
     const camera=engine.camera,canvas=viewer.querySelector('canvas'),stage=viewer.querySelector('.town-stage');
     camera.focus=[m.x+.5,m.y+1,m.z+.5];
     camera.pitch=1.12;camera.panX=camera.panY=0;
     camera.zoom=Math.max(1,Math.min(9,camera.size*Math.min(1,canvas.width/canvas.height)/12));
     if(!badge?.isConnected){
       badge=document.createElement('div');badge.className='contact-beacon';
       badge.innerHTML=picture(n)+'<b>'+knownName(n)+'</b>';
       stage.append(badge);
       const hint=document.createElement('button');hint.type='button';hint.dataset.town='locate';hint.className='contact-relocate';
       hint.innerHTML=icon('users',16)+knownName(n)+' · '+lineLabel(n.id)+' · '+show('重新定位','Locate');
       viewer.querySelector('.town-panel').prepend(hint)
     }
   };
   viewer.drawLandmark=(engine)=>{
     if(!badge)return;
     if(engine.level!==m.floor||engine.slice[2]<=m.y){badge.hidden=true;return}
     const [x,y]=engine.project(m.x+.5,m.y+1,m.z+.5);
     badge.hidden=Math.abs(x)>1||Math.abs(y)>1;
     if(!badge.hidden){badge.style.left=(1+x)*50+'%';badge.style.top=(1-y)*50+'%'}
   }
 });
 // Each release is tied to its source book. No 3D bundle loads for a thumbnail.
 const films=new Map([
  ['新闻_0',{tag:'wz-bulletin',name:['地下勘探','Underground survey'],length:'01:36'}],
  ['新闻_1',{tag:'wz-orbit',name:['精致存储','Refined Storage'],length:'00:51',alias:'精致储存 RS 控制器'}],
  ['新闻_2',{tag:'wz-relay',name:['重启','Reactivation'],length:'00:37',alias:'启动'}],
  ['新闻_3',{tag:'wz-claims',name:['采矿权','Mining claims'],length:'01:22'}],
  ['新闻_4',{tag:'wz-ledger',name:['万亿营收','Record revenue'],length:'01:12',alias:'分析师'}],
  ['新闻_5',{tag:'wz-prototype',name:['新型传送门','New portal'],length:'01:16',alias:'传送门原型机'}],
  ['新闻_6',{tag:'wz-sighting',name:['未知生命体','Unknown lifeforms'],length:'01:12',alias:'泄露照片'}],
  ['新闻_7',{tag:'wz-breach',name:['收容失效','Containment breach'],length:'01:36',alias:'突破收容'}],
  ['新闻_8',{tag:'wz-sickness',name:['深渊病','Abyss sickness'],length:'01:18',alias:'深渊病疫情'}],
  ['新闻_9',{tag:'wz-nightfall',name:['夜暮行动','Operation Nightfall'],length:'01:36',alias:'夜幕行动'}],
  ['新闻_10',{tag:'wz-missing',name:['深渊矿场失踪人数持续攀升','Abyss disappearances'],length:'01:04',alias:'72号站点 矿区失踪'}],
  ['新闻_11',{name:['撤离令','Evacuation order'],length:'01:16',alias:'深渊站点 撤离 平民'}],
  ['新闻_12',{name:['守门人行动','Operation Gatekeeper'],length:'01:17',alias:'传送门 封闭'}],
  ['新闻_13',{name:['国王赌场的竞选承诺','A campaign promise at King Casino'],length:'00:46',alias:'独立特刊 约翰·马龙 竞选总统'}]
 ]);
 for(const [id,f] of films){
   const number=String(Number(id.split('_')[1])+1).padStart(2,'0');
   f.thumb=f.still='news-'+number;
   f.src='./media/films/'+f.still+'.mp4'
 }
 const film=id=>films.get(id);
 const filmKeywords=id=>{
   const m=film(id);return m?[...m.name,m.alias||''].join(' '):''
 };
 const frame=(film,tiny=false)=>art('../Images/web/press/'+(tiny?film.thumb:film.still)+'.webp',tiny?'wire-stamp':'wire-art');
 function cinema(){
   const tile=([id,f],i)=>btn(detail('story',id),frame(f)+`<div class="wire-rule"><span>${String(i+1).padStart(2,'0')}</span><span>${f.length}</span></div>
    <div class="wire-play"><i aria-hidden="true">▶</i><strong>${show(...f.name)}</strong></div>`,'wire-card');
   return `<div class="wire-slots">${Array.from(films,tile).join('')}</div>`
 }
 function player(item){
   const f=films.get(item.id);if(!f)return '';
   let s=`<div class="wire-slots film-slot"><button type="button" class="wire-card film-cover" data-video="${f.src}" data-film="${f.tag||''}" data-story="${esc(item.id)}">
    ${frame(f)}<span class="wire-rule"><span>${show(...f.name)}</span><span>${f.length}</span></span>
    <span class="wire-play"><i aria-hidden="true">▶</i><strong>${show('播放剧情动画','Play animation')}</strong></span>
   </button></div>`;
   if(item.id==='新闻_1'){
     const course=(path,cn,en)=>btn('#/world/build/'+path+'?world=1',show(cn,en)+icon('chevron',14),'link-chip');
     s+='<div class="wire-lessons inline-links">'+course('rs/network','搭建存储网络','Build the network')+course('course/stock','仓库联网','Connect a warehouse')+course('signal/4','无线停带','Stop the belt')+'</div>'
   }
   const order=Array.from(films.keys()),current=order.indexOf(item.id);
   const linkTo=(url,cn,en)=>btn(url,show(cn,en)+icon('chevron',14),'link-chip');
   function adjacent(index,cn,en){
     const id=order[index],m=film(id);
     return m?linkTo(detail('story',id),cn+' · '+m.name[0],en+' · '+m.name[1]):''
   }
   const extra=item.id==='新闻_3'?
     linkTo(detail('story','b23_earthcomplex_kane_log_1'),'D-01 报告','D-01 report')+
     linkTo(buildingUrl('multi_airforcebase'),'C-X 军事中心','C-X complex'):'';
   s+='<div class="wire-lessons wire-neighbours inline-links">'+
     adjacent(current-1,'上一篇','Previous')+extra+adjacent(current+1,current===12?'独立特刊':'下一篇',current===12?'Special':'Next')+'</div>';
   return s
 }
 function issue(v){
   const f=films.get(v.id),live=!!f;
   return btn(detail('story',v.id),(live?frame(f,true):art('../Images/web/ui/story-written_book.png','link-book'))+
    `<span><b>${show(v.name,v.en)}</b><small>${live?'▶ '+f.length+' · ':''}${show(v.author,v.authorEn)}</small></span>`+icon('chevron',16),'link-entry');
 }
 function dispatch(r){
   const available=topic.get(r.id);
   if(!available?.length)return residents(r);
   // Present only books actually in the selected area's containers.
   const principal={suburb:'新闻_0',office:'新闻_2',hotel:'新闻_13',residential:'新闻_1',retail:'新闻_7'}[r.id];
   const first=available.find(t=>t.id===principal)||available.find(t=>t.region==='新闻')||available[0];
   const sorted=[first,...available.filter(v=>v!==first)];
   const reports=sorted.filter(v=>v.chapter==='新闻');
   const files=sorted.filter(v=>v.chapter!=='新闻');
   const f=films.get(first.id),title=f?show(...f.name):show(first.name,first.en);
   const collapsible=(name,rows,open=false)=>!rows.length?'':`<details class="wire-files"${open?' open':''}><summary>${name}<b>${rows.length}</b></summary><div class="link-grid">${rows.map(issue).join('')}</div></details>`;
   const news=collapsible(show('新闻报道','News stories'),reports,true);
   const records=collapsible(show('现场记录','Field records'),files,!reports.length);
   const head=reports.length?show('地区快讯','Local wire'):show('区域档案','Field files');
   return `<aside class="dispatch" data-rid="${esc(r.id)}"><div class="dispatch-line">
    <span class="dispatch-label">${icon(reports.length?'radio':'book',17)} ${head}</span>
    ${btn(detail('story',first.id),(f?frame(f,true):'')+'<span>'+title+'</span>'+(f?'<small>▶ '+f.length+'</small>':''),'dispatch-head')}
    <button type="button" class="dispatch-more" aria-expanded="false" aria-label="${esc(text('本区全部资料','All local records'))}"><b>${available.length}</b>${icon('chevron',17)}</button></div>
    <div class="dispatch-feed" hidden>${news+records}</div></aside>`+residents(r);
 }

 document.addEventListener('click',e=>{
   const more=e.target.closest('.dispatch-more');
   if(more){const body=more.closest('.dispatch').querySelector('.dispatch-feed');body.hidden=!body.hidden;more.setAttribute('aria-expanded',String(!body.hidden))}
 });



 function mission(t,n,dialogue='',reward=false){
   const id=t.variant||t.id,creature=t.t==='kill'&&monsters.get(id);
   const name=t.label||t.ench&&bookLabel(...t.ench[0])||id&&localized(id,creature?.name)||['交谈','Talk'];
   const namedAccess=reward&&t.id===door&&t.label;
   const url=creature?'#/monster/'+enc(creature.id):namedAccess?sourceUrl(door+'@portal'):
     id?toObject(t.id,t.variant||t.ench?.[0][0],'',t.ench?.[0][1]):!reward?dialogue:'';
   const tag=t.t==='kill'?show('击杀','Defeat'):t.submit?show('提交','Submit'):t.ench?show('附魔书','Enchanted Book'):'';
   const image=creature?art(creature.thumb||creature.image):!id?reward?icon('book',34):picture(n):tradeIcon(t.id,t.variant,displayName(id),null);
   const body=image+`<span>${tag?'<small>'+tag+'</small>':''}<b>${show(name)}${id?' ×'+t.n:''}</b></span>`;
   if(creature?.isStat){
     if(creature.faunaKey)return '<button type="button" class="link-entry" data-action="entity-model" data-key="'+esc(creature.faunaKey)+'">'+body+icon('box',16)+'</button>';
     return '<div class="link-entry">'+body+'</div>'
   }
   return url?btn(url,body+icon('chevron',16),'link-entry'):'<div class="link-entry">'+body+'</div>'
 }
 function statTiles(facts){
   const list=facts.filter(([v])=>v!=null&&v!==''&&v!=='待实测').map(([v,label])=>`<span><b>${esc(String(v))}</b>${label}</span>`).join('');
   return list?'<div class="link-stats">'+list+'</div>':''
 }
 function persona(n){
   const x=actors[n.id];
   if(x?.regionIds)return x.regionIds.map(districtLabel).join(' / ');
   if(n.id==='npc_jacksonsoldier')return show('使用士兵无线电呼叫','Called with Jackson’s radio');
   if(!n.trade)return n.id==='npc_professor'?show('尚无已确认的生成点','No confirmed spawn point'):show('旧版档案','Legacy record');
   return homeLabel(n)+' · '+show(n.specialty)+' · '+n.trade.items.length+' '+show('项交易','offers')
 }
 function npcRow(n,thumb){
   const face=n.id==='npc_professor'?'<span class="guide-thumb contact-unknown">'+icon('help',26)+'</span>':n.portrait?art(n.portrait,'contact-pixel'):thumb(n,52,'npcs');
   return btn(npcUrl(n.id),face+'<div class="row-main"><div class="row-title">'+knownName(n)+'</div><div class="row-sub">'+persona(n)+'</div></div>'+
    '<div class="row-right"><span class="badge">'+esc(n.faction||'NPC')+'</span></div>','row-card npc-result')
 }
 function fieldGear(id,weight=0){
   const title=labelHtml(id),url=toObject(id);
   const caption=weight&&weight!==10000?'<small>'+show('配置权重','Weight')+' '+weight+'/10000</small>':'';
   const content=tradeIcon(id,'',displayName(id),null)+'<span><b>'+title+'</b>'+caption+'</span>';
   return url?btn(url,content+icon('chevron',14),'link-entry'):'<div class="link-entry">'+content+'</div>'
 }
 function actorProfile(n,view,state){
   const actor=actors[n.id],retired=n.group==='旧版档案';
   const lead=`<div class="contact-summary">${actor?art(n.thumb,'contact-pixel'):icon(retired?'book':'help',38)}
      <div><h1>${knownName(n)}</h1><span>${esc(n.faction||'NPC')}</span></div></div>`;
   const back=btn('#/creatures/npcs',icon('back',16)+show('全部人物','All characters'),'btn ghost block');
   if(!actor){
     const message=retired?show('来自 CB 5.11.19。仅保留历史记录，不能据此判断当前版本的生成地点。','Archived from CB 5.11.19. These records do not establish current spawn locations.'):
       show('整合包中有角色数据，尚未确认生成地点和任务。','The pack contains a character record. A spawn location and requests have not been confirmed.');
     view.innerHTML='<div class="contact">'+lead+group(show('档案','Record'),'<p>'+message+'</p>')+back+'</div>';
     return
   }
   const stats=statTiles([[actor.hp,show('生命','Health')],[actor.base,show('基础攻击','Base attack')],[actor.aggro,show('仇恨距离（格）','Aggro range (blocks)')]]);
   const area=actor.regionIds?.map(id=>btn(regionUrl(id),icon('grid',16)+districtLabel(id)+icon('chevron',14))).join('');
   const spawn=actor.spawn,offer=offers.find(o=>o.row.id===radio);
   const source=spawn?
     group(show('城市遭遇','City encounters'),'<div class="link-strip">'+area+'</div>'+
       statTiles([[spawn.distance.join('–'),show('距玩家（格）','Range (blocks)')],['Y ≥ '+spawn.height,show('最低高度','Min. height')],
        ['≤ '+spawn.light,show('亮度','Light')],[spawn.amount.join('–'),show('每组人数','Group size')],[spawn.local,show('局部上限','Local cap')]])+
       '<small>'+show('取自 InControl 的城市生成条件。','City spawn conditions from InControl.')+'</small>'):
     group(show('呼叫增援','Call reinforcements'),
       '<p>'+show('手持士兵无线电，右键使用。在玩家所在位置召来一名友军，每次消耗一部无线电。','Right-click with Jackson’s radio to call one ally at your position. Each call consumes one radio.')+'</p>'+
       (offer?btn(tradeUrl(offer.n,offer.row),sideIcon(offer.row)+'<span><b>'+show(sideName(offer.row))+'</b><small>'+knownName(offer.n)+' · '+show(sideName(offer.row,true))+' ×'+offer.row.price+'</small></span>'+icon('chevron',16),'link-entry'):''));
   const gear=(rows,title)=>rows.length?'<h3>'+title+'</h3><div class="link-grid">'+rows.map(([k,w])=>fieldGear(k,w)).join('')+'</div>':'';
   const suits=actor.armor;
   const selectable=suits.length>1?'<label class="contact-select">'+show('装备组合','Loadout')+'<select data-suit>'+suits.map(([items],i)=>'<option value="'+i+'">'+esc(text(localized(items[1])))+'</option>').join('')+'</select></label>':'';
   const equipment=gear(actor.guns,show('枪械','Firearms'))+gear(actor.melee,show('近战武器','Melee weapons'))+
      (suits.length?'<h3>'+show('护甲','Armour')+'</h3>'+selectable+'<div data-suit-items class="link-grid"></div>':'');
   const help=actor.guns.length?'<small>'+show('基础攻击取自人物模板，枪械伤害另按武器计算。','Base attack is the character template value. Firearm damage depends on the weapon.')+'</small>':'';
   view.innerHTML='<div class="contact">'+lead+(n.faunaKey?mobModel(n.faunaKey):'')+stats+help+source+
     group(show('可能携带的装备','Possible equipment'),equipment,'brief-case')+back+'</div>';
   if(suits.length){
     const select=view.querySelector('[data-suit]');
     const render=i=>{
       state.suit=Number.isInteger(i)&&suits[i]?i:0;
       const [set,w]=suits[state.suit];
       if(select)select.value=state.suit;
       const target=view.querySelector('[data-suit-items]');
       target.innerHTML=set.map(k=>fieldGear(k)).join('')+(suits.length>1?'<small class="gear-weight">'+show('组合权重','Loadout weight')+' '+w+'/10000</small>':'');
       W.WZText?.translate?.(target)
     };
     render(state.suit);select?.addEventListener('change',()=>render(+select.value))
   }
 }
 function inspection(n){
   const data=people[n.id],m=data.meeting;
   const facts=statTiles([[n.hp,show('生命','Health')],[n.damage,show('基础攻击','Base attack')],[m.xp||null,show('初遇奖励（XP）','Discovery XP')]]);
   const directions=(n.id==='npc_blake'?'<p>'+homeLabel(n)+'</p>':'')+'<div class="link-strip">'+btn(regionUrl(n.regionId),icon('grid',17)+districtLabel(n.regionId))+
     pin(n,true)+btn(toObject(radar),tradeIcon(radar,null,displayName(radar),null,36)+labelHtml(radar))+'</div>';
   const notes=show('到达后完成初次交谈，触发地区发现进度。3D 标记是建筑模板中的生成点，实际遇见的人物以存档为准。','Complete the first conversation for district discovery. The 3D marker indicates a template spawn point. Actual encounters depend on the save.');
   const hint=n.id==='npc_dr.alto'?'<p>'+show('委托中也写作 C-70，地区任务和建筑图鉴使用 C-07。','The request also says C-70. District tasks and the building guide use C-07.')+'</p>':'';
   return group(show('人物资料','Profile'),'<p>'+show(m.bio)+'</p>'+facts+directions+'<small>'+notes+'</small>'+hint)+
     (['npc_jackson','npc_dr.alto'].includes(n.id)?portalKeys():'')
 }

 function visit(view,area){
   const last=A.resume?.()?.contact;
   const state=last?.area===area?{...last}:{area};
   view.savePosition=()=>({contact:{...state}});
   return state
 }
 function exchange(n,t,all){
   const side=(pay)=>{
     const id=pay?t.currencyItem:t.id,variant=pay?t.currencyVariantId:t.variantId;
     const url=toObject(id,variant),name=sideName(t,pay),count=pay?t.price:t.count;
     const content=sideIcon(t,pay,48)+`<span><b>${show(name)}</b><strong>× ${count}</strong></span>`;
     return url?btn(url,content,'barter-side'):'<div class="barter-side">'+content+'</div>';
   };
   const supply=+t.stock<0?show('不限量','Unlimited'):show('库存 '+t.stock,'Stock '+t.stock);
   let clock='';
   if(t.restock?.enabled&&t.restock.intervalTicks>0){
     const elapsed=Math.round(t.restock.intervalTicks/20),min=Math.floor(elapsed/60),s=elapsed%60;
     const zh=(min?min+'分':'')+(s?s+'秒':''),en=(min?min+'m ':'')+(s?s+'s':'');
     clock=`<span>${show('每'+zh+' +'+t.restock.amount,'Every '+en.trim()+' +'+t.restock.amount)}</span>`;
   }
   const target=all?btn(tradeUrl(n,t),picture(n)+'<span>'+knownName(n)+'</span>'+icon('chevron',14),'barter-shop'):'';
   return `<article data-barter="${esc(t.tradeKey)}" class="quote-row-wrap trade-box">${target}
     <div class="trade-eq">${side(true)}<span class="trade-swap" aria-label="${esc(text('换取','for'))}">→</span>${side(false)}</div>
     <footer class="trade-footer"><span>${supply}</span>${clock}
      <button type="button" class="barter-calc" data-quantity aria-expanded="false">${show('算总价','Total')}</button>${favStar('trades',t.tradeKey,sideName(t)[0])}
     </footer><div hidden class="barter-totals"></div></article>`
 }
 const marketTypes=[['','全部','All'],['get','想买','Want'],['pay','持有','Have']];
 function fieldButton([key,zh,en],attr,active){
   return `<button type="button" ${attr}="${esc(key)}" aria-pressed="${active===key}">${show(zh,en)}</button>`
 }
 function runMarket(host,n,params,state){
   const q=s=>host.querySelector(s);
   const pool=n?offers.filter(o=>o.n===n):offers,limit=8;
   const unlock=n?people[n.id].unlock:-1;
   const lead=n?btn(stageUrl(n,unlock),icon('book',17)+'<span>'+titled('解锁条件','Unlock',people[n.id].quests[unlock].title)+'</span>'+icon('chevron',14),'link-chip market-unlock'):'';
   const picked=params.get('trade');
   let by=['get','pay'].find(key=>params.has(key))||'', filter=by?params.get(by):'';
   const match=o=>by==='get'?o.key===filter||o.row.id===filter:o.pay===filter||o.row.currencyItem===filter;
   const title=pool.find(match);
   if(!title||state.clear){filter=by=''}
   if(!['','get','pay'].includes(state.type))state.type=by;
   if(!Number.isInteger(state.page))state.page=Math.max(0,Math.floor(pool.findIndex(x=>x.row.tradeKey===picked)/limit));
   if(!pool.some(o=>o.n.id===state.trader))state.trader='';
   const mode=n?'':`<label class="contact-select"><select aria-label="${esc(text('筛选商店','Choose shop'))}" data-merchant>
      <option value="">${esc(text('全部商店','Shops'))}</option>
      ${G.npcs.filter(v=>v.trade).map(v=>'<option value="'+esc(v.id)+'">'+esc(text(v.name,v.en))+'</option>').join('')}</select></label>`;
   const nav=n&&A.resume?btn(marketUrl,icon('users',17)+show('全部交易','All offers'),'link-chip market-directory'):'';
   host.innerHTML=`<div class="market-nav">${lead}${nav}</div>
     ${n?.id==='npc_piko'?bookNote():''}<div class="contact-tools"><label class="contact-find">${icon('search',19)}<input type="search" maxlength="140" autocomplete="off" placeholder="${esc(text('搜商品或交换物','Item or payment'))}" aria-label="${esc(text('搜索交易','Search offers'))}"></label>
     ${mode}${n?'<b data-sum aria-live="polite"></b>':''}</div><div class="market-note">
      <div class="barter-modes"></div>${n?'':'<b data-sum aria-live="polite"></b>'}<span>${show('支付 → 获得','Pay → Receive')}</span></div>
     <div class="market-grid"></div><div class="market-page"></div>`;
   const input=q('input'),grid=q('.market-grid'),picker=q('[data-merchant]'),filters=q('.barter-modes');
   if(picker)picker.value=state.trader;
   input.value=(typeof state.term==='string'?state.term:params.get('q')||'').slice(0,140);
   const redrawTypes=()=>{
     const prompt=state.type==='pay'?['持有物','Have']:state.type==='get'?['想买的物品','Want']:['物品或付款','Item'];
     input.placeholder=text(prompt);
     filters.innerHTML=by?`<button type="button" data-clear aria-label="${esc(text('移除条件','Clear filter'))}">${show(by==='get'?marketTypes[1].slice(1):marketTypes[2].slice(1))} · ${show(sideName(title.row,by==='pay'))}　×</button>`:marketTypes.map(t=>fieldButton(t,'data-side',state.type)).join('')
   };
   const quantity=key=>{
     const entry=pool.find(o=>o.row.tradeKey===key);
     const article=Array.from(grid.children).find(el=>el.dataset.barter===key);
     if(!entry||!article)return;
     const t=entry.row,totals=article.querySelector('.barter-totals'),toggle=article.querySelector('[data-quantity]');
     const update=(v,write=true)=>{
       const times=Math.min(99999,Math.max(1,Math.floor(Number(v)||1)));
       state.qty=times;
       if(write)totals.querySelector('input').value=times;
       totals.querySelector('[data-step="-1"]').disabled=times<=1;
       totals.querySelector('[data-step="1"]').disabled=times>=99999;
       totals.querySelector('output').innerHTML=`<b>${show(sideName(t,true))} ×${t.price*times}</b><span>→ ${show(sideName(t))} ×${t.count*times}</span>`+
         (t.stock>=0&&times>t.stock?'<small>'+show('超过初始库存，留意补货。','More than the initial stock. Allow for restocks.')+'</small>':'')
     };
     totals.hidden=false;
     toggle.setAttribute('aria-expanded','true');
     totals.innerHTML=`<div class="barter-times"><span>${show('交换次数','Trades')}</span>
       <button data-step="-1" aria-label="${esc(text('减少一次','One fewer'))}" type="button">−</button>
       <input aria-label="${esc(text('交换次数','Trades'))}" type="number" inputmode="numeric" min="1" max="99999" step="1">
       <button data-step="1" aria-label="${esc(text('增加一次','One more'))}" type="button">＋</button></div><output aria-live="polite"></output>`;
     totals.querySelector('input').oninput=e=>update(e.target.value,false);
     totals.querySelector('input').onchange=e=>update(e.target.value);
     for(const b of totals.querySelectorAll('[data-step]'))b.onclick=()=>update(state.qty+Number(b.dataset.step));
     update(state.qty)
   };
   const focusPick=!!picked&&!state.seen;
   const paint=(initial=false)=>{
     const term=state.term=input.value.trim();
     const rows=pool.filter(o=>(!by||match(o))&&(!state.trader||o.n.id===state.trader)&&(!term||hits(tradeSearch(o.n,o.row,state.type),term)));
     const pages=Math.max(1,Math.ceil(rows.length/limit));
     state.page=Math.max(0,Math.min(pages-1,state.page));
     q('[data-sum]').textContent=rows.length+' / '+pool.length;
     grid.innerHTML=rows.slice(state.page*limit,(state.page+1)*limit).map(o=>exchange(o.n,o.row,!n)).join('')||
       '<p>'+show('没有匹配的交易','No matching offers')+'</p><button type="button" class="link-chip" data-clear-all>'+show('清空条件','Clear filters')+'</button>';
     q('.market-page').innerHTML=pages>1?`<button type="button" class="link-chip" data-more="-1" ${state.page?'':'disabled'}>${icon('back',16)}${show('上一页','Previous')}</button><b>${state.page+1} / ${pages}</b><button type="button" class="link-chip" data-more="1" ${state.page<pages-1?'':'disabled'}>${show('下一页','Next')}${icon('chevron',16)}</button>`:'';
     if(picked)for(const row of grid.querySelectorAll('[data-barter]'))if(row.dataset.barter===picked){
       row.classList.add('trade-focus');
       if(focusPick&&initial)requestAnimationFrame(()=>row.isConnected&&row.scrollIntoView({block:'center',behavior:'instant'}));
     }
     if(state.calc)quantity(state.calc);
     state.seen=true;
     W.WZText?.translate?.(host)
   };
   const restart=()=>{state.page=0;paint()};
   input.addEventListener('input',restart);
   picker?.addEventListener('change',()=>{state.trader=picker.value;restart()});
   host.addEventListener('click',e=>{
     const b=e.target.closest('button');
     if(!b||b.disabled||b.hasAttribute('data-go'))return;
     if(b.hasAttribute('data-more')){
       state.page+=+b.dataset.more;paint();
       q('.contact-tools').scrollIntoView({block:'start',behavior:'instant'});
       if(e.detail===0)grid.querySelector('button')?.focus({preventScroll:true})
     }else if(b.hasAttribute('data-side')){
       state.type=b.dataset.side;redrawTypes();restart();
       if(e.detail===0)filters.querySelector('[aria-pressed="true"]')?.focus();else input.focus({preventScroll:true})
     }else if(b.hasAttribute('data-clear')||b.hasAttribute('data-clear-all')){
       state.clear=true;state.type=filter=by='';
       if(b.hasAttribute('data-clear-all')){input.value='';state.trader='';if(picker)picker.value=''}
       redrawTypes();restart();input.focus({preventScroll:true})
     }else if(b.hasAttribute('data-quantity')){
       const k=b.closest('[data-barter]').dataset.barter;
       for(const box of grid.querySelectorAll('.barter-totals:not([hidden])')){
          box.hidden=true;box.innerHTML='';box.parentElement.querySelector('[data-quantity]').setAttribute('aria-expanded','false')
       }
       state.qty=1;state.calc=state.calc===k?'':k;
       if(state.calc)quantity(state.calc)
     }
   });
   redrawTypes();paint(true)
 }
 function market(view,params){
   const source=params.get('source'),record=source&&sourceRecord(source);
   if(record){view.innerHTML=record;return}
   view.innerHTML=`<section class="contact market-full">${heading(show('幸存者交易','Survivor market'),'<button class="link-chip market-back" type="button" data-go="#/creatures/npcs" aria-label="'+esc(text('全部人物','All characters'))+'">'+icon('users',19)+'<span>'+show('人物','Characters')+'</span></button>')}<div class="contact-body"></div></section>`;
   runMarket(view.querySelector('.contact-body'),null,params,visit(view,'market'))
 }

 function runBrief(n,host,params,state){
   const data=people[n.id],stages=data.quests,find=id=>stages.findIndex(x=>x.id===id);
   state.i=Math.max(0,Math.min(stages.length-1,Number.isInteger(state.i)?state.i:parseInt(params.get('stage'),10)||0));
   const supplies=[];
   stages.forEach((s,i)=>s.tasks.forEach(t=>{if(t.id)supplies.push({t,i})}));
   const list=()=>supplies.length?`<details class="link-fold brief-pack"><summary>${icon('box',18)} ${show('整条委托所需','All requirements')} <b>${supplies.length}</b></summary>
     <div class="link-grid">${supplies.map(({t,i})=>'<div class="pack-piece">'+
       '<button type="button" data-take="'+i+'" class="pack-jump" title="'+esc(text(stages[i].title))+'">'+String(i).padStart(2,'0')+'</button>'+
       mission(t,n)+'</div>').join('')}</div></details>`:'';
   const render=()=>{
     const i=state.i,s=stages[i],dialogue=npcUrl(n.id)+'?line='+enc(s.line);
     const paths=stages.map((stage,index)=>`<button type="button" data-brief="${index}" aria-pressed="${i===index}" title="${esc(text(stage.title))}" aria-label="${esc(text(stage.title))}">${index===0?show('初遇','Meet'):index===stages.length-1?show('尾声','End'):String(index).padStart(2,'0')}</button>`).join('');
     const activePrereqs=s.requires.map(find).filter(v=>v>=0);
     const from=activePrereqs.length?activePrereqs.map(p=>btn(stageUrl(n,p),icon('back',14)+titled('前置','Requires',stages[p].title))).join(''):
       btn(npcUrl(n.id,'file'),icon('grid',16)+titled('初遇','First meeting',data.meeting.spot));
     const context=s.info.map(y=>'<p>'+show(y)+'</p>').join('');
     const linked=(s.together||[]).map(find).filter(v=>v>=0).map(v=>btn(stageUrl(n,v),icon('book',16)+titled('同时结算','Same turn-in',stages[v].title))).join('');
     const reward=s.rewards.map(t=>mission(t,n,'',true)).join('');
     const route=i===data.unlock?btn(npcUrl(n.id,'trade'),icon('box',16)+show('此后可交易','Shop opens here')):'';
     const notes=s.info.length>2||s.info.some(v=>v[0].length>152)?
       '<details class="brief-notes"><summary>'+show('委托说明','Request details')+'</summary>'+context+'</details>':
       '<div class="brief-notes">'+context+'</div>';
     host.innerHTML=`<div class="brief-steps">${paths}</div><article class="link-panel brief-case">
       ${heading(show(s.title))}
       <div class="link-strip">${from}</div>${notes}
       <h3>${show('目标','Objectives')}</h3><div class="link-grid">${s.tasks.map(t=>mission(t,n,dialogue)).join('')}</div>
       ${reward?'<h3>'+show('奖励','Rewards')+'</h3><div class="link-grid">'+reward+'</div>':''}
       ${linked||route?'<div class="link-strip">'+linked+route+'</div>':''}
       ${s.tasks.some(t=>t.id===door)||s.rewards.some(t=>t.id===door||t.id===keycard)?portalKeys():''}
       </article>${list()}`;
     W.WZText?.translate?.(host)
   };
   render();
   host.addEventListener('click',e=>{
     const b=e.target.closest('[data-brief],[data-take]');if(!b)return;
     state.i=Number(b.dataset.brief??b.dataset.take);render();
     const cur=host.querySelector('[aria-pressed="true"]');
     if(b.dataset.take!==undefined)host.scrollIntoView({block:'start',behavior:'instant'});
     cur?.focus({preventScroll:true})
   })
 }
 function runDialogue(n,host,params,state){
   const {dialogue:talks,start,quests:stages}=people[n.id];
   const roots=[...new Set(start.map(x=>x[0]))],step=id=>stages.findIndex(t=>t.id===id);
   const first=Object.hasOwn(talks,params.get('line'))?params.get('line'):roots[0];
   const previous=Array.isArray(state.previous)?state.previous.slice(-40):[];
   state.previous=previous;
   const valid=k=>typeof k==='string'&&Object.hasOwn(talks,k);
   const apply=([key,reply,root,complete])=>{
      state.line=valid(key)?key:first;
      state.reply=Number.isInteger(reply)&&talks[state.line].choices[reply]?reply:null;
      state.root=roots.includes(root)?root:roots.includes(state.line)?state.line:null;
      state.complete=Array.isArray(complete)?complete.filter(k=>step(k)>=0):[]
   };
   const point=()=>[state.line,state.reply,state.root,state.complete];
   apply(point());
   const keep=()=>{previous.push(point());if(previous.length>40)previous.shift()};
   const labelAt=i=>i===0?show('初次见面','First meeting'):i===roots.length-1?show('再次交谈','Return visit'):show('任务期间','During requests');
   const backdrop=guideBuildingImage(n.buildingId),bg=backdrop?art(backdrop,'contact-ground'):'';
   host.innerHTML=`<div class="contact-scenes">${roots.map((k,i)=>`<button type="button" data-start="${esc(k)}">${labelAt(i)}</button>`).join('')}<small>${show('对话预览','Dialogue preview')}</small></div>
     <article class="contact-dialogue">
       <div class="contact-scene">${bg}<img class="talk-face" alt="${esc(n.name)}" decoding="async">${pin(n)}</div>
       <div class="contact-panel"><div class="talk-line" aria-live="polite"></div>
        <div class="talk-branches"></div>
        <div class="contact-controls"><button class="link-chip" type="button" data-prior>${icon('back',15)}${show('上一句','Back')}</button>
          <button type="button" class="link-chip" data-reset>${show('从头开始','Restart')}</button></div>
       </div>
     </article>
     <p class="contact-foot">${show('可预览不同阶段的对话。游戏中的选项取决于实际进度。','Preview dialogue at any stage. In-game options depend on your progress.')}</p>`;
   const q=s=>host.querySelector(s),player=q('.talk-face'),body=q('.talk-branches');
   if(roots.length===1)q('.contact-scenes').remove();
   function gate(conditions=[]){
     const rows=conditions.map(([k,index,done])=>{
       const i=step(k),s=stages[i];if(!s)return '';
       if(index<0)return i===0?done?show('初遇后','After meeting'):show('初遇','First meeting'):done&&i===people[n.id].unlock?show('解锁商店后','After unlocking the shop'):(done?show('完成后','After'):show('完成前','Before'))+' · '+show(s.title);
       const task=s.tasks[index];if(!task)return '';
       if(!task.id)return done?show('已交谈','Talk completed'):show('待交谈','Talk pending');
       const needs=task.t==='kill'?show('击杀','Defeat'):task.submit?show('提交','Submit'):show('备齐','Collect');
       return needs+' '+labelHtml(task.variant||task.id)+' ×'+task.n
     }).filter(Boolean);
     return rows.length?'<small class="contact-gate">'+rows.join(' · ')+'</small>':''
   }
   function render(){
     const line=state.line,frame=talks[line],ended=state.reply!==null;
     const img='../Images/web/dialogue/'+frame.pic+'.png';
     if(player.getAttribute('src')!==img)player.src=img;
     for(const b of host.querySelectorAll('.contact-scenes [data-start]'))b.setAttribute('aria-pressed',String(b.dataset.start===state.root));
     const reply=ended?frame.choices[state.reply]:null;
     const title=frame.title.length?show(frame.title):'';
     const progress=state.complete.map(step).filter(v=>v>=0);
     const actions=progress.map(i=>btn(stageUrl(n,i),icon('book',16)+show(stages[i].title))).join('');
     q('.talk-line').innerHTML=`<div class="talk-speaker"><b>${knownName(n)}</b><small>${title}</small></div><p>${show(frame.say)}</p>`+
       (reply?`<div class="talk-reply"><b>${show('我','You')}</b>　${show(reply.label)}</div>`:'');
     if(ended){
       const last=progress.length?Math.max(...progress):-1;
       const next=last>=0&&last+1<stages.length?btn(stageUrl(n,last+1),titled('下一步','Next step',stages[last+1].title)+icon('chevron',14)):'';
       const access=last>=people[n.id].unlock?btn(npcUrl(n.id,'trade'),icon('box',17)+show('商店已解锁','Shop unlocked')):'';
       const again=last===stages.length-1?roots.at(-1):last>=0?roots[1]||roots[0]:state.root||roots.at(-1);
       body.innerHTML=' <span class="talk-end">'+show('本段结束','End of conversation')+'</span>'+
        (actions?'<div class="talk-results"><small>'+show('完成委托','Completed requests')+'</small>'+actions+'</div>':'')+
        next+access+`<button type="button" class="link-chip" data-start="${esc(again)}">${show('再次交谈','Talk again')}</button>`;
     }else{
       body.innerHTML=frame.choices.map((c,i)=>`<button type="button" class="talk-option" data-choice="${i}"><i>${i+1}</i><span>${show(c.label)}${gate(c.when)}</span>${icon(c.to==='@trade'?'box':'chevron',16)}</button>`).join('');
     }
     q('[data-prior]').disabled=previous.length===0;
     W.WZText?.translate?.(host)
   }
   render();
   host.addEventListener('click',e=>{
     const b=e.target.closest('button');if(!b||b.disabled||b.hasAttribute('data-go'))return;
     if(b.hasAttribute('data-reset')){previous.length=0;apply([roots[0]])}
     else if(b.hasAttribute('data-prior')){if(!previous.length)return;const point=previous.pop();if(Array.isArray(point))apply(point)}
     else if(b.hasAttribute('data-start')){keep();apply([b.dataset.start])}
     else if(b.hasAttribute('data-choice')){
       const i=+b.dataset.choice,c=talks[state.line]?.choices[i];if(!c)return;
       if(c.to==='@trade'){go(npcUrl(n.id,'trade'));return}
       keep();
       if(c.done)state.complete=[...new Set(state.complete.concat(c.done))];
       if(valid(c.to)){state.line=c.to;state.reply=null}else state.reply=i
     }else return;
     render();
     if(q('.talk-line').getBoundingClientRect().top<126)q('.contact-dialogue').scrollIntoView({block:'start',behavior:'instant'});
     if(e.detail===0)body.querySelector('button')?.focus({preventScroll:true})
   })
 }

 function npc(n,view,params){
   const data=people[n.id];
   if(!data){actorProfile(n,view,visit(view,n.id));view.insertAdjacentHTML('beforeend',WorldFiles.bio(n));return}
   const place=buildingMap.get(n.buildingId);
   const tabs=[['talk','交谈','Talk','radio'],['brief','委托','Tasks','book'],['trade','商店','Shop','box'],['file','背景','Bio','users']];
   const selected=params.has('trade')?'trade':params.get('tab'),tab=tabs.find(t=>t[0]===selected)?.[0]||'talk';
   const state=visit(view,n.id+':'+tab);
   const switcher=`<nav class="contact-tabs" aria-label="${esc(text('人物栏目','Character sections'))}">${tabs.map(([key,z,e,i])=>
      `<button data-go="${npcUrl(n.id,key==='talk'?'':key)}" type="button" aria-pressed="${tab===key}">${icon(i,18)}<span>${show(z,e)}</span></button>`).join('')}</nav>`;
   const shortPlace=n.id==='npc_blake'?show('首座','The First'):homeLabel(n);
   const address=btn(buildingUrl(n.buildingId),buildingThumb(place,52)+`<span>${shortPlace}<small>${districtLabel(n.regionId)}</small></span>`+icon('chevron',14),'contact-address');
   const tag=`<div class="contact-summary">${art(n.portrait,'contact-pixel',n.name)}<div><h1>${knownName(n)}</h1><span>${show(n.specialty)}</span></div>${address}</div>`;
   view.innerHTML=`<div class="contact">${tag}${switcher}<div class="contact-body"></div></div>`;
   const host=view.querySelector('.contact-body');
   if(tab==='trade')runMarket(host,n,params,state);
   else if(tab==='brief')runBrief(n,host,params,state);
   else if(tab==='file')host.innerHTML=WorldFiles.bio(n)+inspection(n)+(n.faunaKey?mobModel(n.faunaKey):'')+neighborhood(place,n.id);
   else runDialogue(n,host,params,state)
 }
 function questSearch(q){
   const items=[...q.tasks,...q.rewards].map(t=>[t.id,t.variant,...t.label||[],...t.id?localized(t.variant||t.id):[],...t.ench?bookLabel(...t.ench[0]):[]].filter(Boolean).join(' '));
   return [...q.title,q.id,...items].join(' ')
 }
 function npcMatches(n,term){
   if(term&&WorldFiles.lookup(n.id,term))return true;
   if(!term)return true;
   const actor=actors[n.id],data=people[n.id];
   const regions=(actor?.regionIds||[]).map(k=>[k,regionMap.get(k)?.name,districtNames[k]].join(' '));
   const kit=actor?[...actor.guns,...actor.melee].map(([k])=>labelSet(localized(k))+' '+k):[];
   return hits([n.name,n.en,n.id,n.faction,...regions,...kit,...n.specialty||[],
     ...(n.trade?[n.spot,n.region,n.description,n.location,...data.meeting.spot,...data.quests.map(questSearch),...n.trade.items.map(t=>tradeSearch(n,t))]:[])].join(' '),term)
 }
 function patchNotes(log){
   const area='#/loot',equipment='#/gear',settings='#/settings',monster=id=>monsters.has(id)&&!monsters.get(id).isStat?'#/monster/'+enc(monsters.get(id).id):'#/creatures/monsters';
   const targets={gun:['枪械','Guns',detail('guns','tacz:db_long')],horde:['尸潮','Hordes','#/creatures/monsters/stats'],performance:['性能','Performance',settings],
    language:['语言','Language',settings],audio:['音频','Audio',settings],visage:['巨面','Visage',monster('deaceased:great_visage')],
    parkour:['跑酷','Parkour','#/world/parkour'],melee:['近战','Melee','#/gear/melee'],area:['地区','Districts',area],mobs:['怪物','Monsters','#/creatures/monsters'],
    lurker:['潜伏者','Lurker',monster('undead_revamp2:thelurker')],military:['基地','Base',buildingUrl('multi_militarybase')],trinkets:['饰品','Trinkets','#/gear/trinkets'],
    armor:['套装','Armour',detail('armor','metal')],craft:['配方','Crafting','#/me/recipes'],vehicle:['载具','Vehicles','#/world/vehicles'],
    farm:['农舍','Farm',buildingUrl('multi_farmhouse1')||area],aa:['弹药','Ammo',craftHref('mts:mtsofficialpack.bullet762')]};
   return '<ul class="release-notes">'+log.items.map((v,i)=>{
    const [z,e,url]=targets[log.topics[i]]||['图鉴','Guide',equipment];
    return '<li>'+btn(url,show(z,e)+icon('chevron',12),'patch-jump')+'<div>'+show(v,log.english[i])+'</div></li>';
   }).join('')+'</ul>';
 }
 return {npc,npcMatches,npcRow,market,tradeSearch,questSearch,sideName,sideIcon,related,story,dispatch,cinema,player,film,filmKeywords,neighborhood,trades,tasks,supplySources,archive,buildingUrl,displayName,toObject,quick,ordnance,hasRecipe,show,listing,patchNotes,tilePreview,formulaName,formulaText,formulaSearch,searchNames,materialKey,materialReference,ingredient,sequence,materialPanels,tagQuery,tagsFor};
};
})();

