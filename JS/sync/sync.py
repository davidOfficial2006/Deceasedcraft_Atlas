"""Build interactive data and offline chapters from the Markdown tree. Python 3.10+."""
import argparse, collections, hashlib, json, os, re, sys, time, zipfile
from pathlib import Path
from interactive import load_interactive, place_containers, render_craft
from archive_vehicles import archive_vehicles
from schema import load, rows, GROUPS, key, apply_values, update_difficulty, dump, export_docs, GUN, ATTRS

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LANG = ('中文版', 'English')
REPORT = '未匹配清单.md'


def read(p):
    return p.read_text(encoding='utf-8-sig')


def slug(k):
    return 'k-' + re.sub('[^a-z0-9]+','-',k.lower()).strip('-')


class Audit:
    def __init__(self):
        self.issues = collections.defaultdict(set)
        self.counts = collections.Counter()

    def note(self, group, ident, name, reason):
        self.issues[group].add((str(ident), str(name), reason))

    def render(self):
        out = ['# 图鉴同步核对表', '', '[查看载具归档和怪物核验依据](Markdown/数据源/人工/载具归档.md)', '', '每次同步自动重建。缺少对应模型或交互页面的条目仍可在手册中查阅。未确认的 ID 不按相似名称强行绑定。', '',
               '| 检查项 | 数量 |','|---|---:|']
        for group,n in self.counts.items():
            out.append(f'| {group} | {n} |')
        out.extend(['','## 需要核对',''])
        for group, entries in self.issues.items():
            out.append(f'- [{group}](#{group})（{len(entries)}）')
        for group, entries in self.issues.items():
            out.extend(['',f'## {group}','','| ID 或位置 | 名称 | 原因 |','|---|---|---|'])
            for ident,name,why in sorted(entries):
                line = [v.replace('|','&#124;').replace('\n',' ').replace('<','&lt;') for v in (ident,name,why)]
                out.append('| `%s` | %s | %s |' % tuple(line))
        return '\n'.join(out)+'\n'


def chapters(md):
    docs={}
    for lang in LANG:
        for p in sorted((md/lang).rglob('*.md')):
            docs[p.relative_to(md).as_posix()]=read(p)
    for catalog in ('中文版/00 目录.md','English/00 Contents.md'):
        if not docs.get(catalog,'').strip():
            raise ValueError('缺少目录 '+catalog)
    return docs


def index_ids(items):
    ids={}
    for k in items:
        a=slug(k)
        ids[a]=k if a not in ids else None
    return ids


def project_stats(docs, stats, base, audit):
    # Direct edits of a chapter are accepted when the structured source is still unchanged.
    # Non-default structured values have priority, including on re-runs.
    for kind, fields in (('怪物',list(ATTRS)),('枪械',list(GUN))):
        refs=stats[kind]
        for lang in LANG:
            for path in docs:
                if not path.startswith(lang+'/') or not path.endswith(('03 怪物.md','03 Monsters.md','01 枪械.md','01 Guns.md')):
                    continue
                def render(block):
                    text=block[0]
                    if kind=='怪物':
                        id_match=re.search(r'`([\w.-]+:[\w./-]+)`',text)
                        if not id_match or not block[1].startswith('k-mob-'):return text
                        ident=id_match[1]
                        pattern=r'(?m)^- \*\*(?:属性|Stats)\*\*.*$'
                        slots=['hp','attack','easy','hard','armor','moveSpeed','followRange']
                    else:
                        id_match=re.search(r'`GunId=([^`]+)`',text)
                        if not id_match:return text
                        ident='gun:'+id_match[1]
                        pattern=r'(?m)^\| [\d.]+ \| ×.*$'
                        slots=['damage','headshot','armorIgnore','rpm','mag','range','reloadTactical','reloadEmpty','weight']
                    if ident not in refs:return text
                    values=refs[ident]
                    original=base[kind].get(ident,{})
                    def replace_line(line):
                        numbers=list(re.finditer(r'\d+(?:\.\d+)?',line[0]))
                        if len(numbers)!=len(slots):return line[0]
                        result=line[0]
                        for field,n in zip(slots,numbers):
                            if field not in values:continue
                            v=float(n[0])
                            prev=original.get(field)
                            if v!=prev and values[field]==prev and prev is not None:
                                if field in ('rpm','mag') and not v.is_integer():
                                    raise ValueError(f'{path} {ident} {field} 必须为整数')
                                values[field]=int(v) if v.is_integer() else v
                            elif v!=values[field] and v!=prev:
                                audit.note('章节和数据表冲突',ident,field,'优先采用数据表，中文章节优先于英文。')
                        overrides=dict(values)
                        if kind=='怪物' and 'attack' in values and values['attack']!=original.get('attack'):
                            x=values['attack']
                            overrides.update(easy=min(x,x/2+1),hard=x*1.5)
                        for field,n in reversed(list(zip(slots,numbers))):
                            if field in overrides and float(n[0])!=overrides[field]:
                                result=result[:n.start()]+str(overrides[field])+result[n.end():]
                        return result
                    return re.sub(pattern,replace_line,text,count=1)
                docs[path]=re.sub(r'(?ms)^<a id="(k-(?:mob|gun)-[^"]+)"></a>.*?(?=^<a id=|\Z)',render,docs[path])


