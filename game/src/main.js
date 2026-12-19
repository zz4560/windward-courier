// WINDWARD COURIER — game shell: state machine, main loop, autopilot menu
// backdrop, campaign bookkeeping and deterministic ?shot=1..4 scenes.
// Ride visible wind ribbons through storm rings to deliver the mail —
// 36 routes, 8 aircraft, 12 terrain zones, 240 rings, 18 weather patterns,
// 24 upgrades, 6 storm bosses.
'use strict';

WC.game = {
  save: WC.loadSave(),
  screen: 'menu', paused: false,
  flight: null, demo: null, demoRoute: 0,
  selectedRoute: 0, result: null, resultApplied: false,
  buttons: [], mouse: { x: -1, y: -1 },
  time: 0, screenT: 0, finishT: 0, stallBeepT: 0, shot: 0,

  totalStars() { return Object.values(this.save.stars).reduce((s, v) => s + v, 0); },
  routeUnlocked(i) {
    return i === 0 || this.save.stars[i] !== undefined || this.save.stars[i - 1] !== undefined
      || i <= this.save.completed;
  },
  show(screen) {
    this.screen = screen; this.paused = false; this.screenT = 0;
    WC.Audio.play('click');
  },
  toggleSound() {
    this.save.sound = !this.save.sound;
    WC.Audio.init(); WC.Audio.setEnabled(this.save.sound);
    WC.storeSave(this.save);
  },
  selectAircraft(i) {
    this.save.aircraft = i; WC.storeSave(this.save); WC.Audio.play('click');
  },
  buyAircraft(i) {
    const ac = WC.AIRCRAFT[i];
    if (this.save.money < ac.cost || this.save.completed < ac.unlock) return;
    this.save.money -= ac.cost; this.save.owned[i] = true; this.save.aircraft = i;
    WC.storeSave(this.save); WC.Audio.play('buy');
  },
  buyUpgrade(family) {
    const fam = WC.UPGRADE_FAMILIES.find(f => f.id === family);
    const rank = WC.upgradeRank(this.save, family);
    if (rank >= 4 || this.save.money < fam.costs[rank]) return;
    this.save.money -= fam.costs[rank];
    this.save.upgrades[family] = rank + 1;
    WC.storeSave(this.save); WC.Audio.play('buy');
  },
  startFlight(routeIdx) {
    this.flight = WC.newFlight(this.save, routeIdx);
    this.selectedRoute = routeIdx;
    this.screen = 'fly'; this.paused = false; this.screenT = 0;
    this.result = null; this.resultApplied = false; this.finishT = 0;
    WC.Render.particles = [];
    WC.Audio.init();
  },
  resume() { this.paused = false; WC.Audio.play('click'); },
  applyResult() {
    const f = this.flight;
    this.result = WC.scoreFlight(f);
    this.save.money += this.result.earnings;
    this.save.flights++;
    if (!f.crashed && f.landed) {
      if (!this.save.stars[f.routeIdx]) this.save.completed++;
      this.save.stars[f.routeIdx] = Math.max(this.save.stars[f.routeIdx] || 0, this.result.stars);
      this.save.best[f.routeIdx] = Math.max(this.save.best[f.routeIdx] || 0, this.result.total);
    }
    WC.storeSave(this.save);
    this.resultApplied = true;
  },

  onKey(code) {
    if (code === 'KeyM') { this.toggleSound(); return; }
    if (this.screen === 'fly') {
      if (code === 'KeyP' || code === 'Escape') this.paused = !this.paused;
      if (code === 'KeyR' && !this.flight.finished) this.startFlight(this.flight.routeIdx);
    } else if (code === 'Escape' && this.screen !== 'menu') this.show('menu');
    else if (code === 'Enter' && this.screen === 'menu') this.show('routes');
    else if (code === 'Enter' && this.screen === 'briefing') this.startFlight(this.selectedRoute);
    else if (code === 'KeyH' && this.screen === 'menu') this.show('help');
  },

  // Menu backdrop: an autopilot courier riding the ribbon through a rotating
  // tour of zones, so the title screen is the game itself, not a poster.
  stepDemo(dt) {
    if (!this.demo || this.demo.finished || this.demo.z > this.demo.world.runwayZ - 300) {
      this.demoRoute = (this.demoRoute + 3) % 36;
      const keep = this.save.aircraft;
      this.demo = WC.newFlight(this.save, this.demoRoute);
      this.demo.z = 200; this.demo.y = 118; this.demo.speed = 74;
      this.save.aircraft = keep;
    }
    const f = this.demo;
    const ahead = WC.ribbonAt(f.route, f.z + 260);
    const input = {
      roll: WC.clamp((ahead.x - f.x) * 0.016 - f.vx * 0.012, -1, 1),
      pitch: WC.clamp((ahead.y - f.y) * 0.02, -1, 1),
      throttleDelta: f.speed < 76 ? 0.6 : -0.2,
      boost: f.charge > 82, brake: false,
    };
    WC.stepFlight(f, input, dt);
    f.fuel = 100; f.events.length = 0;
    if (f.crashed) this.demo = null;
  },

  step(dt) {
    this.time += dt; this.screenT += dt;
    if (this.screen === 'fly' && !this.paused) {
      const f = this.flight;
      if (!f.finished) {
        const wasBoosting = f.boosting;
        WC.stepFlight(f, WC.Input.flightControls(), dt);
        if (f.boosting && !wasBoosting) WC.Audio.play('boost');
        for (const ev of f.events) WC.Audio.play(ev);
        f.events.length = 0;
        if (f.stall) {
          this.stallBeepT -= dt;
          if (this.stallBeepT <= 0) { WC.Audio.play('stall'); this.stallBeepT = 0.55; }
        }
        WC.Audio.flight(f);
      } else {
        this.finishT += dt;
        WC.Audio.idle();
        if (this.finishT > 1.5 && !this.resultApplied) {
          this.applyResult();
          this.screen = 'results'; this.screenT = 0;
        }
      }
    } else {
      this.stepDemo(dt);
      WC.Audio.idle();
    }
  },

  draw(ctx, W, H) {
    this.buttons = [];
    this.mouse.x = WC.Input.mouseX * W;
    this.mouse.y = WC.Input.mouseY * H;
    if (this.screen === 'fly' || this.screen === 'results') {
      WC.Render.frame(ctx, W, H, this.flight, this.shot ? 0.016 : 0, { hud: this.screen === 'fly' });
    } else {
      WC.Render.frame(ctx, W, H, this.demo, 0.016, { hud: false });
    }
    switch (this.screen) {
      case 'menu': WC.UI.menu(ctx, W, H, this); break;
      case 'routes': WC.UI.routes(ctx, W, H, this); break;
      case 'hangar': WC.UI.hangar(ctx, W, H, this); break;
      case 'upgrades': WC.UI.upgrades(ctx, W, H, this); break;
      case 'briefing': WC.UI.briefing(ctx, W, H, this); break;
      case 'help': WC.UI.help(ctx, W, H, this); break;
      case 'results': WC.UI.results(ctx, W, H, this); break;
      case 'fly': if (this.paused) WC.UI.paused(ctx, W, H, this); break;
    }
    if (WC.Input.clicked) {
      const cx = WC.Input.clicked.x * W, cy = WC.Input.clicked.y * H;
      WC.Input.clicked = null;
      for (let i = this.buttons.length - 1; i >= 0; i--) {
        const b = this.buttons[i];
        if (!b.disabled && cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
          b.action(); break;
        }
      }
    }
  },
};

