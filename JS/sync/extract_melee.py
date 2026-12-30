"""Refresh additive weapon modifiers from the supplied 5.11.23 archive before sync.py."""
import json
import re
import sys
import zipfile
from pathlib import Path


def extract(pack):
    config = pack.read('overrides/config/apoc_patches.toml').decode()
    if not re.search(r'(?m)^\s*allowHeadshots\s*=\s*true\s*$', config):
        raise ValueError('Check allowHeadshots before updating the guide')
    modifiers = {}
    for path in sorted(pack.namelist()):
        if not re.fullmatch(r'overrides/kubejs/startup_scripts/weapons/[^/]+\.js', path):
            continue
        source = pack.read(path).decode()
        if 'apoc_patches:headshot' not in source:
            continue
        if not re.search(r"item\.addAttribute\(attributeString, staticID, attributeString, value, 'addition'\)", source):
            raise ValueError(path)
        count = 0
        for key, body in re.findall(r"event\.modify\('([^']+)', item => \{([^}]+)", source):
            match = re.search(r'^\s*replaceWeaponAttribute\("apoc_patches:headshot", ([\d.]+), item\)', body, re.M)
            if match:
                if key in modifiers:
                    raise ValueError('Duplicate modifier for '+key)
                modifiers[key] = float(match[1])
                count += 1
        if count != source.count('apoc_patches:headshot'):
            raise ValueError('Unparsed modifier in '+path)
    if not modifiers:
        raise ValueError('No melee modifiers found')
    return modifiers


if __name__ == '__main__':
    with zipfile.ZipFile(sys.argv[1]) as pack:
        result = extract(pack)
    Path(__file__).with_name('melee-headshots.json').write_text(
        json.dumps(result, sort_keys=True, indent=2)+'\n', encoding='utf8', newline='\n')
    print(len(result), 'weapon modifiers')
