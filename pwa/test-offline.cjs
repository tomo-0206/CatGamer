// Run the built worker against real Request/Response objects and an in-memory cache.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = path.join(__dirname, '../pwa-site/dist');
const revision = JSON.parse(fs.readFileSync(path.join(dir, 'version.json'))).revision;
const source = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');

function fixture({ base = 'https://cat.test/', rev = revision, stores = new Map(), failure = null } = {}) {
  const listeners = {}, calls = [], state = { offline: false, claimed: 0, skipped: 0 };
  const key = request => typeof request === 'string' ? request : request.url;
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const map = stores.get(name);
      return { async put(url, response) { map.set(key(url), response.clone()); }, async match(url) { return map.get(key(url))?.clone(); } };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
  };
  const fetch = async request => {
    const url = key(request); calls.push(url);
    if (state.offline || failure === 'network') throw new TypeError('Offline');
    if (failure === 'asset' && url.endsWith('icon-512.png')) return new Response('not found', { status: 404 });
    if (failure === 'localized-manifest' && url.endsWith('manifest.zh.webmanifest')) return new Response('not found', { status: 404 });
    if (url.endsWith('/index.html')) throw new TypeError('Static host redirects index.html; redirects are forbidden');
    const html = url === base;
    const body = html ? failure === 'login' ? '<html>Log in</html>' : '<html data-catgamer-pwa="' + rev + '">game ' + rev + '</html>'
      : url.endsWith('.png') ? failure === 'icon-login' ? '<html>Log in</html>' : new Uint8Array([137,80,78,71,13,10,26,10])
      : url.endsWith('version.json') ? JSON.stringify({ revision: failure === 'mixed' ? 'wrong-release' : rev })
      : url.endsWith('.webmanifest') ? JSON.stringify({ start_url: './', display: 'standalone' }) : url;
    return new Response(body, { status: 200, headers: { 'Content-Type': html ? 'text/html' : 'application/octet-stream' } });
  };
  const self = {
    location: { href: base + 'sw.js' }, addEventListener(name, listener) { listeners[name] = listener; },
    clients: { async claim() { state.claimed++; } }, async skipWaiting() { state.skipped++; },
  };
  vm.runInNewContext(source.replaceAll(revision, rev), { self, caches, fetch, URL, Request, Response });
  async function lifecycle(name) { const jobs = []; listeners[name]({ waitUntil(job) { jobs.push(job); } }); await Promise.all(jobs); }
  async function request(url, method = 'GET') {
    let response;
    const req = new Request(url, { method });
    listeners.fetch({ request: req, respondWith(value) { response = value; } });
    return await (response || fetch(req));
  }
  async function message(type) {
    let reply; const jobs = [];
    listeners.message({ data: { type }, ports: [{ postMessage(value) { reply = value; } }], waitUntil(job) { jobs.push(job); } });
    await Promise.all(jobs); return reply;
  }
  return { state, calls, stores, lifecycle, request, message };
}

(async () => {
  const f = fixture();
  await f.lifecycle('install');
  assert.equal(f.state.skipped, 0, 'Installation never forces an active game to update');
  await f.lifecycle('activate');
  assert.equal(f.state.claimed, 1);
  const status = await f.message('CACHE_STATUS');
  assert.equal(status.complete, true); assert.equal(status.revision, revision);
  const populatedCalls = f.calls.length;
  f.state.offline = true;
  for (const url of ['https://cat.test/', 'https://cat.test/?source=qr', 'https://cat.test/index.html?launch=home']) {
    assert.match(await (await f.request(url)).text(), new RegExp(revision));
  }
  for (const asset of f.calls.slice()) assert.equal((await f.request(asset)).status, 200);
  assert.equal(f.calls.length, populatedCalls, 'All offline app resources come from the installed release');
  await assert.rejects(f.request('https://other.test/private'), /Offline/);
  await assert.rejects(f.request('https://cat.test/not-the-app'), /Offline/);
  await assert.rejects(f.request('https://cat.test/', 'POST'), /Offline/);
  assert.equal(f.stores.size, 1);

  for (const failure of ['network', 'asset', 'localized-manifest', 'login', 'icon-login', 'mixed']) {
    const update = fixture({ stores: f.stores, rev: 'broken-' + failure, failure });
    await assert.rejects(update.lifecycle('install'));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal((await f.message('CACHE_STATUS')).complete, true, 'Failed updates preserve the working release');
    assert.equal([...f.stores.keys()].some(key => key.endsWith('broken-' + failure)), false);
    assert.equal(update.state.skipped, 0);
  }
  const other = fixture({ stores: f.stores, base: 'https://cat.test/another/', rev: 'another-app' });
  await other.lifecycle('install'); await other.lifecycle('activate');
  assert.equal(f.stores.size, 2, 'Subdirectory installs cannot erase each other');
  const update = fixture({ stores: f.stores, rev: 'new-complete-release' });
  await update.lifecycle('install');
  assert.equal(f.stores.size, 3, 'Old release remains until activation');
  assert.equal(update.state.skipped, 0);
  await update.message('SKIP_WAITING'); assert.equal(update.state.skipped, 1);
  await update.lifecycle('activate');
  assert.equal(f.stores.size, 2);
  assert.equal([...f.stores.keys()].some(key => key.endsWith('another-app')), true);
  update.state.offline = true;
  assert.match(await (await update.request('https://cat.test/')).text(), /new-complete-release/);

  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const [, script] of page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script(script);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.webmanifest')));
  assert.equal(manifest.scope, './'); assert.equal(manifest.start_url, './'); assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) assert.equal(fs.existsSync(path.join(dir, icon.src)), true);
  assert.equal(/<script[^>]+src=|<link[^>]+href=["']https?:/i.test(page), false);
  assert.equal(/赞助|打赏|捐赠|CatGamer-test\.apk|data-native-options[^>]+href/.test(page), false);
  console.log('PASS: complete offline release; cold navigation and all assets without network; atomic failed updates; login-page rejection; scope isolation; owner-triggered activation; install manifest; no external scripts or payment/APK links.');
})().catch(error => { console.error(error); process.exitCode = 1; });
