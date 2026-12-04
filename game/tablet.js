(() => {
  const root = document.getElementById('cg-hunt');
  const resize = () => document.documentElement.style.setProperty('--tablet-height', window.innerHeight + 'px');
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  document.addEventListener('touchmove', e => {
    if (e.touches.length > 1 || !e.target.closest('[data-settings], [data-usage-scroll]')) e.preventDefault();
  }, { passive:false });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive:false });
  ['gesturestart','gesturechange'].forEach(name => document.addEventListener(name, e => e.preventDefault(), { passive:false }));
  root.querySelector('[data-start]').addEventListener('click', () => {
    if (window.CatGamerNative) return;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
      const request = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (request) Promise.resolve(request.call(document.documentElement)).catch(() => {});
    } catch (_) {}
  });
})();
