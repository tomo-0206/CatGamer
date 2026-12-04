from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parent

def build():
    app = (ROOT / 'source.html').read_text(encoding='utf-8')
    package = json.loads((ROOT.parent / 'package.json').read_text(encoding='utf-8'))
    release = {'version': package['version'], 'build': package['catgamer']['androidVersionCode']}
    app, count = re.subn(r'globalThis\.CatGamerRelease=\{[^;]+\};', 'globalThis.CatGamerRelease=' + json.dumps(release) + ';', app)
    if count != 1:
        raise ValueError('Expected one release declaration for the version label and usage reminder.')
    styles = '\n'.join(re.findall(r'<style[^>]*>([\s\S]*?)</style>', app))
    pair = re.compile(r'light-dark\((#[0-9a-fA-F]{3,8}),\s*(#[0-9a-fA-F]{3,8})\)')
    light = pair.sub(lambda m: m[1], styles)
    dark = pair.sub(lambda m: m[2], styles)
    compatibility = '@supports not (color:light-dark(white,black)){' + light + '@media(prefers-color-scheme:dark){' + dark + '}}'
    if 'data-lucide=' in app:
        raise ValueError('Icons must be embedded SVGs; no external icon library is bundled.')
    content = (ROOT / 'shell.html').read_text(encoding='utf-8')
    replacements = {
        'COMPAT_CSS': compatibility,
        'TABLET_CSS': (ROOT / 'tablet.css').read_text(encoding='utf-8'),
        'STATE_BRIDGE': (ROOT / 'state-bridge.js').read_text(encoding='utf-8'),
        'I18N': (ROOT / 'i18n.js').read_text(encoding='utf-8'),
        'APP': app,
        'TABLET_JS': (ROOT / 'tablet.js').read_text(encoding='utf-8')
    }
    for key, value in replacements.items():
        content = content.replace('{{' + key + '}}', value)
    (ROOT / 'dist').mkdir(exist_ok=True)
    (ROOT / 'dist' / 'index.html').write_text(content, encoding='utf-8')
    print('Built dist/index.html (' + str(len(content.encode('utf-8'))) + ' bytes)')

if __name__ == '__main__':
    build()
