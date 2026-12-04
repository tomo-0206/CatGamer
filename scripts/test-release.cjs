// Verify the versions actually embedded in both build outputs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const packageInfo = JSON.parse(read('package.json'));
const version = packageInfo.version;
const pageRelease = name => {
  const match = read(name).match(/globalThis\.CatGamerRelease=(\{[^;]+\});/);
  assert.ok(match, 'Missing embedded release in ' + name);
  return JSON.parse(match[1]);
};

assert.match(version, /^\d+\.\d+\.\d+$/);
assert.equal(JSON.parse(read('package-lock.json')).version, version);
assert.equal(JSON.parse(read('package-lock.json')).packages[''].version, version);
const pwa = JSON.parse(read('pwa-site/dist/version.json'));
assert.equal(pwa.version, version);
assert.deepEqual(pageRelease('pwa-site/dist/index.html'), pwa);

if (!process.argv.includes('--pwa')) {
  const build = packageInfo.catgamer.androidVersionCode;
  assert.ok(Number.isInteger(build) && build > 0);
  for (const file of ['game/dist/index.html', 'android/build/assets/index.html']) {
    assert.deepEqual(pageRelease(file), { version, build }, file);
  }
  const manifest = read('android/build/AndroidManifest.xml');
  assert.equal(manifest.match(/android:versionName="([^"]+)"/)[1], version);
  assert.equal(Number(manifest.match(/android:versionCode="([^"]+)"/)[1]), build);
}
console.log('PASS: shared release version matches the PWA metadata, embedded pages and Android manifest.');
