/* Whitelisted field overrides. Game scripts and uploaded archives never enter the reader. */
(()=>{
 'use strict';
 const W=window,S=W.WZ_STATION,G=W.WZ_GUIDES;
 if(!S||!G)return;
 let checked=0,checking=false;
 W.WZStationCheck=()=>{checked=0;check()};
 function check(){
   if(document.hidden||checking||Date.now()-checked<14000)return;
   checked=Date.now();checking=true;
   fetch('/api/version',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(obj=>{
    if(!obj||obj.revision===S.revision||document.getElementById('editionBanner'))return;
    const en=localStorage.getItem('wz_lang')==='en',box=document.createElement('aside');
    box.id='editionBanner';box.className='edition-banner';box.setAttribute('role','status');
    box.append(en?'A new edition is available.':'图鉴版本已更新。');
    const update=document.createElement('button'),close=document.createElement('button');
    update.textContent=en?'Reload':'刷新查看';update.onclick=()=>location.reload();
    close.textContent=en?'Later':'稍后';close.onclick=()=>{box.remove();checked=Date.now()+600000};
    box.append(update,close);document.body.append(box)
   }).catch(()=>{}).finally(()=>{checking=false})
 }
 document.addEventListener('visibilitychange',check);W.addEventListener('focus',check);
 const R=S.rules;
 if(!R)return;
 const id='deaceased:great_visage';
 if(R.visage){
   const {follow,attempts,rate}=R.visage;
   const stats=W.WZ_MONSTER_DIFF?.entities?.[id],spawns=W.WZ_MONSTER_SPAWN,horde=W.WZ_HORDE_BUILDINGS?.mobs?.[id];
   if(stats?.base)stats.base.follow=follow;
   const rule=spawns?.entities?.[id]?.city?.T4;
   if(rule)Object.assign(rule,{rate,attempts});
   for(const t of spawns?.byTier?.T4||[])if(t.id===id)t.rate=rate;
   if(horde?.base){horde.base.follow=follow;horde.spawnRate=rate}
   for(const x of G.monsterStats)if(x.id===id)x.followRange=follow;
   for(const m of G.monsters)if(m.handbookId===id||m.id==='ent_deaceased_great_visage'){
    m.followRange=follow;
    m.strategy=String(m.strategy||'').replace(/锁定范围是 [0-9.]+ 格/,'锁定范围是 '+follow+' 格');
    if(m.spawnRule)Object.assign(m.spawnRule,{persecond:rate,attempts})
   }
 }
 if(R.dual){
  const d=R.dual,allowed=[];
  for(const gun of G.guns){
    const type=W.WZ_GUNSMITH?.guns?.[gun.id]?.indexType;
    if(!type)continue;
    delete gun.dualWeight;
    gun.dual=!!((d.any||d.types.includes(type)||d.allow.includes(gun.id))&&!d.deny.includes(gun.id));
    if(gun.dual){
     allowed.push(gun.id);
     gun.dualWeight=d.weights[gun.id]??d.weights['tacz_dual_wield_category:'+type]??null
    }
  }
  W.WZ_DUAL_LIVE={guns:allowed,recoil:d.recoil}
 }
 for(const set of G.armor)for(const p of set.pieces||[])if(Object.hasOwn(R.armor,p.id))p.mix=R.armor[p.id];
 const names=new Map(),pictures=new Map(),currency=new Map();
 for(const npc of G.npcs)for(const row of npc.trade?.items||[]){
    const key=row.variantId||row.id;
    names.set(key,row.name);pictures.set(key,[row.iconItem,row.iconImage]);
    currency.set(row.currencyVariantId||row.currencyItem,[row.currencyName,row.currencyKind])
 }
 for(const npc of G.npcs){
    const shop=npc.trade,values=shop&&R.shops[shop.source];
    if(!Array.isArray(values))continue;
    shop.items=values.map(item=>{
      const key=item.variantId||item.id,amount=item.currencyVariantId||item.currencyItem;
      const [currencyName,currencyKind]=currency.get(amount)||[names.get(amount)||amount,'item'];
      const [iconItem,iconImage]=pictures.get(key)||[item.id,null];
      return {...item,name:names.get(key)||key,tradeKey:npc.id+'/'+item.productId,currencyName,currencyKind,iconItem,iconImage}
    });
    npc.tradeBrief=shop.source+' · '+values.length+' 条交易'
 }
 S.synced=true;
})();