def sync_cards(db, stats, items, texts, excluded, audit):
    guide=db['guides']
    bench=db['gunsmith']
    bonuses=json.loads(Path(__file__).with_name('melee-headshots.json').read_text('utf8'))
    hits=set()
    mapped=collections.defaultdict(set)
    ids={slug(k).removeprefix('k-'):k for k in stats['怪物']}
    def name(k, old):
        return items[k][0] if k in items and items[k][0] else old
    def gun(row,k):
        row['name']=name(k,row['name'])
        apply_values(row,stats['枪械'].get(k,{}))
        if 'ammoName' in row:
            row['ammoName']=name('ammo:'+row['ammo'],row['ammoName'])
    for group in GROUPS:
        kept=[]
        for row in guide.get(group,[]):
            ident=str(row['id'])
            k=key(group,row)
            if group=='monsters':
                k=row.get('handbookId') or ids.get(slug(ident.removeprefix('ent_'))[2:])
                if k:row['handbookId']=k
            if k in excluded:continue
            kept.append(row)
            ref=(group,ident)
            hits.add(ref)
            text=texts.get(ref,{})
            row.update(text)
            if group=='monsters':
                if 'behavior' in text:row['desc']=text['behavior']
                if k not in stats['怪物']:
                    audit.note('网页怪物缺少数值',ident,row['name'],'没有对应实体属性行，保留原展示值')
                else:
                    mapped['怪物'].add(k)
                    values=stats['怪物'][k]
                    row.update(values)
                    if 'attack' in values:row['damage']=values['attack']
            elif group=='guns':
                gun(row,k)
                mapped['枪械'].add(k)
                if k not in stats['枪械']:audit.note('网页枪械缺少数值',k,row['name'],'枪械表中没有该 ID')

            elif group=='armor':
                for piece in row.get('pieces',[]):
                    gear=piece['id']
                    piece['name']=name(gear,piece['name'])
                    mapped['装备'].add(gear)
                    if gear in items and items[gear][3] is not None:piece['durability']=items[gear][3]
                    for src,dst in [('generic.armor','armor'),('generic.armor_toughness','toughness')]:
                        if src in stats['装备'].get(gear,{}):piece[dst]=stats['装备'][gear][src]
                for field in ('armor','toughness'):
                    if field in row.get('armorStats',{}):
                        row['armorStats'][field]=sum(p.get(field) or 0 for p in row['pieces'])
            elif group=='melee':
                # Apocalypse Patches HEADSHOT_DATA defaults to 1. KubeJS uses addition.
                # Missing script entries are unverified, including tools and shields.
                row['headshot']=round(1+bonuses[k],4) if k in bonuses else None
                mapped['装备'].add(k)
                for src,dst,offset in [('generic.attack_damage','damageValue',1),('generic.attack_speed','speedValue',4)]:
                    if src in stats['装备'].get(k,{}):row[dst]=round(stats['装备'][k][src]+offset,4)
            if group not in ('story','npcs','monsters','armor'):
                if k not in items:
                    audit.note('网页卡片缺少物品',k,row.get('name',ident),group+' 没有同 ID 物品，保留原卡片')
                else:
                    _,_,stack,dur,desc,_=items[k]
                    row['name']=name(k,row['name'])
                    if desc and 'description' not in text:row['description']=desc
                    if 'stack' in row and stack is not None:row['stack']=stack
                    if 'durability' in row and dur is not None:row['durability']=dur
        guide[group]=kept
    for group,ident in texts.keys()-hits:
        audit.note('网页文案没有目标',ident,group,'该卡片不存在或已移除')
    for kind,keys in mapped.items():
        audit.counts[kind+'匹配 ID']=len(keys & stats[kind].keys())
        for k in stats[kind].keys()-keys-excluded:
            audit.note('数据表缺少对应卡片',k,name(k,kind),kind+'表有记录，未找到独立卡片')
    for row in guide['monsterStats']:
        values=stats['怪物'].get(row['id'],{})
        row.update(values)
        if 'attack' in values:
            x=values['attack']
            row.update(easy=min(x,x/2+1),hard=x*1.5)
    for k,ent in db['monsters-difficulty']['entities'].items():
        update_difficulty(ent,stats['怪物'].get(k,{}))
    for group,prefix in [('guns','gun:'),('attachments','att:')]:
        for ident,row in list(bench[group].items()):
            k=prefix+ident
            if k in excluded:
                del bench[group][ident]
            elif group=='guns':gun(row,k)
            else:row['name']=name(k,row['name'])
    for slot,order in bench['attachmentOrder'].items():
        bench['attachmentOrder'][slot]=[a for a in order if a in bench['attachments']]
    bench['counts'].update(guns=len(bench['guns']),attachments=len(bench['attachments']))
    for row in bench['guns'].values():
        if 'fits' in row:row['fits']=[i for i in row['fits'] if i in bench['attachments']]
    garage=db['garage']
    models={x['id']:x for x in garage['items']}
    for v in guide['vehicles']:
        target=garage['match'].get(v['id'],[v['id']])[0]
        if target not in models:
            audit.note('载具没有模型',v['id'],v['name'],'未找到车库模型，保留图文')
        elif target==v['id']:models[target]['title']=v['name']


