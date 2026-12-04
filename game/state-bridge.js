(() => {
  const key = 'catgamer.tablet.v1';
  const initial = {
    modelContent: {
      catgamer: { toy: 'mouse', pace: 'burst', pattern: 'hunt', sound: 'both', catchSound: 'random', palette: 'yellow', duration: 2, size: 2, count: 1, haptics: 1 }
    },
    privateContent: null
  };
  let state = initial;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved && typeof saved === 'object' && saved.modelContent) state = saved;
  } catch (_) {}
  window.openai = {
    get widgetState() { return state; },
    async setWidgetState(next) {
      state = next;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch (_) {}
    }
  };
})();
