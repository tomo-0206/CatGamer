(() => {
  const i18n = globalThis.CatGamerI18n, t = i18n?.t || (text => text);
  const app = window.CatGamerApp;
  const native = window.CatGamerNative;
  if (!app || !native) return;
  const root = document.getElementById('cg-hunt');
  const guard = new CatGamerOwnerLock();
  const pinLimit = t('可减少通知栏、任务栏误触，但无法完全阻止通过系统手势返回桌面。');
  let locked = false, holdFrame = 0, systemMode = 0, pinned = false, trial = false, pendingAction = null, unlockPending = false, unlockId = 0, unlockTimeout = 0;
  const contacts = new Set();
  const lock = document.createElement('button');
  lock.className = 'cg-owner-lock'; lock.hidden = true;
  lock.setAttribute('aria-label', t('长按一秒解锁并暂停'));
  lock.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10" width="15" height="11" rx="4"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/></svg>';
  const rest = document.createElement('div'); rest.className = 'cg-native-rest'; rest.hidden = true; rest.textContent = t('已暂停 · 长按右上角继续');
  const protection = document.createElement('div'); protection.className = 'cg-native-protection'; protection.hidden = true;
  protection.setAttribute('role','dialog'); protection.setAttribute('aria-modal','true'); protection.setAttribute('aria-label',t('系统固定应用'));
  protection.innerHTML = '<div class="cg-owner-panel"><h2>临时固定屏幕</h2><p class="cg-pin-message">游戏时临时固定，长按小锁 1 秒后请求解除。</p><button type="button" data-pin-retry>开启临时固定</button><p class="cg-pin-limit">'+pinLimit+'</p><button type="button" data-pin-trial>不固定，仅测试画面</button><p class="cg-trial-note">测试画面不限制系统返回桌面。</p><button type="button" data-pin-cancel>返回</button></div>';
  const trialBadge = document.createElement('div'); trialBadge.className = 'cg-trial-badge'; trialBadge.hidden = true; trialBadge.textContent = t('试玩 · 系统手势未锁');
  document.body.append(lock, rest, protection, trialBadge);
  i18n?.apply(protection);
  const settings = root.querySelector('[data-settings]');
  const pin = document.createElement('button'); pin.type = 'button'; pin.className = 'cg-native-pin'; pin.textContent = t('固定应用');
  const note = document.createElement('p'); note.className = 'cg-native-note'; note.textContent = pinLimit;
  const nativeOptions = root.querySelector('[data-native-options]') || settings;
  nativeOptions.append(pin, note);
  const unlockNotice = document.createElement('p'); unlockNotice.className = 'cg-native-note'; unlockNotice.hidden = true; unlockNotice.setAttribute('aria-live','polite');
  const retryUnlock = document.createElement('button'); retryUnlock.type = 'button'; retryUnlock.className = 'cg-secondary'; retryUnlock.textContent = t('重试解除固定'); retryUnlock.hidden = true;
  root.querySelector('.cg-pause-card').append(unlockNotice,retryUnlock);
  retryUnlock.addEventListener('click', () => { if (!locked) releaseSystemLock(); });
  const hint = document.createElement('span'); hint.className = 'cg-native-note'; hint.textContent = t('系统固定：待开启');
  nativeOptions.append(hint);
  const navigationHelp = document.createElement('details'); navigationHelp.className = 'cg-navigation-help';
  navigationHelp.innerHTML = '<summary>手势容易误触？试试按键导航</summary><p>在平板系统设置中搜索“系统导航”“导航方式”或“全屏手势”，如有“按键导航”或“三键导航”，可尝试切换后再开启临时固定。</p><p>不同品牌、型号和系统版本的入口不同，可能在“系统”“系统和更新”“桌面”或“辅助功能”等分类中；部分机型不支持切换。玩完后可自行改回手势导航。</p><p>按键导航可减少边缘轻扫误触，但仍可能误按返回、主页等导航键，不能保证完全防退出。</p>';
  nativeOptions.append(navigationHelp);
  i18n?.apply(navigationHelp);
  // Remove the old one-second pause gesture in the Android build.
  const oldHold = root.querySelector('[data-hold]'); oldHold.hidden = true;
  function cancelHold() { guard.cancel(); cancelAnimationFrame(holdFrame); lock.classList.remove('holding'); lock.style.removeProperty('--hold-angle'); }
  function resetTouch() { cancelHold(); contacts.clear(); }
  function sync() {
    const state = app.state();
    document.body.classList.toggle('cg-native-locked', locked);
    lock.hidden = !locked;
    rest.textContent = unlockPending ? t('正在解除临时固定…') : pinned || trial ? t('已暂停 · 长按右上角解锁') : t('系统固定已解除 · 长按右上角解锁');
    rest.hidden = !(locked && (unlockPending || state.running && state.paused));
    trialBadge.hidden = !(locked && trial && state.running);
    for (const selector of ['[data-resume]','[data-finish]','[data-home-return]']) root.querySelector(selector).disabled = unlockPending;
    retryUnlock.disabled = unlockPending;
    updateStatus();
    native.stateChanged(locked && !unlockPending, locked && !unlockPending && state.running && !state.paused);
  }
  function releaseSystemLock() {
    if (unlockPending) return;
    resetTouch(); unlockPending = true;
    const request = ++unlockId;
    app.pause(); unlockNotice.hidden = false; unlockNotice.textContent = t('正在解除临时固定…'); retryUnlock.hidden = true; sync();
    clearTimeout(unlockTimeout);
    unlockTimeout = setTimeout(() => window.CatGamerAndroid.ownerUnlocked(request,false,systemMode),3500);
    native.unlockSession(request);
  }
  function unlock() { if (locked) releaseSystemLock(); }
  function tick(now) {
    if (!guard.hold) return;
    lock.style.setProperty('--hold-angle', Math.min(360, (now - guard.hold.at) / guard.holdMs * 360) + 'deg');
    if (guard.ready(now) && contacts.size === 1) unlock();
    else holdFrame = requestAnimationFrame(tick);
  }
  document.addEventListener('pointerdown', e => { contacts.add(e.pointerId); if (contacts.size > 1) cancelHold(); }, true);
  document.addEventListener('pointermove', e => {
    if (!guard.hold) return;
    guard.move(e.pointerId,e.clientX,e.clientY);
    if (!guard.hold) cancelHold();
  }, true);
  ['pointerup','pointercancel'].forEach(name => document.addEventListener(name, e => { contacts.delete(e.pointerId); if (guard.hold?.id === e.pointerId) cancelHold(); }, true));
  lock.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!locked || contacts.size !== 1) return;
    lock.setPointerCapture(e.pointerId); guard.begin(e.pointerId, e.clientX, e.clientY, performance.now());
    lock.classList.add('holding'); holdFrame = requestAnimationFrame(tick);
  });
  lock.addEventListener('lostpointercapture', cancelHold);
  lock.addEventListener('keydown', e => {
    if (!locked || ![' ','Enter'].includes(e.key)) return;
    e.preventDefault();
    if (e.repeat || contacts.size) return;
    contacts.add('keyboard'); guard.begin('keyboard',0,0,performance.now());
    lock.classList.add('holding'); holdFrame = requestAnimationFrame(tick);
  });
  lock.addEventListener('keyup', e => { if ([' ','Enter'].includes(e.key)) { e.preventDefault(); contacts.delete('keyboard'); cancelHold(); } });
  lock.addEventListener('blur', () => { contacts.delete('keyboard'); cancelHold(); });
  pin.addEventListener('click', () => { if (!locked && !unlockPending) native.setPinned(!pinned); });
  function cancelPlay() {
    const hadPending = !!pendingAction;
    pendingAction = null; protection.hidden = true; native.cancelPlayRequest();
    if (hadPending) releaseSystemLock();
  }
  function updateStatus() {
    pin.textContent = systemMode === 1 ? t('专用锁定 · 取消') : pinned ? t('临时固定 · 取消') : t('开启临时固定');
    hint.textContent = unlockPending ? t('正在解除临时固定…') : systemMode === 1 ? t('专用锁定：已开启') : pinned ? t('临时固定：已开启') : trial ? t('试玩 · 系统手势未锁') : t('未固定 · 可返回桌面、打开通知栏和任务栏');
  }
  function requestPlay(button) {
    pendingAction = button;
    protection.hidden = false;
    protection.querySelector('.cg-pin-message').textContent = t('游戏时临时固定，长按小锁 1 秒后请求解除。');
    protection.querySelector('[data-pin-retry]').textContent = t('开启临时固定');
    native.requestPlay();
  }
  for (const button of [root.querySelector('[data-start]'), root.querySelector('[data-resume]')]) {
    button.addEventListener('click', e => {
      if (app.state().notice) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (unlockPending) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      // Re-check Android's actual state on every start, including after returning from Settings.
      if (native.canPlay()) { pendingAction = null; protection.hidden = true; return; }
      e.preventDefault(); e.stopImmediatePropagation(); requestPlay(button);
    }, true);
  }
  protection.querySelector('[data-pin-retry]').addEventListener('click', () => {
    if (pendingAction && native.canPlay()) {
      const button = pendingAction; pendingAction = null; protection.hidden = true;
      button.click(); // Kept inside the owner's touch event so audio can start normally.
    } else native.requestPlay();
  });
  protection.querySelector('[data-pin-trial]').addEventListener('click', () => {
    if (!pendingAction || locked || !native.chooseTrial()) return;
    const button = pendingAction; pendingAction = null; protection.hidden = true;
    trial = !pinned; updateStatus(); button.click();
  });
  protection.querySelector('[data-pin-cancel]').addEventListener('click', cancelPlay);
  window.addEventListener('catgamer:state', e => {
    if (['start','resume'].includes(e.detail.action)) { locked = true; resetTouch(); unlockNotice.hidden = true; retryUnlock.hidden = true; }
    if (e.detail.action === 'home') { trial = false; native.clearTrial(); updateStatus(); }
    sync();
  });
  // Keyboard and Android back cannot bypass the pause hold.
  root.addEventListener('keydown', e => { if (locked && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); resetTouch(); } }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('selectstart', e => e.preventDefault());
  window.CatGamerAndroid = {
    back() {
      if (app.state().notice) { app.dismissNotice(); return; }
      if (unlockPending) return;
      if (!protection.hidden) cancelPlay();
      else if (locked) { resetTouch(); rest.textContent = t('长按右上角锁图标 1 秒'); rest.hidden = false; setTimeout(sync, 2400); }
      else if (app.state().settings) app.closeSettings();
      else if (app.state().running) root.querySelector('[data-resume]').click();
      else native.exitApp();
    },
    suspend() { resetTouch(); app.pause(); sync(); },
    ownerUnlocked(request,success,mode) {
      if (!unlockPending || request !== unlockId) return;
      clearTimeout(unlockTimeout); unlockPending = false; locked = false; trial = false; resetTouch();
      window.CatGamerAndroid.pinState(mode); sync();
      unlockNotice.hidden = success;
      unlockNotice.textContent = success ? '' : t('系统固定尚未确认解除，请重试或使用系统解除固定方式。');
      retryUnlock.hidden = success;
      if (app.state().running) root.querySelector('[data-resume]').focus({preventScroll:true});
    },
    pinState(value) {
      systemMode = typeof value === 'number' ? value : value ? 2 : 0;
      const lost = pinned && systemMode === 0; pinned = systemMode !== 0;
      if (pinned) trial = false;
      updateStatus();
      if (systemMode === 0 && !unlockPending) { unlockNotice.hidden = true; retryUnlock.hidden = true; }
      trialBadge.hidden = !(locked && trial && app.state().running);
      if (lost && locked && !unlockPending) { app.pause(); sync(); }
    },
    allowPlay() {
      if (!pendingAction) return;
      protection.hidden = false;
      protection.querySelector('.cg-pin-message').textContent = systemMode === 1 ? t('专用设备锁定已开启。') : t('临时固定已开启。长按小锁 1 秒后会请求解除；系统仍保留解除固定入口。');
      protection.querySelector('[data-pin-retry]').textContent = t('开始游戏');
    },
    playNeedsPin() {
      if (!pendingAction) return;
      protection.hidden = false;
      protection.querySelector('.cg-pin-message').textContent = t('系统尚未固定。请在系统设置中开启“固定应用”，返回后再试。');
    },
    pinError(releasing=false) { note.textContent = pinLimit + (releasing ? t('系统固定未解除，请使用系统解除固定方式，或再试一次。') : t('未能开启固定，可在系统设置中查找“固定应用”，或选择试玩。')); },
    isLocked() { return locked; }
  };
  sync();
})();
