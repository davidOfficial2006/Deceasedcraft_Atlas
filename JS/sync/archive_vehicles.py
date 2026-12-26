"""Verified absent vehicle packs. Archive records without deleting model assets."""
import re
from urllib.parse import quote

START='<!-- vehicle-archive:start -->'
END='<!-- vehicle-archive:end -->'


def archive_vehicles(md,docs,db,items,texts,excluded,audit):
    policy=md/'数据源/人工/载具归档.md'
    prefixes=set()
    if policy.exists():
        for line in policy.read_text(encoding='utf-8-sig').splitlines():
            code=re.match(r'^\| `([a-z0-9_]+)` \|',line)
            if code:prefixes.add(code[1])
    # If an updated export contains this pack, don't silently hide current vehicles.
    for ns in sorted(prefixes.copy()):
        if any(k.startswith('mts:'+ns+'.') for k in items):
            audit.note('归档包已重新出现',ns,'载具','已解除该命名空间的隐藏，请重新核验归档规则')
            prefixes.remove(ns)
    def retired(k):
        return k.partition(':')[0] in prefixes
    guide=db['guides']
    garage=db['garage']
    cards=[v for v in guide['vehicles'] if retired(v['id'])]
    garage['archived']=[v for v in garage['items'] if retired(v['id'])]
    garage['items']=[v for v in garage['items'] if not retired(v['id'])]
    guide['vehicles']=[v for v in guide['vehicles'] if not retired(v['id'])]
    parked={v['id']:v for v in garage['archived']}
    audit.counts['已归档载具卡片']=len(cards)
    audit.counts['已归档车库配置（与卡片有重合）']=len(parked)
    links=garage['match']
    garage['match']={k:v for k,v in links.items() if not retired(k) and not retired(v[0])}
    for v in cards:
        texts.pop(('vehicles',v['id']),None)
        excluded.add('mts:'+v['id'].replace(':','.',1))
    # Some removed vehicle recipes reference a paint-specific ID.
    for k in db['craft']['recipes']:
        if any(k.startswith('mts:'+v['id'].replace(':','.',1)+'_') for v in cards):
            excluded.add(k)
    pages={}
    for lang,path in [('zh','中文版/小黑屋.md'),('en','English/Black Room.md')]:
        zh=lang=='zh'
        lines=[START,'## 5.11.23 已下架载具' if zh else '## Vehicles absent from 5.11.23','',
               '本版未安装对应载具包。旧版模型仅供查看，不能据此判断生存模式可以获得。' if zh else
               'These packs are absent from this build. Archived models are for reference only.','',
               '| 载具 | 来源 | 历史模型 |' if zh else '| Vehicle | Pack | Archived model |',
               '|---|---|---|']
        used=set()
        def add(name,k,model,skin=0):
            label='无对应模型' if zh else 'No model'
            if model in parked:
                used.add(model)
                url='../../HTML/index.html#/world/garage/'+quote(model,safe='')+f'?skin={skin}'
                label='['+('查看 3D' if zh else 'View 3D')+']('+url+')'
            pack='Q.M.P' if k.startswith('qmp_') else 'MTS Official Combat Pack'
            anchor='k-archive-'+k.replace(':','-').replace('_','-')
            title=name.replace('|','&#124;') if zh else k.partition(':')[2].replace('_',' ')
            lines.append(f'| <a id="{anchor}"></a>**{title}**<br>`{k}` | {pack} | {label} |')
        for v in sorted(cards,key=lambda v:v['id']):
            k=v['id']
            add(v['name'],k,*links.get(k,[k,0]))
        for model in sorted(parked.keys()-used):
            add(parked[model]['title'],model,model)
        lines.extend([END,''])
        text=docs[path]
        if START in text and END not in text:raise ValueError(path+' 的载具归档标记不完整')
        text=re.sub(re.escape(START)+r'.*?'+re.escape(END)+r'\n*','',text,flags=re.S)
        if cards or parked:
            pos=text.find('\n## ')
            if pos<0:pos=len(text)
            text=text[:pos]+'\n'+'\n'.join(lines)+text[pos:]
        if docs[path]!=text:pages[path]=text
        docs[path]=text
    return pages
