/* Shared armor resolution for the dressing room, recipes and range target. */
(()=>{
 'use strict';
 const sets=window.WZ_GUIDES.armor;
 const slots={head:['头部','Head'],chest:['胸部','Chest'],legs:['腿部','Legs'],boots:['脚部','Feet']};
 const bonusSets=sets.filter(a=>a.fullArmor);
 function match(set,ids){
  return !!set.pieces.length&&set.pieces.every(p=>ids[p.slot]===p.id||p.mix?.includes(ids[p.slot]))
 }
 function bonus(ids){
  return bonusSets.reduce((n,s)=>n+(match(s,ids)?s.fullArmor:0),0)
 }
 function select(set,dress=''){
  const rows=[],ids={},layers=[];
  let armor=0,toughness=0;
  for(const slot of set.pieces){
   const choice=typeof dress==='string'?dress:dress[slot.slot];
   const opt=set.recipes.find(p=>p.slot===slot.slot&&p.variant===choice)||set.recipes.find(p=>p.slot===slot.slot&&p.id===slot.id);
   if(!opt)continue;
   const list=set.recipes.filter(p=>p.variant===opt.variant);
   const row={...slot,...opt,layer:list.indexOf(opt)};
   if(row.id!==slot.id)delete row.coldResist;
   rows.push(row);ids[row.slot]=row.id;layers.push([row.variant,row.layer,row.slot]);
   armor+=+(opt.armor??slot.armor??0);toughness+=+(opt.toughness??slot.toughness??0)
  }
  const full=match(set,ids),extra=bonus(ids);
  const variant=rows.every(p=>p.variant===rows[0]?.variant)?rows[0]?.variant:null;
  const base=set.armorStats||{};
  const attr=rows.length===set.pieces.length&&set.recipes.some(r=>r.variant)?{armor,toughness}:base;
  const durability=rows.every(r=>r.durability!=null)?rows.reduce((n,p)=>n+p.durability,0):null;
  return {ids,rows,variant,layers,full,extra,durability,active:(+attr.armor||0)+extra,toughness:+attr.toughness||0}
 }
 function attach(set,area,host,ui,a){
    if(!area||!host||!set.recipes?.length)return;
    const variants=[...new Set(set.recipes.map(p=>p.variant))];
    if(variants.length<2)return;
    const {esc,craftIcon,recipeHTML,body,stats,motion}=a;
    const txt=(zh,en)=>window.WZText?.pair?.(zh,en)??esc(zh);
    let state=area.querySelector('[data-design][aria-pressed=true]')?.dataset.design||variants[0];
    const memory=(ui.outfits??={});
    if(!new URLSearchParams(location.hash.split('?')[1]).has('piece')&&memory[set.id])state=memory[set.id];
    const tray=document.createElement('div');
    tray.className='outfit-tray';host.after(tray);
    let active='',combo;
    function picker(){
      const panel=tray.querySelector('.mix-choices');
      for(const el of tray.querySelectorAll('[data-wear]'))el.setAttribute('aria-expanded',String(active===el.dataset.wear));
      panel.hidden=!active;
      if(!active){panel.replaceChildren();return}
      const seen=new Set();
      const row=combo.rows.find(p=>p.slot===active);
      const source=set.pieces.find(p=>p.slot===active);
      const valid=set.recipes.filter(p=>p.slot===active&&(p.id===source.id||source.mix?.includes(p.id))&&!seen.has(p.id)&&seen.add(p.id));
      panel.innerHTML=`<div class="mix-parts">${valid.map(p=>`<button data-swatch="${esc(p.variant)}" aria-pressed="${p.id===row.id}" title="${esc(p.name)}">${craftIcon(p.id,p.name,38)}<b>${esc(p.variant)}</b></button>`).join('')}</div>
      <div class="mix-jump"><span>${esc(row.name)}</span><button data-jump="${esc(active)}">${txt('部件配方','Recipe')} ›</button></div>`;
      window.WZText?.translate(panel)
    }
    function change(dress,user=true){
      state=dress;combo=select(set,state);host.__outfit=combo;
      if(user){memory[set.id]=dress;if(combo.variant)(ui.armorVariant??={})[set.id]=combo.variant}
      const matched=!combo.full?txt('当前组合未满足套装条件','Set requirements unmet'):set.weaponRequirement?txt('部件匹配 · 另有武器条件','Armor matched · weapon required'):txt('套装部件已匹配','Matching set');
      tray.innerHTML=`<div class="mix-head"><b>${txt('分部位混搭','Mix armor')}</b><span>${matched}</span></div>
        <div class="mix-select">${combo.rows.map(row=>`<button data-wear="${row.slot}" aria-expanded="false">
           <span>${txt(...slots[row.slot])}</span>${craftIcon(row.id,row.name,44)}<b>${esc(row.variant)}</b></button>`).join('')}</div>
        <div class="mix-choices" hidden></div>
        ${combo.extra?`<div class="mix-bonus">${txt('护甲','Armor')} ${combo.active-combo.extra} ＋ ${combo.extra} ${txt('套装加成','set bonus')} = ${combo.active}</div>`:''}`;
      picker();window.WZText?.translate(tray);
      for(const btn of area.querySelectorAll('[data-design]'))btn.setAttribute('aria-pressed',String(btn.dataset.design===combo.variant));
      const current=area.querySelector('.piece-recipes');
      current.innerHTML=combo.rows.map(row=>recipeHTML(row.recipe,row.name,row.id)).join('');
      const pieces=document.getElementById('suit-list'),st=document.getElementById('suit-stats');
      if(pieces)pieces.innerHTML=body(combo.rows);
      if(st){
        let values={...set.armorStats,armor:combo.active,toughness:combo.toughness,durability:combo.durability};
        st.innerHTML=stats({...set,armorStats:values})
      }
      const relative=area.querySelector('.section-note');
      if(relative)relative.innerHTML=combo.variant?esc(combo.variant):txt('当前混搭','Mixed kit');
      if(user){
       window.WZText?.translate(current);
       if(pieces)window.WZText?.translate(pieces);
       if(st)window.WZText?.translate(st);
       if(window.WZSfx?.active)host.play?.('equip')
      }
      host.selectOutfit?.(combo)
    }
    tray.onclick=e=>{
      const button=e.target.closest('button');if(!button)return;
      if(button.dataset.wear){
        active=active===button.dataset.wear?'':button.dataset.wear;picker()
      }else if(button.dataset.swatch){
        const selected=Object.fromEntries(combo.rows.map(p=>[p.slot,p.variant]));
        if(selected[active]===button.dataset.swatch)return;
        selected[active]=button.dataset.swatch;change(selected);
        const focused=tray.querySelector('.mix-parts [aria-pressed=true]');
        focused?.focus({preventScroll:true})
      }else if(button.dataset.jump){
        const id=combo.ids[button.dataset.jump];
        const card=Array.from(area.querySelectorAll('[data-result]')).find(p=>p.dataset.result===id);
        if(card)card.scrollIntoView({behavior:motion(),block:'start'})
      }
    };
    for(let b of area.querySelectorAll('[data-design]'))b.onclick=()=>{active='';change(b.dataset.design)};
    change(state,false)
 }
 window.WZSets={attach,select,match,bonus}
})();
