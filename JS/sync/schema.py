import re, math, json

ATTRS = dict(hp='max_health', attack='attack_damage', armor='armor',
             moveSpeed='movement_speed', followRange='follow_range')
GUN = ('damage','mag','rpm','headshot','armorIgnore','range','weight','reloadTactical','reloadEmpty')
GEAR = ('generic.attack_damage','generic.attack_speed','generic.armor','generic.armor_toughness')
TITLES = {
    '怪物': ['实体 ID','生命','攻击','护甲','移动速度','追踪距离'],
    '枪械': ['物品 ID','伤害','弹容','射速','爆头倍率','穿甲','射程','重量','战术换弹','空仓换弹'],
    '装备': ['物品 ID','攻击加成','攻速加成','护甲','韧性'],
    '物品': ['物品 ID','中文名','英文名','堆叠','耐久','中文介绍','英文介绍'],
    '获取规则': ['物品 ID','处理','补充获取途径或原因'],
    '网页文案': ['栏目','网页 ID','字段','内容'],
    '获取核验': ['物品 ID','名称','状态','判定依据','人工补充'],
}
FIELDS = ('description','effect','behavior','strategy','text','tradeBrief','location','attackType','statNote')
GROUPS = ('monsters','npcs','guns','ammo','vehicles','defense','armor','trinkets','melee','story')



def rows(folder, name):
    p = folder/(name+'.md')
    seen = set()
    header = 0
    with p.open(encoding='utf-8-sig') as f:
        for n, line in enumerate(f,1):
            line = line.strip()
            if not line.startswith('|'):
                if header and line:
                    raise ValueError(f'{p}:{n} 缺少行首竖线')
                continue
            data = [v.strip().replace('<br>','\n').replace('&#124;','|').replace('&amp;','&')
                    for v in line[1:-1].split('|')]
            if len(data) != len(TITLES[name]) or not line.endswith('|'):
                raise ValueError(f'{p}:{n} 列数不匹配，正文竖线请写成 &#124;')
            if header < 2:
                if (not header and data != TITLES[name]) or (header and not all(re.fullmatch(':?-{3,}:?', x) for x in data)):
                    raise ValueError(f'{p}:{n} 表头不匹配')
                header += 1
                continue
            key = tuple(data[:3]) if name == '网页文案' else data[0]
            if key in seen or '' in data[:1]:
                raise ValueError(f'{p}:{n} 空白或重复 ID {key}')
            seen.add(key)
            yield data
    if header != 2:
        raise ValueError(f'{p} 缺失表头')


def number(x, key, field):
    if not x:
        return None
    try:
        v = float(x)
        if math.isfinite(v) and (v>=0 or field.startswith('generic.attack')) and (
                field not in ('mag','stack','dur') or v.is_integer()):
            return int(v) if v.is_integer() else v
    except ValueError:
        pass
    raise ValueError(f'{key} 的 {field} 数值不正确：{x}')


def load(folder):
    control = {}
    for k, mode, note in rows(folder/'人工','获取规则'):
        if mode not in ('保留','移除','自动'):
            raise ValueError(k+' 只支持 保留 / 移除 / 自动')
        control[k] = (mode,note)
    texts = {}
    for group, ident, field, val in rows(folder/'人工','网页文案'):
        if group not in GROUPS or field not in FIELDS:
            raise ValueError(f'不支持 {group} {field}')
        texts.setdefault((group,ident),{})[field] = val
    stats = {}
    for name, fields in [('怪物',ATTRS),('枪械',GUN),('装备',GEAR)]:
        stats[name] = {k:{f:number(v,k,f) for f,v in zip(fields,values) if v}
                       for k,*values in rows(folder/'自动',name)}
    info = {}
    for k, zh, en, stack, dur, a, b in rows(folder/'自动','物品'):
        info[k] = (zh,en,number(stack,k,'stack'),number(dur,k,'dur'),a,b)
    return control,texts,stats,info



def apply_values(stats, fields):
    # The modification bench uses the first range as base damage.
    steps = stats.get('damageAdjust')
    if steps and 'damage' in fields and stats.get('damage') != fields['damage']:
        steps[0]['damage'] = fields['damage']
    stats.update(fields)



def key(group, row):
    id_ = row['id']
    if group == 'guns': return 'gun:'+id_
    if group == 'ammo': return 'ammo:'+id_
    if group == 'vehicles':
        return id_ if id_.startswith('immersive_aircraft:') else 'mts:'+id_.replace(':','.',1)
    return row.get('iconItem') or id_


def update_difficulty(ent, values):
    base = ent.get('base')
    if not base:
        return
    for attr, field in (('hp','hp'),('attack','dmg'),('armor','armor'),('moveSpeed','speed'),('followRange','follow')):
        if attr not in values or base.get(field)==values[attr]:
            continue
        old = base.get(field)
        base[field] = values[attr]
        # Preserve precomputed district multipliers, never invent one for zero bases.
        def scale(value, level=None):
            if not isinstance(value,dict): return
            if isinstance(value.get(field),(float,int)) and old:
                value[field] = round(value[field]*values[attr]/old,5)
                if field=='dmg' and 'toPlayer' in value:
                    d=value[field]
                    value['toPlayer'] = min(d,d/2+1) if level=='easy' else d*1.5 if level=='hard' else d
            for child, data in value.items():
                scale(data,child)
        for k, v in ent.items():
            if k!='base': scale(v)



def search_rows(s):
    anchor=''
    for line in s.splitlines():
        if line.startswith('[wz'):break
        if line.startswith(('<a id="','| <a id="')):
            anchor=line.split('"',2)[1]
            if line.startswith('|'):
                m=re.search(r'\*\*(.+?)\*\*<br>\x60([^\x60]+)',line)
                if m:yield [m[1]+' · '+m[2],anchor]
                anchor=''
        elif line.startswith(('## ','### ','#### ')):
            title=re.sub(r'!\[[^\]]*\](?:\[wz\d+\]|\([^)]+\))\s*','',line.lstrip('# ').strip())
            yield [title[:144],anchor or '@'+line[:230]]
            anchor=''
        elif line.startswith('- **') and '（前置' in line:
            yield [line.split('**')[1][:100],'@'+line[:230]]

def export_docs(docs,put):
    index=[]
    for i,(key,text) in enumerate(sorted(docs.items())):
        if not key.endswith('.md') or '..' in key.split('/'):raise ValueError(key)
        rows=list(search_rows(text))
        index.append([key,len(rows)])
        put('manual/'+key,text)
        put('manual/page/'+str(i)+'.js','window.WZManual.page('+str(i)+','+dump(text)+');')
    put('manual/catalog.js','window.WZManual.catalog('+dump(index)+');')
    for group in ['中文版','English','网页版资料']:
        entries=[]
        for i,(path,_) in enumerate(index):
            if path.startswith(group+'/'):
                entries.extend([i,title,k] for title,k in search_rows(docs[path]))
        put('manual/search-'+{'中文版':'cn','English':'en','网页版资料':'old'}[group]+'.js',
            'window.WZManual.index('+dump(group)+','+dump(entries)+');')


def dump(o):
    return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('\u2028','\\u2028').replace('\u2029','\\u2029')