def sync_loot(db,docs,ids,items,excluded,audit,icons):
    """The original bundle supplies artwork and navigation IDs only."""
    source=next(s for path,s in docs.items() if path.startswith('中文版/02 '))
    layout,section=source.split('## 建筑里的箱子',1)
    data=db['loot']
    regions=data['regions']
    by_id={}
    for region in regions:
        for b in region['buildings']:
            bus=region['id']=='street' and b['name'].endswith('-校车')
            by_id[b['id'].removesuffix('~bus'),bus]=b
            b['parts']=[]
    seen=set()
    parts={}
    floors={}
    drops=set()
    total=0
    for block in section.split('\n#### ')[1:]:
        lines=block.split('\n### ')[0].splitlines()
        title,level,chest=map(str.strip,lines[0].split(' · '))
        path=next(line.strip().strip(chr(96)) for line in lines[1:] if line.strip())
        if path in seen:raise ValueError('重复战利品表 '+path)
        seen.add(path)
        namespace,part,floor,box=path.split('/')
        if namespace!='deceasedcraft:chests':raise ValueError(path)
        suffix=re.fullmatch(r'(multi_.+)_(\d+)',part)
        key=suffix[1] if suffix else part
        bus=floor=='bus'
        building=by_id.get((key,bus))
        if building is None:
            matches=[z for z in regions if any(z['name'] in chunk.splitlines()[0] and '| '+title+' |' in chunk
                      for chunk in layout.split('\n### ')[1:])]
            if len(matches)!=1:raise ValueError('请在 MD 区域表指定唯一建筑位置 '+path)
            building=dict(id=key,name=title,multi=bool(suffix),parts=[])
            matches[0]['buildings'].append(building)
            by_id[key,bus]=building
        if not bus:building['name']=title
        if (part,bus) not in parts:
            node=dict(id=part,part=int(suffix[2]) if suffix else None,floors=[])
            building['parts'].append(node)
            parts[part,bus]=node
        if (part,floor) not in floors:
            node=dict(id='校车' if bus else floor,name=level,containers=[])
            parts[part,bus]['floors'].append(node)
            floors[part,floor]=node
        entries=[]
        kind=re.sub(r'_(?:type_single_|waterlogged_|open_false_|facing_).*|_\d+$','',box)
        block_id=icons['tables'].get(path,icons['blocks'].get(kind))
        floors[part,floor]['containers'].append(dict(id=box,blockId=block_id,name=chest,table=path,items=entries))
        if '未解析出掉落物。' in lines:continue
        if not any(l.startswith('| 物品 |') for l in lines):raise ValueError('缺少表头 '+path)
        for line in lines:
            if not line.startswith('|') or line.startswith(('| 物品 |','|---')):continue
            label,pct,qty,note=map(str.strip,line.strip('|').split('|'))
            link=re.fullmatch(r'\[(.*)\]\(.*#(k-[a-z0-9-]+)\)',label)
            k=ids.get(link[2]) if link else None
            if not k:raise ValueError('物品 ID 不明确 '+path+' '+label)
            if '待核实' in note:
                audit.note('战利品待核实（仅维护者）',path,k,note)
                continue
            if not re.fullmatch(r'\d+(?:\.\d+)?%',pct) or float(pct[:-1])>100:
                raise ValueError(path+' 概率错误 '+pct)
            values=list(map(int,re.findall(r'\d+',qty)))
            if not values:raise ValueError(path+' 数量错误 '+qty)
            entries.append([k,link[1],qty,sum(values)/len(values),float(pct[:-1]),None,None,note,''])
            drops.add(k)
            total+=1
    if not seen or len(seen)!=len(re.findall(r'^(?:\x60)?deceasedcraft:chests/',section,re.M)):
        raise ValueError('战利品路径与容器数量不一致，请检查 MD 标题')
    for z in regions:
        z['buildings']=[b for b in z['buildings'] if b['parts']]
        for b in z['buildings']:
            b['parts'].sort(key=lambda p:p['part'] or 0)
    excluded.difference_update(drops)
    data['meta'].pop('generated',None)
    data['meta'].update(version='5.11.23',regions=len(regions),buildings=sum(len(z['buildings']) for z in regions),
                        parts=len(parts),entries=total,items=len(drops))
    audit.counts['从 MD 重建的战利品容器']=len(seen)
    audit.counts['玩家可见战利品行']=total


def ingredients(text,ids):
    parts=text.split(' + ')
    result=[]
    for part in parts:
        tag=re.search(r'`(#[\w./:-]+)`',part)
        links=re.findall(r'#(k-[a-z0-9-]+)\)',part)
        k=tag[1] if tag else ids.get(links[0]) if len(links)==1 else None
        if not k:return None
        n=re.search(r' ×(\d+)\s*$',part)
        result.append([k,int(n[1]) if n else 1])
    return result


def plain_md(text):
    text=re.sub(r'!?\[([^]]*)\]\([^)]+\)', r'\1', text)
    return re.sub(r'\s+', ' ', text.replace('`','').replace('**','')).strip(' 🆕✏️')

def recipe(line,ids,output_id):
    station,_,body=line.replace('\\|','|').rstrip(' 🆕✏️').partition('：')
    station={'工作台（有序）':'工作台','工作台（无序）':'工作台 · 无序'}.get(station,station)
    rec={'station':station,'source':'Markdown · '+output_id,'m':[]}
    main,_,steps=body.partition('；步骤')
    inputs,arrow,products=main.partition(' → ')
    inputs,_,shape=inputs.partition('，形状 ')
    def parse_part(p):
        tag=re.search(r'`(#[\w./:-]+)`',p)
        links=re.findall(r'#(k-[a-z0-9-]+)\)',p)
        k=tag[1] if tag else ids.get(links[0]) if links else None
        n=re.search(r' ×(\d+)',p)
        return [k,int(n[1]) if n else 1] if k else None
    if station in ('方块掉落','拆解获得'):
        rec['alternative']=True
        parts=inputs.split('、')
    else:
        parts=inputs.split(' + ')
    missing=False
    for part in parts:
        m=parse_part(part)
        if ' mB' in part and not re.search(r'#k-',part) and not shape:
            rec.setdefault('fluids',[]).append(plain_md(part))
        elif m:rec['m'].append(m)
        elif plain_md(part).startswith('oredict:'):
            rec.setdefault('extra',[]).append(plain_md(part))
        elif re.search(r'\d+ mB',part):
            rec.setdefault('fluids',[]).append(plain_md(part))
        else:missing=True
    if shape and 'mB' in inputs:
        rec['fluids']=[plain_md(p)[2:] for p in parts if 'mB' in p]
    if shape and not missing:
        chars=re.findall(r'(?:^| \+ )`(.)` ',inputs)
        match=re.fullmatch(r'`([^`]+)`',shape)
        if match and len(chars)==len(parts):
            # A slash can also be an ingredient symbol. Accept only one count-verified rectangle.
            encoded=match[1]
            sizes=[]
            for width in range(1,len(encoded)+1):
                if (len(encoded)+1)%(width+1):continue
                rows=[encoded[i:i+width] for i in range(0,len(encoded),width+1)]
                if station=='工作台' and max(len(rows),width)>3:continue
                if '/'.join(rows)!=encoded or set(''.join(rows))-set(chars)-set('· '):continue
                grid=[[chars.index(x)+1 if x in chars else 0 for x in row] for row in rows]
                if all(sum(row.count(i) for row in grid)==m[1] for i,m in enumerate(rec['m'],1)):
                    sizes.append(grid)
            if len(sizes)==1:rec['grid']=sizes[0]
    if arrow:
        for product in products.split(' + '):
            pair=parse_part(product)
            if pair and pair[0]==output_id:
                if pair[1]>1 and '%' not in plain_md(products):rec['count']=pair[1]
                break
        if ' + ' in plain_md(products) or '%' in plain_md(products):rec['multiple']=True
    if steps:
        rec['steps']=[]
        rec['baseInputs']=len(rec['m'])
        for step in steps.split(' → '):
            rec['steps'].append(plain_md(step))
            addition=step.split('（中间产物')[0]
            if '加 ' in addition:
                ingredient=parse_part(addition)
                if ingredient:rec['m'].append(ingredient)
    if missing or (shape and not rec.get('grid')) or (station=='工作台' and not rec.get('grid')):
        rec['textOnly']=True
    if rec.get('extra') or rec.get('textOnly') or rec.get('alternative') or rec.get('multiple') or re.search('；|（(?![0-9]+ 种，如)|，(?!形状|如 )|%|mB',plain_md(main)):
        rec['note']=plain_md(main)
    return rec

