"""Produce one package for Azuriom's Atlas importer without uploading anything."""
from pathlib import Path
import base64, json, posixpath, re, zipfile
from urllib.parse import unquote
from schema import dump
from asset_banks import Banks
import hashlib

# In a published revision the entry lives at the root and all asset URLs are relative to it.
PATHS = [('JS/manual/','manual/'),('JS/data/','data/'),('JS/','js/'),
         ('Images/web/','images/'),('Images/icons/','icons/'),('Images/textures/','textures/'),
         ('Models/garage/','garage/'),('Models/arms/','data/arms/'),('Models/specimens/','data/specimens/'),
         ('Models/district/','data/district/'),('Models/scenes/','data/scenes/'),('Models/','Models/'),('CSS/','CSS/'),('HTML/','')]


def convert(src,css=False):
    for before,after in PATHS:
        src=src.replace('../'+before,('../' if css else './')+after)
    return src


INDEX_BLOCKS=4


def recipe_blocks(source):
    prefix, payload=source.split('packed,tiles]=',1)
    data,end=json.JSONDecoder().raw_decode(payload)
    meta,_,pool,_,tiles=data
    ids=set(pool)
    # Align lookup-only maps to the existing item pool. Null means absent,
    # preserving cell zero, unavailable (-1) and empty display names.
    for obj,key in ((meta,'names'),(tiles,'cells')):
        table=obj[key]
        if None in table.values():raise ValueError('Unexpected null in '+key)
        obj[key]=[[table.get(k) for k in pool],{k:v for k,v in table.items() if k not in ids}]
    # Build a single factory from the generated reader. JSON stays inert and
    # each block can be downloaded, retried and cached independently.
    factory=prefix.split('window.WZQuickCraft=',1)[1].replace('(()=>{','(input)=>{',1)
    factory+='packed,tiles]=input'+payload[end:].rstrip().removesuffix(')();')
    payload=dump(data)
    width=(len(payload)+INDEX_BLOCKS-1)//INDEX_BLOCKS
    for i in range(INDEX_BLOCKS):
        text=payload[i*width:(i+1)*width]
        yield f'window.WZModules.recipeBlock({i},'+dump(text)+(','+factory if not i else '')+');'


