"""Build the offline Android page without requiring an SDK or signing key."""
from pathlib import Path
import json
import subprocess
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
GAME = PROJECT / 'game'


def build():
    subprocess.run([sys.executable, str(GAME / 'build.py')], check=True)
    page = (GAME / 'dist/index.html').read_text()
    extra = '<style>' + (ROOT / 'native.css').read_text() + '</style><script>' + (GAME / 'owner-lock.js').read_text() + '</script><script>' + (ROOT / 'native.js').read_text() + '</script>'
    policy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'">'
    page = page.replace('<head>', '<head>' + policy).replace('</body>', extra + '</body>')
    assets = ROOT / 'build/assets'
    assets.mkdir(parents=True, exist_ok=True)
    (assets / 'index.html').write_text(page)
    package = json.loads((PROJECT / 'package.json').read_text())
    manifest = ET.parse(ROOT / 'app/src/main/AndroidManifest.xml')
    namespace = 'http://schemas.android.com/apk/res/android'
    ET.register_namespace('android', namespace)
    manifest.getroot().set('{' + namespace + '}versionName', package['version'])
    manifest.getroot().set('{' + namespace + '}versionCode', str(package['catgamer']['androidVersionCode']))
    manifest.write(ROOT / 'build/AndroidManifest.xml', encoding='utf-8', xml_declaration=True)


if __name__ == '__main__':
    build()
