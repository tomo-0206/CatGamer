// Exercise the shipped PWA controller, including interrupted holds and updates.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
function fixture({ secure = false } = {}) {
  let now = 0, id = 0, reloads = 0, pushCount = 0;
  const frames = new Map(), timers = new Map(), nodes = new Map();
  let document;
  class Element {
    constructor() {
      this.hidden = false; this.disabled = false; this.isConnected = true; this.listeners = {}; this.children = []; this.dataset = {};
      const classes = new Set();
      this.classList = { add: n => classes.add(n), remove: n => classes.delete(n), contains: n => classes.has(n), toggle: (n, on) => on ? classes.add(n) : classes.delete(n) };
      this.style = { setProperty() {}, removeProperty() {} };
    }
    addEventListener(name, fn, options) { (this.listeners[name] ||= []).push({ fn, capture: options === true }); }
    emit(name, props = {}) {
      let prevented = false, stopped = false;
      for (const { fn } of [...this.listeners[name] || []].sort((a, b) => +b.capture - +a.capture)) {
        if (stopped) break;
        fn({ target: this, button: 0, preventDefault() { prevented = true; }, stopPropagation() {}, stopImmediatePropagation() { stopped = true; }, ...props });
      }
      return prevented;
    }
    setAttribute() {} appendChild(child) { this.children.push(child); }
    insertBefore(child) { this.children.push(child); }
    focus() { document.activeElement = this; } setPointerCapture() {}
    querySelector(selector) { if (!nodes.has(selector)) nodes.set(selector, new Element()); return nodes.get(selector); }
    querySelectorAll() { return []; } closest() { return null; }
  }
  document = new Element(); document.documentElement = new Element(); document.documentElement.dataset.catgamerPwa = 'test';
  document.hidden = false; document.createElement = () => new Element();
  const root = new Element(); document.getElementById = () => root;
  const window = new Element(); window.isSecureContext = secure;
  const state = { running: false, paused: false, ended: false, settings: false, notice: false };
  const notify = action => window.emit('catgamer:state', { detail: { ...state, action } });
  const app = { state: () => ({ ...state }), pause() { if (state.running && !state.paused) { state.paused = true; notify('pause'); } } };
  window.CatGamerApp = app;
  const sw = new Element();
  const registration = new Element(); registration.active = null; registration.waiting = { postMessage() { registration.sent = true; } };
  sw.register = async () => registration; sw.ready = new Promise(() => {});
  const context = { document, window, navigator: { userAgent: 'unit-test', platform: '', maxTouchPoints: 0, serviceWorker: sw },
    matchMedia: () => ({ matches: false }), location: { href: 'https://cat.test/', reload() { reloads++; } },
    history: { pushState() { pushCount++; } }, URL, performance: { now: () => now },
    setTimeout: fn => { timers.set(++id, fn); return id; }, clearTimeout: n => timers.delete(n),
    requestAnimationFrame: fn => { frames.set(++id, fn); return id; }, cancelAnimationFrame: n => frames.delete(n) };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(__dirname + '/../game/owner-lock.js', 'utf8'), context);
  vm.runInContext(fs.readFileSync(__dirname + '/pwa.js', 'utf8'), context);
  const lock = root.children[0], modal = root.children[1];
  const advance = ms => { now += ms; const jobs = [...frames.values()]; frames.clear(); jobs.forEach(fn => fn(now)); };
  const down = (pointerId = 1) => { const e = { pointerId, clientX: 20, clientY: 20 }; document.emit('pointerdown', e); lock.emit('pointerdown', e); };
  const up = (pointerId = 1) => document.emit('pointerup', { pointerId });
  const play = () => { state.running = true; state.paused = false; state.ended = false; notify('start'); };
  const hold = () => { down(); advance(1000); up(); };
  return { document, root, window, state, lock, modal, sw, registration, notify, play, down, up, hold, advance, nodes, timers, get reloads() { return reloads; }, get pushCount() { return pushCount; } };
}
(async () => {
  {
    const f = fixture(); f.play(); assert.equal(f.lock.hidden, false);
    f.down(); f.advance(999); f.up(); f.advance(2000); assert.equal(f.state.paused, false);
    f.down(); f.document.emit('pointerdown', { pointerId: 2 }); f.advance(1100); f.up(); f.up(2); assert.equal(f.state.paused, false);
    f.down(); f.document.emit('pointermove', { pointerId: 1, clientX: 60, clientY: 20 }); f.advance(1100); f.up(); assert.equal(f.state.paused, false);
    f.down(); f.document.emit('pointercancel', { pointerId: 1 }); f.advance(1100); assert.equal(f.state.paused, false);
    f.down(); f.lock.emit('lostpointercapture'); f.advance(1100); f.up(); assert.equal(f.state.paused, false);
    f.lock.emit('click', { detail: 0 }); assert.equal(f.state.paused, false, 'Keyboard-generated clicks cannot bypass the hold');
    assert.equal(f.document.emit('click', { target: new (f.lock.constructor)() }), true, 'Other controls stay protected');
    f.hold(); assert.equal(f.state.paused, true); assert.equal(f.lock.hidden, true);
    assert.equal(f.root.querySelector('[data-pause]').hidden, false);
  }
  {
    const f = fixture(); f.play(); f.down(); f.advance(900); f.window.emit('blur'); f.advance(2000); f.up();
    assert.equal(f.state.paused, true); assert.equal(f.lock.hidden, false); assert.equal(f.root.querySelector('[data-pause]').hidden, true);
    f.hold(); assert.equal(f.lock.hidden, true);
    f.play(); f.document.emit('keydown', { key: 'Escape' }); assert.equal(f.state.paused, true); assert.equal(f.lock.hidden, false);
    f.window.emit('popstate'); assert.equal(f.lock.hidden, false); assert.equal(f.pushCount, 2);
    f.hold(); f.play(); f.state.running = false; f.state.ended = true; f.notify('finish');
    assert.equal(f.lock.hidden, false, 'Automatic end does not expose the home/settings controls');
    f.hold(); assert.equal(f.lock.hidden, true);
  }
  {
    const f = fixture(); f.play(); f.lock.focus(); f.document.emit('keydown', { key: ' ' }); f.advance(999); f.document.emit('keyup', { key: ' ' }); f.advance(2000);
    assert.equal(f.state.paused, false);
    f.document.emit('keydown', { key: 'Enter' }); f.advance(1000); f.document.emit('keyup', { key: 'Enter' }); assert.equal(f.state.paused, true);
  }
  {
    const f = fixture({ secure: true }); await Promise.resolve(); await Promise.resolve();
    const update = f.root.querySelector('[data-settings-panel="more"]').children[2];
    f.play(); update.emit('click'); assert.equal(f.registration.sent, undefined);
    f.hold(); update.emit('click'); assert.equal(f.registration.sent, true);
    f.play(); f.sw.emit('controllerchange'); assert.equal(f.reloads, 0, 'A new game started during activation is never reloaded');
    f.hold(); f.registration.waiting = null; update.emit('click'); assert.equal(f.reloads, 1);
  }
  console.log('PASS: short/multiple/moving/cancelled holds; one-second touch and keyboard unlock; background/back/Escape protection; auto-end protection; no reload during active play.');
})().catch(error => { console.error(error); process.exitCode = 1; });
