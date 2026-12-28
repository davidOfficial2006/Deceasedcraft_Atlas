// The host serves versioned scripts, including inside its opaque-origin sandbox.
(() => {
  'use strict';
  const base = new URL('.',document.currentScript.src);
  const dialog = document.createElement('dialog');
  dialog.id = 'wzm';
  dialog.setAttribute('aria-label','生存手册 / Survival handbook');
  dialog.innerHTML = '<header><button data-act="back" aria-label="返回">←</button><strong>生存手册</strong><span></span><button data-act="download">下载 MD</button><button data-act="close" aria-label="关闭">×</button></header><div class="wzm-body"><aside><select aria-label="资料版本"><option value="中文版">5.11.23 · 中文</option><option value="English">5.11.23 · English</option></select><input type="search" placeholder="搜索名称、物品 ID 或章节" aria-label="搜索手册"><div class="wzm-list"></div></aside><section><nav><button data-act="prev">‹</button><span></span><button data-act="next">›</button></nav><article tabindex="0"></article></section></div>';
  document.body.appendChild(dialog);
  const el = s=>dialog.querySelector(s), article=el('article'), version=el('select'), search=el('input'), list=el('.wzm-list');
  const data=new Map(), indexes={}, loads=new Map(), history=[];
  let docs=[], current=-1, pos=0, pages=[], seq=0, queryId=0;
  const english=()=>version.value==='English';
  const label=(cn,en)=>english()?en:cn;
  const path=i=>docs[i][0], name=i=>path(i).split('/').pop().slice(0,-3);
  const short={中文版:'cn',English:'en',网页版资料:'old'};
  window.WZManual={
    catalog:d=>{docs=d},
    openArchive:lang=>open({dataset:{language:lang},hasAttribute:k=>k==='data-archive'}).catch(problem),
    index:(group,rows)=>{indexes[group]=rows},
    page:(i,s)=>{data.set(i,s)}
  };
  function load(file){
    if(!loads.has(file))loads.set(file,new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.src=new URL(file,base);
      tag.onload=()=>{tag.remove();resolve()};
      tag.onerror=()=>{loads.delete(file);tag.remove();reject(new Error(file))};
      document.head.appendChild(tag);
    }));
    return loads.get(file);
  }
  function problem(err){
    article.textContent=label('手册载入失败，请重试。','Could not load the handbook. Please retry.')+' '+err.message;
  }
  function buttons(rows){
    list.replaceChildren();
    rows.forEach(([i,title,at])=>{
      const b=document.createElement('button');
      b.textContent=title;
      b.className=i===current?'wzm-selected':'';
      if(at){
        const note=document.createElement('small');note.textContent=name(i);b.append(note);
      }
      b.onclick=()=>visit(i,at);
      list.append(b);
    });
    list.scrollLeft=0;list.scrollTop=0;
    if(!rows.length)list.textContent=label('未找到相关条目','No results');
  }
  function byVersion(){
    return docs.map((x,i)=>i).filter(i=>path(i).startsWith(version.value+'/'));
  }
  async function find(){
    const id=++queryId, group=version.value, q=search.value.toLowerCase().trim();
    const chapters=byVersion().filter(i=>path(i).toLowerCase().includes(q)).map(i=>[i,name(i)]);
    if(!q){buttons(chapters);const active=list.querySelector('.wzm-selected');if(active){list.scrollTop=active.offsetTop-list.offsetTop;list.scrollLeft=active.offsetLeft-list.offsetLeft}return}
    await load('search-'+short[group]+'.js');
    if(id!==queryId)return;
    const idQuery=q.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    const archived=i=>/(?:小黑屋|Black Room)\.md$/.test(path(i));
    const hits=indexes[group].filter(row=>archived(row[0])===archived(current)).filter(row=>row[1].toLowerCase().includes(q)||idQuery&&row[2].startsWith('k-')&&row[2].includes(idQuery));
    const exact=hits.filter(x=>x[1].toLowerCase()===q);
    const rows=[...exact,...chapters,...hits.filter(x=>!exact.includes(x))];
    buttons(rows.slice(0,150));
    if(rows.length>150)list.append(label('结果较多，请缩小搜索范围。','Refine your search for more results.'));
  }
  // Keep complete table rows and repeat their headers across pages.
  function split(raw){
    pages=[];
    // Resolve paths relative to the chapter, just as a Markdown editor does.
    const body=raw;
    let chunk='', table='', fence=false;
    const lines=body.split('\n');
    for(let j=0;j<lines.length;j++){
      let l=lines[j];
      if(/^(\x60\x60\x60|~~~)/.test(l))fence=!fence;
      const row=l.startsWith('|');
      if(!row)table='';
      if(!fence&&chunk.length>22000&&((row&&table)||l.startsWith('<a id=')||/^#{2,4} /.test(l)&&!chunk.trimEnd().endsWith('</a>')||!l&&chunk.length>50000)){
        pages.push(chunk);chunk=table;
      }
      if(row&&/^\|\s*:?-+/.test(lines[j+1]||''))table=l+'\n'+lines[j+1]+'\n';
      chunk+=l+'\n';
    }
    if(chunk.trim()||!pages.length)pages.push(chunk);
  }
  function display(p,at='',scroll=0){
    pos=Math.max(0,Math.min(p,pages.length-1));
    const src=pages[pos];
    const html=window.marked.parse(src,{gfm:true});
    const safe=window.DOMPurify.sanitize(html,{
      ALLOWED_TAGS:['p','br','em','strong','h1','h2','h3','h4','h5','h6','a','code','blockquote','ul','ol','li','table','thead','th','tbody','tr','td','pre','del','hr','img','details','summary','sup','sub'],
      ALLOWED_ATTR:['href','id','src','alt','title','align','start'],ALLOW_DATA_ATTR:false,RETURN_DOM_FRAGMENT:true
    });
    safe.querySelectorAll('img').forEach(img=>{
      const rel=img.getAttribute('src')||'';
      if(!/^(?:\.\.\/)+Images\/[^?#]+\.webp$/i.test(rel)){img.remove();return}
      const chapter=new URL('../Markdown/'+path(current),document.baseURI);
      const url=new URL(rel,chapter);
      if(!url.href.startsWith(new URL('../Images/',document.baseURI).href)){img.remove();return}
      img.src=url.href;img.loading='lazy';img.decoding='async';
    });
    safe.querySelectorAll('table').forEach(t=>{
      const wrap=document.createElement('div');wrap.className='wzm-table';t.replaceWith(wrap);wrap.append(t);
    });
    if (window.AtlasLocale?.locked) {
      const other = english() ? '中文版/' : 'English/';
      for (const link of safe.querySelectorAll('a[href]')) {
        const url = new URL(link.getAttribute('href'),'https://manual.invalid/'+path(current));
        if (decodeURI(url.pathname).startsWith('/'+other)) link.remove();
      }
    }
    if(/(?:小黑屋|Black Room)\.md$/.test(path(current))){
      const link=document.createElement('a');
      link.href='#/blackroom/effects';
      link.textContent=english()?'Status effects · Disabled or unavailable in survival ›':'状态效果 · 已关闭或常规生存不触发 ›';
      safe.querySelector('h1')?.after(link);
    }
    article.replaceChildren(safe);
    el('nav span').textContent=name(current)+'   ·   '+(pos+1)+' / '+pages.length;
    el('[data-act=prev]').disabled=pos===0;
    el('[data-act=next]').disabled=pos===pages.length-1;
    el('[data-act=back]').disabled=!history.length;
    article.scrollTop=scroll;
    if(at){
      let target;
      if(at.startsWith('@')){
        const needle=at.slice(1).replace(/^#+\s*|^- |\*\*/g,'').slice(0,28);
        target=[...article.querySelectorAll('h2,h3,h4,li')].find(n=>n.textContent.includes(needle));
      }else target=article.querySelector('#'+CSS.escape(at));
      if(target){
        const box=target.closest('tr')||target;
        article.scrollTop+=box.getBoundingClientRect().top-article.getBoundingClientRect().top-10;
      }
    }
  }
  async function visit(i,at='',back=null){
    if(!docs[i])return;
    const ticket=++seq;
    try{
      const prior=current<0?null:[current,pos,article.scrollTop];
      await Promise.all([load('marked.js'),load('purify.js'),load('page/'+i+'.js')]);
      if(seq!==ticket||!dialog.open)return;
      if(prior&&!back){history.push(prior);if(history.length>60)history.shift()}
      current=i;
      if(version.value!==path(i).split('/')[0]){version.value=path(i).split('/')[0];search.value=''}
      el('strong').textContent=label('生存手册','Survival handbook');
      el('[data-act=download]').textContent=label('下载 MD','Save MD');
      el('header span').textContent=version.options[version.selectedIndex].text;
      search.placeholder=label('搜索名称、物品 ID 或章节','Name, item ID or chapter');
      split(data.get(i));
      const p=at?pages.findIndex(chunk=>chunk.includes(at.startsWith('@')?at.slice(1):'id="'+at+'"')):0;
      display(back?back[1]:p,at,back?back[2]:0);
      // Bound retained chapter strings, including their embedded image dictionaries.
      for(const key of data.keys())if(data.size>4&&key!==i){data.delete(key);loads.delete('page/'+key+'.js')}
      find().catch(problem);
    }catch(e){if(seq===ticket)problem(e)}
  }
  async function open(trigger){
    if(!dialog.open)dialog.showModal();
    search.value='';
    version.value=(window.AtlasLocale?.lang || trigger.dataset.language)==='en'?'English':'中文版';
    version.hidden=!!window.AtlasLocale?.locked;
    await load('catalog.js');
    let target=byVersion()[0],at='';
    if(trigger.hasAttribute('data-archive')){
      target=byVersion().find(i=>/(?:小黑屋|Black Room)\.md$/.test(path(i)));
    }else if(trigger.dataset.manual){
      const key='k-'+trigger.dataset.manual.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
      await load('search-'+short[version.value]+'.js');
      const row=indexes[version.value].find(x=>x[2]===key);
      if(row){target=row[0];at=key}
      else search.value=window.AtlasLocale?.translate(trigger.dataset.query||'')||trigger.dataset.query||'';
    }
    await visit(target,at);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-manual]');
    if(b){e.preventDefault();e.stopPropagation();open(b).catch(problem)}
  },true);
  dialog.addEventListener('close',()=>{seq++;queryId++;history.length=0;current=-1;pages=[];article.replaceChildren();list.replaceChildren()});
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  version.onchange=()=>{search.value='';visit(byVersion()[0])};
  search.oninput=()=>find().catch(problem);
  dialog.onclick=e=>{
    e.stopPropagation();
    const a=e.target.closest('a[href]');
    if(a){
      e.preventDefault();
      const href=a.getAttribute('href');
      if(href==='#/blackroom/effects'){dialog.close();location.hash=href;return}
      if(href.startsWith('../../HTML/index.html#/world/garage/')){
        const route=href.slice(href.indexOf('#'));
        if(/^#\/world\/garage\/[\w.-]+%3A[\w.-]+\?skin=\d+$/i.test(route)){
          dialog.close();
          location.hash=route;
        }
        return;
      }
      if(/^https?:\/\//i.test(href)){window.open(href,'_blank','noopener,noreferrer');return}
      const url=new URL(href,'https://manual.invalid/'+path(current));
      const index=docs.findIndex(([p])=>p===decodeURIComponent(url.pathname.slice(1)));
      if(index>=0)visit(index,decodeURIComponent(url.hash.slice(1)));
      return;
    }
    switch(e.target.closest('[data-act]')?.dataset.act){
      case 'close':dialog.close();break;
      case 'prev':display(pos-1);break;
      case 'next':display(pos+1);break;
      case 'back':{const back=history.pop();if(back)visit(back[0],'',back);break}
      case 'download':{
        if(current<0)return;
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([data.get(current)],{type:'text/markdown;charset=utf-8'}));
        link.download=name(current)+'.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
      }
    }
  };
})();
