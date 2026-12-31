export class LiveEventBus {
  constructor() {
    this.Listeners = [];
    this._nextId = 0;
  }

  Subscribe(owner, handler) {
    if (typeof handler !== 'function') return 0;
    this._nextId += 1;
    this.Listeners.push({ id: this._nextId, owner, handler });
    return this._nextId;
  }

  Unsubscribe(handleId) {
    for (let i = this.Listeners.length - 1; i >= 0; i--) {
      if (this.Listeners[i].id === handleId) {
        this.Listeners.splice(i, 1);
        return;
      }
    }
  }

  UnsubscribeAll(owner) {
    this.Listeners = this.Listeners.filter((l) => l.owner !== owner);
  }

  Emit(event) {
    const snapshot = [...this.Listeners];
    for (const l of snapshot) {
      l.handler(event);
    }
  }

  Clear() { this.Listeners = []; }
  Count() { return this.Listeners.length; }
}