def sync_recipes(db,docs,ids,items,excluded,audit):
    book=db['craft']
    guide=db['guides']
    cards={key(group,row):row for group in ['guns','ammo','melee','vehicles','defense','trinkets'] for row in guide[group]}
    for outfit in guide['armor']:
        for piece in outfit['recipes']:cards[piece['id']]=piece
    for k,info in items.items():
        if k not in excluded and info[0]:book['names'][k]=info[0]
    for k in excluded:
        book['recipes'].pop(k,None)
        book['names'].pop(k,None)
    previous=book['recipes']
    book['recipes']={}
    anchors={anchor for path,text in docs.items() if path.startswith('中文版/物品/') for anchor in re.findall(r'<a id="(k-[^"]+)"',text)}
    visible={k for k in items if slug(k) in anchors and k not in excluded}
    aliases={}
    for k in sorted(visible):
        if k.startswith(('gun:','ammo:','att:')):
            short=k.split(':',1)[1]
            if short not in items:aliases[short]=k if short not in aliases else None
    book['aliases']={k:v for k,v in aliases.items() if v}
    book['visible']=sorted(visible)
    book['archived']={}
    for k in sorted(previous.keys()-visible-aliases.keys()):
        audit.note('旧网页缺少物品正文（已隔离）',k,book['names'].get(k,k),'无当前 MD 正文，不再沿用旧网页配方')
        if k not in items and k not in excluded and not any(prefix+k in items or prefix+k in excluded for prefix in ('ammo:','att:','gun:')) and not k.startswith('mts:'):
            book['archived'][k]=book['names'].get(k,k)
    excluded.update(items.keys()-visible)
    excluded.update(book['archived'])
    covered=set()
    for path,text in docs.items():
        if not path.startswith('中文版/物品/'):continue
        for block in text.split('<a id="')[1:]:
            k=ids.get(block.split('"',1)[0])
            if not k or k in excluded:continue
            lines=block.splitlines()
            options=[]
            if '/12 ' in path:
                columns=lines[0].split(' | ')
                if len(columns)>=3:
                    options=[s for s in columns[1].split('<br>') if '：' in s and ('#k-' in s or '`#' in s or s.startswith(('Create ','沉浸工程 '))) and
                             not s.startswith(('箱子','任务','商店','怪物','用途','掉落','世界生成'))]
            vehicle=[]
            for i,line in enumerate(lines):
                if k.startswith('mts:') and line.startswith(('  - 基础材料：','  - 变体追加材料：','- **获取**：基础材料：')):
                    vehicle.append(line.split('材料：',1)[1].replace('、',' + '))
                if line.startswith('- **合成**'):
                    if '：' in line:options.append(line.split('：',1)[1])
                    else:
                        for sub in lines[i+1:]:
                            if not sub.startswith('  - '):break
                            options.append(sub[4:])
            if vehicle:options=['载具设计台：'+' + '.join(vehicle)]
            if not options:continue
            covered.add(k)
            parsed=[recipe(x,ids,k) for x in options if x.partition('：')[2].strip() and '配方被禁用' not in x]
            if not parsed:
                if any('：' in x for x in options):audit.note('MD 缺少材料',k,items[k][0],'未展示空配方')
                continue
            for row in parsed:
                if row.get('textOnly'):audit.note('按 MD 原文展示',k,items[k][0],row['station'])
            book['recipes'][k]=parsed
            audit.counts['已映射配方的物品']+=1
    for ident,card in cards.items():
        if 'recipe' not in card:continue
        rr=book['recipes'].get(ident)
        if not rr:
            card['recipe']=None
            continue
        row=rr[0]
        materials=[]
        for mid,n in row['m']:
            tag=mid.startswith('#')
            sample=book['samples'].get(mid,mid) if tag else mid
            materials.append(dict(id='' if tag else mid,tag=mid[1:] if tag else '',iconItem=sample,
                                  name=book['names'].get(mid,book['names'].get(sample,mid)),count=n))
        card['recipe']=dict(row,materials=materials,resultCount=row.get('count',1))


