const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const project = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(__dirname, 'i18n.js'), 'utf8');
const han = /[\u3400-\u9fff]/;

function fixture(language, languages = [], nativeLanguage) {
  const manifest = { getAttribute() {}, setAttribute(name, value) { this[name] = value; } };
  const description = { content: '给猫咪的小玩具，可添加到桌面，离线追逐、抓住和捉迷藏。', getAttribute() { return this.content; }, setAttribute(name, value) { this[name] = value; } };
  const document = {
    documentElement: {},
    querySelector(selector) { return selector.startsWith('link') ? manifest : description; },
    createTreeWalker(root) {
      const descendants = [];
      function collect(node) { for (const child of node.children || []) { descendants.push(child); collect(child); } }
      collect(root); let index = 0;
      return { nextNode: () => descendants[index++] || null };
    }
  };
  const context = { navigator: { language, languages }, document };
  if (nativeLanguage !== undefined) context.CatGamerNative = { getLanguage: () => nativeLanguage };
  vm.runInNewContext(source, context);
  return { api: context.CatGamerI18n, document, manifest, description };
}

for (const language of ['zh', 'zh-CN', 'zh-Hans', 'zh-TW', 'zh-Hant-HK', 'ZH_cn']) {
  const f = fixture(language);
  assert.equal(f.api.language, 'zh', language);
  assert.equal(f.api.t('设置'), '设置');
  assert.equal(f.manifest.href, './manifest.zh.webmanifest');
  assert.equal(f.document.documentElement.lang, 'zh-CN');
}
for (const language of ['en', 'en-US', 'ja-JP', 'fr-FR', 'de-DE', 'ar-SA', 'unknown', undefined]) {
  const f = fixture(language, ['fr-FR', 'zh-CN']);
  assert.equal(f.api.language, 'en', language);
  assert.equal(f.api.t('设置'), 'Settings');
  assert.equal(f.manifest.href, './manifest.webmanifest');
  assert.equal(f.document.documentElement.lang, 'en');
  assert.equal(f.document.documentElement.dir, 'ltr');
  assert.equal(han.test(f.description.content), false);
}
assert.equal(fixture(undefined, ['zh-TW']).api.language, 'zh');
assert.equal(fixture('en-US', ['en-US', 'zh-CN']).api.language, 'en', 'A secondary Chinese language never overrides the primary one');
assert.equal(fixture('zh-CN', [], 'ja').api.language, 'en', 'Android uses the primary system locale rather than the WebView language');
assert.equal(fixture('en-US', [], 'zh').api.language, 'zh');
const en = fixture('en-US').api;
assert.equal(en.t('{count} 只{toy}场景预览', { count: 3, toy: 'Fish' }), 'Preview: Fish × 3');

function element(attrs = {}, children = [], tagName = 'DIV') {
  const node = { nodeType: 1, tagName, attrs, children, getAttribute: name => attrs[name], setAttribute: (name, value) => { attrs[name] = value; } };
  for (const child of children) child.parentElement = node;
  return node;
}
const text = { nodeType: 3, data: '  设置  ' };
const sourceText = { nodeType: 3, data: '设置' };
const root = element({ 'aria-label': '主人首页' }, [element({ title: '关闭设置' }, [text]), element({}, [sourceText], 'SCRIPT')]);
en.apply(root);
assert.equal(root.attrs['aria-label'], 'Home');
assert.equal(root.children[0].attrs.title, 'Close settings');
assert.equal(text.data, '  Settings  ');
assert.equal(sourceText.data, '设置', 'Program source is never translated');

// Every Chinese UI literal must have an English translation, including HTML
// created later by the installation and Android protection controllers.
const messages = new Set();
function htmlMessages(html) {
  for (const value of html.split(/<[^>]*>/)) if (han.test(value.trim())) messages.add(value.trim());
  for (const match of html.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]*)"/g)) if (han.test(match[1])) messages.add(match[1]);
}
const app = fs.readFileSync(path.join(__dirname, 'source.html'), 'utf8');
htmlMessages(app.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/g, ''));
const scripts = [...app.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
scripts.push(...['pwa/pwa.js', 'android/native.js'].map(name => fs.readFileSync(path.join(project, name), 'utf8')));
for (const script of scripts) {
  new vm.Script(script);
  for (const match of script.matchAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g)) {
    if (match[0][0] !== "'" && match[0][0] !== '"') continue;
    const value = vm.runInNewContext(match[0]);
    if (!han.test(value)) continue;
    if (value.includes('<') && value.includes('>')) htmlMessages(value);
    else {
      messages.add(value);
      assert.match(script.slice(0, match.index), /t\(\s*$/, 'Dynamic message must use the translator: ' + value);
    }
  }
}
for (const message of messages) assert.equal(han.test(en.t(message)), false, 'Missing English translation: ' + message);
const dist = path.join(project, 'pwa-site/dist');
const englishManifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.webmanifest')));
const chineseManifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.zh.webmanifest')));
assert.equal(englishManifest.lang, 'en'); assert.equal(chineseManifest.lang, 'zh-CN');
assert.equal(englishManifest.id, chineseManifest.id, 'Switching language preserves app identity');
assert.equal(englishManifest.start_url, chineseManifest.start_url);
const page = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
assert.ok(page.indexOf('globalThis.CatGamerI18n =') < page.indexOf('data-hunt-engine'), 'Language is selected before the game starts');
assert.match(page, /html\[lang="en"\].*Hold the top-right lock to continue/);
console.log('PASS: primary language selection; all Chinese locales; non-Chinese English fallback; Android locale; both install manifests; static and dynamic English coverage for ' + messages.size + ' messages; accessible labels.');
