"""Build a separate, offline Xiaohongshu mini-tool from the shared game."""
from pathlib import Path
import hashlib
import json
import re
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
DIST = ROOT / 'dist'


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError('Shared source changed; review mini-tool adaptation: ' + old[:90])
    return text.replace(old, new, 1)


def compatible_css(css):
    pair = re.compile(r'light-dark\((#[0-9a-fA-F]{3,8}),\s*(#[0-9a-fA-F]{3,8})\)')
    dark = []
    for selector, declarations in re.findall(r'([^{}]+)\{([^{}]*)\}', css):
        changed = [pair.sub(lambda m: m[2], declaration) for declaration in declarations.split(';') if pair.search(declaration)]
        if changed:
            dark.append(selector.strip() + '{' + ';'.join(changed) + '}')
    css = pair.sub(lambda m: m[1], css)
    css += '\n@media(prefers-color-scheme:dark){' + ''.join(dark) + '}\n'
    css = css.replace('inset:0;', 'top:0;right:0;bottom:0;left:0;')
    css = css.replace(':focus-visible', ':focus').replace('100dvh', '100vh')
    css = css.replace('height:min(760px,94vh)', 'height:94vh').replace('width:min(100%,480px)', 'width:100%;max-width:480px')
    css = re.sub(r'(?<![\w-])gap:', 'grid-gap:', css)

    def alpha_hex(match):
        value = match[1]
        return 'rgba(' + ','.join(str(int(value[i:i + 2], 16)) for i in (0, 2, 4)) + ',' + str(round(int(value[6:], 16) / 255, 4)) + ')'

    return re.sub(r'#([0-9a-fA-F]{8})(?![0-9a-fA-F])', alpha_hex, css)


