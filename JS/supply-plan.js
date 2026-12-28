/* Ingredient tree for World supplies. Uses the same registry keys as the recipe book. */
(() => {
  'use strict';
  const {pair,label}=WZText;
  const enc=encodeURIComponent;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const table='minecraft:crafting_table',pot='farmersdelight:cooking_pot',dome='immersiveengineering:cloche';
  const bench={
    'Create 动力合成器':['create:mechanical_crafter'],'工作台':[table],'工作台 · 无序':[table],'熔炉':['minecraft:furnace'],'高炉':['minecraft:blast_furnace'],
    '营火':['minecraft:campfire'],'烟熏炉':['minecraft:smoker'],'厨锅（农夫乐事）':[pot],
    '砧板（农夫乐事）':['farmersdelight:cutting_board','#forge:tools/knives'],
    '炉灶（面包坊）':['bakery:brick_stove'],'锅（面包坊）':['bakery:small_cooking_pot'],
    '烘焙台（面包坊）':['bakery:baker_station'],'烤架（MrCrayfish 家具）':['cfm:red_grill'],
    '砧板切片（翻新家具）':['refurbished_furniture:oak_cutting_board'],
    '砧板组合（翻新家具）':['refurbished_furniture:oak_cutting_board'],
    '平底锅（翻新家具）':['refurbished_furniture:frying_pan'],'烤面包机（翻新家具）':['refurbished_furniture:light_toaster'],
    '微波炉（翻新家具）':['refurbished_furniture:light_microwave'],'烤箱（翻新家具）':['refurbished_furniture:light_stove'],
    '发酵桶（葡萄酒）':['vinery:fermentation_barrel'],'苹果压榨（葡萄酒）':['vinery:apple_press'],'苹果发酵（葡萄酒）':['vinery:apple_press'],
    '沉浸工程 园艺玻璃罩':[dome],'沉浸工程 金属冲压机':['immersiveengineering:metal_press'],
    '沉浸工程 灌装机':['immersiveengineering:bottling_machine'],'沉浸工程 粉碎机':['immersiveengineering:crusher'],
    'Create 压块（动力辊压机+工作盆）':['create:mechanical_press','create:basin'],
    'Create 搅拌（动力搅拌器+工作盆）':['create:mechanical_mixer','create:basin'],
    'Create 冲压（动力辊压机）':['create:mechanical_press'],'Create 注液（注液器）':['create:spout'],
    'Create 洗涤（鼓风机+水）':['create:encased_fan','minecraft:water_bucket'],
    'Create 切割（动力锯）':['create:mechanical_saw'],
    'Create 缠魂（鼓风机+灵魂火）':['create:encased_fan','minecraft:soul_campfire'],
    'Create 研磨（石磨）':['create:millstone'],'Create 粉碎（粉碎轮）':['create:crushing_wheel'],
    '柴油发电机 浇铸':['create:spout','create:basin','createdieselgenerators:mold'],
    '柴油发电机 压模':['create:mechanical_press','create:basin','createdieselgenerators:mold'],
    '柴油发电机 工作盆发酵':['create:basin','createdieselgenerators:basin_lid']
  };
  const arms={'机械手':'create:deployer','注液器':'create:spout','动力辊压机':'create:mechanical_press','动力锯':'create:mechanical_saw'};
  const kinds=[['本步无需产线','No line for this step'],['设备加工','Machine'],['多步产线','Sequence'],['工艺待核实','Check process']];
  const type=r=>r.steps?.length?2:/^(Create|沉浸工程|柴油发电机)/.test(r.station)?1:bench[r.station]?0:3;
  const fields=new Map();
  function farm(keys,zh,en,items){
    for(const key of keys.split(' '))fields.set(key.includes(':')?key:'minecraft:'+key,[zh,en,items]);
  }
  const pen='animal_pen:animal_pen_oak';
  farm('#minecraft:wool white_wool black_wool','小麦繁殖羊，草地留给羊吃草回毛。用剪刀收毛。','Breed sheep with wheat. Let them graze to regrow wool, then shear.',['minecraft:wheat','minecraft:shears',pen]);
  farm('milk_bucket farmersdelight:milk_bottle beef leather','小麦繁殖牛。空桶挤奶，留种牛，肉和皮革另行收取。','Breed cattle with wheat. Milk with buckets and keep breeding stock for meat and leather.',['minecraft:wheat','minecraft:bucket',pen]);
  farm('egg chicken feather','用种子繁殖鸡，保留成年鸡产蛋。可用漏斗收集掉落的蛋。','Breed chickens with seeds. Keep adults laying and collect dropped eggs with hoppers.',['minecraft:wheat_seeds','minecraft:hopper',pen]);
  farm('porkchop','用胡萝卜、马铃薯或甜菜根繁殖猪，保留种猪。','Feed pigs carrots, potatoes or beetroots. Keep a breeding pair.',['minecraft:carrot','minecraft:potato',pen]);
  farm('mutton','用小麦繁殖羊，先留种再收取羊肉。','Breed sheep with wheat and keep breeding stock.',['minecraft:wheat',pen]);
  farm('rabbit rabbit_hide','用胡萝卜或蒲公英繁殖兔子。','Breed rabbits with carrots or dandelions.',['minecraft:carrot','minecraft:dandelion']);
  farm('honeycomb honey_bottle','蜂箱附近种花，满蜜后在下方放营火，剪刀取蜜脾，玻璃瓶取蜂蜜。','Grow flowers near hives. Use campfire smoke at full honey, then shears for combs or bottles for honey.',['minecraft:beehive','minecraft:campfire','minecraft:shears','minecraft:glass_bottle']);
  farm('wheat wheat_seeds','打草取种，播种在湿润耕地上。成熟收获后保留种子复种。','Break grass for seeds. Sow on hydrated farmland and save seeds for replanting.',['minecraft:wheat_seeds','minecraft:iron_hoe']);
  farm('carrot potato farmersdelight:onion','作物本身可以复种。耕地靠水，每轮留出下一轮的种植量。','Plant the crop itself on hydrated farmland and set aside the next planting.',['minecraft:iron_hoe','minecraft:water_bucket']);
  farm('beetroot beetroot_seeds','湿润耕地种甜菜种子，收获后留种。','Sow beetroot seeds on hydrated farmland and replant after harvest.',['minecraft:beetroot_seeds','minecraft:iron_hoe']);
  farm('farmersdelight:cabbage farmersdelight:cabbage_seeds','用卷心菜种子播种，收获后留种。','Grow cabbage from seed and replant after harvest.',['farmersdelight:cabbage_seeds','minecraft:iron_hoe']);
  farm('farmersdelight:tomato farmersdelight:tomato_seeds','种下番茄种子，成熟后采摘，保留植株。','Plant tomato seeds. Pick ripe fruit without removing the plant.',['farmersdelight:tomato_seeds','minecraft:iron_hoe']);
  farm('farmersdelight:rice farmersdelight:rice_panicle','在浅水泥土中种稻，成熟后收割稻穗，再用砧板脱粒。','Grow rice in shallow water over dirt. Harvest panicles and use a cutting board to thresh.',['farmersdelight:rice','farmersdelight:cutting_board']);
  farm('pumpkin melon melon_slice pumpkin_seeds melon_seeds','种瓜茎，旁边留一格泥土供结果。只收瓜，保留茎。','Plant stems beside an empty dirt block. Harvest fruit and keep stems.',['minecraft:iron_hoe','minecraft:observer','minecraft:piston']);
  farm('sugar_cane','紧邻水种甘蔗，保留底节。观察者配活塞收上部。','Plant beside water. Use an observer and piston to harvest above the base.',['minecraft:observer','minecraft:piston']);
  farm('kelp','在水中留根收割，干海带再用炉子烘干。','Harvest underwater, leaving the base. Smelt kelp to dry it.',['minecraft:furnace','minecraft:smoker']);
  farm('sweet_berries glow_berries','甜浆果保留灌木，发光浆果种在方块下方，成熟后采摘。','Keep sweet berry bushes. Hang glow berries under a block and pick ripe berries.',['minecraft:bone_meal']);
  farm('cocoa_beans','在丛林原木侧面种下可可豆，成熟后收获复种。','Plant cocoa beans on jungle logs and replant after harvesting.',['minecraft:jungle_log']);
  farm('apple','种植橡树或深色橡树，收集树叶掉落的苹果，保留树苗。','Grow oak or dark oak and collect apples from leaves. Save saplings.',['minecraft:oak_sapling','minecraft:dark_oak_sapling']);
  farm('immersiveengineering:seed immersiveengineering:hemp_fiber #forge:fiber_hemp','打草取工业大麻种子，耕地种植并留出上方空间。纤维可制线。','Collect industrial hemp seeds from grass. Leave space above farmland. Craft string from fiber.',['immersiveengineering:seed',dome]);
  farm('legendarysurvivaloverhaul:ice_fern_seeds legendarysurvivaloverhaul:sun_fern_seeds','可向泰伯格海因医生买蕨芽。两种蕨分别种在装有泥土的园艺玻璃罩内，接水和电。','Buy fern seeds from Dr. Tyberghein. Use separate cloches with dirt, water and power.',[dome,'minecraft:dirt','minecraft:water_bucket']);
  farm('water_bucket','用空桶取水。常用取水点可对角放两桶水，形成 2×2 水池。','Fill buckets at a water source. Place two sources diagonally in a 2×2 pool.',['minecraft:bucket']);
  farm('cod salmon pufferfish tropical_fish','用钓竿捕鱼，或在对应水域寻找鱼群。','Fish with a rod or look for schools in suitable waters.',['minecraft:fishing_rod']);
  farm('sand glass','收集沙子后入炉烧制玻璃。','Collect sand and smelt it into glass.',['minecraft:sand','minecraft:furnace']);
  farm('dirt','用铲采集泥土，作物用土可保留在玻璃罩内。','Collect dirt with a shovel. Soil stays inside a cloche.',['minecraft:iron_shovel']);
  farm('raw_iron iron_ore','开采铁矿石获得粗铁，入炉熔炼。','Mine iron ore for raw iron and smelt it.',['minecraft:iron_pickaxe','minecraft:furnace']);
  farm('oak_log birch_log spruce_log dark_oak_log jungle_log','伐木时保留树苗，复种后再采收。','Keep saplings and replant after felling.',['minecraft:iron_axe','minecraft:oak_sapling']);
  farm('cobweb','用剪刀收集蛛网，或直接破坏取线。','Use shears to collect cobwebs or break them for string.',['minecraft:shears']);
  farm('red_mushroom brown_mushroom','在低光环境留种，或放到菌丝、灰化土上，用骨粉催生巨型蘑菇。','Grow in low light, or use mycelium or podzol and bone meal for huge mushrooms.',['minecraft:bone_meal','minecraft:podzol']);
  farm('cactus','在沙上种植，四周留空，保留底部继续生长。','Plant on sand with free space on all sides. Leave the base growing.',['minecraft:sand']);
  farm('clay_ball','在水域采集黏土块。','Harvest clay blocks in shallow water.',['minecraft:iron_shovel']);
  farm('squid_ink ink_sac','寻找水中的鱿鱼并收集掉落物。','Collect drops from squid in water.',[]);
  const isDome=r=>r.station==='沉浸工程 园艺玻璃罩';
  function order(r,key){
    if(!r)return 100;
    if(r.m?.some(([k])=>k==='minecraft:sugar_cane'||k==='minecraft:raw_iron'||key==='minecraft:iron_nugget'&&k==='minecraft:iron_ingot'))return type(r)-2;
    if(key==='minecraft:string'&&r.m?.some(([k])=>k==='#forge:fiber_hemp'))return -2;
    if(key.endsWith('purified_water_bottle')&&r.station.startsWith('厨锅'))return -2;
    if(r.m?.some(([k])=>/(_crate|_bale|_block|:hay_block)$/.test(k)))return 12;
    if(isDome(r))return 5;
    return type(r)*2+(r.multiple?9:0);
  }
  // 5.11.23 defaultconfigs/create-server.toml enables regular crafting,
  // shapeless mixing and single-ingredient square pressing.
  const crafter='create:mechanical_crafter';
  function trimmedGrid(grid){
    const rows=grid.filter(row=>row.some(Boolean));
    if(!rows.length)return [];
    return rows.map(row=>row.filter((_,x)=>rows.some(line=>line[x])));
  }
  function machineRecipe(r,id){
    if(id==='minecraft:string'&&r.station==='Create 粉碎（粉碎轮）'&&r.m?.[0]?.[0]==='#minecraft:wool'){
      // Create crushing/wool: two guaranteed, one extra with probability 0.5.
      return {...r,count:2,multiple:false,woolBonus:true};
    }
    if(bench[r.station]?.[0]!==table)return r;
    const flat=r.m.flatMap(([,n],i)=>Array(n).fill(i+1));
    const shape=r.grid?trimmedGrid(r.grid):[];
    const size=shape.length;
    if((size===2||size===3)&&shape.every(row=>row.length===size&&row.every(i=>i&&r.m[i-1][0]===r.m[0][0]))){
      return {...r,station:'Create 压块（动力辊压机+工作盆）',adapted:true};
    }
    if(!size&&flat.length>1&&!r.m.some(([k])=>k.endsWith(':can_opener')||k==='deceasedcraft:formula_x')){
      return {...r,station:'Create 搅拌（动力搅拌器+工作盆）',adapted:true};
    }
    const grid=size?shape:Array.from({length:Math.ceil(flat.length/3)},(_,y)=>flat.slice(y*3,y*3+3));
    return {...r,station:'Create 动力合成器',adapted:true,grid};
  }
  function methods(id,bulk=false){
    const recipes=window.WZ_CRAFT?.recipes?.[id]||[];
    if(!bulk)return [...recipes].sort((a,b)=>order(a,id)-order(b,id));
    const score=r=>{
      if(r.woolBonus)return -12;
      if(r.steps?.length)return -10;
      if(r.multiple&&!isDome(r))return 16;
      if(r.m?.some(([k])=>/(_crate|_bale|_block|:hay_block)$/.test(k)))return 12;
      if(r.station.startsWith('Create '))return r.adapted?0:-4;
      return 3;
    };
    return recipes.map(r=>machineRecipe(r,id)).sort((a,b)=>score(a)-score(b)||order(a,id)-order(b,id));
  }
  function equipment(r){
    if(r.steps?.length)return r.steps.map(x=>arms[x.match(/（([^）]+)）/)?.[1]]).filter(Boolean);
    const tools=[...(bench[r.station]||[])];
    if(r.note?.includes('模具：解压包'))tools.push('immersiveengineering:mold_unpacking');
    if(r.note?.includes('模具：线缆'))tools.push('immersiveengineering:mold_wire');
    return tools;
  }
  function inputs(r,id){
    const list=new Map(),fluids=[];
    function put(k,n=1,unit=''){
      const key=k+unit;
      if(!list.has(key))list.set(key,{k,n:0,unit});
      list.get(key).n+=n;
    }
    for(const [k,n] of r.m||[]){
      if(k==='#forge:seed_oil'&&r.steps)continue;
      if(k==='minecraft:potion'&&id.endsWith('purified_water_bottle'))put('water:bottle');
      else if(k==='minecraft:glass_bottle'&&id.endsWith('purified_water_bottle'))put(k,r.count||1);
      else put(k,n,r.keep?.includes(k)||k==='deceasedcraft:formula_x'||k.endsWith(':can_opener')?'tool':'');
    }
    const note=r.note||'';
    const juice=note.match(/果汁 (\w+) ×(\d+)/);
    if(juice)put('vinery:'+(juice[1]==='apple'?'apple_juice':juice[1].replace('_general','')+'_grapejuice'),+juice[2]);
    if(note.includes('需要酒瓶 是'))put('vinery:wine_bottle');
    for(const step of r.steps||[note]){
      const hit=step.match(/([^+：]+?)\s+(\d+) mB/);
      if(hit)fluids.push([hit[1].replace(/^加 |^任意流体 /g,'').trim(),+hit[2]]);
    }
    return {parts:[...list.values()],fluids};
  }

  // A single reusable DOM scene. Pausing the CSS clock also stops step changes.
  class SupplyDemo extends HTMLElement {
    start(frames,view){
      this.frames=frames;
      this.view=view;
      this.index=0;
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
      this.playing=!this.reduced.matches;
      this.innerHTML='<div class="fp-controls"><span></span><small>'+pair('加工演示','Process')+'</small><button data-skip="-1" aria-label="'+esc(label('上一步','Previous'))+'">◀</button>'+
        '<button data-play></button><button data-skip="1" aria-label="'+esc(label('下一步','Next'))+'">▶</button>'+
        '<button type="button" data-wide aria-label="'+esc(label('放大演示','Enlarge'))+'">⛶</button></div><div class="fp-board"></div>';
      this.frame=this.querySelector('.fp-board');
      this.draw();
      this.onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        if(b.hasAttribute('data-wide')){
          if(document.fullscreenElement===this)document.exitFullscreen();
          else if(this.requestFullscreen&&document.fullscreenEnabled)this.requestFullscreen().catch(()=>this.toggleAttribute('data-wide-view'));
          else this.toggleAttribute('data-wide-view');
          return;
        }
        if(b.hasAttribute('data-play'))this.playing=!this.playing;
        else{this.index=(this.index+this.frames.length+Number(b.dataset.skip))%this.frames.length;this.draw()}
        this.sync();
      };
      this.onanimationend=e=>{
        if(e.animationName==='fp-deliver'&&this.playing&&this.isConnected&&this.frame.contains(e.target)){
          this.index=(this.index+1)%this.frames.length;
          this.draw();
        }
      };
      this.visible=()=>this.sync();
      this.preference=()=>{this.playing=false;this.sync()};
      document.addEventListener('visibilitychange',this.visible);
      this.reduced.addEventListener('change',this.preference);
      this.watch=new IntersectionObserver(([entry])=>{if(this.isConnected){this.inView=entry.isIntersecting;this.sync()}},{threshold:0.12});
      this.watch.observe(this);
      this.sync();
    }
    disconnectedCallback(){
      this.watch?.disconnect();
      if(this.visible)document.removeEventListener('visibilitychange',this.visible);
      if(this.preference)this.reduced.removeEventListener('change',this.preference);
      this.frames=this.view=null;
      this.onanimationend=this.onclick=null;
    }
    sync(){
      const running=this.playing&&this.inView&&!document.hidden;
      this.toggleAttribute('data-running',!!running);
      this.toggleAttribute('data-static',!this.playing&&this.reduced.matches);
      const play=this.querySelector('[data-play]');
      play.innerHTML=this.playing?'Ⅱ':'▷';
      play.setAttribute('aria-label',this.playing?label('暂停','Pause'):label('播放','Play'));
    }
    draw(){
      this.querySelector('.fp-controls span').textContent=String(this.index+1).padStart(2,'0')+' / '+String(this.frames.length).padStart(2,'0');
      this.frame.innerHTML=this.view(this.frames[this.index]);
      const track=this.nextElementSibling;
      track?.querySelector('[data-preview][aria-current]')?.removeAttribute('aria-current');
      track?.querySelector('[data-preview="'+this.index+'"]')?.setAttribute('aria-current','step');
    }
  }
  if(!customElements.get('wz-supply-demo'))customElements.define('wz-supply-demo',SupplyDemo);
  const sessions=new Map();
  const hints={
    'create:mechanical_crafter':['正面按图排布，给空位装合成槽盖板。用扳手把各行箭头汇到最右列，再向下汇到同一出口。接入转速，按格供料。','Align slots as shown and cover empty ones. Use a wrench to route each row right, then down to one exit. Supply rotation and feed each slot.'],
    'create:deployer':['让机械手朝向传送带或置物台，接入转速，把右侧材料交给机械手。半成品按图中的顺序通过。','Power a deployer facing a belt or depot. Load the item shown to its right and pass the workpiece through in order.'],
    'create:spout':['注液器放在传送带或置物台上方。用流体管道送入图示液体，等待容器或半成品就位。','Place the spout above a belt or depot. Pipe in the specified fluid and feed the workpiece below.'],
    'create:mechanical_press':['给动力辊压机接入转速。冲压用传送带或置物台，压块配方则在下方放工作盆。','Power the press. Use a belt or depot for pressing, or a basin for compacting.'],
    'create:mechanical_mixer':['动力搅拌器下方放工作盆，留一格间隔，接入转速后投料。','Leave one block between mixer and basin, then supply rotation and ingredients.'],
    'create:encased_fan':['让鼓风机的气流先经过配方所需的水或灵魂火，再吹到置物台上的原料。','Direct the airflow through water or soul fire as required, then over the material on a depot.'],
    'create:mechanical_saw':['动力锯锯片朝上，接入转速。将半成品沿加工方向送上锯片。','Power an upward-facing saw and feed the workpiece along its processing direction.'],
    'farmersdelight:cooking_pot':['在炉灶等热源上放厨锅。把材料放入原料槽，需容器的菜品另放碗或玻璃瓶。','Heat the pot on a stove. Add ingredients to the input slots and supply a bowl or bottle if required.'],
    'farmersdelight:cutting_board':['先把食材放到砧板上，再用配方要求的刀具操作。','Place food on the board and interact with the required knife.']
  };
  function mount(el,s,api,origin){
    const book=window.WZ_CRAFT;
    const {itemIcon,itemIndex,links}=api;
    const stock=new Set(window.AtlasStatusData[3].map(x=>x.id));
    const state=sessions.get(s.id)||{tab:'find',target:8,choice:new Map(),open:new Set(),all:true,edit:false};
    sessions.set(s.id,state);
    const data=k=>links.materialReference(k,1);
    const name=k=>k==='water:bottle'?pair('水瓶','Water Bottle'):esc(links.formulaName(k)||k);
    const pic=(k,size=32)=>{
      if(k==='water:bottle')k='minecraft:potion';
      const part=data(k);
      return itemIcon(window.WZItemArt?.[k]?k:part.iconItem||k,part.name,null,size);
    };
    function path(k){
      if(k.startsWith('#')&&book.groups[k]?.length)return '#/me/materials/'+enc(k);
      if(stock.has(k))return '#/world/supplies/'+enc(k);
      if(book.recipes[k]?.length)return '#/me/recipes/'+enc(k);
      if(itemIndex.has(k))return '#/item/'+enc(k);
      return '';
    }
    function chip(k,n,override=''){
      const url=override||path(k);
      const tag=url?'a':'span';
      return '<'+tag+' class="fp-chip"'+(url?' href="'+esc(url)+'"':'')+'>'+pic(k)+'<span>'+name(k)+(n?'<b> ×'+n+'</b>':'')+'</span></'+tag+'>';
    }
    function source(k,deep=false){
      const routes=links.supplySources(k);
      let ways='';
      if(itemIndex.has(k))ways+='<button data-item-id="'+esc(k)+'">'+pair('搜刮','Loot')+' ›</button>';
      if(book.recipes[k]?.length)ways+='<a href="#/me/recipes/'+enc(k)+'">'+pair('配方','Recipe')+' ›</a>';
      const machine=api.lesson(k);
      if(machine)ways+='<a href="#/machine/'+enc(machine)+'">'+pair('搭建教程','Build guide')+' ›</a>';
      for(const x of routes.sell)ways+='<a href="'+esc(x.url)+'">'+pair(x.n.name,x.n.en)+' · '+pic(x.row.currencyItem,20)+'×'+x.row.price+' → ×'+x.row.count+'</a>';
      for(const x of routes.rewards)ways+='<a href="'+esc(x.url)+'">'+pair(x.q.title)+' ×'+x.t.n+'</a>';
      if(!ways)return deep&&!fields.has(k)&&k!=='water:bottle'?'<small>'+pair('来源待核实','Source unverified')+'</small>':'';
      return '<div class="fp-links">'+ways+'</div>';
    }
    function grow(k){
      const entry=fields.get(k);
      if(!entry)return '';
      return '<div class="fp-grow"><p>'+pair(entry[0],entry[1])+'</p><div class="fp-flex">'+entry[2].filter(t=>t!==k).map(t=>chip(t)).join('')+'</div></div>';
    }
    function options(list,id,selected){
      if(list.length<2)return '';
      return '<select aria-label="'+esc(label('切换做法','Method'))+'" data-method="'+id+'">'+list.map((r,i)=>
        '<option value="'+i+'"'+(selected===i?' selected':'')+'>'+esc((i+1)+' · '+(r?label(r.station)+' ×'+(r.count||1):label('采集或种养','Gather or farm')))+'</option>').join('')+'</select>';
    }
    function layout(r,materials){
      if(r.woolBonus)return '<small>'+pair('每份保底 2 根线，另有 50% 概率多出 1 根。','2 string guaranteed. 50% chance of 1 extra.')+'</small>';
      if(equipment(r)[0]!==crafter||!r.grid?.length)return '';
      const count=r.grid.flat().filter(Boolean).length,slots=r.grid.length*r.grid[0].length;
      const rows=r.grid.map(row=>'<div>'+row.map(i=>'<span>'+(i?pic(materials.find(m=>m.source===r.m[i-1][0])?.key||r.m[i-1][0]):'')+'</span>').join('')+'</div>').join('');
      return '<div class="fp-matrix"><div class="fp-shape">'+rows+'</div><small>'+pair('动力合成器 ×'+slots,'Mechanical crafters ×'+slots)+(slots>count?'<br>'+pair('合成槽盖板 ×'+(slots-count),'Slot covers ×'+(slots-count)):'')+'</small></div>';
    }
    function setup(r){
      const tools=equipment(r);
      let html='<div class="fp-head"><strong>'+esc(r.station)+'</strong><span class="fp-kind k'+type(r)+'">'+pair(kinds[type(r)])+'</span></div>';
      if(tools.length)html+='<div class="fp-flex">'+tools.map(k=>chip(k)).join(r.steps?'<b>→</b>':'')+'</div>';
      for(const k of new Set(tools)){
        const machine=api.lesson(k);
        if(machine)html+='<div class="fp-links"><a href="#/machine/'+enc(machine)+'">'+name(k)+' · '+pair('搭建教程','Build guide')+' ›</a></div>';
      }
      if(isDome(r))html+='<small>'+pair('种子和土壤留在设备中。持续供水、供电。','Keep seed and soil installed. Supply water and power.')+'</small>';
      else if(r.steps)html+='<small>'+pair('按箭头顺序加工。同类设备可以重复使用。','Process in order. The same machine may be reused.')+'</small>';
      else if(tools[0]===pot)html+='<small>'+pair('厨锅下方需要热源。','Heat the cooking pot from below.')+'</small>';
      return html;
    }
    function expand(k,need,id,parents,unit=''){
      const group=book.groups[k]||[];
      const chosen=group[state.choice.get(id+'g')||0]||k;
      const cycle=parents.includes(chosen);
      const list=methods(chosen,true).filter(r=>(!r.multiple||isDome(r))&&type(r)!==3&&!/拆解|方块掉落/.test(r.station));
    if(unit==='tool')list.length=0;
      if(fields.has(chosen))list.unshift(null);
      const selected=state.choice.get(id)||0,r=list[selected];
      const open=state.open.has(id)||state.all&&parents.length<5&&remaining>0;
      if(!open||cycle||!r||parents.length>=7||remaining<=1)add(unit==='setup'||unit==='tool'?fixed:partsNeeded,chosen,need);
      let detail='';
      if(open){
        remaining--;
        if(group.length>1)detail+='<select aria-label="'+esc(label('可选材料','Alternatives'))+'" data-method="'+id+'g">'+group.map((v,i)=>'<option value="'+i+'"'+(v===chosen?' selected':'')+'>'+esc(links.formulaName(v))+'</option>').join('')+'</select>';
        detail+=source(chosen,!r)+grow(chosen);
        if(chosen==='water:bottle')detail+=chip('minecraft:glass_bottle',need)+' '+pair('对水源装水','Fill from water');
        if(cycle)detail+='<small>'+pair('与上层配方循环，改选其他做法。','Circular recipe. Choose another method.')+'</small>';
        else if(parents.length>=7||remaining<1)detail+='<small>'+pair('可点材料继续查。','Open the ingredient for more.')+'</small>';
        else if(list.length){
          detail+=options(list,id,selected);
          if(r)detail+=branch(r,chosen,need,id,[...parents,chosen],false);
        }
      }
      return '<div class="fp-branch"><div class="fp-head">'+chip(chosen,need)+'<button class="fp-open" data-open="'+id+'" aria-expanded="'+open+'">'+(group.length>1?group.length+pair(' 选 1',' choices')+' ':'')+(open?'−':'+')+'</button></div>'+detail+'</div>';
    }
    let remaining,partsNeeded,fixed,stations,liquids,jobs,heights;
    function add(map,k,n){map.set(k,(map.get(k)||0)+n)}
    function branch(r,key,need,id,parents,root){
      const batches=Math.ceil(need/(r.count||1)),made=batches*(r.count||1);
      const batch=state.tab==='bulk';
      const {parts,fluids}=inputs(r,key);
      for(const k of equipment(r))stations.add(k);
      for(const [key,volume] of fluids)add(liquids,key,volume*batches);
      let html=setup(r);
      html+='<div class="fp-head fp-yield"><strong>'+pair('材料','Inputs')+'</strong><span>'+
        (batch?pair('做 '+batches+' 次','×'+batches+' runs')+' · ':'')+pair('产出','Yield')+' ×'+made+'</span></div>';
      if(!batch&&r.grid&&root&&r.m.length){
        html+='<div class="fp-shape">'+r.grid.map(row=>'<div>'+row.map(i=>'<span>'+(i&&r.m[i-1]?pic(r.m[i-1][0]):'')+'</span>').join('')+'</div>').join('')+'</div>';
      }
      const materials=[];
      let height=1;
      parts.forEach(({k,n,unit},i)=>{
        const total=n*(isDome(r)||unit==='tool'?1:batches);
        const group=book.groups[k];
        const real=group?.length===1?group[0]:k;
        if(batch){
          const child=id+'.'+i;
          html+=expand(k,total,child,parents,isDome(r)?'setup':unit);
          materials.push({source:k,key:group?.[state.choice.get(child+'g')||0]||k,total});
          height=Math.max(height,1+(heights.get(child)||0));
        }
        else html+='<div class="fp-branch">'+chip(real,total)+(group?.length>1?'<small>'+pair('任选一种','Choose one')+'</small>':'')+source(real)+'</div>';
        if(unit==='tool')html+='<small>'+(k==='deceasedcraft:formula_x'?pair('试剂 X 消耗 '+batches+' 点耐久。','Formula X uses '+batches+' durability.'):pair('按工具准备，留意耐久。','Check tool durability.'))+'</small>';
      });
      if(batch){heights.set(id,height);jobs.push({r,key,made,batches,materials,fluids,height})}
      if(fluids.length)html+='<div class="fp-flex">'+fluids.map(([f,n])=>'<span class="fp-chip">'+esc(f)+' <b>'+n*batches+' mB</b></span>').join('')+'</div>';
      if(key.endsWith('purified_water_bottle')&&r.station.startsWith('厨锅'))html+='<small>'+pair('一桶水分装为 16 瓶，备好空瓶。','One bucket fills 16 bottles. Supply empty bottles.')+'</small>';
      if((r.note||r.steps)&&!parts.some(v=>v.k==='water:bottle'))html+='<details class="fp-data"><summary>'+pair('工序与配方记录','Steps and recipe notes')+'</summary>'+[...(r.steps||[]),r.note].filter(Boolean).map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>';
      return html;
    }
    function tutorial(k){
      const lesson=api.lesson(k);
      return lesson?'<a class="fp-learn" href="#/machine/'+enc(lesson)+'">▶ '+pair('教学','Guide')+'</a>':'';
    }
    function lane(card){
      const {r,key,made,batches,materials,fluids}=card;
      const boxes=equipment(r);
      const preview=i=>'<button type="button" class="fp-preview" data-preview="'+(card.frame+i)+'" aria-label="'+esc(label('查看步骤 ','View step '))+(card.frame+i+1)+'">▶ '+String(card.frame+i+1).padStart(2,'0')+'</button>';
      const join=items=>items.join('<i>+</i>');
      const flow=(inputs,out)=>'<div class="fp-run"><div class="fp-ingredients">'+join(inputs)+'</div><b>→</b>'+out+'</div>';
      const fluid=([word,n])=>'<span class="fp-chip fp-liquid">◈ '+esc(word)+' × '+n*batches+' mB</span>';
      const material=({key:k,total})=>chip(k,total);
      const end=chip(key,made);
      let process='';
      if(r.steps?.length&&boxes.length===r.steps.length){
        const raw=(r.m||[]).filter(([k])=>k!=='#forge:seed_oil');
        const part=([k,n])=>chip(materials.find(m=>book.groups[k]?.includes(m.key))?.key||book.groups[k]?.[0]||k,n*batches);
        let next=1,liquid=0;
        process='<div class="fp-chain">'+part(raw[0])+
          boxes.map((tool,i)=>{
            const input=tool==='create:deployer'&&raw[next]?part(raw[next++]):tool==='create:spout'&&fluids[liquid]?fluid(fluids[liquid++]):'';
            return '<div class="fp-op"><span>↓</span>'+preview(i)+chip(tool)+tutorial(tool)+(input?'<i>+</i>'+input:'')+'</div>';
          }).join('')+'<div class="fp-op"><span>↓</span>'+end+'</div></div>';
      }else{
        const devices=boxes.map(k=>chip(k)+tutorial(k)).join('');
        const note=isDome(r)?pair('供水 · 供电','Water · Power'):boxes[0]===pot?pair('下方加热','Heat below'):'';
        process='<div class="fp-devices">'+preview(0)+(devices||esc(r.station))+(note?'<small>'+note+'</small>':'')+'</div>'+
          flow([...materials.map(material),...fluids.map(fluid)],end);
      }
      process+=layout(r,materials);
      const help=[...new Set(boxes)].filter(k=>hints[k]&&!api.lesson(k));
      if(help.length)process+='<details class="fp-data"><summary>▶ '+pair('操作教学','How to set up')+'</summary>'+
        help.map(k=>'<div class="fp-head">'+chip(k)+'</div><p>'+pair(hints[k])+'</p>').join('')+'</details>';
      return '<section class="fp-work"><div class="fp-head"><strong>'+name(key)+'</strong><small>'+
        pair('加工 '+batches+' 次',batches+' runs')+'</small></div>'+process+'</section>';
    }
    // Only the current step has moving elements. Do not pre-render a reel of images.
    function demoFrames(){
      const frames=[];
      for(const job of [...jobs].sort((a,b)=>a.height-b.height)){
        const {r,key,made,materials,batches,fluids}=job;
        const tools=equipment(r);
        job.frame=frames.length;
        const output={key,total:made};
        if(r.steps?.length&&tools.length===r.steps.length){
          const raw=r.m.filter(([k])=>k!=='#forge:seed_oil');
          const part=([k,n])=>({key:materials.find(m=>book.groups[k]?.includes(m.key))?.key||book.groups[k]?.[0]||k,total:n*batches});
          let current=part(raw[0]),material=1,liquid=0;
          tools.forEach((tool,i)=>{
            const addition=tool==='create:deployer'&&raw[material]?part(raw[material++]):null;
            const water=tool==='create:spout'?fluids[liquid++]:null;
            const result=i===tools.length-1?output:{part:true,key,total:batches};
            frames.push({tool,inputs:[current],addition,water,batches,result});
            current=result;
          });
        }else frames.push({tool:tools[0],station:r.station,grid:tools[0]===crafter?r.grid.map(row=>row.map(i=>i?materials.find(m=>m.source===r.m[i-1][0]):null)):null,moldId:r.note?.match(/模具 createdieselgenerators:(bar|chain|lines|bowl)/)?.[1],inputs:materials,water:fluids[0],batches,result:output});
      }
      return frames;
    }
    function demoFrame({tool,station,grid,moldId,inputs,addition,water,batches,result}){
      const art=window.WZSupplyArt;
      const thumb=(id,kind='',dx=0,dy=0)=>{
        const [x,y,w,h,b]=art[id];
        return '<img class="fp-sprite '+kind+'" src="data:image/webp;base64,'+b+'" alt="" style="left:'+(x+dx)/6.4+'%;top:'+(y+dy)/3.68+'%;width:'+w/6.4+'%;height:'+h/3.68+'%">';
      };
      function image(p){
        if(!p.part)return pic(p.key,38);
        // KubeJS incomplete.js reuses both pill textures and the empty can.
        const id=p.key.split(':')[1];
        const layer=art['half_'+id]||p.key.startsWith('apocalypsenow:')&&art.half_can;
        return layer?'<img class="fp-progress-item" src="data:image/png;base64,'+layer[4]+'" alt="">':pic(p.key,38);
      }
      const text=p=>(p.part?pair('半成品','In progress'):name(p.key))+' ×'+p.total;
      const liquid=water?esc(water[0])+' '+water[1]*batches+' mB':'';
      const title=tool?name(tool):esc(station);
      const key=(tool||'').split(':')[1];
      const isBelt=['mechanical_press','spout','deployer','mechanical_saw'].includes(key);
      const mixing=key==='mechanical_mixer', basin=moldId||station?.includes('压块');
      const moldLabel={bar:['条形模具','Bar mold'],lines:['线条模具','Lines mold'],chain:['链条模具','Chain mold'],bowl:['碗形模具','Bowl mold']}[moldId];
      const mold=moldId?'<img class="fp-progress-item" src="data:image/png;base64,'+art['half_mold_'+moldId][4]+'" alt="">':'';
      let style='work',scene=thumb(isBelt||mixing||grid?'line_ground':'ground','fp-base');
      const shadow='<span class="fp-shade"></span>';
      if(isBelt){
        style='line '+(key==='spout'?'pour':'lift');
        scene+=shadow+(key==='mechanical_saw'?thumb('saw_line'):thumb(key==='spout'?'fluid_pipe':'gearbox')+thumb(basin?'line_basin':'belt'));
      }else if(grid){
        style='assembly';
        scene+=shadow;
        const slots=[];
        for(let y=grid.length-1;y>=0;y--)for(let x=0;x<grid[y].length;x++){
          const offset=x-(grid[0].length-1)/2;
          const dx=59.38*offset,dy=10.33*offset-59.84*(grid.length-y-1);
          scene+=thumb('mechanical_crafter','',dx,dy);
          if(!grid[y][x])scene+=thumb('crafter_cover','',dx,dy);
          else slots.push('<span class="fp-port" style="left:'+((305+dx)/6.4)+'%;top:'+((242+dy)/3.68)+'%">'+image(grid[y][x])+'</span>');
        }
        scene+=slots.join('');
      }else if(tool===dome){
        style='farm';
        const crop=result.key.split(':')[1].replace(/_leaf$/,'');
        scene+=shadow+thumb('irrigation')+
          '<svg class="fp-cable" viewBox="0 0 640 368"><path d="M320 28 Q383 186 456 188" fill="none" stroke="#5c3122" stroke-width="5"/><path d="M320 27 Q383 184 456 187" fill="none" stroke="#d98d48" stroke-width="2"/></svg>';
        scene+=art[crop+'0']?[0,1,2,3].map(i=>thumb(crop+i,'fp-crop f'+i)).join(''):thumb('cloche');
      }else{
        const layer=tool===pot?'kitchen':mixing?'mixing':key;
        scene+=shadow;
        if(art[layer]){
          scene+=thumb(layer);
          if(tool===pot||['frying_pan','small_cooking_pot'].includes(key))style='simmer';
        }else if(tool){
          style='exhibit';
          scene+=thumb('depot')+'<span class="fp-display-item">'+pic(tool,65)+'</span>';
        }
      }
      if(mold)scene+='<span class="fp-bar-mold">'+mold+'</span>';
      if(water&&isBelt)scene+='<span class="fp-drip '+(/蜂蜜|油|oil|树脂/.test(liquid)?'gold':/巧克力/.test(liquid)?'cocoa':/奶/.test(liquid)?'milk':'')+'"></span>';
      const icons=inputs.slice(0,4).map(image).join('');
      scene+=(grid?'':'<div class="fp-load">'+icons+'</div>')+'<div class="fp-exit">'+image(result)+'</div>';
      if(isBelt){
        if(art[key+'-arm'])scene+=thumb(key+'-arm','fp-arm');
        if(key!=='mechanical_saw')scene+=thumb(key);
      }
      if(addition)scene+='<div class="fp-drop">'+image(addition)+'</div>';
      const slots=[...inputs,...(addition?[addition]:[])].slice(0,7);
      const tray=slots.map(p=>'<div title="'+esc(label(p.part?'半成品':links.formulaName(p.key),p.part?'In progress':''))+'">'+image(p)+'<b>'+p.total+'</b></div>').join('');
      const fixture=mold&&slots.length<7?'<div title="'+esc(label(...moldLabel))+'">'+mold+'</div>':'';
      const empty='<div aria-hidden="true"></div>'.repeat(7-slots.length-(fixture?1:0));
      return '<div class="fp-scene '+style+'" aria-hidden="true">'+scene+'</div>'+
        '<div class="fp-tray">'+tray+fixture+empty+'<div class="fp-to">→</div><div>'+image(result)+'<b>'+result.total+'</b></div></div>'+
        '<div class="fp-caption"><strong>'+title+(mold?' · '+pair(...moldLabel):'')+'</strong><span>'+text(result)+'</span></div>'+
        '<div class="fp-ends">'+[...inputs.map(text),...(addition?[text(addition)]:[]),...(liquid?[liquid]:[])].join(' + ')+'</div>';
    }
    function timeline(){
      const rail=new Map();
      for(const job of jobs){
        const level=job.height;
        if(!rail.has(level))rail.set(level,[]);
        rail.get(level).push(job);
      }
      const depot=new Map(partsNeeded);
      for(const [key,n] of fixed)add(depot,key,n);
      const groups=new Set();
      const sourceRows=[...depot].map(([k,n])=>{
        const entry=fields.get(k),icon=chip(k,n);
        if(entry&&groups.has(entry))return icon;
        if(entry)groups.add(entry);
        const hint=source(k,!entry)+grow(k);
        return '<div class="fp-start">'+icon+(hint?'<details><summary>'+pair('来源','Source')+'</summary>'+hint+'</details>':'')+'</div>';
      }).join('');
      const tier=(number,title,body,cls='')=>'<section class="fp-tier '+cls+'"><div class="fp-level"><b>'+String(number).padStart(2,'0')+'</b>'+title+'</div>'+body+'</section>';
      const levels=[...rail.keys()].sort((a,b)=>a-b);
      const head=sourceRows?tier(1,pair('备料与种养','Gather & grow'),'<div class="fp-inventory">'+sourceRows+'</div>'):'';
      const nodes=levels.map((level,i)=>{
        const items=rail.get(level),last=i===levels.length-1;
        const label=last?pair('成品','Finish'):items.length>1?pair('并行加工','Parallel steps'):pair('加工','Process');
        return tier(i+(head?2:1),label,'<div class="fp-lanes">'+items.map(lane).join('')+'</div>',last?'fp-last':'');
      }).join('');
      return '<div class="fp-route">'+head+nodes+'</div>';
    }
    function draw(){
      jobs=[];heights=new Map();remaining=58;partsNeeded=new Map();fixed=new Map();stations=new Set();liquids=new Map();
      const id=s.id;
      let html='',editBody='',frames;
      if(state.tab==='find')html=origin;
      else{
        const batch=state.tab==='bulk';
        const list=methods(id,batch),idx=batch?state.choice.get('r')||0:state.single||0;
        if(batch)html+=grow(id);
        if(list.length){
          if(!batch)html+='<div class="fp-links"><a href="#/me/recipes/'+enc(id)+'">'+pair('完整配方','Recipe book')+' ›</a></div>';
          html+=options(list,'r',idx);
          if(batch)html+='<div class="fp-head fp-target"><label>'+pair('目标数量','Target')+' <input type="number" inputmode="numeric" min="1" max="9999" value="'+state.target+'"></label><button data-calculate>'+pair('计算','Calculate')+'</button><button data-edit>'+pair('调配','Adjust')+'</button></div>';
          const body=branch(list[idx],id,batch?state.target:1,'r',[id],true);
          if(batch){
            const badges=(map)=>[...map].map(([k,n])=>chip(k,n)).join('');
            frames=demoFrames();
            html+='<div class="fp-studio"><wz-supply-demo></wz-supply-demo>'+timeline()+'</div><details class="fp-adjust"'+(state.edit?' open':'')+'><summary>'+pair('调整材料和做法','Change ingredients and methods')+'</summary></details>';
            editBody='<div class="fp-bill"><strong>'+pair('当前备料','Shopping list')+'</strong><div class="fp-flex">'+badges(partsNeeded)+
              [...liquids].map(([k,n])=>'<span class="fp-chip">'+esc(k)+' '+n+' mB</span>').join('')+'</div>'+
              (fixed.size?'<small>'+pair('工具与栽培用料','Tools and growing supplies')+'</small><div class="fp-flex">'+badges(fixed)+'</div>':'')+
              (stations.size?'<small>'+pair('所需设备','Equipment')+'</small><div class="fp-flex">'+[...stations].map(k=>chip(k)).join('')+'</div>':'')+
              '<small>'+pair('只拆分已展开的分支。标签材料可换。','Only open branches are broken down. Tagged inputs can be changed.')+'</small></div>';
          }
          if(batch)editBody+=body;else html+=body;
          if(batch)html+='<small>'+pair('每条支路单独向上取整。燃料、能耗和副产物另计。','Each branch rounds up separately. Fuel, power and by-products are separate.')+'</small>';
        }else if(!html)html='<p>'+pair(batch?'暂无已核实的量产方式，可先查搜刮和交易。':'未收录制作配方。','No verified recipe. Check loot and trades.')+'</p>';
      }
      el.innerHTML='<div class="fp-tabs">'+[['find','搜刮','Find'],['make','制作','Craft'],['bulk','量产','Scale up']].map(([k,zh,en])=>'<button data-mode="'+k+'" aria-pressed="'+(k===state.tab)+'">'+pair(zh,en)+'</button>').join('')+'</div><div class="fp-body">'+html+'</div>';
      const demo=el.querySelector('wz-supply-demo');
      if(demo&&demo.isConnected){
        const start=()=>{if(demo.isConnected)demo.start(frames,demoFrame)};
        if(window.WZSupplyArt)start();
        else {
          demo.textContent=label('加载设备模型…','Loading equipment…');
          window.WZModules.requireData(['supply']).then(start).catch(()=>{
            demo.textContent=label('模型暂时无法加载，请查看下方步骤。','Models unavailable. See the steps below.');
          });
        }
      }
      // Defer the full editing tree until it is opened.
      const adjust=el.querySelector('.fp-adjust');
      if(adjust){
        const populate=()=>{
          if(!adjust.querySelector('.fp-bill'))adjust.insertAdjacentHTML('beforeend',editBody);
        };
        if(adjust.open)populate();
        adjust.ontoggle=()=>{
          if(!adjust.isConnected)return;
          state.edit=adjust.open;
          if(adjust.open)populate();
          else adjust.replaceChildren(adjust.querySelector('summary'));
        };
      }
    }
    function calculate(){
      const field=el.querySelector('input');
      if(field)state.target=Math.max(1,Math.min(9999,Math.floor(Number(field.value)||1)));
    }
    el.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      calculate();
      if(b.hasAttribute('data-preview')){
        const player=el.querySelector('wz-supply-demo');
        if(player?.frames?.[b.dataset.preview]){
          player.index=Number(b.dataset.preview);
          player.draw();
          const box=player.getBoundingClientRect();
          if(box.top<130||box.bottom>innerHeight)player.scrollIntoView({block:'center'});
        }
        return;
      }
      if(b.dataset.mode){state.tab=b.dataset.mode;state.edit=false}
      else if(b.hasAttribute('data-edit')){
        const panel=el.querySelector('.fp-adjust');
        panel.open=state.edit=true;panel.scrollIntoView({block:'start'});return
      }
      else if(b.dataset.open){
        state.edit=true;
        const k=b.dataset.open;
        if(state.all){for(const button of el.querySelectorAll('[data-open][aria-expanded=true]'))state.open.add(button.dataset.open);state.all=false}
        state.open.has(k)?state.open.delete(k):state.open.add(k);
      }else if(!b.hasAttribute('data-calculate'))return;
      draw();
    });
    el.addEventListener('change',e=>{
      const key=e.target.dataset.method;
      if(!key)return;
      calculate();
      state.edit=true;
      if(state.tab==='make'){state.single=Number(e.target.value);draw();return}
      const prefix=key.replace(/g$/,'');
      for(const old of state.choice.keys())if(old===prefix||old.startsWith(prefix+'.'))state.choice.delete(old);
      state.choice.set(key,Number(e.target.value));draw();
    });
    el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){calculate();draw()}});
    draw();
  }
  window.SupplyPlan={mount};
})();
