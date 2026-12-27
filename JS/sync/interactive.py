"""Bind the 5.11.23 interactive pack to the repository's editable Markdown tables."""
import json
import zipfile
from pathlib import Path
from schema import dump

HERE=Path(__file__).resolve().parent


def load_interactive(db,heads):
    with zipfile.ZipFile(HERE/'interactive.zip') as data:
        for name in list(db):
            prefix,body=data.read(name+'.js').decode().split('=',1)
            heads[name]=prefix+'='
            db[name]=json.loads(body.strip().rstrip(';'))
        return data.read('vehicles.json'),json.loads(data.read('tiles.json'))


def place_containers(stock,generated):
    # Addresses in district geometry refer to the order of the game export.
    # MD order differs even between floors of a single building.
    lookup=json.loads((HERE/'container-locations.json').read_text('utf-8'))
    addresses={b['id']:b for r in stock['regions'] for b in r['buildings']}
    seen=set()
    for r in generated['regions']:
        for b in r['buildings']:
            for part in b['parts']:
                for floor in part['floors']:
                    for box in floor['containers']:
                        path=box['table'].split('chests/',1)[1]
                        if path not in lookup:
                            raise ValueError('新增掉落表需要在 container-locations.json 中指定位置 '+path)
                        building,p,f,c=lookup[path]
                        dest=addresses[building]['parts'][p]['floors'][f]['containers'][c]
                        if id(dest) in seen:raise ValueError('重复容器坐标 '+path)
                        seen.add(id(dest))
                        # Keep actual game variants, inventory tags and exact rolls on matching rows.
                        variants={}
                        for row in dest['items']:
                            variants.setdefault(row[0],[]).append(row)
                        for row in box['items']:
                            ident=row[0]
                            if ident.startswith(('gun:','att:','ammo:')):ident=ident.split(':',1)[1]
                            candidates=variants.get(ident) or variants.get(row[0])
                            if candidates:
                                same=next((x for x in candidates if x[2].replace('-','–')==row[2] and abs(x[4]-row[4])<.006),None)
                                if same:
                                    row[3:7]=same[3:7]
                                    if same[7]:row[7:]=same[7:]
                                    candidates.remove(same)
                        dest.update(items=box['items'],table=box['table'],name=box['name'],
                                    blockId=dest.get('block') or box['blockId'])
    if len(seen)!=len(lookup):raise ValueError('掉落表数量变动，请核对建筑坐标')
    stock['meta'].update(generated['meta'])
    return stock


def render_craft(book,tiles):
    # Encode rows independently. The client expands only the last 80 viewed recipes.
    records=book['recipes']
    meta={k:v for k,v in book.items() if k!='recipes'}
    index={key:dump(rows) for key,rows in records.items()}
    station={key:list(dict.fromkeys(r['station'] for r in rows)) for key,rows in records.items()}
    materials={key:list(dict.fromkeys(pair[0] for r in rows for pair in r.get('m',[]))) for key,rows in records.items()}
    source=(HERE/'recipe-reader.js').read_text('utf-8')
    return source.replace('/*ATLAS_DATA*/',dump([meta,index,station,materials,tiles]),1)