def gun_table(root,db):
    import html
    p=root/'HTML/枪械数据表.html'
    template=read(p)
    rows=[]
    guns=db['gunsmith']['guns']
    def value(x):
        if x is None:return '—'
        if isinstance(x,float):return f'{x:.8g}'
        return html.escape(str(x))
    for row in sorted(guns.values(),key=lambda g:-(g.get('damage') or 0)):
        fields=[row['name'],row['id'],row.get('type'),row.get('damage'),row.get('rpm'),row.get('mag'),
                row.get('ammoName'),round((row.get('armorIgnore') or 0)*100,6),row.get('headshot'),
                row.get('range'),row.get('weight'),'、'.join(row.get('fireModeLabels') or [])]
        rows.append('<tr>'+''.join('<td>'+value(x)+'</td>' for x in fields)+'</tr>')
    if '<tbody>' not in template:raise ValueError('枪械数据表缺少 tbody')
    template=re.sub(r'<tbody>.*?</tbody>',lambda m:'<tbody>'+''.join(rows)+'</tbody>',template,flags=re.S)
    return re.sub(r'<p>[^<]+? · \d+ 把。',f'<p>5.11.23 · {len(rows)} 把。',template,count=1)


def vehicle_data(root,db,items,docs,ids,original,audit):
    # Keep the renderer intact. Only replace the serialized assembly data.
    source=read(root/'JS/data/vehicle-build.js')
    marker='icons,links,unavailable}='
    start=source.index(marker)+len(marker)
    _,end=json.JSONDecoder().raw_decode(source,start)
    data=json.loads(original)
    for k in data['names'].keys() & items.keys():
        if items[k][0]:data['names'][k]=items[k][0]
    for k in data['recipes'].keys() & db['craft']['recipes'].keys():
        options=db['craft']['recipes'][k]
        if len(options)==1 and 'm' in options[0]:
            data['recipes'][k]=options[0]
    materials={}
    for path,body in docs.items():
        if not path.startswith('中文版/物品/10 '):continue
        for b in body.split('<a id="')[1:]:
            k=ids.get(b.split('"',1)[0])
            if not k:continue
            for kind,line in re.findall(r'(基础材料|变体追加材料)：([^\n]+)',b):
                materials[k,kind]=ingredients(line.replace('、',' + '),ids)
    for ident,model in data['models'].items():
        variants=set()
        for paint in model.get('paints',[]):
            k=paint[1]
            if k not in items:continue
            paint[0]=items[k][0] or paint[0]
            base=materials.get((k,'基础材料'))
            if base:variants.add(dump(base))
            extra=materials.get((k,'变体追加材料'))
            if extra:paint[2]=extra
        if len(variants)==1:
            model['base']=json.loads(variants.pop())
            audit.counts['车库基础材料匹配车型']+=1
        elif variants:
            audit.note('车型有多个基础配方',ident,model['title'],'不同涂装的基础材料不一致，保留原模型配置')
    return source[:start]+dump(data)+source[end:]


def english_stories(public, stories):
    # Titles repeat between groups. Use the verified book ID and English chapter,
    # never the page order, which differs between the website and the handbook.
    links=json.loads(read(HERE/'story-links.json'))
    sections={}
    for block in re.split(r'(?m)^## ',public['English/06 Story books.md'])[1:]:
        chapter=block.splitlines()[0]
        for row in re.split(r'(?m)^### ',block)[1:]:
            lines=row.splitlines()
            body='\n'.join(line[1:].lstrip() for line in lines if line.startswith('>')).strip()
            sections[chapter,lines[0]]=body
    result={}
    for entry in stories:
        key=entry['id']
        chapter,title=links[key]
        text=sections.get((chapter,title))
        if not text:raise ValueError(f'Missing English story {key}: {chapter}/{title}')
        result[key]={'title':title,'text':text}
    return result