// ------------------------------------------------- deterministic shot scenes
// ?shot=1..4 stages real gameplay (same renderer, same HUD) for the entry
// screenshots: 1 ribbon-riding core mechanic, 2 storm-boss gate, 3 runway
// landing on the coast, 4 neon night city boost.
WC.setupShot = function (n) {
  const g = WC.game;
  const stage = (routeIdx, aircraft, tune) => {
    g.save = WC.newSave();
    g.save.aircraft = aircraft; g.save.owned[aircraft] = true;
    g.save.money = 5200; g.save.completed = routeIdx;
    g.flight = WC.newFlight(g.save, routeIdx);
    g.screen = 'fly'; g.shot = n;
    tune(g.flight);
    g.flight.gear = false; g.flight.events.length = 0;
  };
  const atRing = (f, ringIdx, back) => {
    const ring = f.world.rings[ringIdx];
    f.z = ring.z - back;
    const c = WC.ribbonAt(f.route, f.z);
    f.x = c.x + (ring.x - c.x) * 0.62; f.y = c.y + (ring.y - c.y) * 0.62; f.vy = 2.4;
    for (let i = 0; i < ringIdx; i++) f.world.rings[i].state = 'hit';
    f.ringsHit = ringIdx; f.nextRing = ringIdx;
  };
  if (n === 1) stage(0, 1, f => {           // Emerald Vale, clear morning
    atRing(f, 2, 300);
    f.roll = 0.46; f.pitch = 0.05; f.speed = 84; f.throttle = 0.82;
    f.charge = 72; f.fuel = 78; f.inRibbon = true; f.combo = 2;
    f.score = 3420; f.t = 47.6; f.ribbonTime = 31;
    f.message = 'RING 2/5  +620'; f.messageT = 2;
  });
  else if (n === 2) stage(17, 6, f => {     // Crimson Canyon boss, thunderhead
    atRing(f, 7, 295);
    f.roll = -0.34; f.pitch = 0.02; f.speed = 92; f.throttle = 0.9;
    f.charge = 58; f.fuel = 63; f.inRibbon = true; f.combo = 5;
    f.score = 8940; f.t = 96.2; f.ribbonTime = 58;
    f.message = '⚡ EMBERJACK AHEAD'; f.messageT = 2;
  });
  else if (n === 3) stage(3, 2, f => {      // Azure Coast landing, golden hour
    f.world.rings.forEach(r => { r.state = 'hit'; });
    f.ringsHit = f.route.rings; f.nextRing = f.route.rings;
    f.z = f.world.runwayZ - 385; f.x = 5; f.y = 31; f.vy = -3.4;
    f.roll = 0.07; f.pitch = -0.055; f.speed = 46; f.throttle = 0.34;
    f.charge = 34; f.fuel = 41; f.gear = true; f.combo = 5;
    f.score = 6210; f.t = 88.4; f.ribbonTime = 49;
  });
  else if (n === 4) stage(13, 3, f => {     // Neon Harbor City, neon rain boost
    atRing(f, 3, 285);
    f.roll = 0.31; f.pitch = 0.08; f.speed = 106; f.throttle = 1;
    f.charge = 64; f.fuel = 71; f.inRibbon = true; f.boosting = true; f.combo = 3;
    f.score = 5180; f.t = 63.8; f.ribbonTime = 40;
    f.message = 'RING 3/7  +680'; f.messageT = 2;
  });
};

// ------------------------------------------------------------------- boot
(function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const shot = parseInt(params.get('shot') || '0', 10);
  WC.Audio.enabled = WC.game.save.sound;
  WC.Input.init(canvas);
  if (shot >= 1 && shot <= 4) WC.setupShot(shot);
  else {
    WC.game.stepDemo(0.016);
    const scr = params.get('screen');
    if (['routes', 'hangar', 'upgrades', 'briefing', 'help'].includes(scr)) WC.game.screen = scr;
  }

  let W = 1280, H = 720;
  function resize() {
    const dpr = shot ? 1 : Math.min(window.devicePixelRatio || 1, 1.6);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!shot) WC.game.step(dt);           // shot scenes stay frozen & exact
    else WC.game.time += dt;
    WC.game.draw(ctx, W, H);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.__windwardReady = true;
})();