def build():
    package = json.loads((PROJECT / 'package.json').read_text())
    source = (PROJECT / 'game/source.html').read_text()
    scripts = re.findall(r'<script[^>]*>([\s\S]*?)</script>', source)
    if len(scripts) != 2:
        raise ValueError('Expected the shared engine and game entry scripts.')
    styles = '\n'.join(re.findall(r'<style[^>]*>([\s\S]*?)</style>', source))
    html = re.sub(r'<(?:script|style)\b[^>]*>[\s\S]*?</(?:script|style)>', '', source).strip()
    engine, entry = scripts
    inputs = [PROJECT / 'game/source.html', PROJECT / 'game/i18n.js', PROJECT / 'game/owner-lock.js']
    inputs += [ROOT / name for name in ['build.py', 'platform.js', 'runtime.js', 'layout.css']]
    revision = hashlib.sha256(b'\0'.join(path.read_bytes() for path in inputs)).hexdigest()[:16]
    release = {'version': package['version'], 'build': int(revision[:10], 16), 'revision': revision}
    engine, count = re.subn(r'globalThis\.CatGamerRelease=\{[^;]+\};', 'globalThis.CatGamerRelease=' + json.dumps(release) + ';', engine)
    if count != 1:
        raise ValueError('Expected one release declaration.')

    # Platform-dependent functions are replaced as complete units, leaving no blocked calls.
    entry = replace_once(entry, "function hasHaptics(){try{return window.CatGamerNative?.hasVibration?window.CatGamerNative.hasVibration():typeof navigator.vibrate==='function';}catch(_){return false;}}", "function hasHaptics(){return window.CatGamerMiniTool.hasHaptics();}")
    entry = replace_once(entry, "function haptic(level,preview=false){if(!level)return false;try{if(window.CatGamerNative){if(preview)window.CatGamerNative.previewFeedback(level);else window.CatGamerNative.catchFeedback(level);return hasHaptics();}return !!navigator.vibrate?.(level===1?25:40);}catch(_){return false;}}", "function haptic(level){return window.CatGamerMiniTool.haptic(level);}")
    entry = replace_once(entry, "function stopFeedback(){clearTimeout(auditionTimer);audioBank?.stopAll();try{if(window.CatGamerNative?.stopFeedback)window.CatGamerNative.stopFeedback();else navigator.vibrate?.(0);}catch(_){}}", "function stopFeedback(){clearTimeout(auditionTimer);audioBank?.stopAll();}")
    entry = replace_once(entry, "if(usageOrigin==='first'&&!acknowledge&&window.CatGamerNative?.exitApp){window.CatGamerNative.exitApp();return;}", '')
    entry = entry.replace('window.openai', 'window.CatGamerState')
    entry = replace_once(entry, "window.addEventListener('openai:set_globals',e=>{if(!running&&e.detail?.globals?.widgetState){restore(e.detail.globals.widgetState);render();}});", '')
    entry = replace_once(entry, "const ratio=Math.min(devicePixelRatio||1,2);", "const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1500000/Math.max(1,w*h)));")
    entry = replace_once(entry, 'if(sceneCache.size>6)', 'if(sceneCache.size>2)')
    entry = replace_once(entry, "new ResizeObserver(()=>{previews();if(running)draw(performance.now());}).observe(root);", "const redraw=()=>{previews();if(running)draw(performance.now());};if(typeof ResizeObserver==='function')new ResizeObserver(redraw).observe(root);else window.addEventListener('resize',redraw);")
    entry = replace_once(entry, "matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{previews();if(running)draw(performance.now());});", "const theme=matchMedia('(prefers-color-scheme: dark)');if(theme.addEventListener)theme.addEventListener('change',redraw);else if(theme.addListener)theme.addListener(redraw);")
    entry = replace_once(entry, "document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();clearTimeout(auditionTimer);}});", "document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();stopFeedback();clearTimeout(listenTimer);cancelHold();}});")
    entry = replace_once(entry, 'window.CatGamerApp=', "window.addEventListener('pagehide',()=>{pause();stopFeedback();clearTimeout(listenTimer);cancelHold();});\n window.CatGamerApp=")

    old_hold = re.search(r" const hold=q\('\[data-hold\]'\);[^\n]+", entry)
    if not old_hold:
        raise ValueError('Expected the shared owner-hold binding.')
    new_hold = """ const hold=q('[data-hold]'),guard=new CatGamerOwnerLock(),contacts=new Set();
 const oldCancelHold=cancelHold;cancelHold=()=>{guard.cancel();oldCancelHold();};
 const clearContacts=()=>{contacts.clear();cancelHold();engine?.releaseAll();};
 window.addEventListener('blur',clearContacts);window.addEventListener('pagehide',clearContacts);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearContacts();});
 document.addEventListener('pointerdown',e=>{contacts.add(e.pointerId);if(contacts.size>1)cancelHold();},true);
 document.addEventListener('pointermove',e=>{if(guard.hold){guard.move(e.pointerId,e.clientX,e.clientY);if(!guard.hold)cancelHold();}},true);
 ['pointerup','pointercancel'].forEach(name=>document.addEventListener(name,e=>{contacts.delete(e.pointerId);if(guard.hold?.id===e.pointerId)cancelHold();},true));
 hold.addEventListener('pointerdown',e=>{e.preventDefault();cancelHold();if(contacts.size!==1||e.button>0)return;try{hold.setPointerCapture(e.pointerId);}catch(_){}guard.begin(e.pointerId,e.clientX,e.clientY,performance.now());hold.classList.add('cg-held');holdTimer=setTimeout(()=>{if(guard.ready(performance.now()))pause();},guard.holdMs+10);});
 hold.addEventListener('lostpointercapture',cancelHold);hold.addEventListener('click',e=>{e.preventDefault();if(e.detail===0)pause();});"""
    entry = entry.replace(old_hold[0], new_hold)
    language = (PROJECT / 'game/i18n.js').read_text()
    language = replace_once(language, "  try { preferred = globalThis.CatGamerNative?.getLanguage?.() || ''; } catch (_) {}", '')
    html = replace_once(html, 'data-start>', 'data-start data-boot-control disabled>')
    html = replace_once(html, 'data-settings-open aria-label', 'data-settings-open data-boot-control disabled aria-label')
    html, toy_count = re.subn(r'(data-toy="(?:mouse|fish|bug)")', r'\1 data-boot-control disabled', html)
    if toy_count != 3:
        raise ValueError('Expected three prey choices.')
    # A real prey silhouette and recovery message remain if JS cannot load.
    svg = re.search(r'data-toy="mouse"[^>]*>(<svg[\s\S]*?</svg>)', html)[1]
    svg = svg.replace('class=""', 'class="cg-static-prey" data-static-prey')
    html = replace_once(html, '<div class="cg-scene" aria-label="猎场预览">', '<div class="cg-scene" aria-label="猎场预览">' + svg)
    html = replace_once(html, 'id="cg-hunt"', 'id="cg-hunt" aria-busy="true"')
    html = replace_once(html, '<div class="cg-toolbar">', '<p class="cg-startup" data-startup role="status">正在准备小猎场… 若未能就绪，请退出后重新打开。<br>Preparing play… If it does not start, close and reopen.</p><div class="cg-toolbar">')
    html = replace_once(html, '<footer class="cg-settings-footer">', '<footer class="cg-settings-footer"><p class="cg-help" data-storage-note role="status"></p>')
    # The mini-tool has no app pinning, installation flow or native permissions.
    html = replace_once(html, '本测试版仅供研究、学习与体验测试，不用于诊断或治疗，也不保证训练或行为改善效果。', 'CatGamer 提供猫咪屏幕互动，不用于诊断或治疗，也不保证训练或行为改善效果。')
    html = replace_once(html, '本测试版离线运行，设置只保存在本机；震动权限仅用于互动反馈。', '游戏和拟音在设备上运行，设置通过小红书本地缓存保存。')
    html = replace_once(html, '声音和震动效果取决于设备，系统保留解除固定入口。', '小红书的关闭按钮和系统手势仍可使用。')
    css = compatible_css(styles) + '\n' + (ROOT / 'layout.css').read_text()
    boot = """
window.CatGamerMiniTool.ready.then(() => {
  try {
__ENTRY__
__RUNTIME__
  } catch (error) {
    const status = document.querySelector('[data-startup]');
    status.hidden = false;
    status.textContent = '小猎场未能准备好，请退出后重新打开。 Play could not start. Please close and reopen.';
    document.querySelector('[data-usage]').hidden = true;
    document.querySelector('[data-home]').hidden = false;
    document.querySelectorAll('[data-boot-control]').forEach(button => { button.disabled = true; });
  }
});
""".replace('__ENTRY__', entry).replace('__RUNTIME__', (ROOT / 'runtime.js').read_text())
    js = '\n'.join(['(() => { const globalThis = window;', (ROOT / 'platform.js').read_text(), language, engine, (PROJECT / 'game/owner-lock.js').read_text(), boot, '})();'])
    compiler = "const esbuild=require('esbuild');const fs=require('node:fs');process.stdout.write(esbuild.transformSync(fs.readFileSync(0,'utf8'),{target:['es2017','chrome61'],format:'iife',minify:true,legalComments:'none'}).code);"
    compiled = subprocess.run(['node', '-e', compiler], cwd=PROJECT, input=js, text=True, capture_output=True, check=True).stdout
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    (DIST / 'app.js').write_text(compiled)
    (DIST / 'style.css').write_text(css)
    page = '''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<title>CatGamer</title>
<style>html,body{margin:0;height:100%;background:#f7faf7;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}button:disabled{opacity:.4}#cg-hunt [hidden]{display:none!important}</style>
<link rel="stylesheet" href="./style.css"><script defer src="./app.js"></script></head><body>
''' + html + '\n</body></html>\n'
    (DIST / 'index.html').write_text(page)
    # Validate the final directory before creating a fresh ZIP.
    subprocess.run(['python3', str(ROOT / 'validate.py'), str(DIST)], check=True)
    artifacts = PROJECT / 'artifacts'
    artifacts.mkdir(exist_ok=True)
    artifact = artifacts / ('CatGamer-Xiaohongshu-' + package['version'] + '.zip')
    with zipfile.ZipFile(artifact, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(DIST.iterdir()):
            info = zipfile.ZipInfo(path.name, (2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, path.read_bytes())
    subprocess.run(['python3', str(ROOT / 'validate.py'), str(artifact)], check=True)
    print('Built ' + str(artifact.relative_to(PROJECT)))
    print('Version: ' + package['version'] + ' | revision: ' + revision)
    print('ZIP: ' + str(artifact.stat().st_size) + ' bytes | SHA256: ' + hashlib.sha256(artifact.read_bytes()).hexdigest())


if __name__ == '__main__':
    build()
