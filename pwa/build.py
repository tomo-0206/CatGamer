"""Build the standalone, offline web app without changing the Android build."""
from pathlib import Path
import hashlib
import json
import re
import shutil
import zipfile

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
GAME = PROJECT / 'game'
SITE = PROJECT / 'pwa-site'
DIST = SITE / 'dist'


def build():
    package = json.loads((PROJECT / 'package.json').read_text())
    release = {'version': package['version']}
    inputs = [GAME / name for name in ['source.html', 'shell.html', 'tablet.css', 'tablet.js', 'state-bridge.js', 'i18n.js']]
    inputs += [ROOT / name for name in ['build.py', 'pwa.js', 'pwa.css', 'sw.js']]
    inputs += [PROJECT / 'package.json']
    inputs += [GAME / 'owner-lock.js', *sorted((ROOT / 'icons').glob('*'))]
    digest = hashlib.sha256(b'\0'.join(path.read_bytes() for path in inputs)).hexdigest()[:16]
    release.update(build=int(digest[:10], 16), revision=digest)
    app = (GAME / 'source.html').read_text()
    if 'data-lucide=' in app:
        raise ValueError('PWA icons must be embedded SVGs, with no runtime icon dependency.')
    app, count = re.subn(r'globalThis\.CatGamerRelease=\{[^;]+\};', 'globalThis.CatGamerRelease=' + json.dumps(release) + ';', app)
    if count != 1:
        raise ValueError('Expected one release declaration.')
    app = app.replace('本测试版仅供研究、学习与体验测试，不用于诊断或治疗，也不保证训练或行为改善效果。', 'CatGamer 提供猫咪屏幕互动，不用于诊断或治疗，也不保证训练或行为改善效果。')
    app = app.replace('本测试版离线运行，设置只保存在本机；震动权限仅用于互动反馈。', '首次联网准备完成后可离线游玩，设置只保存在本机；不含广告，不收集或上传个人数据。清理网站数据后需要重新联网准备。')
    app = app.replace('声音和震动效果取决于设备，系统保留解除固定入口。', '声音和震动效果取决于设备。长按小锁只暂停画面；系统防误触需要主人单独开启，详见设置中的“添加到桌面与离线”。')
    app = app.replace('留意抓咬和发热，声音、震动先调轻。', '留意抓咬和发热，先开启系统防误触。')
    styles = '\n'.join(re.findall(r'<style[^>]*>([\s\S]*?)</style>', app))
    colors = re.compile(r'light-dark\((#[0-9a-fA-F]{3,8}),\s*(#[0-9a-fA-F]{3,8})\)')
    compatibility = '@supports not (color:light-dark(white,black)){' + colors.sub(lambda m: m[1], styles) + '@media(prefers-color-scheme:dark){' + colors.sub(lambda m: m[2], styles) + '}}'
    tablet_js = (GAME / 'tablet.js').read_text().replace('[data-settings], [data-usage-scroll]', '[data-settings], [data-usage-scroll], [data-pwa-scroll]')
    page = (GAME / 'shell.html').read_text()
    for key, value in {
        'APP': app, 'COMPAT_CSS': compatibility, 'TABLET_CSS': (GAME / 'tablet.css').read_text(),
        'STATE_BRIDGE': (GAME / 'state-bridge.js').read_text(), 'I18N': (GAME / 'i18n.js').read_text(), 'TABLET_JS': tablet_js,
    }.items():
        page = page.replace('{{' + key + '}}', value)
    policy = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"
    head = '\n'.join([
        '<meta http-equiv="Content-Security-Policy" content="' + policy + '">',
        '<meta name="description" content="给猫咪的小玩具，可添加到桌面，离线追逐、抓住和捉迷藏。">',
        '<meta name="apple-mobile-web-app-title" content="CatGamer">',
        '<link rel="manifest" href="./manifest.webmanifest">',
        '<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png">',
        '<link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png">',
    ])
    page = page.replace('<head>', '<head>\n' + head)
    extra = '<style>' + (ROOT / 'pwa.css').read_text() + '</style><script>' + (GAME / 'owner-lock.js').read_text() + '</script><script>' + (ROOT / 'pwa.js').read_text() + '</script>'
    page = page.replace('</body>', extra + '</body>')
    page = page.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-catgamer-pwa="' + digest + '">')
    # Only freshly built public assets belong in a deployment.
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)
    (DIST / 'index.html').write_text(page)
    shutil.copytree(ROOT / 'icons', DIST / 'icons', dirs_exist_ok=True)
    manifest = {
        'id': './', 'name': 'CatGamer', 'short_name': 'CatGamer', 'lang': 'en',
        'description': 'A little toy for cats. Add to your home screen and play offline.', 'start_url': './', 'scope': './',
        'display': 'standalone', 'background_color': '#f7faf7', 'theme_color': '#466951',
        'prefer_related_applications': False,
        'icons': [
            {'src': './icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
            {'src': './icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
            {'src': './icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
    }
    (DIST / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    chinese_manifest = {**manifest, 'lang': 'zh-CN', 'description': '给猫咪的小玩具，添加到桌面后可离线游玩。'}
    (DIST / 'manifest.zh.webmanifest').write_text(json.dumps(chinese_manifest, ensure_ascii=False, indent=2) + '\n')
    (DIST / 'version.json').write_text(json.dumps(release) + '\n')
    assets = ['index.html', 'manifest.webmanifest', 'manifest.zh.webmanifest', 'version.json', *['icons/' + p.name for p in sorted((DIST / 'icons').glob('*'))]]
    worker = (ROOT / 'sw.js').read_text().replace('__REVISION__', digest).replace('__ASSETS__', json.dumps(assets))
    (DIST / 'sw.js').write_text(worker)
    (DIST / '_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/manifest.webmanifest\n  Cache-Control: no-cache\n/manifest.zh.webmanifest\n  Cache-Control: no-cache\n')
    artifacts = PROJECT / 'artifacts'
    artifacts.mkdir(exist_ok=True)
    archive = artifacts / ('CatGamer-PWA-' + release['version'] + '.zip')
    with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED) as package:
        for path in sorted(DIST.rglob('*')):
            if path.is_file():
                package.write(path, path.relative_to(DIST))
    print(json.dumps({'version': release['version'], 'revision': digest, 'directory': str(DIST), 'zip': str(archive), 'bytes': archive.stat().st_size}, ensure_ascii=False))


if __name__ == '__main__':
    build()
