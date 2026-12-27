"""Keep the Azuriom entry limit. JS-only transport works offline and in an opaque sandbox."""
import base64, hashlib, json, re
from pathlib import Path

# Do not combine the models here as scripts. They only contain compressed base64.
BANKS={'images/supply/':'art/', 'media/audio/lab/':'lab/',
       'media/sounds/control/':'control/', 'data/arms/':'arms/'}
INLINE=('images/vehicle-items/','images/guns/','images/attachments/')
STATIC=re.compile(r'\./images/(?:vehicle-items|guns|attachments|supply)/[\w./-]+\.(?:png|webp)')
ARM=re.compile(r"window.WZArmsData\['([\w-]+)'\]='([A-Za-z0-9+/=]+)';")
PAGE_LIMIT=320*1024


class Banks:
    def __init__(self,root,put):
        self.root,self.put=root,put
        self.index={}
        self.rows={}
        self.size=0

    def collect(self,name,p):
        if name.startswith(INLINE):
            return True
        for prefix,group in BANKS.items():
            if not name.startswith(prefix):continue
            key=group+p.stem
            if group=='arms/':
                match=ARM.fullmatch(p.read_text('utf-8').strip())
                if not match or match[1]!=p.stem:raise ValueError('模型格式有变 '+name)
                value=match[2]
            else:
                value=base64.b64encode(p.read_bytes()).decode('ascii')
            if self.size+len(value)>PAGE_LIMIT:self.flush()
            if key in self.index or key in self.rows:raise ValueError('重复资产 '+key)
            self.rows[key]=value
            self.size+=len(value)
            return True
        return False

    def inline(self,body):
        def repl(m):
            name=m[0].removeprefix('./images/')
            path=(self.root/'Images/web'/name).resolve()
            if not path.is_relative_to((self.root/'Images/web').resolve()):raise ValueError(name)
            return 'data:image/'+path.suffix[1:]+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
        return STATIC.sub(repl,body)

    def write_page(self,rows):
        data=json.dumps(rows,separators=(',',':'))
        name=hashlib.sha256(data.encode()).hexdigest()[:16]
        self.put('js/banks/'+name+'.js','window.AtlasBanks.receive("'+name+'",'+data+');')
        return name

    def manual(self,art,image):
        # Keep the icon index in manual/art.js, not the guide's boot bundle.
        # Nearby IDs usually belong to the same mod and appear together.
        pages={}
        rows={}
        size=0
        for ident,path in sorted(art.items()):
            value=image(path.removeprefix('../')).split(',',1)[1]
            if rows and size+len(value)>64*1024:
                pages[self.write_page(rows)]=list(rows)
                rows={}
                size=0
            rows['art/md/'+ident]=value
            size+=len(value)
        if rows:pages[self.write_page(rows)]=list(rows)
        return pages

    def flush(self):
        if not self.rows:return
        name=self.write_page(self.rows)
        self.index.update(dict.fromkeys(self.rows,name))
        self.rows={}
        self.size=0

    def finish(self):
        self.flush()
        data=json.dumps(self.index,separators=(',',':'))
        template=Path(__file__).with_name('asset-loader.js').read_text('utf-8')
        self.put('js/asset-loader.js',template.replace('/*ASSET_INDEX*/{}',data))

