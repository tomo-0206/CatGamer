/* Runs after the shared game has bound its controls. */
(() => {
  const root = document.getElementById('cg-hunt');
  const platform = window.CatGamerMiniTool;
  const chinese = window.CatGamerI18n.language === 'zh';
  const copy = (zh, en) => chinese ? zh : en;
  const storageNote = root.querySelector('[data-storage-note]');
  platform.onStorageStatus(value => {
    const messages = {
      memory: copy('当前环境暂不能保存设置，本次调整仅在此次打开期间保留。', 'Settings cannot be saved in this environment. Changes last for this visit only.'),
      'read-failed': copy('未能读取已存设置，本次调整仅在此次打开期间保留。', 'Saved settings could not be read. Changes last for this visit only.'),
      'write-failed': copy('设置未确认保存，本次调整暂时保留在当前画面中。', 'Saving was not confirmed. Your changes remain in this session.')
    };
    storageNote.textContent = value === 'saved' ? '' : messages[value];
  });
  platform.hapticFailed = () => {
    root.querySelector('[data-haptic-note]').textContent = copy('未能触发震动，动画和声音仍可使用。', 'Vibration could not start. Visual and sound feedback are still available.');
  };
  const details = root.querySelector('[data-usage-details]');
  details.innerHTML = '';
  [
    copy('使用与隐私', 'Use & privacy'),
    copy('建议贴好屏幕保护膜，把设备平放在稳固、低矮的位置，主人陪在旁边。', 'Use a screen protector, lay the device flat on a stable, low surface, and stay nearby.'),
    copy('长按暂停用于减少误触。小红书的关闭按钮和系统手势仍可使用。', 'Hold to pause to reduce accidental taps. Xiaohongshu’s close controls and system gestures remain available.'),
    copy('游戏画面和拟音在设备上生成，不含广告、统计或账号系统。设置通过小红书本地缓存保存；平台数据处理遵循小红书的隐私政策。', 'Graphics and sounds are generated on your device. There are no ads, analytics or game accounts. Settings use Xiaohongshu’s local storage; platform data is handled under Xiaohongshu’s privacy policy.')
  ].forEach((text, index) => {
    const element = document.createElement(index === 0 ? 'summary' : 'p');
    element.textContent = text;
    details.appendChild(element);
  });
  const resize = () => {
    document.documentElement.style.setProperty('--tablet-height', window.innerHeight + 'px');
  };
  let resizeTimer;
  resize();
  window.addEventListener('resize', () => {
    resize();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(platform.refreshWindow, 120);
  });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  document.addEventListener('touchmove', event => {
    if (event.touches.length > 1 || !event.target.closest('[data-settings], [data-usage-scroll]')) event.preventDefault();
  }, { passive: false });
  document.addEventListener('dblclick', event => event.preventDefault(), { passive: false });
  ['gesturestart', 'gesturechange'].forEach(name => document.addEventListener(name, event => event.preventDefault(), { passive: false }));
  ['contextmenu', 'selectstart', 'dragstart'].forEach(name => root.addEventListener(name, event => event.preventDefault()));
  window.addEventListener('catgamer:state', event => {
    const state = event.detail;
    platform.keepScreenOn(state.running && !state.paused && !document.hidden);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) platform.keepScreenOn(false); });
  window.addEventListener('pagehide', () => { window.CatGamerApp.pause(); platform.keepScreenOn(false); });
  root.querySelectorAll('[data-boot-control]').forEach(button => { button.disabled = false; });
  root.querySelector('[data-startup]').hidden = true;
  root.querySelector('[data-static-prey]').hidden = true;
  root.removeAttribute('aria-busy');
})();
