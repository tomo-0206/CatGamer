"""Check mini-tool structure, local references, restricted APIs and size."""
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import zipfile


def validate(path):
    if path.is_dir():
        files = {file.relative_to(path).as_posix(): file.read_bytes() for file in path.rglob('*') if file.is_file()}
    else:
        with zipfile.ZipFile(path) as archive:
            names = archive.namelist()
            assert len(names) == len(set(names)), 'Duplicate ZIP entries'
            files = {name: archive.read(name) for name in names}
        assert path.stat().st_size <= 10 * 1024 * 1024, 'ZIP exceeds 10 MiB'
    assert set(files) == {'index.html', 'style.css', 'app.js'}, 'Unexpected package entries'
    assert sum(name.endswith('.html') for name in files) == 1
    references = []

    class Page(HTMLParser):
        def handle_starttag(self, tag, attrs):
            values = dict(attrs)
            assert tag not in ('iframe', 'object', 'base'), 'Forbidden element: ' + tag
            assert not any(key.startswith('on') for key in values), 'Inline event handler'
            assert 'download' not in values and values.get('target') != '_blank'
            assert values.get('http-equiv', '').lower() != 'content-security-policy', 'Container owns CSP'
            if tag == 'script':
                assert values.get('src') and values.get('type') != 'module', 'Scripts must be external and classic'
            for key in ('src', 'href'):
                if key in values:
                    references.append(values[key])

    html = files['index.html'].decode()
    Page().feed(html)
    for ref in references:
        assert ref.startswith('./') and ref[2:] in files, 'Missing or external asset: ' + ref
    assert '<!doctype html>' in html.lower() and 'viewport-fit=cover' in html
    assert 'data-startup role="status"' in html and 'data-static-prey' in html
    assert 'data-start data-boot-control disabled' in html
    assert re.search(r'data-usage\s+hidden', html), 'Static first screen must remain visible'
    js = files['app.js'].decode()
    banned = [r'\bfetch\s*\(', r'XMLHttpRequest', r'WebSocket', r'EventSource', r'RTCPeerConnection', r'\beval\s*\(', r'new\s+Function', r'WebAssembly', r'\bimport\s*[(\{]', r'\bexport\s', r'requestFullscreen', r'webkitRequestFullscreen', r'serviceWorker', r'localStorage', r'sessionStorage', r'indexedDB', r'navigator\.vibrate', r'CatGamerNative', r'window\.open\s*\(', r'window\.prompt\s*\(', r'new\s+(?:Shared)?Worker', r'navigator\.(?:clipboard|geolocation|wakeLock|bluetooth|usb|hid|serial|credentials|locks|storage|connection)', r'\beval\s*\(']
    for pattern in banned:
        assert not re.search(pattern, js), 'Restricted API remains: ' + pattern
    assert not re.search(r'https?://', js), 'External URL in script'
    css = files['style.css'].decode()
    assert not re.search(r'(?<![\w-])(?:clamp|min|max|light-dark|color-mix)\(', css), 'Modern CSS lacks a baseline'
    assert not re.search(r'(?<![\w-])(?:gap|inset):', css), 'Use baseline grid-gap/margins and physical positions'
    for ref in re.findall(r'url\([\s\S]*?\)', css):
        assert 'https://' not in ref and 'http://' not in ref or ref.startswith('url("data:image/svg+xml,'), 'External CSS resource'
    # Node parses the exact delivery bytes without executing the app.
    subprocess.run(['node', '--check'], input=js, text=True, capture_output=True, check=True)
    assert all(len(content) < 2 * 1024 * 1024 for content in files.values()), 'Large text resource'
    print('PASS: mini-tool entry, local resources, external classic JS, restricted APIs, baseline CSS and size (' + str(len(files)) + ' files)')


if __name__ == '__main__':
    validate(Path(sys.argv[1]))
