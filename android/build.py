"""Build an offline, signed test APK using the official Android SDK tools."""
from pathlib import Path
import os
import shutil
import subprocess
import sys
import zipfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
SDK = Path(os.environ.get('CATGAMER_ANDROID_SDK') or os.environ.get('ANDROID_SDK_ROOT') or os.environ.get('ANDROID_HOME') or ROOT / 'tools')
BUILD = ROOT / 'build'
APP = ROOT / 'app/src/main'
ARTIFACTS = PROJECT / 'artifacts'
PUBLISH = ARTIFACTS / 'CatGamer-Android'
java_home = os.environ.get('CATGAMER_JAVA_HOME') or os.environ.get('JAVA_HOME')
if not java_home:
    javac = shutil.which('javac')
    homebrew_java = Path('/opt/homebrew/opt/openjdk@21')
    java_home = homebrew_java if homebrew_java.is_dir() else Path(javac).resolve().parent.parent if javac else ''
JAVA = Path(java_home)
ENV = dict(os.environ, JAVA_HOME=str(JAVA), PATH=str(JAVA / 'bin') + ':' + os.environ.get('PATH', ''))

def run(*args):
    subprocess.run([str(a) for a in args], check=True, env=ENV)

def installation_notes(version, apk_name):
    return (
        'CatGamer ' + version + ' · Android\n\n'
        'English\n'
        'Requires Android 8.0 or later.\n'
        'Open ' + apk_name + ' and follow the installation prompts. '
        'Install updates over the existing app to keep your settings.\n'
        'The installed game works offline. Enable screen pinning using the app prompts before play.\n'
        'Hold the top-right lock for 1 second to pause, then follow the prompts to unpin.\n'
        'Supervise short play sessions. System gestures and vibration support vary by device.\n\n'
        '中文\n'
        '适用 Android 8.0 及以上设备。\n'
        '打开 ' + apk_name + '，按系统提示安装；已有版本可覆盖安装并保留设置。\n'
        '安装后可离线玩。游戏前按应用提示开启临时固定。\n'
        '稳定长按右上角小锁 1 秒暂停，按应用提示解除固定。\n'
        '建议主人陪同、短时游玩。系统手势和震动效果因设备而异。\n'
    )

def build():
    platform = SDK / 'platforms/android-35/android.jar'
    if not platform.is_file():
        platform = next((SDK / 'platform').glob('*/android.jar'), None)
    aapt2 = SDK / 'build-tools/35.0.0/aapt2'
    if not aapt2.is_file():
        aapt2 = next((SDK / 'build-tools').glob('*/aapt2'), None)
    if platform is None or aapt2 is None:
        raise SystemExit('Install Android SDK Platform 35 and Build Tools 35.0.0; set CATGAMER_ANDROID_SDK to the SDK directory.')
    if not (JAVA / 'bin/javac').is_file():
        raise SystemExit('Install OpenJDK 21 and set CATGAMER_JAVA_HOME or JAVA_HOME to its directory.')
    tools = aapt2.parent
    BUILD.mkdir(exist_ok=True)
    ARTIFACTS.mkdir(exist_ok=True)
    for part in ['compiled', 'classes', 'dex', 'assets', 'generated']:
        (BUILD / part).mkdir(exist_ok=True)
    run(sys.executable, ROOT / 'prepare-assets.py')
    run(tools / 'aapt2', 'compile', '--dir', APP / 'res', '-o', BUILD / 'resources.zip')
    run(tools / 'aapt2', 'link', '-o', BUILD / 'resources.apk', '-I', platform,
        '--manifest', BUILD / 'AndroidManifest.xml', '--java', BUILD / 'generated',
        '-A', BUILD / 'assets', BUILD / 'resources.zip')
    sources = sorted(APP.glob('java/**/*.java')) + sorted((BUILD / 'generated').glob('**/*.java'))
    run(JAVA / 'bin/javac', '--release', '8', '-encoding', 'UTF-8', '-classpath', platform, '-d', BUILD / 'classes', *sources)
    run(JAVA / 'bin/jar', 'cf', BUILD / 'classes.jar', '-C', BUILD / 'classes', '.')
    run(tools / 'd8', '--min-api', '26', '--lib', platform, '--output', BUILD / 'dex', BUILD / 'classes.jar')
    unsigned = BUILD / 'unsigned.apk'
    shutil.copyfile(BUILD / 'resources.apk', unsigned)
    with zipfile.ZipFile(unsigned, 'a', compression=zipfile.ZIP_DEFLATED) as apk:
        for dex in (BUILD / 'dex').glob('*.dex'): apk.write(dex, dex.name)
    run(tools / 'zipalign', '-f', '-p', '4', unsigned, BUILD / 'aligned.apk')
    key = ROOT / 'signing/test.jks'
    key.parent.mkdir(exist_ok=True)
    if not key.exists():
        run(JAVA / 'bin/keytool', '-genkeypair', '-keystore', key, '-storepass', 'android', '-keypass', 'android',
            '-alias', 'catgamer-test', '-dname', 'CN=CatGamer Local Test', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '3650')
        key.chmod(0o600)
    version = ET.parse(BUILD / 'AndroidManifest.xml').getroot().get('{http://schemas.android.com/apk/res/android}versionName')
    apk = ARTIFACTS / ('CatGamer-' + version + '.apk')
    run(tools / 'apksigner', 'sign', '--ks', key, '--ks-key-alias', 'catgamer-test', '--ks-pass', 'pass:android',
        '--key-pass', 'pass:android', '--v4-signing-enabled', 'false', '--out', apk, BUILD / 'aligned.apk')
    run(tools / 'apksigner', 'verify', '--verbose', apk)
    run(tools / 'zipalign', '-c', '-v', '4', apk)
    shutil.copyfile(apk, ARTIFACTS / 'CatGamer-test.apk')
    if PUBLISH.exists():
        shutil.rmtree(PUBLISH)
    PUBLISH.mkdir()
    shutil.copyfile(apk, PUBLISH / apk.name)
    (PUBLISH / 'readme.txt').write_text(installation_notes(version, apk.name), encoding='utf-8')
    print('\nAPK:', apk, '\nSize:', apk.stat().st_size, 'bytes\nShare folder:', PUBLISH)

if __name__ == '__main__': build()
