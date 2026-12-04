(() => {
  'use strict';
  const i18n = globalThis.CatGamerI18n, t = i18n?.t || (text => text);
  const root = document.getElementById('cg-hunt');
  const app = window.CatGamerApp;
  if (!root || !app || window.CatGamerNative) return;
  const q = selector => root.querySelector(selector);
  const standalone = () => !!navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const android = /Android/.test(navigator.userAgent);
  const revision = document.documentElement.dataset.catgamerPwa;
  let ownerLocked = false, holdFrame = 0, guardEntry = false, modalFocus = null;
  let registration = null, installPrompt = null, ready = false, applying = false, needsReload = false;
  let wake = null, wakePending = false, wakeEpoch = 0;
  const watched = new WeakSet();
  const contacts = new Set();
  const hold = new CatGamerOwnerLock();

  const lock = document.createElement('button');
  lock.type = 'button'; lock.className = 'cg-pwa-lock'; lock.hidden = true;
  lock.setAttribute('aria-label', t('长按一秒暂停并解锁操作'));
  lock.innerHTML = '<span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="10" width="12" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="15" r="1.3" fill="currentColor"/></svg></span>';
  root.appendChild(lock);
  q('[data-hold]').hidden = true;

  const more = q('[data-settings-panel="more"]');
  const install = document.createElement('button');
  install.type = 'button'; install.className = 'cg-text-link'; install.dataset.pwaOpen = '';
  install.textContent = t('添加到桌面与离线');
  const status = document.createElement('p');
  status.className = 'cg-pwa-status'; status.dataset.pwaStatus = ''; status.setAttribute('role', 'status');
  const update = document.createElement('button');
  update.type = 'button'; update.className = 'cg-secondary cg-pwa-update'; update.dataset.pwaUpdate = ''; update.hidden = true;
  update.textContent = t('更新到新版本');
  more.insertBefore(install, q('[data-usage-open]'));
  more.insertBefore(status, q('[data-usage-open]'));
  more.insertBefore(update, q('[data-usage-open]'));
  const modal = document.createElement('div');
  modal.className = 'cg-pwa-modal'; modal.hidden = true;
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'cg-pwa-title');
  const steps = ios
    ? '<li>用 Safari 打开本页，点分享按钮。</li><li>选择“添加到主屏幕”；如有“作为网页 App 打开”，请开启。</li><li>从桌面图标打开一次，等到显示“离线已就绪”。</li>'
    : '<li>用系统浏览器或 Chrome 打开本页。</li><li>在浏览器菜单中选择“安装应用”或“添加到主屏幕”。</li><li>从桌面图标打开一次，等到显示“离线已就绪”。</li>';
  const protection = ios
    ? t('在系统“设置 → 辅助功能 → 引导式访问”中开启并设置密码。打开 CatGamer 后，连续按三次顶部按钮或主屏幕按钮，按系统提示开始；结束时再次连续按三次并完成系统验证。请在实际设备上确认生效，保留游戏区域的触摸。')
    : android
      ? t('在系统设置中搜索“固定应用”或“屏幕固定”，按设备提示开启并固定当前应用。不同品牌和浏览器支持不同，系统仍可能保留解除固定或返回桌面的手势。请先确认实际效果。')
      : t('网页不能关闭系统的返回、切换应用或退出全屏手势。请由主人使用设备提供的引导式访问或应用固定功能，并先确认实际效果。');
  modal.innerHTML = '<div class="cg-pwa-panel"><h2 id="cg-pwa-title" class="cg-pwa-title">放到桌面，随时玩</h2><div class="cg-pwa-scroll" data-pwa-scroll tabindex="0"><p class="cg-pwa-status" data-pwa-modal-status role="status"></p><ol>' + steps + '</ol><p class="cg-pwa-small">首次需要联网。清理网站数据或系统回收缓存后，需要重新联网准备。</p><details><summary>先设置系统防误触</summary><p>' + protection + '</p><p class="cg-pwa-small">右上角小锁长按 1 秒，只暂停游戏并开放操作，不会解除系统引导式访问或屏幕固定。</p></details></div><div class="cg-pwa-actions"><button type="button" class="cg-secondary" data-pwa-close>返回</button><button type="button" class="cg-primary" data-pwa-install>知道了</button></div></div>';
  root.appendChild(modal);
  i18n?.apply(modal);
  const modalStatus = q('[data-pwa-modal-status]');
  const installAction = q('[data-pwa-install]');

  function setStatus(message, complete = false) {
    ready = complete;
    for (const element of [status, modalStatus]) { element.textContent = message; element.dataset.ready = String(complete); }
  }
  function updateButtons() {
    update.hidden = !registration?.waiting && !needsReload;
    update.disabled = applying || ownerLocked;
    installAction.textContent = standalone() ? t('完成') : installPrompt ? t('安装到桌面') : t('知道了');
  }
  function cancelHold() {
    hold.cancel(); cancelAnimationFrame(holdFrame); lock.classList.remove('holding'); lock.style.removeProperty('--hold-angle');
  }
  async function syncWake() {
    const wanted = ownerLocked && app.state().running && !app.state().paused && !document.hidden;
    if (!wanted) {
      wakeEpoch++;
      const previous = wake; wake = null;
      if (previous) try { await previous.release(); } catch (_) {}
      return;
    }
    if (wake || wakePending || !navigator.wakeLock) return;
    const epoch = wakeEpoch; wakePending = true;
    try {
      const acquired = await navigator.wakeLock.request('screen');
      if (epoch !== wakeEpoch || !ownerLocked || document.hidden || app.state().paused) await acquired.release();
      else { wake = acquired; acquired.addEventListener('release', () => { if (wake === acquired) wake = null; }); }
    } catch (_) {} finally { wakePending = false; }
  }
  function sync() {
    root.classList.toggle('cg-pwa-locked', ownerLocked);
    lock.hidden = !ownerLocked;
    q('[data-pause]').hidden = ownerLocked || !app.state().paused;
    updateButtons(); void syncWake();
  }
  function holdTick(now) {
    if (!hold.hold) return;
    lock.style.setProperty('--hold-angle', Math.min(360, (now - hold.hold.at) / hold.holdMs * 360) + 'deg');
    if (hold.ready(now)) {
      cancelHold(); ownerLocked = false; app.pause(); sync();
      (app.state().ended ? q('[data-home-return]') : q('[data-resume]')).focus({ preventScroll: true });
    } else holdFrame = requestAnimationFrame(holdTick);
  }
  function ensureHistoryGuard() {
    if (guardEntry) return;
    try { history.pushState({ catgamerOwnerGuard: true }, '', location.href); guardEntry = true; } catch (_) {}
  }
  window.addEventListener('catgamer:state', event => {
    if (event.detail.action === 'start' || event.detail.action === 'resume') { ownerLocked = true; ensureHistoryGuard(); }
    if (!event.detail.running && !event.detail.ended) ownerLocked = false;
    sync();
  });
  document.addEventListener('pointerdown', event => {
    contacts.add(event.pointerId);
    if (contacts.size > 1) cancelHold();
  }, true);
  document.addEventListener('pointermove', event => {
    if (!hold.hold) return;
    hold.move(event.pointerId, event.clientX, event.clientY);
    if (!hold.hold) cancelHold();
  }, true);
  for (const name of ['pointerup', 'pointercancel']) document.addEventListener(name, event => {
    contacts.delete(event.pointerId);
    if (hold.hold?.id === event.pointerId) cancelHold();
  }, true);
  lock.addEventListener('pointerdown', event => {
    event.preventDefault(); event.stopPropagation();
    if (!ownerLocked || contacts.size !== 1 || event.button > 0) return;
    try { lock.setPointerCapture(event.pointerId); } catch (_) {}
    hold.begin(event.pointerId, event.clientX, event.clientY, performance.now());
    lock.classList.add('holding'); holdFrame = requestAnimationFrame(holdTick);
  });
  lock.addEventListener('lostpointercapture', cancelHold);
  lock.addEventListener('click', event => { event.preventDefault(); event.stopImmediatePropagation(); });
  document.addEventListener('click', event => {
    if (ownerLocked && !event.target.closest('[data-arena], .cg-pwa-lock')) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('keydown', event => {
    if (!modal.hidden) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closeModal(); }
      if (event.key === 'Tab') {
        const elements = [...modal.querySelectorAll('button, summary, [tabindex="0"]')].filter(element => !element.hidden && !element.disabled);
        const index = elements.indexOf(document.activeElement);
        event.preventDefault(); elements[(index + (event.shiftKey ? -1 : 1) + elements.length) % elements.length].focus();
      }
      return;
    }
    if (!ownerLocked) return;
    if (event.key === 'Tab') { event.preventDefault(); lock.focus(); return; }
    event.preventDefault(); event.stopImmediatePropagation();
    if (event.key === 'Escape') { app.pause(); sync(); }
    if ((event.key === ' ' || event.key === 'Enter') && document.activeElement === lock && !event.repeat) {
      hold.begin('keyboard', 0, 0, performance.now()); lock.classList.add('holding'); holdFrame = requestAnimationFrame(holdTick);
    }
  }, true);
  document.addEventListener('keyup', event => { if (event.key === ' ' || event.key === 'Enter') cancelHold(); }, true);
  for (const name of ['contextmenu', 'selectstart', 'dragstart']) root.addEventListener(name, event => event.preventDefault());
  function interrupted() { contacts.clear(); cancelHold(); if (ownerLocked) app.pause(); sync(); }
  window.addEventListener('blur', interrupted);
  window.addEventListener('pagehide', interrupted);
  document.addEventListener('visibilitychange', () => { if (document.hidden) interrupted(); });
  document.addEventListener('fullscreenchange', () => {
    if (ownerLocked && !standalone() && !document.fullscreenElement && !document.webkitFullscreenElement) interrupted();
  });
  window.addEventListener('popstate', () => {
    guardEntry = false;
    if (ownerLocked) { ensureHistoryGuard(); interrupted(); }
    else if (!modal.hidden) closeModal();
  });

  function openModal() {
    if (ownerLocked) return;
    modalFocus = document.activeElement;
    q('.cg-tablet').inert = true; modal.hidden = false;
    updateButtons(); q('[data-pwa-scroll]').focus({ preventScroll: true });
    if (registration) void inspectCache(registration.active);
  }
  function closeModal() {
    modal.hidden = true; q('.cg-tablet').inert = false;
    if (modalFocus?.isConnected) modalFocus.focus({ preventScroll: true });
  }
  install.addEventListener('click', openModal);
  q('[data-pwa-close]').addEventListener('click', closeModal);
  installAction.addEventListener('click', async () => {
    if (ready && navigator.storage?.persist) void navigator.storage.persist().catch(() => {});
    if (!standalone() && installPrompt) {
      const prompt = installPrompt; installPrompt = null; updateButtons();
      try { await prompt.prompt(); await prompt.userChoice; } catch (_) {}
    }
    closeModal();
  });
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; updateButtons(); });
  window.addEventListener('appinstalled', () => { installPrompt = null; updateButtons(); });

  function cacheStatus(worker) {
    return new Promise((resolve, reject) => {
      if (!worker) { reject(new Error('No active offline worker')); return; }
      const channel = new MessageChannel();
      const timer = setTimeout(() => { channel.port1.close(); reject(new Error('Offline status timed out')); }, 4000);
      channel.port1.onmessage = event => { clearTimeout(timer); channel.port1.close(); resolve(event.data); };
      worker.postMessage({ type: 'CACHE_STATUS' }, [channel.port2]);
    });
  }
  async function inspectCache(worker) {
    try {
      const result = await cacheStatus(worker);
      if (result.complete && result.revision === revision) setStatus(t('离线已就绪 · 从桌面图标打开后可断网玩'), true);
      else if (result.complete) { needsReload = true; setStatus(t('已有新版本，请在休息时更新')); }
      else setStatus(t('离线内容尚未准备完整，请联网后重新打开'));
    } catch (_) { if (!ready) setStatus(t('暂未确认离线就绪，请保持联网后再试')); }
    updateButtons();
  }
  function watchRegistration(reg) {
    registration = reg; updateButtons();
    if (reg.active) void inspectCache(reg.active);
    if (watched.has(reg)) return;
    watched.add(reg);
    const watchWorker = worker => {
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed') setTimeout(updateButtons, 0);
        if (worker.state === 'redundant' && !ready) setStatus(t('离线准备未完成，请联网后重新打开'));
      });
    };
    watchWorker(reg.installing);
    reg.addEventListener('updatefound', () => watchWorker(reg.installing));
  }
  update.addEventListener('click', () => {
    const state = app.state();
    if (ownerLocked || state.running && !state.paused || state.notice || applying) return;
    if (registration?.waiting) {
      applying = true; updateButtons(); setStatus(t('正在更新，设置会保留'));
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(() => { if (applying) { applying = false; updateButtons(); setStatus(t('更新暂未完成，请稍后重试'), ready); } }, 6000);
    } else if (needsReload) location.reload();
  });
  if (!window.isSecureContext) setStatus(t('当前地址仅供联网试玩，离线安装需要 HTTPS 网址'));
  else if (!('serviceWorker' in navigator)) setStatus(t('当前浏览器不支持离线安装，可联网试玩'));
  else {
    setStatus(t('正在准备离线内容…'));
    const base = new URL('./', location.href);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (applying) {
        applying = false;
        const state = app.state();
        if (!ownerLocked && (!state.running || state.paused) && !state.notice) location.reload();
        else { needsReload = true; updateButtons(); }
      }
      if (registration?.active) void inspectCache(registration.active);
    });
    navigator.serviceWorker.register(new URL('sw.js', base).href, { scope: base.href, updateViaCache: 'none' })
      .then(watchRegistration)
      .catch(() => { if (!ready) setStatus(t('离线准备未完成，请联网后重新打开')); });
    navigator.serviceWorker.ready.then(reg => { watchRegistration(reg); void inspectCache(reg.active); }).catch(() => {});
  }
  updateButtons(); sync();
})();