def compile_site(root):
    md=root/'Markdown'
    audit=Audit()
    docs=chapters(md)
    audit.counts['手册章节']=len(docs)
    controls,texts,stats,items=load(md/'数据源')
    status={k:v for k,_,v,*_ in rows(md/'数据源','获取核验')}
    db,heads={},{}
    with zipfile.ZipFile(HERE/'original.zip') as z:
        for file in z.namelist():
            if file.endswith('.js'):
                name=file[:-3]
                prefix,data=z.read(file).decode().split('=',1)
                heads[name]=prefix+'='
                db[name]=json.loads(data.strip().rstrip(';'))
        aliases=json.loads(z.read('art-map.json'))
        old_items=json.loads(z.read('item-ids.json'))
        original=json.loads(z.read('stats.json'))
    vehicles,tiles=load_interactive(db,heads)
    excluded={k for k,state in status.items() if state=='已移除'} | (old_items.keys()-items.keys())
    for k,(mode,_) in controls.items():
        if k not in items:audit.note('规则没有物品',k,'','物品表没有该 ID')
        if mode=='移除':excluded.add(k)
        if mode=='保留' and k in items:excluded.discard(k)
    for k in old_items.keys()-items.keys():audit.note('物品表已删除',k,old_items[k],'从交互索引移除，请核对手册引用')
    for k in items.keys()-old_items.keys():audit.note('物品表新增',k,items[k][0],'已录入名称索引，请核对章节和模型')
    ids=index_ids(items)
    project_stats(docs,stats,original,audit)
    archive=archive_vehicles(md,docs,db,items,texts,excluded,audit)
    # An exported gun definition alone does not establish a survival source.
    retired_guns=[]
    hidden_guns=set()
    for row in db['guides']['guns']:
        ident=row['id']
        k='gun:'+ident
        mode,note=controls.get(k,('自动',''))
        state=status.get(k)
        if mode=='保留' and k in items:
            continue
        if mode=='移除' or state=='已移除' or k not in items:
            retired_guns.append(['guns','removed',k,row['name'],note or '本版物品表已移除'])
        elif state!='可获取':
            audit.note('枪械获取待核实（玩家端隐藏）',k,row['name'],'未确认正常获取途径，未判定为已删除')
        else:
            continue
        excluded.add(k)
        hidden_guns.add(ident)
        texts.pop(('guns',ident),None)
    audit.counts['玩家端隐藏的待核实枪械']=len(hidden_guns)-len(retired_guns)
    registry=md/'数据源/人工/枪械核验.md'
    if registry.exists():
        for line in read(registry).splitlines():
            if not line.startswith('| gun:'):continue
            key_id,reason=map(str.strip,line.strip('|').split('|'))
            ident=key_id[4:]
            if (ident in hidden_guns or ident in db['gunsmith']['guns'] or
                status.get(key_id)=='可获取' or controls.get(key_id,('自动',))[0]=='保留' or
                any(v is not None for v in stats['枪械'].get(key_id,{}).values())):
                audit.note('归档枪械需要复核',key_id,ident,'出现定义或来源，已暂停旧 ID 归档')
                continue
            excluded.add(key_id)
            retired_guns.append(['guns','unregistered',key_id,ident,reason])
    audit.counts['已归档枪械']=len(retired_guns)
    # Inventory membership is defined by the actual public MD chapters.
    public_ids={ids.get(a) for p,txt in docs.items() if p.startswith('中文版/物品/') for a in re.findall(r'<a id="(k-[^"]+)"',txt)}
    from schema import key as card_id
    missing_cards=[]
    for group in ('ammo','melee','trinkets','armor','defense'):
        keep=[]
        for row in db['guides'][group]:
            ident=card_id(group,row)
            if group=='armor':
                row['pieces']=[p for p in row['pieces'] if p['id'] in public_ids]
                row['recipes']=[p for p in row['recipes'] if p['id'] in public_ids]
                if row['pieces']:ident=row['pieces'][0]['id']
            if ident in public_ids and ident not in excluded:
                keep.append(row)
            else:
                audit.note('分类卡片已隔离',ident,row['name'],group+' · 缺少正常物品章节')
                missing_cards.append((group,ident,row['name']))
        db['guides'][group]=keep
        db['guides']['meta'][group]=len(keep)
    for ident,attachment in db['gunsmith']['attachments'].items():
        if 'att:'+ident not in public_ids:
            excluded.add('att:'+ident)
            missing_cards.append(('guns','att:'+ident,attachment['name']))
    sync_cards(db,stats,items,texts,excluded,audit)
    bench=db['gunsmith']
    if 'shareAtts' in bench:
        bench['shareAtts']=[k if k in bench['attachments'] else None for k in bench['shareAtts']]
    guide=db['guides']
    guide['meta']['guns']=len(guide['guns'])
    for ammo in guide['ammo']:
        ammo['guns']=[ident for ident in ammo.get('guns',[]) if ident not in hidden_guns]
    # Never shift the indices used by existing shared loadout codes.
    bench=db['gunsmith']
    if 'shareGuns' in bench:
        bench['shareGuns']=[k if k in bench['guns'] else None for k in bench['shareGuns']]
    # DCTweaks 5.11.23 Lost Cities palettes. Table overrides disambiguate identical block names.
    icons=json.loads(read(Path(__file__).with_name('container-blocks.json')))
    import copy
    stock=copy.deepcopy(db['loot'])
    sync_loot(db,docs,ids,items,excluded,audit,icons)
    db['loot']=place_containers(stock,db['loot'])
    excluded.update("gun:"+ident for ident in hidden_guns)
    sync_recipes(db,docs,ids,items,excluded,audit)
    anchors=set()
    for path,body in docs.items():
        if path.startswith('中文版/物品/'):
            anchors.update(re.findall(r'<a id="(k-[^"]+)"',body))
    for k,info in items.items():
        if k not in excluded and status.get(k)!='待核实' and slug(k) not in anchors:
            audit.note('物品没有正文章节',k,info[0],'请核对对应手册锚点')
    changes={}
    digest=hashlib.sha256()
    def put(file,value):
        binary=not isinstance(value,str)
        content=value if binary else value.encode('utf8')
        digest.update(file.encode()+b'\0'+hashlib.sha256(content).digest())
        p=root/file
        if p.is_file():
            old=p.read_bytes()
            if old==content or (not binary and old.replace(b'\r\n',b'\n')==content):return
        changes[p]=content

    for path,content in archive.items():
        changes[md/path]=content.encode('utf8')
    # Keep actual removals separate from recipes, dimension rules and unresolved sources.
    room=retired_guns.copy()
    for line in read(md/'数据源/人工/生成限制.md').splitlines():
        if line.startswith('| `'):
            key,label,reason=line.strip('|').split('|')
            room.append(['monsters','spawn',key.strip(' `'),label.strip(),reason.strip()])
    groups={'枪械配件':'guns','枪械':'guns','弹药':'ammo','饰品':'trinkets','护甲':'armor','近战武器':'melee','载具':'vehicles'}
    for line in docs['中文版/小黑屋.md'].splitlines():
        if not line.startswith('| <a'):continue
        match=re.search(r'\*\*(.*?)\*\*<br>`([^`]+)`',line)
        if not match:continue
        name,key=match.groups()
        category,reason=line.split('|',3)[2:]
        reason=reason.rstrip('| ').strip()
        if 'k-archive-' in line:
            model=re.search(r'(#/world/garage/[^)]+)',reason)
            room.append(['vehicles','removed',key,name,category.strip(),model[1] if model else ''])
            continue
        kind='recipe' if '配方被禁用' in reason else 'creative' if '仅限创造' in reason else 'builtIn' if '内置' in reason or '不能拆' in reason else 'unknown'
        if kind=='unknown' or key.startswith('gun:'):continue
        if kind=='recipe':reason='仅配方禁用'
        room.append([groups.get(category.strip(),'other'),kind,key,name,reason.split('<br>')[0]])
    room.extend(['other','noEntry',k,v,'当前版本没有物品正文，已隐藏历史配方'] for k,v in db['craft']['archived'].items() if not any(row[2]==k for row in room))
    known={row[2] for row in room}
    for group,ident,title in missing_cards:
        if ident not in known:
            room.append(['other' if group=='defense' else group,'noEntry',ident,title,'未收录于当前版本正常物品章节'])
            known.add(ident)
    db['guides']['blackRoom']=room
    # Match Object.keys(rows) in recipe-reader.js without opening the cookbook.
    db['guides']['meta']['recipeCount']=len(db['craft']['recipes'])
    for file in ('CSS/jei.css','JS/jei.js','HTML/index.html'):
        if (root/file).is_file():digest.update((root/file).read_bytes())
    for folder,pattern in [('JS','*.js'),('JS/pages','*.js'),('CSS','*.css')]:
        for asset in sorted((root/folder).glob(pattern)):
            if asset.name not in ('sw.js','english.js','app.js'):
                digest.update(asset.name.encode()+hashlib.sha256(asset.read_bytes()).digest())
    for name,obj in db.items():
        put('JS/data/'+name+'.js',render_craft(obj,tiles) if name=='craft' else heads[name]+dump(obj)+';')
    put('JS/data/quick-craft.js',render_craft(db['craft'],tiles,db['guides']))
    put('HTML/枪械数据表.html',gun_table(root,db))
    put('JS/data/vehicle-build.js',vehicle_data(root,db,items,docs,ids,vehicles,audit))
    app=read(root/'JS/app.js')
    if not app.startswith('const wzExcluded=new Set('):
        raise ValueError('JS/app.js 缺少移除名单标记')
    put('JS/app.js','const wzExcluded=new Set('+dump(sorted(excluded))+');\n'+app.split('\n',1)[1])
    names={}
    def cache(file,body):
        if file in ('manual/search-cn.js','manual/search-en.js'):
            rows=json.loads(body.split(',',1)[1].strip()[:-2])
            names[file[-5:-3]]={key:label.split(' · ')[0] for _,label,key in rows if key.startswith('k-')}
        if file.endswith('.js') and not file.endswith('search-old.js'):put('JS/'+file,body)
    # Keep editorial review queues out of both language indexes and portable pages.
    public=docs.copy()
    for path,text in docs.items():
        if path.endswith(('小黑屋.md','Black Room.md')):
            text=re.split(r'\n## (?:待核实|Unverified survival sources)',text)[0]
        public[path]='\n'.join(l for l in text.split('\n') if not (l.startswith('|') and ('待核实' in l or 'unverified' in l.lower())))
    for name,directory,heading in [('中文版/小黑屋.md','中文版/00 目录.md','小黑屋'),('English/Black Room.md','English/00 Contents.md','Black Room')]:
        count=sum(line.startswith('| <a ') for line in public[name].splitlines())
        public[directory]=re.sub(r'(?m)^(\| \['+heading+r'\].+?\| )\d+ ',lambda m:m[1]+str(count)+' ',public[directory])
        for path in (name,directory):
            public[path]=re.sub('这里收录数据缺失.*|小黑屋收录数据异常.*','小黑屋收录已下架载具、仅限创造或指令的物品及内置配件。',public[path])
            public[path]=re.sub('Entries with incomplete data.*|The Black Room lists incomplete.*','The Black Room lists retired vehicles, creative-only items and built-in parts.',public[path])
    export_docs(public,cache)
    # Join by stable entry anchors and loot table paths, never document order.
    translations={}
    def pair(cn,en):
        if cn and en and re.search('[一-龥]',cn) and not re.search('[一-龥]',en):
            translations.setdefault(cn,en)
    for key,label in names['cn'].items():
        pair(label,names['en'].get(key))
    def boxes(text):
        return {k:h.split(' · ') for h,k in re.findall(r'^#### (.+)\n+\x60(deceasedcraft:chests/[^\x60]+)\x60',text,re.M)}
    eng=boxes(public['English/02 Map and buildings.md'])
    for key,fields in boxes(public['中文版/02 地图与建筑.md']).items():
        if key in eng and len(fields)==len(eng[key]):
            for cn,en in zip(fields,eng[key]):pair(cn,en)
    for group in ['monsters','npcs','armor','trinkets','melee','guns','vehicles']:
        for o in db['guides'][group]:pair(o.get('name'),o.get('en'))
    extra=json.loads(read(HERE/'english-text.json'))
    stories=english_stories(public,db['guides']['story'])
    for path,body in public.items():
        if path.startswith('English/') and re.search('[一-龥]',body):
            raise ValueError('Untranslated English chapter: '+path)
    put('JS/english.js','window.AtlasEnglish='+dump(dict(sorted((extra|translations).items())))+
        ';\nwindow.AtlasStories='+dump(stories)+';')
    digest.update((root/'JS/locale.js').read_bytes())
    from urllib.parse import unquote
    import posixpath
    pics={}
    for path,text in docs.items():
        if not path.startswith('中文版/物品/'):continue
        for block in text.split('<a id="')[1:]:
            icon_id=ids.get(block.split('"',1)[0])
            m=re.search(r'!\[[^\]]*\]\(([^)]+\.webp)\)',block.split('`')[0])
            if not m or not icon_id:continue
            fn=posixpath.normpath(posixpath.join('Markdown',posixpath.dirname(path),unquote(m[1])))
            if fn.startswith('Images/') and (root/fn).is_file():pics[icon_id]='../'+fn
    for path,text in docs.items():
        if not path.startswith('中文版/物品/'):continue
        for raw,tag in re.findall(r'!\[[^\]]*\]\(([^)]+/tags/[^)]+\.webp)\)[^!+\n|]*?`(#[\w./:-]+)`',text):
            if tag in pics:continue
            fn=posixpath.normpath(posixpath.join('Markdown',posixpath.dirname(path),unquote(raw)))
            if fn.startswith('Images/') and (root/fn).is_file():pics[tag]='../'+fn
    old_art=json.loads(read(root/'JS/manual/art.js').split('=',1)[1].strip().rstrip(';'))
    # Archived blocks can still be loot containers. Include their art without listing the items.
    for block in set(icons['blocks'].values()) | set(icons['tables'].values()):
        if block not in pics:
            fn='Images/'+block.replace(':','/icons/')+'.webp'
            if (root/fn).is_file():pics[block]='../'+fn
    old_art.update(pics)
    put('JS/manual/art.js','window.WZItemArt='+dump(dict(sorted(old_art.items())))+';')

    # The beta ships model renders in Images/web. MD overrides remain under Images/<mod>.
    for old,source in sorted(aliases.items()):
        if (root/'Images/web'/old.removeprefix('images/')).exists():continue
        p=root/'Images'/source.removeprefix('assets/')
        if p.is_file():put('Images/web/'+old.removeprefix('images/'),p.read_bytes())
        else:audit.note('缺少图片',source,old,'保留现有网页图片')
    put(REPORT,audit.render())
    sw=read(root/'JS/sw.js')
    version=digest.hexdigest()[:16]
    put('JS/sw.js',re.sub(r'const CACHE = PREFIX \+ "[^"]+";',f'const CACHE = PREFIX + "guide-md-{version}";',sw,count=1))
    put('HTML/sw.js',f"importScripts('../JS/sw.js?v={version}');\n")
    return changes,audit,version


