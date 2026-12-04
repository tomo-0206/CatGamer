// Build from source, then run the existing offline, touch, motion and audio checks.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const pwaOnly = process.argv.includes('--pwa');
const python = process.env.CATGAMER_PYTHON || 'python3';

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status || 1);
}

run(python, ['pwa/build.py']);
const tests = ['game/test-i18n.cjs', 'pwa/test-offline.cjs', 'pwa/test-owner.cjs'];
if (!pwaOnly) {
  run(python, ['android/prepare-assets.py']);
  tests.push(...[
    'owner-lock', 'native-flow'
  ].map(name => 'android/test-' + name + '.cjs'));
  tests.push(...['usage', 'motion', 'swarm', 'audio'].map(name => 'game/test-' + name + '.cjs'));
}
run(process.execPath, ['scripts/test-release.cjs', ...(pwaOnly ? ['--pwa'] : [])]);
for (const test of tests) run(process.execPath, [test]);
