// 5.11.23 upgrade parts. Only entries with a concrete source in this pack.
// [ID, 中文, English, cap, 中文适用, English target, 中文效果, English effect]
(()=>{
const groups=[
 ['melee','近战武器','Melee','sword',[
 ['sharpness','锋利','Sharpness',5,'剑、斧','Swords and axes','提高近战伤害。','Increases melee damage.'],
 ['smite','亡灵杀手','Smite',5,'剑、斧','Swords and axes','对亡灵生物造成额外伤害。','Deals extra damage to undead mobs.'],
 ['looting','抢夺','Looting',3,'剑、TaCZ 枪械','Swords and TaCZ guns','增加部分生物的掉落数量和稀有掉落概率。','Improves some mob drops and rare drop chances.'],
 ['sweeping','横扫之刃','Sweeping Edge',3,'剑','Swords','提高横扫攻击对周围目标的伤害。','Increases sweep damage to nearby targets.'],
 ['fire_aspect','火焰附加','Fire Aspect',2,'剑','Swords','近战命中时点燃目标。','Sets the target on fire.'],
 ['knockback','击退','Knockback',2,'剑','Swords','增加近战击退距离。','Knocks targets farther away.'],
 ['weaponthrow:throw','投掷','Throw',3,'可投掷近战武器','Throwable melee weapons','提高武器投掷伤害。','Increases thrown weapon damage.'],
 ['weaponthrow:return','回返','Return',1,'可投掷近战武器','Throwable melee weapons','武器投出后返回。','Returns your weapon after a throw.'],
 ['weaponthrow:groundededge','撼地','Grounded Edge',3,'可投掷近战武器','Throwable melee weapons','对范围内的目标施加虚弱。','Applies Weakness in an area.']
 ]],
 ['ranged','远程武器','Ranged','crosshair',[
 ['tacz_eo:bullseye','爆头力量','Bullseye',2,'TaCZ 枪械','TaCZ guns','每级增加 50% 爆头伤害加成。','Adds a 50% headshot damage bonus per level.'],
 ['tacz_eo:deep_impact','破甲','Deep Impact',3,'TaCZ 枪械','TaCZ guns','每级增加 5% 穿甲加成。','Adds 5% armor piercing per level.'],
 ['tacz_eo:firepower','火力','Firepower',5,'TaCZ 枪械','TaCZ guns','每级增加子弹基础伤害的 10%。','Adds 10% of base bullet damage per level.'],
 ['tacz_eo:precision','精准','Precision',3,'TaCZ 枪械','TaCZ guns','每级增加 5% 精度加成。','Adds 5% accuracy per level.'],
 ['tacz_eo:punch_through','贯穿','Punch Through',2,'TaCZ 枪械','TaCZ guns','每级可额外击中 1 个实体。','Hits one additional entity per level.'],
 ['tacz_eo:capacity','扩容','Capacity',5,'部分 TaCZ 枪械','Selected TaCZ guns','每级增加基础弹容量的 15%。','Adds 15% of base ammunition capacity per level.'],
 ['tacz_eo:bullet_retention','弹药节省','Bullet Retention',5,'TaCZ 枪械','TaCZ guns','每级增加 4% 不消耗弹药的概率。','Adds a 4% chance per level to conserve ammo.']
 ]],
 ['gear','装备','Equipment','shield',[
 ['protection','保护','Protection',4,'护甲','Armor','降低大多数来源的伤害。','Reduces most incoming damage.'],
 ['fire_protection','火焰保护','Fire Protection',4,'护甲','Armor','降低火焰伤害并缩短燃烧时间。','Reduces fire damage and burn duration.'],
 ['blast_protection','爆炸保护','Blast Protection',4,'护甲','Armor','降低爆炸伤害与爆炸击退。','Reduces explosion damage and knockback.'],
 ['projectile_protection','弹射物保护','Projectile Protection',4,'护甲','Armor','降低适用的弹射物伤害。','Reduces damage from applicable projectiles.'],
 ['thorns','荆棘','Thorns',3,'护甲','Armor','受击时有概率反伤攻击者。','May damage an attacker when hit.'],
 ['respiration','水下呼吸','Respiration',3,'头盔','Helmets','延长水下呼吸时间。','Extends underwater breathing time.'],
 ['aqua_affinity','水下速掘','Aqua Affinity',1,'头盔','Helmets','消除水下采掘速度惩罚。','Removes the underwater mining speed penalty.'],
 ['feather_falling','摔落缓冲','Feather Falling',4,'靴子','Boots','降低摔落伤害。','Reduces fall damage.'],
 ['depth_strider','深海探索者','Depth Strider',3,'靴子','Boots','加快水下移动。','Increases underwater movement speed.'],
 ['swift_sneak','迅捷潜行','Swift Sneak',3,'护腿','Leggings','加快潜行移动。','Increases movement speed while sneaking.'],
 ['shield_overhaul:vigor','活力','Vigor',3,'可盾击的盾牌','Shields with bash','强化盾击的击退效果。','Improves shield bash knockback.'],
 ['create_sa:above_the_clouds','踏云','Above the Clouds',1,'机械动力扩展喷气背包','Create SA jetpacks','解除喷气背包的飞行高度限制。','Removes the jetpack flight ceiling.'],
 ['create:capacity','扩容','Capacity',3,'机械动力背罐','Create backtanks','增加背罐储气量。','Increases the air capacity of a backtank.']
 ]],
 ['misc','杂项','Misc.','book',[
 ['unbreaking','耐久','Unbreaking',3,'有耐久的工具、武器和装备','Durable tools, weapons and gear','降低使用时消耗耐久的概率。','Reduces the chance of consuming durability.'],
 ['efficiency','效率','Efficiency',5,'采掘工具','Mining tools','提高使用合适工具时的采掘速度。','Speeds up mining with the correct tool.'],
 ['fortune','时运','Fortune',3,'采掘工具','Mining tools','增加部分方块的掉落数量或概率。','Improves drop yields or chances for certain blocks.'],
 ['silk_touch','精准采集','Silk Touch',1,'采掘工具','Mining tools','让部分方块掉落其自身。','Lets certain blocks drop themselves.'],
 ['legendarysurvivaloverhaul:reservoir','储水','Reservoir',5,'水壶','Canteens','提高水壶容量。','Increases canteen capacity.'],
 ['legendarysurvivaloverhaul:refreshing','清爽','Refreshing',3,'水壶','Canteens','喝水时额外恢复水分和水分饱和度。','Restores extra hydration and saturation when drinking.'],
 ['legendarysurvivaloverhaul:purity','净化','Purity',1,'水壶','Canteens','自动净化壶中的水。','Automatically purifies water in the canteen.']
 ]]
];

// The same short "capacity" tag is used for two different books in loot.js.
// The alien research drawer is create:capacity, the other six are TaCZ.
const blocked=['tacz:db_short','tacz:db_long','tacz:lonetrail','tacz:rpg7','rebel:mta','tacz:m320','suffuse:aiyasinrpg','suffuse:m79','suffuse:m203','suffuse:pf98a','suffuse:qlu911','rebel:t70th','rebel:bq01','bf1:lunge_mine','bf1:f_faust','bf1:tg1918','bf1:martini','tacz:springfield1873'];
// Entity loot tables in dc-data.zip. Only link mobs in the active guide.
// Columns: firepower, bullseye, deep impact, punch through, retention, capacity.
const dropKeys=['firepower','bullseye','deep_impact','punch_through','bullet_retention','capacity'];
const drops={
 ent_deaceased_flayedman:[1,1,1,1,1,0],
 ent_deaceased_great_visage:[3,2,2,2,2,0],
 ent_undead_revamp2_deadclogger:[2,1,1,1,0,1],
 ent_undead_revamp2_theheavy:[2,1,1,1,0,1],
 ent_zombie_extreme_demolisher:[1,1,1,1,0,1],
 ent_zombie_extreme_zero_patient:[1,1,1,1,0,1]
};
const roman=['','I','II','III','IV','V'];
window.WZEnchantments=({view,guide,books,esc,icon,detail,dest,header,query})=>{
 const L=window.WZText.label, book='minecraft:enchanted_book';
 const catalog=new Map();
 for(const [group,,,,rows] of groups){
  for(const [key,zh,en,max,target,wear,desc,effect] of rows){
   const id=key.includes(':')?key:'minecraft:'+key;
   catalog.set(id,{id,group,zh,en,max,target,wear,desc,effect,loot:[],offers:[],quests:[],mobs:[]});
  }
 }
 const short=new Map([...catalog.values()].map(x=>[x.id.split(':')[1],x]));
 for(const s of books?.sources||[]){
  const m=/^附魔 (\w+) (\d+)$/.exec(s.it[7]);
  if(!m)continue;
  const x=m[1]==='capacity'?catalog.get(s.p.id==='multi_alienresearch_11'?'create:capacity':'tacz_eo:capacity'):short.get(m[1]);
  x?.loot.push({s,level:+m[2]});
 }
 for(const mob of guide.monsters){
  drops[mob.id]?.forEach((level,i)=>{
   if(level)catalog.get('tacz_eo:'+dropKeys[i]).mobs.push({mob,level});
  });
 }
 for(const npc of guide.npcs){
  for(const it of npc.trade?.items||[])if(it.id===book)catalog.get(it.variantId)?.offers.push({npc,it});
  window.WZ_PEOPLE?.[npc.id]?.quests.forEach((q,index)=>{
   for(const r of q.rewards||[])if(r.id===book)for(const [id,level] of r.ench||[])catalog.get(id)?.quests.push({npc,q,index,level});
  });
 }
 const group=groups.find(g=>g[0]===query.get('category'))||groups[0];
 const category=g=>'<button type="button" data-go="#/gear/enchantments?category='+g[0]+'" aria-pressed="'+(g===group)+'">'+icon(g[3],20)+'<span>'+L(g[1],g[2])+'</span><small>'+g[4].length+'</small></button>';
 view.innerHTML=header+'<section class="section ench-guide"><div class="ench-nav">'+groups.map(category).join('')+'</div>'+
  '<div class="searchbar">'+icon('search')+'<input type="search" id="ench-query" aria-label="'+L('搜索全部附魔','Search all enchantments')+'" placeholder="'+L('搜附魔、物品或效果','Search all categories')+'"></div>'+
  '<div class="ench-count" aria-live="polite"></div><div class="ench-list"></div></section>';
 const input=view.querySelector('#ench-query'), list=view.querySelector('.ench-list');
 function rank(max,level){
  const tier=['green','blue','purple','gold','red'][4+level-max];
  return '<b class="ench-rank" data-tier="'+tier+'">'+roman[level]+'</b>';
 }
 function link(max,url,level,name,sub){
  return '<a class="ench-source" href="'+esc(url)+'">'+rank(max,level)+'<span>'+esc(name)+'<small>'+esc(sub)+'</small></span>'+icon('chevron',16)+'</a>';
 }
 function sources(x){
  const loot=x.loot.slice().sort((a,b)=>b.level-a.level);
  const offers=x.offers.map(({npc,it})=>link(x.max,detail('npcs',npc.id)+'?trade='+encodeURIComponent(it.tradeKey),1,L(npc.name,npc.en),L('交易 · '+it.currencyName+' × '+it.price,'Trade · '+it.price+' × High Value Money Block')));
  const rewards=x.quests.map(({npc,q,index,level})=>link(x.max,detail('npcs',npc.id)+'?tab=brief&stage='+index,level,L(...q.title),L(npc.name+' · 委托奖励',npc.en+' · Quest reward')));
  const mobs=x.mobs.map(({mob,level})=>link(x.max,'#/monster/'+encodeURIComponent(mob.id),level,L(mob.name,mob.en||'Flayed Man'),L('怪物掉落表','Mob loot table')));
  const chests=loot.map(({s,level})=>link(x.max,dest(s.r,s),level,s.b.name,[s.r.name,s.f.name,s.c.name].join(' · ')));
  const restrictions=x.id==='tacz_eo:capacity'?'<details class="ench-exclusions"><summary>'+L('不适用枪械','Excluded guns')+' · '+blocked.length+'</summary>'+blocked.map(id=>esc(guide.guns.find(g=>g.id===id)?.name||id)).join(' · ')+'</details>':'';
  return restrictions+'<div class="ench-sources">'+offers.concat(rewards,mobs,chests).join('')+'</div><small class="ench-id">'+esc(x.id)+'</small>';
 }
 function card(x){
  const badges=[[x.loot.length,'容器','Loot'],[x.mobs.length,'怪物','Mobs'],[x.offers.length,'交易','Trade'],[x.quests.length,'委托','Quest']].filter(b=>b[0]).map(b=>L(b[1],b[2])).join(' · ');
  return '<details class="ench-card" data-enchant="'+x.id+'"><summary><span class="ench-mark"><img src="../Images/web/beta22/item/enchanted_book.png" alt="" width="48" height="48"></span><span class="ench-title"><strong>'+esc(L(x.zh,x.en))+'</strong><small>'+esc(L(x.target,x.wear))+'</small></span><span class="ench-level" title="'+L('最高 ','Max ')+roman[x.max]+'">'+Array.from({length:x.max},(_,i)=>rank(x.max,i+1)).join('')+'</span>'+
   '<span class="ench-desc">'+esc(L(x.desc,x.effect))+'</span><span class="ench-open">'+L('获取方式','Sources')+' · '+badges+icon('chevron',15)+'</span></summary><div class="ench-body"></div></details>';
 }
 function show(){
  const term=input.value.trim().toLowerCase();
  view.querySelectorAll('.ench-nav button').forEach((button,i)=>button.setAttribute('aria-pressed',String(!term&&groups[i]===group)));
  const rows=[...catalog.values()].filter(x=>term?[x.id,x.zh,x.en,x.target,x.wear,x.desc,x.effect].join(' ').toLowerCase().includes(term):x.group===group[0]);
  view.querySelector('.ench-count').textContent=(term?L('全部分类', 'All categories'):L(group[1],group[2]))+' · '+rows.length;
  list.innerHTML=rows.map(card).join('')||'<p>'+L('没有匹配的附魔','No matching enchantments')+'</p>';
 }
 list.addEventListener('toggle',e=>{
  const el=e.target;
  if(!el.open||!el.dataset.enchant)return;
  const body=el.querySelector('.ench-body');
  if(!body.firstChild)body.innerHTML=sources(catalog.get(el.dataset.enchant));
 },true);
 view.querySelector('.ench-nav').addEventListener('click',event=>{
  if(event.target.closest('button')&&input.value){input.value='';show()}
 });
 input.oninput=show;
 show();
};
})();
