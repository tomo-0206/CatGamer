/* Xiaohongshu supplies window.xhs. All game resources stay in the upload ZIP. */
(() => {
  'use strict';
  const key = 'catgamer.minitool.v1';
  const timeoutMs = 1800;
  let state = null, clientVersion = null, storageReady = false, storageStatus = 'memory';
  let writes = Promise.resolve(), screenQueue = Promise.resolve(), screenWanted = false;
  let storageHandler = () => {};

  function api(name, minimum) {
    const sdk = window.xhs && window.xhs.miniTool;
    return clientVersion !== null && clientVersion >= minimum && sdk && typeof sdk[name] === 'function' ? sdk : null;
  }
  function bounded(task) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Platform response timed out')), timeoutMs);
      Promise.resolve(task).then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
    });
  }
  function versionFrom(options) {
    const value = options && options.miniToolEnv && options.miniToolEnv.buildVersion;
    if ((typeof value !== 'number' && typeof value !== 'string') || !/^[1-9]\d{6,}$/.test(String(value))) return null;
    const build = Number(value);
    return Number.isSafeInteger(build) ? Math.floor(build / 1000) : null;
  }
  function status(value) { storageStatus = value; storageHandler(value); }
  function validState(value) {
    return value && typeof value === 'object' && value.modelContent &&
      value.modelContent.catgamer && typeof value.modelContent.catgamer === 'object';
  }
  function applyWindow(info) {
    if (!info || !info.safeArea || !Number.isFinite(info.safeArea.top)) return;
    const visible = rect => rect && rect.width > 0 && rect.height > 0 && Number.isFinite(rect.bottom);
    const menu = info.menuButtons || {};
    const rects = visible(menu.capsule) ? [menu.capsule] : [menu.back, menu.me, menu.share].filter(visible);
    const safe = info.safeArea || {};
    const top = rects.reduce((value, rect) => Math.max(value, rect.bottom), Number.isFinite(safe.top) ? safe.top : 0);
    document.documentElement.style.setProperty('--cg-content-top', Math.max(0, top) + 'px');
    if (Number.isFinite(info.windowHeight) && Number.isFinite(safe.bottom)) {
      document.documentElement.style.setProperty('--cg-content-bottom', Math.max(0, info.windowHeight - safe.bottom) + 'px');
    }
    let left = Number.isFinite(safe.left) ? Math.max(0, safe.left) : 0;
    const gesture = info.gestureArea;
    if (visible(gesture) && Number.isFinite(gesture.right) && gesture.left <= left) left = Math.max(left, gesture.right);
    document.documentElement.style.setProperty('--cg-content-left', left + 'px');
    if (Number.isFinite(info.windowWidth) && Number.isFinite(safe.right)) {
      document.documentElement.style.setProperty('--cg-content-right', Math.max(0, info.windowWidth - safe.right) + 'px');
    }
  }
  async function refreshWindow() {
    const sdk = api('getWindowInfo', 9490);
    if (!sdk) return;
    try { applyWindow(await bounded(sdk.getWindowInfo())); } catch (_) { /* CSS safe-area fallback remains active. */ }
  }
  async function load() {
    let options = window.xhs && window.xhs.launchOptions;
    clientVersion = versionFrom(options);
    const sdk = window.xhs && window.xhs.miniTool;
    if (clientVersion === null && sdk && typeof sdk.getLaunchOptions === 'function') {
      try { options = await bounded(sdk.getLaunchOptions()); clientVersion = versionFrom(options); } catch (_) {}
    }
    applyWindow(options && options.miniToolEnv && options.miniToolEnv.windowInfo);
    refreshWindow();
    const storage = api('getStorage', 9460);
    if (!storage || !api('setStorage', 9460)) return;
    try {
      const result = await bounded(storage.getStorage({ key }));
      if (!result || result.errMsg !== 'getStorage:ok') throw new Error('Storage read not confirmed');
      if (result.data !== null && result.data !== '') {
        const saved = JSON.parse(result.data);
        if (!validState(saved)) throw new Error('Unrecognized saved settings');
        state = saved;
      }
      storageReady = true;
      status('saved');
    } catch (_) {
      // Some clients reject a missing key. Only an explicit key listing proves absence.
      const infoApi = api('getStorageInfo', 9460);
      if (infoApi) {
        try {
          const info = await bounded(infoApi.getStorageInfo());
          if (info && info.errMsg === 'getStorageInfo:ok' && Array.isArray(info.keys) && !info.keys.includes(key)) {
            storageReady = true;
            status('saved');
            return;
          }
        } catch (_) {}
      }
      // A failed read must never overwrite a previous save with defaults.
      status('read-failed');
    }
  }
  window.CatGamerState = {
    get widgetState() { return state; },
    async setWidgetState(next) {
      state = next;
      if (!storageReady) return;
      const data = JSON.stringify(next);
      writes = writes.then(async () => {
        if (!storageReady) return;
        try {
          const sdk = api('setStorage', 9460);
          const result = await bounded(sdk.setStorage({ key, data }));
          if (!result || result.errMsg !== 'setStorage:ok') throw new Error('Storage write not confirmed');
          status('saved');
        } catch (_) { storageReady = false; status('write-failed'); }
      });
      return writes;
    }
  };
  const platform = window.CatGamerMiniTool = {
    ready: load(),
    refreshWindow,
    onStorageStatus(handler) { storageHandler = handler; handler(storageStatus); },
    hasHaptics() { return !!api('vibrateShort', 9500); },
    haptic(level) {
      const sdk = api('vibrateShort', 9500);
      if (!level || !sdk) return false;
      try {
        Promise.resolve(sdk.vibrateShort({ type: level === 1 ? 'light' : 'medium' })).catch(() => platform.hapticFailed());
        return true;
      } catch (_) { platform.hapticFailed(); return false; }
    },
    hapticFailed() {},
    keepScreenOn(value) {
      screenWanted = value === true;
      // Serialize requests so a late start cannot leave the screen awake after a pause.
      screenQueue = screenQueue.then(async () => {
        const sdk = api('setKeepScreenOn', 9550);
        if (!sdk) return;
        const wanted = screenWanted;
        try { await bounded(sdk.setKeepScreenOn({ keepScreenOn: wanted })); } catch (_) {}
        // The host restores its state when the tool closes; this call is best effort.
        if (wanted && !screenWanted) {
          try { await bounded(sdk.setKeepScreenOn({ keepScreenOn: false })); } catch (_) {}
        }
      });
      return screenQueue;
    }
  };
})();