def atomic(path,content):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_name('.'+path.name+f'.{os.getpid()}.tmp')
    try:
        tmp.write_bytes(content)
        for i in range(6):
            try:os.replace(tmp,path);return
            except PermissionError:
                if i==5:raise
                time.sleep(.2*(i+1))
    finally:
        tmp.unlink(missing_ok=True)


def publish(changes):
    backup={}
    try:
        for path,data in changes.items():
            backup[path]=path.read_bytes() if path.exists() else None
            atomic(path,data)
    except BaseException:
        for path,old in reversed(backup.items()):
            if old is None:path.unlink(missing_ok=True)
            else:atomic(path,old)
        raise

def signature(root):
    records=[]
    for name in (*LANG,'数据源'):
        for p in sorted((root/'Markdown'/name).rglob('*.md')):
            stat=p.stat()
            records.append((p,stat.st_mtime_ns,stat.st_size))
    return records


def run(root,check=False):
    before=signature(root)
    changes,audit,version=compile_site(root)
    if signature(root)!=before:raise ValueError('编辑尚未结束，稍后重试')
    if check and changes:
        raise ValueError('以下文件需要同步：'+', '.join(str(p.relative_to(root)) for p in changes))
    if not check:publish(changes)
    print(time.strftime('%H:%M:%S'), '同步完成',version,'· 更新',len(changes),'个文件 · 详见',REPORT,flush=True)
    return signature(root) if any(p.suffix==".md" and p.name!=REPORT for p in changes) else before,version


