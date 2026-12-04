// Native bridge contracts exercised with stub SDKs; these are not container tests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, 'platform.js'), 'utf8');
const saved = { modelContent: { catgamer: { toy: 'fish', count: 3, palette: 'blue' } }, privateContent: null };
let cases = 0;

async function load({ version = 9550001, methods = {}, options, timers } = {}) {
  const styles = {};
  const context = vm.createContext({
    console, setTimeout: timers ? timers.setTimeout : setTimeout,
    clearTimeout: timers ? timers.clearTimeout : clearTimeout,
    document: { documentElement: { style: { setProperty(name, value) { styles[name] = value; } } } },
    xhs: { launchOptions: options || { miniToolEnv: { buildVersion: version } }, miniTool: methods }
  });
  context.window = context;
  vm.runInContext(source, context);
  await context.CatGamerMiniTool.ready;
  return { platform: context.CatGamerMiniTool, state: context.CatGamerState, styles };
}
async function check(title, callback) { await callback(); cases++; console.log('PASS: ' + title); }

(async () => {
  await check('unknown and old clients never use storage or haptics', async () => {
    for (const version of [null, 'bad', 9459001]) {
      let calls = 0;
      const methods = { getStorage() { calls++; }, setStorage() { calls++; }, vibrateShort() { calls++; } };
      const { platform, state } = await load({ version, methods });
      await state.setWidgetState(saved);
      assert.equal(platform.hasHaptics(), false);
      assert.equal(calls, 0);
      assert.equal(state.widgetState, saved);
    }
  });
  await check('sync-missing version uses documented asynchronous launch options', async () => {
    const { platform } = await load({ version: null, methods: {
      getLaunchOptions: async () => ({ miniToolEnv: { buildVersion: 9500002 } }),
      vibrateShort: async () => ({ errMsg: 'vibrateShort:ok' })
    } });
    assert.equal(platform.hasHaptics(), true);
  });
  await check('empty iOS key initializes without parsing an empty string', async () => {
    const writes = [];
    const { state } = await load({ methods: {
      getStorage: async () => ({ errMsg: 'getStorage:ok', data: '' }),
      setStorage: async value => { writes.push(value); return { errMsg: 'setStorage:ok' }; }
    } });
    assert.equal(state.widgetState, null);
    await state.setWidgetState(saved);
    assert.deepEqual(JSON.parse(writes[0].data), saved);
  });
  await check('saved preferences restore before the game starts', async () => {
    const { state } = await load({ methods: {
      getStorage: async () => ({ errMsg: 'getStorage:ok', data: JSON.stringify(saved) }),
      setStorage: async () => ({ errMsg: 'setStorage:ok' })
    } });
    assert.deepEqual(JSON.parse(JSON.stringify(state.widgetState)), saved);
  });
  await check('read and parse failures preserve earlier storage', async () => {
    for (const getStorage of [async () => { throw new Error('unavailable'); }, async () => ({ errMsg: 'getStorage:ok', data: '{broken' })]) {
      let writes = 0;
      const { platform, state } = await load({ methods: { getStorage, setStorage: async () => { writes++; } } });
      let status;
      platform.onStorageStatus(value => { status = value; });
      await state.setWidgetState(saved);
      assert.equal(status, 'read-failed');
      assert.equal(writes, 0);
    }
  });
  await check('rejected missing keys require a successful key listing', async () => {
    for (const keys of [[], ['catgamer.minitool.v1']]) {
      let writes = 0;
      const { state } = await load({ methods: {
        getStorage: async () => { throw new Error('missing or unreadable'); },
        getStorageInfo: async () => ({ errMsg: 'getStorageInfo:ok', keys }),
        setStorage: async () => { writes++; return { errMsg: 'setStorage:ok' }; }
      } });
      await state.setWidgetState(saved);
      assert.equal(writes, keys.length ? 0 : 1);
    }
  });
  await check('writes are serialized and stop after an unconfirmed save', async () => {
    let concurrent = 0, peak = 0, calls = 0;
    const { state } = await load({ methods: {
      getStorage: async () => ({ errMsg: 'getStorage:ok', data: null }),
      setStorage: async () => {
        calls++; peak = Math.max(peak, ++concurrent);
        await new Promise(resolve => setTimeout(resolve, 2));
        concurrent--;
        return { errMsg: calls === 1 ? 'setStorage:ok' : 'setStorage:fail' };
      }
    } });
    await Promise.all([state.setWidgetState(saved), state.setWidgetState(saved), state.setWidgetState(saved)]);
    assert.equal(peak, 1);
    assert.equal(calls, 2);
  });
  await check('capture haptics use supported categorical strengths', async () => {
    const values = [];
    const { platform } = await load({ version: 9500001, methods: { vibrateShort: async value => { values.push(value.type); } } });
    assert.equal(platform.haptic(0), false);
    assert.equal(platform.haptic(1), true);
    assert.equal(platform.haptic(2), true);
    assert.deepEqual(values, ['light', 'medium']);
  });
  await check('haptic failures remain a local feedback message', async () => {
    const { platform } = await load({ methods: { vibrateShort() { throw new Error('no motor'); } } });
    let failure = false;
    platform.hapticFailed = () => { failure = true; };
    assert.equal(platform.haptic(1), false);
    assert.equal(failure, true);
  });
  await check('screen-on releases after an overlapping pause', async () => {
    const calls = [];
    let release;
    const { platform } = await load({ methods: {
      setKeepScreenOn: value => {
        calls.push(value.keepScreenOn);
        if (calls.length === 1) return new Promise(resolve => { release = resolve; });
        return Promise.resolve({ errMsg: 'setKeepScreenOn:ok' });
      }
    } });
    const start = platform.keepScreenOn(true);
    await Promise.resolve();
    const pause = platform.keepScreenOn(false);
    release({ errMsg: 'setKeepScreenOn:ok' });
    await Promise.all([start, pause]);
    assert.equal(calls[0], true);
    assert.equal(calls[calls.length - 1], false);
    assert.ok(calls.every(value => typeof value === 'boolean'));
    const older = await load({ version: 9549001, methods: { setKeepScreenOn() { assert.fail('wrong client'); } } });
    await older.platform.keepScreenOn(true);
  });
  await check('host capsule and side-swipe area use returned rectangles', async () => {
    const { styles } = await load({ options: { miniToolEnv: { buildVersion: 9550001, windowInfo: {
      windowHeight: 800, windowWidth: 400,
      safeArea: { top: 24, bottom: 780, left: 0, right: 400 },
      gestureArea: { left: 0, right: 24, width: 24, height: 800, bottom: 800 },
      menuButtons: { capsule: { width: 90, height: 32, bottom: 70 }, back: { width: 0, height: 0, bottom: 900 } }
    } } } });
    assert.equal(styles['--cg-content-top'], '70px');
    assert.equal(styles['--cg-content-bottom'], '20px');
    assert.equal(styles['--cg-content-left'], '24px');
  });
  await check('a timed-out read cannot replace in-memory changes later', async () => {
    let late;
    const { platform, state } = await load({ timers: { setTimeout: callback => setTimeout(callback, 5), clearTimeout }, methods: {
      getStorage: () => new Promise(resolve => { late = resolve; }),
      setStorage: async () => assert.fail('Do not overwrite an unread save')
    } });
    await state.setWidgetState(saved);
    late({ errMsg: 'getStorage:ok', data: JSON.stringify({ modelContent: { catgamer: { toy: 'bug' } } }) });
    await Promise.resolve();
    assert.equal(state.widgetState, saved);
    let status;
    platform.onStorageStatus(value => { status = value; });
    assert.equal(status, 'read-failed');
  });
  console.log(cases + ' bridge checks passed. Platform simulator and real devices remain untested.');
})().catch(error => { console.error(error); process.exitCode = 1; });
