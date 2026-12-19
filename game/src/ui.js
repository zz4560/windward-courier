// WINDWARD COURIER — menu / campaign screens drawn over the live flight
// backdrop: title, 36-route campaign map, 8-aircraft hangar, 24-upgrade
// workshop, route briefing, results with stars, help and pause overlays.
'use strict';
WC.UI = {
  button(ctx, g, x, y, w, h, label, action, opts) {
    opts = opts || {};
    const hover = g.mouse.x >= x && g.mouse.x <= x + w && g.mouse.y >= y && g.mouse.y <= y + h;
    g.buttons.push({ x, y, w, h, action, disabled: opts.disabled });
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    if (opts.disabled) { grad.addColorStop(0, 'rgba(60,68,86,0.85)'); grad.addColorStop(1, 'rgba(42,48,64,0.85)'); }
    else if (opts.primary) { grad.addColorStop(0, hover ? '#ffc94d' : '#ffab2e'); grad.addColorStop(1, hover ? '#ff9a1e' : '#f07f13'); }
    else { grad.addColorStop(0, hover ? 'rgba(46,90,140,0.95)' : 'rgba(24,44,74,0.92)');
           grad.addColorStop(1, hover ? 'rgba(30,64,104,0.95)' : 'rgba(16,30,54,0.92)'); }
    ctx.fillStyle = grad;
    ctx.strokeStyle = opts.primary ? '#ffe1a0' : 'rgba(150,215,255,0.55)';
    ctx.lineWidth = hover && !opts.disabled ? 2.4 : 1.4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = opts.disabled ? '#8a94a8' : opts.primary ? '#3a2200' : '#eaf4ff';
    ctx.font = `800 ${opts.font || 19}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  },
  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(9,15,30,0.82)';
    ctx.strokeStyle = 'rgba(150,215,255,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
  },
  header(ctx, W, g, title, sub) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; ctx.font = '900 40px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(30,140,220,0.8)'; ctx.shadowBlur = 18;
    ctx.fillText(title, W / 2, 46);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#bfe2fa'; ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(sub, W / 2, 80);
    // wallet chip
    this.panel(ctx, W - 218, 16, 202, 44);
    ctx.fillStyle = '#ffd94d'; ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('🪙 ' + g.save.money.toLocaleString() + '  ·  ★ ' + g.totalStars(), W - 117, 39);
  },
  stars(ctx, x, y, n, size) {
    ctx.font = `${size || 20}px system-ui, sans-serif`; ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < n ? '#ffd94d' : 'rgba(255,255,255,0.25)';
      ctx.fillText('★', x + (i - 1) * (size || 20) * 1.05, y);
    }
  },

  menu(ctx, W, H, g) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(6,10,24,0.42)'); grad.addColorStop(0.55, 'rgba(6,10,24,0.10)');
    grad.addColorStop(1, 'rgba(6,10,24,0.55)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(20,160,255,0.85)'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('WINDWARD', W / 2, H * 0.155);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('COURIER', W / 2, H * 0.155 + 82);
    ctx.shadowBlur = 0;
    ctx.font = '700 21px system-ui, sans-serif'; ctx.fillStyle = '#eaf6ff';
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 8;
    ctx.fillText('Ride visible wind ribbons through storm rings to deliver the mail', W / 2, H * 0.155 + 140);
    ctx.font = '600 16.5px system-ui, sans-serif'; ctx.fillStyle = '#aee2ff';
    ctx.fillText('36 routes · 8 aircraft · 12 terrain zones · 240 rings · 18 weather patterns · 24 upgrades · 6 storm bosses',
      W / 2, H * 0.155 + 168);
    ctx.shadowBlur = 0;
    const bw = 340, bx = W / 2 - bw / 2, by = H * 0.545;
    this.button(ctx, g, bx, by, bw, 58, '✉  FLY THE POST', () => g.show('routes'), { primary: true, font: 23 });
    this.button(ctx, g, bx, by + 72, 164, 50, '🛩 Hangar', () => g.show('hangar'));
    this.button(ctx, g, bx + 176, by + 72, 164, 50, '🔧 Upgrades', () => g.show('upgrades'));
    this.button(ctx, g, bx, by + 136, 164, 50, '❓ How to fly', () => g.show('help'));
    this.button(ctx, g, bx + 176, by + 136, 164, 50,
      g.save.sound ? '🔊 Sound on' : '🔇 Sound off', () => g.toggleSound());
    ctx.fillStyle = 'rgba(230,244,255,0.92)'; ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillText('🪙 ' + g.save.money.toLocaleString() + '   ·   routes delivered ' + g.save.completed +
      ' / 36   ·   ★ ' + g.totalStars() + ' / 108   ·   flying the ' + WC.AIRCRAFT[g.save.aircraft].name,
      W / 2, by + 216);
    ctx.fillStyle = 'rgba(200,226,248,0.75)'; ctx.font = '500 13.5px system-ui, sans-serif';
    ctx.fillText('Arrows / A,D steer · W/S throttle · SPACE slipstream boost · B brake · P pause · M sound',
      W / 2, H - 26);
  },

  routes(ctx, W, H, g) {
    ctx.fillStyle = 'rgba(6,10,24,0.62)'; ctx.fillRect(0, 0, W, H);
    this.header(ctx, W, g, '✉ CAMPAIGN ROUTES', '36 deliveries across 12 terrain zones — thread 240 rings, land every parcel');
    const cols = 6, rows = 6, gap = 12;
    const gw = Math.min(W - 48, 1240), gh = H - 190;
    const cw = (gw - gap * (cols - 1)) / cols, ch = (gh - gap * (rows - 1)) / rows;
    const x0 = (W - gw) / 2, y0 = 104;
    WC.ROUTES.forEach((r, i) => {
      const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap);
      const unlocked = g.routeUnlocked(i);
      const hover = g.mouse.x >= x && g.mouse.x <= x + cw && g.mouse.y >= y && g.mouse.y <= y + ch;
      g.buttons.push({ x, y, w: cw, h: ch, disabled: !unlocked,
        action: () => { g.selectedRoute = i; g.show('briefing'); } });
      const zone = WC.ZONES[r.zone];
      ctx.fillStyle = unlocked ? 'rgba(14,24,46,0.92)' : 'rgba(20,24,36,0.88)';
      ctx.strokeStyle = r.boss ? '#c86bff' : hover && unlocked ? '#ffd94d' : 'rgba(150,215,255,0.35)';
      ctx.lineWidth = hover && unlocked ? 2.4 : 1.3;
      ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 12); ctx.fill(); ctx.stroke();
      const band = ctx.createLinearGradient(x, y, x + cw, y);
      band.addColorStop(0, zone.sky[0]); band.addColorStop(1, zone.ground[1]);
      ctx.fillStyle = unlocked ? band : 'rgba(70,76,92,0.8)';
      ctx.beginPath(); ctx.roundRect(x, y, cw, 27, [12, 12, 0, 0]); ctx.fill();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff'; ctx.font = '800 12.5px system-ui, sans-serif';
      ctx.fillText((i + 1) + '. ' + zone.name.toUpperCase(), x + 9, y + 14.5);
      ctx.font = '800 15.5px system-ui, sans-serif';
      ctx.fillStyle = unlocked ? '#ffffff' : '#7c8698';
      ctx.fillText(unlocked ? r.name : '🔒 ' + r.name, x + 9, y + 43);
      ctx.font = '600 12.5px system-ui, sans-serif'; ctx.fillStyle = '#a8d4f0';
      ctx.fillText('◎ ' + r.rings + ' rings · ' + WC.WEATHER[r.weather].name, x + 9, y + 59);
      if (r.boss) {
        ctx.fillStyle = '#e9c6ff'; ctx.font = '800 12px system-ui, sans-serif';
        ctx.fillText('⚡ STORM BOSS: ' + r.boss.name, x + 9, y + ch - 9);
      } else if (g.save.stars[i]) {
        this.stars(ctx, x + 38, y + ch - 10, g.save.stars[i], 15);
        ctx.fillStyle = '#ffd98a'; ctx.font = '700 12px system-ui, sans-serif';
        ctx.fillText('best ' + (g.save.best[i] || 0).toLocaleString(), x + 76, y + ch - 10);
      } else {
        ctx.fillStyle = '#8fb8d8'; ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillText(unlocked ? '🪙 ' + r.reward + ' reward' : 'deliver route ' + i + ' first', x + 9, y + ch - 9);
      }
    });
    this.button(ctx, g, 24, H - 66, 170, 48, '← Menu', () => g.show('menu'));
    this.button(ctx, g, W - 194, H - 66, 170, 48, '🛩 Hangar', () => g.show('hangar'));
  },

  hangar(ctx, W, H, g) {
    ctx.fillStyle = 'rgba(6,10,24,0.66)'; ctx.fillRect(0, 0, W, H);
    this.header(ctx, W, g, '🛩 THE HANGAR', '8 courier aircraft — unlock by delivering routes, buy with earnings');
    const cols = 4, gap = 14, gw = Math.min(W - 48, 1240), gh = H - 196;
    const cw = (gw - gap * 3) / 4, ch = (gh - gap) / 2;
    const x0 = (W - gw) / 2, y0 = 104;
    WC.AIRCRAFT.forEach((ac, i) => {
      const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap);
      const owned = !!g.save.owned[i], selected = g.save.aircraft === i;
      const canUnlock = g.save.completed >= ac.unlock;
      ctx.fillStyle = 'rgba(14,24,46,0.93)';
      ctx.strokeStyle = selected ? '#ffd94d' : 'rgba(150,215,255,0.35)';
      ctx.lineWidth = selected ? 2.6 : 1.3;
      ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 14); ctx.fill(); ctx.stroke();
      // sky backdrop strip + profile
      const sky = ctx.createLinearGradient(0, y, 0, y + ch * 0.52);
      sky.addColorStop(0, '#2e7cd6'); sky.addColorStop(1, '#cfeeff');
      ctx.fillStyle = sky;
      ctx.beginPath(); ctx.roundRect(x + 6, y + 6, cw - 12, ch * 0.44, 10); ctx.fill();
      ctx.fillStyle = '#5da244';
      ctx.beginPath(); ctx.roundRect(x + 6, y + ch * 0.385, cw - 12, ch * 0.065, 8); ctx.fill();
      WC.Render.aircraftProfile(ctx, x + cw / 2, y + ch * 0.235, cw * 0.82, ac, g.time);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff'; ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillText(ac.name, x + cw / 2, y + ch * 0.525);
      ctx.fillStyle = '#a8d4f0';
      ctx.font = '500 ' + (ac.desc.length > 44 ? 11 : 12) + 'px system-ui, sans-serif';
      ctx.fillText(ac.desc, x + cw / 2, y + ch * 0.525 + 20);
      const stats = [['SPD', ac.speed], ['AGI', ac.agility], ['CARGO', ac.cargo], ['FUEL', ac.fuel], ['GRIP', ac.grip]];
      stats.forEach(([label, v], si) => {
        const sx = x + 18 + si * (cw - 36) / 5, sy = y + ch * 0.525 + 42;
        ctx.fillStyle = '#8fb8d8'; ctx.font = '700 10.5px system-ui, sans-serif';
        ctx.fillText(label, sx + (cw - 36) / 10, sy);
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath(); ctx.roundRect(sx + 3, sy + 10, (cw - 36) / 5 - 6, 7, 3); ctx.fill();
        ctx.fillStyle = '#37e0ff';
        ctx.beginPath(); ctx.roundRect(sx + 3, sy + 10, ((cw - 36) / 5 - 6) * v / 10, 7, 3); ctx.fill();
      });
      const by = y + ch - 52;
      if (selected) this.button(ctx, g, x + 18, by, cw - 36, 40, '✓ FLYING THIS ONE', () => {}, { disabled: true, font: 15 });
      else if (owned) this.button(ctx, g, x + 18, by, cw - 36, 40, 'Fly the ' + ac.name, () => g.selectAircraft(i), { font: 15 });
      else if (!canUnlock) this.button(ctx, g, x + 18, by, cw - 36, 40,
        '🔒 deliver ' + ac.unlock + ' routes', () => {}, { disabled: true, font: 14.5 });
      else this.button(ctx, g, x + 18, by, cw - 36, 40,
        'Buy for 🪙 ' + ac.cost.toLocaleString(), () => g.buyAircraft(i),
        { primary: g.save.money >= ac.cost, disabled: g.save.money < ac.cost, font: 15.5 });
    });
    this.button(ctx, g, 24, H - 66, 170, 48, '← Menu', () => g.show('menu'));
    this.button(ctx, g, W - 194, H - 66, 170, 48, '✉ Routes', () => g.show('routes'));
  },

  upgrades(ctx, W, H, g) {
    ctx.fillStyle = 'rgba(6,10,24,0.66)'; ctx.fillRect(0, 0, W, H);
    this.header(ctx, W, g, '🔧 WORKSHOP', '24 upgrades in 6 families × 4 ranks — spend delivery earnings');
    const cols = 6, gap = 12, gw = Math.min(W - 48, 1240), gh = H - 210;
    const cw = (gw - gap * 5) / 6, x0 = (W - gw) / 2, y0 = 104;
    WC.UPGRADE_FAMILIES.forEach((fam, fi) => {
      const x = x0 + fi * (cw + gap);
      const owned = WC.upgradeRank(g.save, fam.id);
      this.panel(ctx, x, y0, cw, gh);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff'; ctx.font = '800 16.5px system-ui, sans-serif';
      ctx.fillText(fam.name, x + cw / 2, y0 + 28);
      ctx.fillStyle = '#a8d4f0'; ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText(fam.effect, x + cw / 2, y0 + 50);
      fam.ranks.forEach((rankName, ri) => {
        const ry = y0 + 78 + ri * ((gh - 96) / 4);
        const rh = (gh - 96) / 4 - 10;
        const has = ri < owned, next = ri === owned;
        ctx.fillStyle = has ? 'rgba(46,120,70,0.55)' : next ? 'rgba(30,64,104,0.8)' : 'rgba(24,30,46,0.7)';
        ctx.strokeStyle = has ? '#51e07a' : next ? '#ffd94d' : 'rgba(150,215,255,0.25)';
        ctx.lineWidth = next ? 2 : 1.2;
        ctx.beginPath(); ctx.roundRect(x + 9, ry, cw - 18, rh, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = has ? '#b8ffc8' : next ? '#ffffff' : '#7c8698';
        ctx.font = '800 13.5px system-ui, sans-serif';
        ctx.fillText((has ? '✓ ' : '') + 'Rank ' + (ri + 1), x + cw / 2, ry + rh * 0.30);
        ctx.font = '600 12.5px system-ui, sans-serif';
        ctx.fillText(rankName, x + cw / 2, ry + rh * 0.55);
        if (next) {
          const cost = fam.costs[ri];
          this.button(ctx, g, x + 18, ry + rh - 38, cw - 36, 30,
            '🪙 ' + cost.toLocaleString(), () => g.buyUpgrade(fam.id),
            { primary: g.save.money >= cost, disabled: g.save.money < cost, font: 14.5 });
        }
      });
    });
    this.button(ctx, g, 24, H - 66, 170, 48, '← Menu', () => g.show('menu'));
    this.button(ctx, g, W - 194, H - 66, 170, 48, '✉ Routes', () => g.show('routes'));
  },

  briefing(ctx, W, H, g) {
    ctx.fillStyle = 'rgba(6,10,24,0.45)'; ctx.fillRect(0, 0, W, H);
    const r = WC.ROUTES[g.selectedRoute], zone = WC.ZONES[r.zone], w = WC.WEATHER[r.weather];
    const pw = 640, ph = r.boss ? 520 : 472, x = W / 2 - pw / 2, y = H / 2 - ph / 2 - 8;
    this.panel(ctx, x, y, pw, ph);
    const band = ctx.createLinearGradient(x, y, x + pw, y);
    band.addColorStop(0, zone.sky[0]); band.addColorStop(1, zone.ground[1]);
    ctx.fillStyle = band;
    ctx.beginPath(); ctx.roundRect(x, y, pw, 84, [16, 16, 0, 0]); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; ctx.font = '900 33px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8;
    ctx.fillText('Route ' + (r.index + 1) + ' — ' + r.name, W / 2, y + 34);
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(zone.name + ' · ' + r.from + ' → ' + r.to, W / 2, y + 63);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d8ecfa'; ctx.font = '500 15.5px system-ui, sans-serif';
    ctx.fillText(zone.desc, W / 2, y + 112);
    const rows = [
      ['✉ Cargo', r.cargo], ['◎ Rings to thread', r.rings + ' (in order, then land)'],
      ['🌦 Weather', w.name + ' — crosswind ' + w.wind + ' kt' + (w.rain ? ', rain' : '') + (w.snow ? ', snow' : '') + (w.fog > 0.3 ? ', fog' : '')],
      ['⏱ Par time', Math.floor(r.par / 60) + ':' + String(r.par % 60).padStart(2, '0')],
      ['🪙 Base reward', r.reward.toLocaleString() + ' + ring & landing bonuses'],
      ['🛩 Aircraft', WC.AIRCRAFT[g.save.aircraft].name],
    ];
    rows.forEach(([k, v], i) => {
      const ry = y + 148 + i * 37;
      ctx.textAlign = 'left'; ctx.fillStyle = '#8fb8d8'; ctx.font = '700 15.5px system-ui, sans-serif';
      ctx.fillText(k, x + 56, ry);
      ctx.fillStyle = '#ffffff'; ctx.font = '600 15.5px system-ui, sans-serif';
      ctx.fillText(v, x + 252, ry);
    });
    let by = y + 148 + rows.length * 37 + 8;
    if (r.boss) {
      ctx.textAlign = 'center'; ctx.fillStyle = '#e9c6ff'; ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillText('⚡ STORM BOSS ' + r.boss.name + ', ' + r.boss.title + ' — ' + r.boss.trait, W / 2, by);
      by += 36;
    }
    if (g.save.stars[r.index]) this.stars(ctx, W / 2, by + 4, g.save.stars[r.index], 22);
    this.button(ctx, g, W / 2 - 150, y + ph - 76, 300, 56, '🛫 TAKE OFF', () => g.startFlight(r.index),
      { primary: true, font: 22 });
    this.button(ctx, g, x + 24, y + ph - 76, 150, 56, '← Routes', () => g.show('routes'));
    this.button(ctx, g, x + pw - 174, y + ph - 76, 150, 56, '🛩 Hangar', () => g.show('hangar'));
  },

  help(ctx, W, H, g) {
    ctx.fillStyle = 'rgba(6,10,24,0.66)'; ctx.fillRect(0, 0, W, H);
    this.header(ctx, W, g, '❓ HOW TO FLY THE POST', 'One mechanic: ride the wind ribbon, thread the rings, land the mail');
    const pw = Math.min(W - 80, 900), x = W / 2 - pw / 2, y = 112, ph = H - 210;
    this.panel(ctx, x, y, pw, ph);
    const lines = [
      ['🌀 THE RIBBON', 'A glowing cyan wind ribbon streams down every route. Inside it your'],
      ['', 'slipstream charge builds and crosswind cannot touch you. Outside it,'],
      ['', 'the weather shoves you off line. SPACE burns charge for a boost.'],
      ['◎ THE RINGS', 'Thread each ring in order — gold is next. Boss gates drift, shrink'],
      ['', 'and crawl with lightning. Then land gently on the far runway.'],
      ['🕹 CONTROLS', '←/→ or A/D bank · ↑/↓ climb & dive · W/S throttle · SPACE boost'],
      ['', 'B brake · hold mouse off-centre to steer · P pause · M sound · R restart'],
      ['⚠ WATCH OUT', 'Too slow = stall. Fuel burns faster boosting. Land slow, level and'],
      ['', 'centred for three stars; rough fields pay a fraction.'],
      ['✉ THE JOB', '36 routes · 8 aircraft · 12 zones · 240 rings · 18 weathers ·'],
      ['', '24 upgrades · 6 storm bosses · 48 landmarks. Deliver it all.'],
    ];
    lines.forEach(([k, v], i) => {
      const ly = y + 42 + i * ((ph - 70) / lines.length);
      ctx.textBaseline = 'middle';
      if (k) { ctx.textAlign = 'left'; ctx.fillStyle = '#ffd94d';
        ctx.font = '800 16px system-ui, sans-serif'; ctx.fillText(k, x + 44, ly); }
      ctx.textAlign = 'left'; ctx.fillStyle = '#eaf4ff'; ctx.font = '500 16px system-ui, sans-serif';
      ctx.fillText(v, x + 232, ly);
    });
    this.button(ctx, g, W / 2 - 110, H - 78, 220, 52, '← Back', () => g.show('menu'));
  },

  paused(ctx, W, H, g) {
    ctx.fillStyle = 'rgba(6,10,24,0.55)'; ctx.fillRect(0, 0, W, H);
    const pw = 420, ph = 380, x = W / 2 - pw / 2, y = H / 2 - ph / 2;
    this.panel(ctx, x, y, pw, ph);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; ctx.font = '900 36px system-ui, sans-serif';
    ctx.fillText('⏸ PAUSED', W / 2, y + 52);
    ctx.fillStyle = '#a8d4f0'; ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(g.flight.route.name + ' · cargo: ' + g.flight.route.cargo, W / 2, y + 90);
    this.button(ctx, g, W / 2 - 140, y + 122, 280, 52, '▶ Keep flying', () => g.resume(), { primary: true });
    this.button(ctx, g, W / 2 - 140, y + 188, 280, 52, '↻ Restart route', () => g.startFlight(g.flight.routeIdx));
    this.button(ctx, g, W / 2 - 140, y + 254, 134, 52, g.save.sound ? '🔊 Sound' : '🔇 Muted', () => g.toggleSound());
    this.button(ctx, g, W / 2 + 6, y + 254, 134, 52, '✉ Routes', () => g.show('routes'));
  },

  results(ctx, W, H, g) {
    ctx.fillStyle = 'rgba(6,10,24,0.50)'; ctx.fillRect(0, 0, W, H);
    const f = g.flight, res = g.result;
    const pw = 620, ph = 540, x = W / 2 - pw / 2, y = H / 2 - ph / 2;
    this.panel(ctx, x, y, pw, ph);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 38px system-ui, sans-serif';
    ctx.fillStyle = f.crashed ? '#ff8a7a' : '#ffffff';
    ctx.fillText(f.crashed ? '💥 DELIVERY LOST' : f.roughLanding ? '🌾 ROUGH LANDING'
      : f.overshot ? '🌀 FLEW PAST IT' : '✉ DELIVERED!', W / 2, y + 50);
    ctx.fillStyle = '#a8d4f0'; ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(f.route.name + ' · ' + f.route.cargo + ' → ' + f.route.to, W / 2, y + 88);
    // big stars, popping in one by one
    for (let i = 0; i < 3; i++) {
      const pop = WC.clamp(g.screenT * 2.2 - i * 0.45, 0, 1);
      const size = 64 * (0.4 + 0.6 * pop);
      ctx.font = size + 'px system-ui, sans-serif';
      ctx.fillStyle = i < res.stars ? '#ffd94d' : 'rgba(255,255,255,0.20)';
      if (i < res.stars) { ctx.shadowColor = '#ffab2e'; ctx.shadowBlur = 22 * pop; }
      ctx.fillText('★', W / 2 + (i - 1) * 86, y + 152);
      ctx.shadowBlur = 0;
    }
    const rows = [
      ['◎ Rings threaded', f.ringsHit + ' / ' + f.route.rings],
      ['🌀 Time in the ribbon', f.ribbonTime.toFixed(1) + ' s'],
      ['🔥 Best combo', '×' + f.bestCombo],
      ['⏱ Flight time', Math.floor(f.t / 60) + ':' + String(Math.floor(f.t % 60)).padStart(2, '0') +
        ' (par ' + Math.floor(f.route.par / 60) + ':' + String(f.route.par % 60).padStart(2, '0') + ')'],
      ['🛬 Landing', f.crashed ? 'crashed' : f.landed ? Math.round((f.landingQuality || 0) * 100) + '% smooth' : '—'],
      ['🏆 Score', res.total.toLocaleString()],
    ];
    rows.forEach(([k, v], i) => {
      const ry = y + 212 + i * 36;
      ctx.textAlign = 'left'; ctx.fillStyle = '#8fb8d8'; ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(k, x + 70, ry);
      ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(v, x + pw - 70, ry);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d'; ctx.font = '900 27px system-ui, sans-serif';
    ctx.fillText('🪙 +' + res.earnings.toLocaleString() + ' earned', W / 2, y + 212 + rows.length * 36 + 8);
    const by = y + ph - 72;
    const next = f.routeIdx + 1;
    if (next < 36 && !f.crashed)
      this.button(ctx, g, W / 2 - 150, by, 300, 54, 'Next route →', () => {
        g.selectedRoute = next; g.show('briefing');
      }, { primary: true, font: 20 });
    else
      this.button(ctx, g, W / 2 - 150, by, 300, 54, '↻ Fly it again', () => g.startFlight(f.routeIdx),
        { primary: true, font: 20 });
    this.button(ctx, g, x + 24, by, 150, 54, '✉ Routes', () => g.show('routes'));
    this.button(ctx, g, x + pw - 174, by, 150, 54, '🔧 Workshop', () => g.show('upgrades'));
  },
};
