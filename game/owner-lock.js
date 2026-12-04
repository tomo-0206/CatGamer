// The owner gesture is an accidental-touch guard, not an authentication system.
class CatGamerOwnerLock {
  constructor() { this.holdMs = 1000; this.cancel(); }
  begin(id, x, y, now) { this.hold = { id, x, y, at: now }; }
  move(id, x, y) {
    if (this.hold && (id !== this.hold.id || Math.hypot(x - this.hold.x, y - this.hold.y) > 14)) this.cancel();
  }
  cancel() { this.hold = null; }
  ready(now) { return !!this.hold && now - this.hold.at >= this.holdMs; }
}
globalThis.CatGamerOwnerLock = CatGamerOwnerLock;
