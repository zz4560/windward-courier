// WINDWARD COURIER — keyboard + mouse input.
// Arrows / A,D steer, W/S (or Shift/Ctrl) throttle, Space burns slipstream
// charge, B brake, P/Esc pause, M sound, H help. Mouse steer: hold the
// pointer away from centre to bank and climb/dive toward it.
'use strict';
WC.Input = {
  keys: {}, mouseX: 0.5, mouseY: 0.5, mouseDown: false, clicked: null,
  init(canvas) {
    addEventListener('keydown', e => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
      this.keys[e.code] = true;
      WC.game.onKey(e.code);
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    canvas.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) / r.width;
      this.mouseY = (e.clientY - r.top) / r.height;
    });
    canvas.addEventListener('mousedown', e => {
      const r = canvas.getBoundingClientRect();
      this.mouseDown = true;
      this.clicked = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      WC.Audio.init();
    });
    addEventListener('mouseup', () => { this.mouseDown = false; });
    canvas.addEventListener('touchstart', e => {
      const t = e.touches[0], r = canvas.getBoundingClientRect();
      this.mouseX = (t.clientX - r.left) / r.width;
      this.mouseY = (t.clientY - r.top) / r.height;
      this.clicked = { x: this.mouseX, y: this.mouseY };
      WC.Audio.init(); e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', e => {
      const t = e.touches[0], r = canvas.getBoundingClientRect();
      this.mouseX = (t.clientX - r.left) / r.width;
      this.mouseY = (t.clientY - r.top) / r.height;
      e.preventDefault();
    }, { passive: false });
  },
  // Merge keyboard + mouse into one flight-control sample per frame.
  flightControls() {
    const k = this.keys;
    let roll = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
    let pitch = (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0);
    if (roll === 0 && pitch === 0 && this.mouseDown) {
      roll = WC.clamp((this.mouseX - 0.5) * 2.6, -1, 1);
      pitch = WC.clamp((0.52 - this.mouseY) * 2.6, -1, 1);
    }
    return {
      roll, pitch,
      throttleDelta: (k.KeyW || k.ShiftLeft || k.ShiftRight ? 1 : 0)
                   - (k.KeyS || k.ControlLeft || k.ControlRight ? 1 : 0),
      boost: !!k.Space,
      brake: !!(k.KeyB || k.KeyX),
    };
  },
};
