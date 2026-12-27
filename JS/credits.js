/* Local credit information. No request is made until a reader opens an external link. */
(() => {
  'use strict';
  const footer = document.getElementById('guide-credits');
  if (!footer) return;
  const artist = 'gfor14415';
  const teamRecord = {"tasks":["负责图鉴策划、资料整合、内容编排、教程与交互演示。","Plans the guide, brings together and edits source material, and creates tutorials and interactive demonstrations."],"team":["ffdkj 提供并维护原网页版，原署名为「（ '▿ ' ）」。ffdkj 和 davidOfficial2006 共同参与网站部署、紧急维护、问题修复、资料收集与复核及界面适配。","ffdkj, originally credited as “（ '▿ ' ）”, provides and maintains the original web edition. ffdkj and davidOfficial2006 also deploy and maintain the site, fix bugs, collect and verify material, and adapt the interface."],"authors":[{"name":"gfor14415","repo":"https://github.com/ffdkj/DeceasedCraftLllustratedGuide","history":"https://github.com/ffdkj/DeceasedCraftLllustratedGuide/commits?author=gfor14415","work":[["3f6cb5fb440b2031afc92989a2b55077e018304c","物品变体搜索与建筑定位","Item variant search and building lookup"],["1303ad4eae09df06563741158e9788cc11cd01f6","三档难度数值更新","Difficulty values for all three levels"],["0875d9cb2cb28c3a020536e824ec8840922323ac","全站英文翻译功能","English translation across the site"],["532210264090d9a682f29cc228078529e45e1592","首页图片预加载优化","Home page image preloading"]]},{"name":"ffdkj","repo":"https://github.com/ffdkj/DeceasedCraftLllustratedGuide","history":"https://github.com/ffdkj/DeceasedCraftLllustratedGuide/commits?author=ffdkj","work":[["810cfd503ffe9ce4e67a00dbfe8d405e035a931e","网站部署与媒体分发","Site deployment and media delivery"],["a56038a62b59fed2ec0fef1d8ce00049f030027b","怪物区域血量规则复核","Regional monster health checks"],["830a61d2d2d989598cabe8cbf55f8e3ec7eb3c50","弹药图标、数值条和长列表适配","Ammo icons, stat bars and scrolling lists"],["cbd4f1e23aae5ab61b0f43a64b424d3fdcaf25af","改枪台配件兼容与枪托数值修正","Attachment compatibility and stock stats"]]},{"name":"davidOfficial2006","repo":"https://github.com/davidOfficial2006/Deceasedcraft_Atlas","history":"https://github.com/davidOfficial2006/Deceasedcraft_Atlas/commits?author=davidOfficial2006","work":[["6a3b3457eb7321083458fe2ebb613464cd9de812","英文手册、剧情原文与专题页翻译","English handbook, story transcripts and feature pages"],["43edac498779574aeee5f5625bedb7749ccc10bc","配方与战利品图标统一、车库更新","Recipe and loot icons, garage updates"],["793bc88cc2fd6e77c617e38c0db56c1c471709f2","双语资料同步与站内语言联动","Bilingual Markdown and language switching"],["86cca63dd2a72c66aad0167d3d6d0e49a06c412d","详情页、合成提示与英文搜索","Detail views, crafting hints and English search"],["2da3cc72d9546aba0fce363c2bac3cd2824d1af5","图鉴构建、核验与发布","Atlas builds, validation and release"]]}],"edition":["负责 Markdown 数据同步、配方与战利品展示、3D 车库更新、中英文手册、网站语言联动及自动构建发布。","Maintains Markdown sync, recipe and loot views, and the 3D garage. Develops the bilingual handbook, website language integration and automated releases."]};
  const maintainer = teamRecord.authors.find(a => a.name === 'davidOfficial2006');
  const historyOpen = new WeakSet();
  const categories = {
    city: ['区域与建筑', 'Areas & buildings', '城市建筑原作 · C70 等', 'City builds by C70 and other builders',
      '城区与建筑取材于 DeceasedCraft 的建筑模板。整合包建筑师 C70 的代表作包括 C-07 实验室。楼层索引、物资定位与网页渲染由图鉴整理，随机生成结果以存档为准。',
      'The city templates come from DeceasedCraft. C70’s builds include C-07 Laboratory. This guide indexes floors, maps loot and renders the structures. Generated worlds vary.'],
    people: ['居民与生物', 'Residents & creatures', '角色与生物 · 整合包与各模组作者', 'Characters by pack and mod creators',
      '居民、怪物、皮肤、动作与原声来自整合包、相应模组和素材提供者。图鉴整理角色资料、掉落与网页演示。示意模型与模拟动作仅供查阅。',
      'Characters, skins, animations and sounds come from the pack, its mods and contributors. Profiles, drop tables and browser demonstrations are reference material.'],
    equipment: ['装备与枪械', 'Equipment & weapons', '模型与贴图 · TaCZ 及各模组作者', 'Models and textures by TaCZ and other mod authors',
      '枪械、近战武器、护甲与配件的设计、模型和贴图归对应模组与内容包作者。图鉴整理配方与参数，并制作装配和试射演示。',
      'Weapons, armor and attachments come from the respective mods and content packs. The guide presents recipes, statistics, fitting and range simulations.'],
    garage: ['载具与配件', 'Vehicles & parts', '载具原作 · Immersive Vehicles 及内容包作者', 'Vehicles by Immersive Vehicles and content pack creators',
      '车辆、飞机、船只和部件来自 Immersive Vehicles（MTS）及相应内容包。图鉴将安装位、配方、局部特写与驾驶步骤整理成网页演示。',
      'Vehicles and parts come from Immersive Vehicles (MTS) and its content packs. The guide shows mounting points, recipes, close-ups and driving instructions.'],
    industry: ['机器与安防', 'Technology & defense', '方块与界面 · 各科技模组作者', 'Blocks and interfaces by mod creators',
      '方块、机器、物品栏与操作逻辑参考沉浸工程、精致存储、机械动力、SecurityCraft 等模组。图鉴制作分步讲解和交互演示。',
      'Blocks, machines, inventories and controls follow Immersive Engineering, Refined Storage, Create, SecurityCraft and other mods. The guide adds step-by-step explanations and simulations.'],
    story: ['剧情与新闻', 'Stories & news', '剧情原作 · DeceasedCraft 团队', 'Original lore by the DeceasedCraft team',
      '剧情书与设定来自整合包。动画中的对白、镜头和场景编排属于图鉴改编。建筑原作包括 C70 等人的作品，人物皮肤、音乐和音效归各自权利人。',
      'The original lore belongs to the pack. Dialogue, shots and staging were adapted for the guide. Buildings include work by C70 and other builders. Skins and audio retain their own credits.'],
    movement: ['跑酷与操作', 'Movement & controls', '动作参考 · ParCool! 等模组', 'Movement based on ParCool! and other mods',
      '按键、动作和场景参考整合包的跑酷模组、配置与建筑。图鉴制作分步运镜、视角切换和慢放说明。',
      'Key bindings, moves and locations follow the pack’s mods, settings and buildings. The guide adds camera work, view switches and slow motion.'],
    guide: ['图鉴与资料', 'Guide & resources', 'DeceasedCraft · 社区图鉴', 'DeceasedCraft community guide',
      '资料来自整合包、模组、建筑作者和社区贡献者。图鉴整理索引、交叉查询、教程与网页演示。版本差异请以实际游戏为准。',
      'The guide indexes pack, mod and community material and adds cross-references, tutorials and web demonstrations. Check your game version for differences.']
  };
  function section() {
    const [root, page] = (location.hash.split('?')[0].replace(/^#\/?/, '') || 'loot').split('/');
    if (['loot','item'].includes(root) || page === 'buildings') return 'city';
    if (['creatures','monsters','monster','npc'].includes(root)) return 'people';
    if (root === 'gear' || page === 'attachment') return 'equipment';
    if (page === 'story' || page === 'radio') return 'story';
    if (['garage','vehicles','vehicle-audit'].includes(page)) return 'garage';
    if (page === 'parkour') return 'movement';
    if (['machines','machine','tech','build','security'].includes(page)) return 'industry';
    return 'guide';
  }
  const links = [
    ['整合包发布页','Modpack','https://www.curseforge.com/minecraft/modpacks/deceasedcraft'],
    ['建筑师 C70','Builder C70','https://deceasedcraft.wiki.gg/wiki/C70'],
    ['字体 · TakWolf','Font · TakWolf','https://github.com/TakWolf/fusion-pixel-font/blob/master/LICENSE-OFL'],
    ['Allegiance 图鉴仓库','Allegiance repository',maintainer.repo],
    ['署名与许可','Credits and licensing',maintainer.repo+'/blob/main/LICENSE.md'],
    ['原网页版仓库','Original web repository','https://github.com/ffdkj/DeceasedCraftLllustratedGuide/tree/main/public/guide']
  ];
  function language() {
    if (window.WZPrefs) return window.WZPrefs.state.lang;
    try { return localStorage.getItem('wz_lang') || 'zh'; } catch { return 'zh'; }
  }
  function pair(el, zh, en) {
    const lang = language();
    el.replaceChildren();
    for (const [id,txt] of [['zh',zh],['en',en]]) {
      if (lang !== 'both' && id !== lang) continue;
      const part = document.createElement('span');
      part.lang = id === 'zh' ? 'zh-CN' : 'en';
      part.textContent = txt;
      el.append(part);
    }
    return el;
  }
  function node(tag, zh, en) { return pair(document.createElement(tag), zh, en); }
  // Build the commit list only when the reader opens it. Links never fetch in the background.
  function historyPanel(target) {
    const group=document.createElement('div');
    group.className='wz-credit-history';
    const toggle=node('button','Git 协作记录','Selected Git commits');
    toggle.type='button';
    const mark=document.createElement('span');
    mark.className='wz-history-heading';
    mark.append(...toggle.childNodes);toggle.append(mark);
    const list=document.createElement('div');
    list.className='wz-commit-list';
    list.id=target.closest('#guide-credits')?'wz-credit-log-footer':'wz-credit-log-about';
    toggle.setAttribute('aria-controls',list.id);
    function expand(on){
      if (on) historyOpen.add(target); else historyOpen.delete(target);
      toggle.setAttribute('aria-expanded',String(on));
      list.hidden=!on;
      if(!on||list.childElementCount)return;
      for (const {name,work,repo,history} of teamRecord.authors) {
        const who=document.createElement('a');
        who.className='wz-credit-person';who.href=history;who.target='_blank';who.rel='noopener noreferrer';
        who.textContent=name;
        const rows=document.createElement('ul');
        for(const [sha,cn,eng] of work) {
          const item=document.createElement('li');
          const a=document.createElement('a');
          a.href=repo+'/commit/'+sha;
          a.target='_blank'; a.rel='noopener noreferrer';
          a.append(node('span',cn,eng));
          const id=document.createElement('code');id.textContent=sha.slice(0,7);
          a.append(id);item.append(a);rows.append(item);
        }
        list.append(who,rows);
      }
    }
    toggle.addEventListener('click',()=>expand(list.hidden));
    group.append(toggle,list);
    expand(historyOpen.has(target));
    return group;
  }
  function content(target) {
    const [zh,en,,,body,english] = categories[section()];
    const sources = document.createElement('div');
    sources.className = 'wz-credit-links';
    for (const [cn,eng,href] of links) {
      const a = node('a',cn,eng);
      a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      sources.append(a);
    }
    target.replaceChildren(
      node('strong','Allegiance 版共同开发 · '+artist+' & '+maintainer.name,'Allegiance edition co-developed by '+artist+' & '+maintainer.name),
      node('strong','图鉴主创与项目主导 · '+artist,'Guide creator and project lead · '+artist),
      node('p',...teamRecord.tasks),
      node('strong','Allegiance 版开发与维护 · '+maintainer.name,'Allegiance development and maintenance · '+maintainer.name),
      node('p',...teamRecord.edition),
      node('p',...teamRecord.team), historyPanel(target),
      node('strong',zh,en), node('p',body,english),
      node('p','本图鉴由玩家制作，与 Mojang、Microsoft 及 DeceasedCraft 官方团队无隶属或背书关系。整合包由 TqLxQuanZ 主导。各项素材的权利归原权利人，本仓库暂无统一许可证，各组件沿用原有许可。',
        'An unofficial community guide, unaffiliated with and not endorsed by Mojang, Microsoft or the DeceasedCraft team. TqLxQuanZ leads the modpack. Rights to assets remain with their respective holders. The repository has no project-wide license. Individual components retain their existing licenses.'),
      node('p','补充署名或反馈权属问题时，请向项目维护者提供页面、物品或建筑名称和原始出处。','For attribution corrections, please tell the maintainers the page, item or building name and original source.'), sources);
  }
  const label = footer.querySelector('summary'), box = footer.querySelector('.wz-credit-body');
  const details = footer.querySelector('details');
  details.addEventListener('toggle',()=>{
    if(!details.open && historyOpen.has(box)){historyOpen.delete(box);content(box)}
  });
  function refresh() {
    const [, , cn, en] = categories[section()];
    label.replaceChildren(node('b','非官方图鉴 · 共同开发 · '+artist+' & '+maintainer.name,'Fan guide · Co-developed by '+artist+' & '+maintainer.name), node('span',cn,en), node('strong','来源与署名','Credits'));
    content(box);
    const panel = document.querySelector('#overlay .wz-credit-body');
    if (panel) content(panel);
  }
  window.addEventListener('hashchange', () => { details.open=false; historyOpen.delete(box); refresh(); });
  window.addEventListener('wz-display',refresh);
  document.addEventListener('click', e => {
    const action = e.target.closest?.('[data-action]')?.dataset.action;
    if (action === 'toggle-lang') refresh();
    if (action !== 'about') return;
    const body = document.querySelector('#overlay:not([hidden]) .sheet-body');
    if (!body || body.querySelector('.wz-credit-body')) return;
    const panel = document.createElement('section');
    panel.className = 'wz-credit-body';
    panel.setAttribute('data-no-translate','');
    content(panel); body.prepend(panel);
  });
  refresh();
})();
