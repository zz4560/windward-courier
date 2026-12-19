// WINDWARD COURIER — procedural WebAudio: engine, wind, chimes, thunder.
// No audio files, no network: every sound is synthesised in the browser.
'use strict';
WC.Audio = {
  ctx: null, master: null, engineOsc: null, engineGain: null,
  windGain: null, enabled: true,

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.5 : 0;
    this.master.connect(ctx.destination);

    // Engine: two detuned oscillators through a lowpass, pitch = throttle.
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
    this.engineOsc = ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
    const sub = ctx.createOscillator(); sub.type = 'triangle';
    this.engineOsc.frequency.value = 62; sub.frequency.value = 31;
    this.engineOsc.connect(lp); sub.connect(lp);
    lp.connect(this.engineGain); this.engineGain.connect(this.master);
    this.engineOsc.start(); sub.start(); this.subOsc = sub;

    // Wind: looped filtered noise, gain follows airspeed + ribbon rush.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    noise.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master);
    noise.start();
  },
  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.5 : 0;
  },
  flight(f) { // called per frame while flying
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = 52 + f.throttle * 95 + (f.boosting ? 34 : 0);
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.subOsc.frequency.setTargetAtTime(rpm / 2, t, 0.08);
    this.engineGain.gain.setTargetAtTime(f.finished ? 0.015 : 0.05 + f.throttle * 0.05, t, 0.1);
    this.windGain.gain.setTargetAtTime(
      WC.clamp((f.speed - 30) / 320, 0, 0.22) + (f.inRibbon ? 0.05 : 0) + (f.boosting ? 0.09 : 0), t, 0.12);
  },
  idle() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(0, t, 0.2);
    this.windGain.gain.setTargetAtTime(0.012, t, 0.3);
  },
  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.16, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
  },
  noiseBurst(dur, vol, freq) {
    if (!this.ctx) return;
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = freq || 900;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(lp); lp.connect(g); g.connect(this.master); src.start();
  },
  play(event) {
    if (!this.ctx || !this.enabled) return;
    switch (event) {
      case 'ring': // bright two-note chime, pitch climbs with the combo feel
        this.tone(880, 0.16, 'sine', 0.18); this.tone(1318, 0.24, 'sine', 0.16, null, 0.07); break;
      case 'boss':
        [523, 659, 784, 1046].forEach((n, i) => this.tone(n, 0.3, 'triangle', 0.2, null, i * 0.09));
        this.noiseBurst(0.7, 0.25, 300); break;
      case 'miss': this.tone(220, 0.25, 'sine', 0.12, 164); break;
      case 'stall': this.tone(1180, 0.12, 'square', 0.05); break;
      case 'landed': this.noiseBurst(0.25, 0.3, 500); this.tone(392, 0.3, 'triangle', 0.14, null, 0.12); break;
      case 'crash': this.noiseBurst(0.9, 0.5, 350); this.tone(90, 0.8, 'sawtooth', 0.2, 40); break;
      case 'click': this.tone(660, 0.06, 'triangle', 0.1); break;
      case 'buy': this.tone(784, 0.12, 'sine', 0.15); this.tone(1175, 0.2, 'sine', 0.15, null, 0.08); break;
      case 'thunder': this.noiseBurst(1.4, 0.32, 220); break;
      case 'boost': this.noiseBurst(0.4, 0.14, 1600); break;
    }
  },
};