def preview(root,port):
    import http.server, threading
    class PreviewServer(http.server.ThreadingHTTPServer):
        request_queue_size=64

    class Handler(http.server.SimpleHTTPRequestHandler):
        protocol_version='HTTP/1.1'
        timeout=15

        def __init__(self,*args,**kwargs):
            super().__init__(*args,directory=str(root),**kwargs)

        def log_message(self,*args): pass

        def handle(self):
            try:super().handle()
            except ConnectionError:pass

        def end_headers(self):
            self.send_header('Cache-Control','no-store')
            super().end_headers()

        def list_directory(self,path):
            self.send_error(404)

        def send_head(self):
            from io import BytesIO
            if self.path=='/':
                self.send_response(302)
                self.send_header('Content-Length','0')
                self.send_header('Location','/HTML/index.html')
                self.end_headers()
                return
            p=Path(self.translate_path(self.path)).resolve()
            if not p.is_relative_to(root) or not p.relative_to(root).parts:
                self.send_error(404)
                return
            rel=p.relative_to(root).as_posix()
            if rel=='__atlas_revision':
                data=self.server.version.encode()
                mime='text/plain'
            elif rel.split('/')[0] not in ('HTML','CSS','JS','Models','Images','Markdown') or rel.startswith('JS/sync/'):
                self.send_error(404)
                return
            elif rel=='HTML/sw.js':
                self.send_error(404)
                return
            elif rel=='HTML/index.html':
                # Preview only. Reload after a successful build, never during a write.
                script="""<script>
const revision='%s';
setInterval(async()=>{try {
 const r=await fetch('/__atlas_revision',{cache:'no-store'});
 if(r.ok && (await r.text())!==revision)location.reload();
} catch {}},1500);
</script>""" % self.server.version
                data=read(p).replace('</body>',script+'</body>').encode('utf8')
                mime='text/html; charset=utf-8'
            elif rel=='JS/app.js':
                data=read(p).replace('if (window.top===window && "serviceWorker" in navigator','if (false && "serviceWorker" in navigator').encode()
                mime='text/javascript'
            else:return super().send_head()
            self.send_response(200)
            self.send_header('Content-Type',mime)
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            return BytesIO(data)
    server=PreviewServer(('127.0.0.1',port),Handler)
    seen,server.version=run(root)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    print(f'本地预览 http://127.0.0.1:{port}/ · 保持此窗口开启，按 Ctrl+C 停止',flush=True)
    while True:
        time.sleep(1)
        try:
            now=signature(root)
            if now==seen:continue
            time.sleep(.55)
            if signature(root)!=now:continue
            seen,server.version=run(root)
        except Exception as e:
            print('同步暂停，原页面仍可用。',e,flush=True)
            time.sleep(4)


def main():
    parser=argparse.ArgumentParser()
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--watch',action='store_true')
    mode.add_argument('--check',action='store_true')
    mode.add_argument('--zip',type=Path)
    parser.add_argument('--port',type=int,default=18726)
    args=parser.parse_args()
    if args.watch:
        try:preview(ROOT,args.port)
        except OSError as e:
            if getattr(e,'winerror',None)==10048 or e.errno==98:
                print('本地端口已占用，请确认自动同步是否已开启。')
                raise SystemExit(1)
            raise
    else:
        run(ROOT,args.check)
        if args.zip:
            from package_site import pack
            pack(ROOT,args.zip)


if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:pass
