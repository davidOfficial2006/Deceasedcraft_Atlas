"""Produce one package for Azuriom's Atlas importer without uploading anything."""
from pathlib import Path
import base64, json, posixpath, re, zipfile
from urllib.parse import unquote
from schema import dump

# In a published revision the entry lives at the root and all asset URLs are relative to it.
PATHS = [('JS/manual/','manual/'),('JS/data/','data/'),('JS/','js/'),
         ('Images/web/','images/'),('Images/icons/','icons/'),('Images/textures/','textures/'),
         ('Models/garage/','garage/'),('Models/arms/','data/arms/'),('Models/specimens/','data/specimens/'),
         ('Models/','Models/'),('CSS/','CSS/'),('HTML/','')]


def convert(src,css=False):
    for before,after in PATHS:
        src=src.replace('../'+before,('../' if css else './')+after)
    return src


def pack(root,dest):
    dest=Path(dest)
    if dest.suffix.lower()!='.zip' or dest.resolve()==Path(__file__).with_name('original.zip').resolve():
        raise ValueError('请选择新的上传包文件名')
    tmp=dest.with_suffix('.zip.building')
    names=set()
    total=0
    pics={}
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
        total+=len(data)
        names.add(name.lower())
        if len(names)>6000 or total>1024**3:raise ValueError('超过图鉴上传限制')
        store=name.lower().endswith(('.webp','.png','.jpg','.woff2','.mp4','.m4a','.mp3'))
        z.writestr(name,data,compress_type=zipfile.ZIP_STORED if store else zipfile.ZIP_DEFLATED)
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
                    if name=='JS/sw.js':out='sw.js'
                    else:out=next(after+name[len(before):] for before,after in PATHS if name.startswith(before))
                    if name=='JS/manual/art.js':
                        art=json.loads(source(p).split('=',1)[1].strip().rstrip(';'))
                        data='window.WZItemArt='+dump({k:image(v.removeprefix('../')) for k,v in art.items()})+';'
                    elif name=='JS/manual/reader.js':
                        data=source(Path(__file__).with_name('portable-reader.js'))
                    elif name.startswith('JS/manual/'):data=p.read_bytes()
                    elif p.suffix in ('.html','.css','.js','.webmanifest','.json'):
                        data=convert(source(p),p.suffix=='.css')
                        if name=='JS/sw.js':
                            data=data.replace('new URL("../",self.registration.scope).href','self.registration.scope').replace('HTML/media/','media/')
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
        with zipfile.ZipFile(tmp) as z:
            if 'index.html' not in z.namelist() or z.testzip():raise ValueError('ZIP 校验失败')
        tmp.replace(dest)
        print(f'上传包已生成 {dest} · {len(names)} 个文件 · 解压后 {total/2**20:.1f} MiB')
    finally:
        tmp.unlink(missing_ok=True)