def pack(root,dest):
    dest=Path(dest)
    if dest.suffix.lower()!='.zip' or dest.resolve()==Path(__file__).with_name('original.zip').resolve():
        raise ValueError('请选择新的上传包文件名')
    tmp=dest.with_suffix('.zip.building')
    names=set()
    inventory=[]
    stamp=hashlib.sha256()
    banks=Banks(root,lambda k,v:put(k,v))
    total=0
    pics={}
    # Preserve importer-managed data tags and scripts whose location is significant.
    # Keep standalone files available to the host and embedded readers.
    entry=convert((root/'HTML/index.html').read_text(encoding='utf-8-sig'))
    guard=(Path(__file__).with_name('boot-guard.js')).read_text(encoding='utf8')
    entry=entry.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<script>'+guard+'</script>',1)
    bundles={}
    def group(target,pattern,start=None,end=None):
        nonlocal entry
        found=list(re.finditer(pattern,entry))
        keys=[m[1] for m in found]
        if start:
            found=found[keys.index(start):keys.index(end)+1]
        if len(found)<2 or any(entry[a.end():b.start()].strip() for a,b in zip(found,found[1:])):
            raise ValueError('启动文件顺序已改变 '+target)
        bundles[target]=[m[1] for m in found]
        entry=entry[:found[0].start()]+found[0][0].replace(found[0][1],target)+entry[found[-1].end():]
    script=r'<script src="\./([^"]+)"></script>'
    style=r'<link rel="stylesheet" href="\./([^"]+)">'
    group('CSS/start.css',style,'CSS/blocks.css','CSS/base.css')
    group('CSS/guide-start.css',style,'CSS/art.css','CSS/jei.css')
    group('js/gear-start.js',script,'js/seed.js','js/gunsmith.js')
    group('js/guide-start.js',script,'js/art.js','js/community-media.js')
    group('js/world-start.js',script,'js/jei.js','js/world-files.js')
    gun_icons={}
    parts={key:None for files in bundles.values() for key in files}
    def image(url):
        if url not in pics:
            if not url.startswith('Images/') or not url.lower().endswith('.webp') or '..' in url or '\\' in url:
                raise ValueError('无效图片路径 '+url)
            path=(root/url).resolve()
            if not path.is_relative_to((root/'Images').resolve()):raise ValueError(url)
            pics[url]='data:image/webp;base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
        return pics[url]
    def portable(doc,body):
        refs={}
        def repl(match):
            target=posixpath.normpath(posixpath.join('Markdown',posixpath.dirname(doc),unquote(match[2])))
            return '!['+match[1]+']['+refs.setdefault(target,'wz'+str(len(refs)))+']'
        text=re.sub(r'!\[([^]\n]*)\]\(([^)\n]+)\)',repl,body)
        if refs:text+='\n\n'+'\n'.join('['+v+']: '+image(k) for k,v in refs.items())+'\n'
        return text
    def put(name,data):
        nonlocal total
        if isinstance(data,str):data=data.encode('utf-8')
        if name.lower() in names or len(data)>25*1024**2 or re.search(r'[:?#\\\x00-\x1f]',name) or any(x in ('','.','..') for x in name.split('/')):
            raise ValueError('资源超限或重复 '+name)
        if name in parts:parts[name]=data
        total+=len(data)
        names.add(name.lower())
        stamp.update(name.encode()+b'\0'+hashlib.sha256(data).digest())
        if name not in ('sw.js','offline-index.json'):inventory.append(name)
        if len(names)>6000 or total>1024**3:raise ValueError('超过图鉴上传限制')
        store=name.lower().endswith(('.webp','.png','.jpg','.woff2','.mp4','.m4a','.mp3'))
        z.writestr(name,data,compress_type=zipfile.ZIP_STORED if store else zipfile.ZIP_DEFLATED)
    # The host frame has an opaque origin. Keep the original audio bytes with
    # the scene script so playback does not depend on cross-origin media requests.
    tracks={p.name:p for p in (root/'HTML/media/sounds/story').glob('*.mp3')}
    embedded=set()
    def track(match):
        name=match[1]
        embedded.add(name)
        return "'data:audio/mpeg;base64,"+base64.b64encode(tracks[name].read_bytes()).decode('ascii')+"'"
    def source(p):
        return p.read_text(encoding='utf-8-sig')
    catalog=json.loads(source(root/'JS/manual/catalog.js').split('(',1)[1].strip()[:-2])
    try:
        with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
            for folder in ('JS','HTML','CSS','Models','Images/web','Images/icons','Images/textures'):
                for p in sorted((root/folder).rglob('*')):
                    if not p.is_file():continue
                    name=p.relative_to(root).as_posix()
                    if name.startswith(('JS/sync/','Models/Blender/','JS/manual/page/')) or name=='HTML/sw.js':continue
                    if name=='JS/sw.js':continue
                    else:out=next(after+name[len(before):] for before,after in PATHS if name.startswith(before))
                    if out.startswith('media/sounds/story/') and p.name in tracks:continue
                    if banks.collect(out,p):continue
                    if name=='JS/manual/art.js':
                        art=json.loads(source(p).split('=',1)[1].strip().rstrip(';'))
                        data='window.WZItemArt=window.AtlasBanks.manual('+dump(banks.manual(art,image))+');'
                    elif name=='JS/manual/reader.js':
                        data=source(Path(__file__).with_name('portable-reader.js'))
                    elif name.startswith('JS/manual/'):data=p.read_bytes()
                    elif p.suffix in ('.html','.css','.js','.webmanifest','.json'):
                        data=convert(source(p),p.suffix=='.css')
                        if out.startswith('js/') and './media/sounds/story/' in data:
                            data=re.sub(r"'\./media/sounds/story/([0-9]+\.mp3)'",track,data)
                        if name=='HTML/index.html':
                            data=entry.replace('<script src="./js/app.js">','<script src="./js/asset-loader.js"></script>\n  <script src="./js/app.js">')
                        if './images/' in data:data=banks.inline(data)
                        if out=='data/vehicle-build.js':data=banks.vehicle_icons(data)
                        if out=='js/reader.js':
                            assert data.count('const blockCount=0;')==1
                            data=data.replace('const blockCount=0;',f'const blockCount={INDEX_BLOCKS};')
                        if out=='data/quick-craft.js':
                            blocks=recipe_blocks(data)
                            data=next(blocks)
                            for n,chunk in enumerate(blocks,1):
                                put(f'data/recipe-parts/index-{n}.js',chunk)
                        if out=='data/craft.js':
                            # Preserve the standalone cookbook for recursive planning.
                            # Individual detail pages only need one group of outputs.
                            rows=json.JSONDecoder().raw_decode(data.split('packed,tiles]=',1)[1])[0][1]
                            keys=list(rows)
                            for offset in range(0,len(keys),256):
                                chunk={key:rows[key] for key in keys[offset:offset+256]}
                                put(f'data/recipe-parts/{offset//256}.js','window.WZQuickCraft.install('+dump(chunk)+');')
                        if out=='data/guides.js':
                            gun_icons={g['id']:g.get('image') for g in json.loads(data.split('=',1)[1].strip().rstrip(';'))['guns']}
                        if out=='data/gunsmith.js':
                            # The guide loads first. Reuse identical inline images by ID.
                            header,body=data.split('=',1)
                            table=json.loads(body.strip().rstrip(';'))
                            for key,gun in table['guns'].items():
                                if gun.get('image') and gun['image']==gun_icons.get(key):del gun['image']
                            data=header+'='+dump(table)+';\n'+(
                                'for(const g of window.WZ_GUIDES.guns){const row=window.WZ_GUNSMITH.guns[g.id];'
                                'if(row&&!("image" in row))row.image=g.image;}')
                    else:data=p.read_bytes()
                    put(out,data)
            for i,(doc,_) in enumerate(catalog):
                text=source(root/'JS/manual/page'/f'{i}.js')
                body=portable(doc,json.loads(text.split(',',1)[1].strip()[:-2]))
                put('manual/'+doc,body)
                put('manual/page/'+str(i)+'.js','window.WZManual.page('+str(i)+','+dump(body)+');')
            # Keep machine-readable source tables with the downloadable package.
            for p in (root/'Markdown/数据源').rglob('*.md'):
                put(p.relative_to(root).as_posix(),p.read_bytes())
            if embedded!=tracks.keys() or len(embedded)!=11:raise ValueError('剧情音轨没有与章节一一对应')
            for target,files in bundles.items():
                sep=b'\n' if target.endswith('.css') else b'\n;\n'
                put(target,sep.join(parts[key] for key in files))
            banks.finish()
            # Website revisions are immutable. Use the actual package contents as cache key.
            worker=source(root/'JS/sw.js')
            stamp.update(worker.encode())
            version='atlas-'+stamp.hexdigest()[:20]
            worker=re.sub(r'const CACHE = PREFIX \+ "[^"]+";',f'const CACHE = PREFIX + "{version}";',worker,count=1)
            core=json.loads(re.search(r'const CORE=(\[.*?\]);',worker)[1])
            core=[key for key in core if key not in parts]+list(bundles)
            worker=re.sub(r'const CORE=\[.*?\];',lambda _: 'const CORE='+dump(core)+';',worker,count=1)
            for name in core:
                if name not in inventory:raise ValueError('离线入口缺少 '+name)
            put('sw.js',worker)
            put('offline-index.json',dump(dict(build=version,bytes=total,paths=inventory)))
        with zipfile.ZipFile(tmp) as z:
            if 'index.html' not in z.namelist() or z.testzip():raise ValueError('ZIP 校验失败')
        tmp.replace(dest)
        print(f'上传包已生成 {dest} · {len(names)} 个文件 · 解压后 {total/2**20:.1f} MiB')
    finally:
        tmp.unlink(missing_ok=True)
