// WINDWARD COURIER — pseudo-3D chase-view renderer (canvas 2D, no assets).
// A projected field grid gives recognisable terrain per zone (farms, coast,
// desert, snow, neon city, canyon, terraces, volcano, steppe, fjord, jungle,
// storm peaks); seeded roadside landmarks, a glowing wind ribbon, sequential
// target rings, storm-boss lightning gates and a lit HUD complete the scene.
// The same code renders gameplay, menu backdrop and the ?shot=1..4 scenes.
'use strict';

WC.Render = {
  particles: [], rainDrops: [],

  // ---- colour helpers -----------------------------------------------------
  rgb(hex) {
    if (hex[0] !== '#') return hex.match(/\d+/g).slice(0, 3).map(Number);
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  },
  mix(a, b, t) {
    const A = this.rgb(a), B = this.rgb(b);
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
  },
  rgba(hex, a) { const c = this.rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; },

  // ---- camera -------------------------------------------------------------
  // Chase camera lags behind/above the plane; focal length sets the FOV and
  // stretches slightly under boost for a sense of speed.
  camera(f, W, H) {
    return {
      x: f.x * 0.88, y: f.y + 13, z: f.z - 36,
      focal: H * (f.boosting ? 1.48 : 1.34),
      horizon: H * 0.455 + f.pitch * H * 0.085,
      W, H,
    };
  },
  project(cam, x, y, z) {
    const dz = z - cam.z;
    if (dz < 6) return null;
    const s = cam.focal / dz;
    return { x: cam.W / 2 + (x - cam.x) * s, y: cam.horizon - (y - cam.y) * s, s, dz };
  },

  // ---- main frame ---------------------------------------------------------
  frame(ctx, W, H, f, dt, opts) {
    opts = opts || {};
    const cam = this.camera(f, W, H);
    const shakeX = f.shake ? (Math.random() - 0.5) * f.shake * 14 : 0;
    const shakeY = f.shake ? (Math.random() - 0.5) * f.shake * 10 : 0;
    ctx.save();
    ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
    ctx.rotate(-f.roll * 0.20); // camera partially rolls with the plane
    ctx.translate(-W / 2, -H / 2);
    this.sky(ctx, W, H, f, cam);
    this.backdrop(ctx, W, H, f, cam);
    this.ground(ctx, W, H, f, cam);
    this.runways(ctx, W, H, f, cam);
    this.scenery(ctx, W, H, f, cam);
    this.clouds(ctx, W, H, f, cam, false);
    this.ribbon(ctx, W, H, f, cam);
    this.rings(ctx, W, H, f, cam);
    this.birds(ctx, W, H, f, cam);
    ctx.restore();

    this.planeShadow(ctx, W, H, f, cam);
    this.aircraft(ctx, W, H, f);
    this.trail(ctx, W, H, f, dt);
    this.weatherFx(ctx, W, H, f, dt);
    if (f.flash > 0) { ctx.fillStyle = `rgba(230,238,255,${f.flash * 0.35})`; ctx.fillRect(0, 0, W, H); }
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,8,18,0.34)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (opts.hud !== false) this.hud(ctx, W, H, f, cam);
  },

  sky(ctx, W, H, f, cam) {
    const z = f.zone, light = f.weather.light;
    let top = z.sky[0], bot = z.sky[1];
    if (light === 'night') { top = this.mix(top, '#060a1e', 0.75); bot = this.mix(bot, '#1c2450', 0.72); }
    if (light === 'dawn') { top = this.mix(top, '#5a6ea8', 0.35); bot = this.mix(bot, '#ffc9a3', 0.45); }
    if (light === 'dusk') { top = this.mix(top, '#3a3a72', 0.38); bot = this.mix(bot, '#ffab6e', 0.42); }
    const g = ctx.createLinearGradient(0, -H * 0.2, 0, cam.horizon + H * 0.1);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(-W * 0.2, -H * 0.25, W * 1.4, cam.horizon + H * 0.36);

    if (light === 'night' || light === 'dusk') { // stars
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 130; i++) {
        const sx = WC.hash(i * 31 + 7) * W * 1.2 - W * 0.1;
        const sy = WC.hash(i * 57 + 3) * cam.horizon * 0.85;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(f.t * 1.3 + i));
        ctx.globalAlpha = tw * (light === 'night' ? 0.9 : 0.4);
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    // sun / moon with halo
    const sunX = W * (light === 'dawn' ? 0.24 : 0.76) - cam.x * 0.25;
    const sunY = cam.horizon - H * (light === 'day' ? 0.30 : light === 'night' ? 0.26 : 0.075);
    const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, H * 0.34);
    halo.addColorStop(0, this.rgba(z.sun, light === 'night' ? 0.35 : 0.75));
    halo.addColorStop(1, this.rgba(z.sun, 0));
    ctx.fillStyle = halo; ctx.fillRect(sunX - H * 0.34, sunY - H * 0.34, H * 0.68, H * 0.68);
    ctx.beginPath(); ctx.arc(sunX, sunY, light === 'night' ? 19 : 23, 0, 7);
    ctx.fillStyle = light === 'night' ? '#eef2ff' : z.sun; ctx.fill();
    if (light === 'night') { // cratered full moon
      ctx.fillStyle = 'rgba(180,195,220,0.55)';
      for (const [ox, oy, r] of [[-6, -4, 4.5], [5, 6, 3.4], [8, -7, 2.6], [-2, 9, 2.2]]) {
        ctx.beginPath(); ctx.arc(sunX + ox, sunY + oy, r, 0, 7); ctx.fill();
      }
    }
  },

  // Layered horizon silhouettes: mountain ridges, dunes, or a lit skyline.
  backdrop(ctx, W, H, f, cam) {
    const z = f.zone, light = f.weather.light;
    const nightDim = light === 'night' ? 0.55 : light === 'dusk' ? 0.3 : 0;
    if (z.kind === 'city') {
      for (let layer = 0; layer < 2; layer++) {
        const base = cam.horizon + 4 + layer * 10;
        const off = cam.x * (0.4 + layer * 0.5) + f.z * (0.05 + layer * 0.06);
        for (let i = -2; i < 26; i++) {
          const bw = 46 + WC.hash(i * 13 + layer * 101) * 60;
          const bx = i * 62 - (off % 62);
          const bh = (60 + WC.hash(i * 29 + layer * 77) * 150) * (layer ? 1 : 0.62);
          ctx.fillStyle = this.mix(layer ? '#232847' : '#39406e', '#060a1e', nightDim * 0.5);
          ctx.fillRect(bx, base - bh, bw, bh);
          ctx.fillStyle = 'rgba(255,217,120,0.9)';
          for (let wy = 0; wy < bh - 14; wy += 13)
            for (let wx = 6; wx < bw - 8; wx += 12)
              if (WC.hash(i * 997 + wy * 7 + wx + layer * 31) > 0.45)
                ctx.fillRect(bx + wx, base - bh + 8 + wy, 5, 7);
          if (layer && WC.hash(i * 41) > 0.72) { // neon sign
            ctx.fillStyle = ['#ff4fd8', '#37e0ff', '#ffd94d'][i % 3];
            ctx.fillRect(bx + 4, base - bh + 16, 5, bh * 0.4);
          }
        }
      }
      return;
    }
    const ampBase = { desert: 26, steppe: 20, coast: 34, fields: 52, terraces: 66,
      jungle: 58, volcano: 92, canyon: 84, snow: 118, fjord: 128, storm: 138 }[z.kind] || 60;
    for (let layer = 0; layer < 3; layer++) {
      const amp = ampBase * (0.55 + layer * 0.34) * (H / 720);
      const base = cam.horizon + 6 + layer * H * 0.016;
      const par = cam.x * (0.12 + layer * 0.16) + f.z * (0.008 + layer * 0.012);
      const seed = f.route.zone * 17.3 + layer * 41.7;
      const ridgeY = x => {
        const u = (x + par) * 0.004;
        return base - amp * (0.45 + 0.34 * Math.sin(u * 2.1 + seed)
          + 0.28 * Math.sin(u * 5.3 + seed * 2.2) + 0.16 * Math.sin(u * 11.7 + seed * 4.1));
      };
      ctx.beginPath(); ctx.moveTo(-W * 0.15, base + 30);
      for (let x = -W * 0.15; x <= W * 1.15; x += 26) ctx.lineTo(x, ridgeY(x));
      ctx.lineTo(W * 1.15, base + 30); ctx.closePath();
      let col = this.mix(z.ground[1], z.fog, 0.72 - layer * 0.24);
      if (z.kind === 'volcano' && layer === 0) col = this.mix('#5a4a52', z.fog, 0.55);
      ctx.fillStyle = this.mix(col, '#10162e', nightDim * (0.4 + layer * 0.2));
      ctx.fill();
      if (['snow', 'storm', 'fjord'].includes(z.kind)) { // snow caps
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        for (let x = -W * 0.1; x <= W * 1.1; x += 26) {
          const y = ridgeY(x);
          if (y < base - amp * 0.82) {
            ctx.beginPath(); ctx.moveTo(x - 13, y + 15); ctx.lineTo(x, y); ctx.lineTo(x + 13, y + 15);
            ctx.lineTo(x + 5, y + 10); ctx.lineTo(x, y + 16); ctx.lineTo(x - 5, y + 10);
            ctx.closePath(); ctx.fill();
          }
        }
      }
      if (z.kind === 'volcano' && layer === 1) { // smoking cone
        const vx = W * 0.68 - cam.x * 0.3, vy = base - amp * 1.02;
        ctx.fillStyle = 'rgba(240,230,225,0.5)';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(vx + i * 16 + Math.sin(f.t * 0.7 + i) * 5, vy - 14 - i * 17, 15 + i * 8, 9 + i * 4, 0, 0, 7);
          ctx.fill();
        }
        ctx.fillStyle = '#ff6e3c';
        ctx.beginPath(); ctx.ellipse(vx, vy + 4, 17, 5, 0, 0, 7); ctx.fill();
      }
    }
  },

  // The projected terrain grid: field patches / water / streets per zone.
  ground(ctx, W, H, f, cam) {
    const z = f.zone, w = f.weather;
    const nightDim = w.light === 'night' ? 0.52 : w.light === 'dusk' ? 0.24 : 0;
    // far haze band under the horizon
    ctx.fillStyle = this.mix(this.mix(z.ground[1], z.fog, 0.55), '#10162e', nightDim);
    ctx.fillRect(-W * 0.2, cam.horizon - 2, W * 1.4, H);
    const ROW = 80, COL = 80, FAR = 3200;
    const z0 = Math.floor(cam.z / ROW) * ROW;
    const fogK = 0.00016 + w.fog * 0.00085;
    for (let rz = z0 + FAR; rz >= z0; rz -= ROW) {
      const dz = rz - cam.z; if (dz < 4) continue;
      const fogT = WC.clamp(1 - Math.exp(-dz * fogK), 0, 0.82);
      for (let cx = -560; cx < 560; cx += COL) {
        const p1 = this.project(cam, cx, 0, rz), p2 = this.project(cam, cx + COL, 0, rz);
        const p3 = this.project(cam, cx + COL, 0, rz + ROW), p4 = this.project(cam, cx, 0, rz + ROW);
        if (!p1 || !p3) continue;
        if (p3.x < -80 || p4.x > W + 80) continue;
        const midX = cx + COL / 2, midZ = rz + ROW / 2;
        let col = this.cellColour(f, midX, midZ, cx / COL, rz / ROW);
        col = this.mix(col, z.fog, fogT);
        if (nightDim) col = this.mix(col, '#0c1226', nightDim * (1 - fogT));
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
        ctx.closePath(); ctx.fill();
        if (z.kind === 'city' && fogT < 0.6) { // street lights
          ctx.fillStyle = 'rgba(255,205,110,0.85)';
          const lp = this.project(cam, cx + 4, 0, rz + 4);
          if (lp) ctx.fillRect(lp.x - 1.5, lp.y - 1.5, 3, 3);
        }
      }
    }
  },
  cellColour(f, x, z, ci, ri) {
    const zone = f.zone, kind = zone.kind;
    const h = WC.hash(ci * 131 + ri * 197 + f.route.zone * 1009);
    let base = zone.ground[Math.floor(h * zone.ground.length) % zone.ground.length];
    const riverX = Math.sin(z * 0.0018 + f.route.zone) * 150;
    if (kind === 'coast') {
      const shore = 200 + Math.sin(z * 0.0016) * 70;
      if (x > shore + 40) return zone.water;
      if (x > shore - 40) return '#eed9a4'; // beach
    } else if (kind === 'fjord') {
      if (Math.abs(x) < 135) return zone.water;
      if (Math.abs(x) < 185) return '#8a9a8c';
    } else if (kind === 'volcano') {
      if (Math.abs(x) > 300) return zone.water;
      if (h > 0.93) return '#ff7a3c'; // lava cracks
    } else if (kind === 'canyon') {
      if (Math.abs(x - riverX * 0.4) < 34) return zone.water;
      if (Math.abs(x) > 300) return '#8f4526';
    } else if (kind === 'jungle' || kind === 'terraces' || kind === 'fields') {
      if (Math.abs(x - riverX) < 36) return zone.water;
    } else if (kind === 'snow') {
      if (Math.abs(x - riverX) < 60 && h > 0.4) return '#bfe0f2'; // frozen lake/river
    } else if (kind === 'city') {
      if (ci % 2 === 0 && ri % 2 === 0) base = '#22263f';
    }
    if (kind === 'fields' && h > 0.86) base = '#e8d06a'; // wheat
    if (kind === 'terraces') base = zone.ground[Math.abs(ri) % zone.ground.length];
    return base;
  },

  runways(ctx, W, H, f, cam) {
    this.runway(ctx, W, H, f, cam, -780, 150, 'departure');
    this.runway(ctx, W, H, f, cam, f.world.runwayZ, f.world.length, 'arrival');
  },
  runway(ctx, W, H, f, cam, zA, zB, label) {
    if (zB < cam.z + 10 || zA > cam.z + 2600) return;
    const STEP = 70;
    for (let rz = Math.max(zA, Math.floor(cam.z / STEP) * STEP); rz < zB; rz += STEP) {
      const a = this.project(cam, -27, 0, rz), b = this.project(cam, 27, 0, rz);
      const c = this.project(cam, 27, 0, rz + STEP), d = this.project(cam, -27, 0, rz + STEP);
      if (!a || !c) continue;
      ctx.fillStyle = (rz / STEP) % 2 ? '#343943' : '#3a4049';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
      ctx.closePath(); ctx.fill();
      // edge lines + glowing edge lights
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1, a.s * 0.5);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y);
      ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke();
      for (const p of [a, b]) {
        const r = WC.clamp(p.s * 1.1, 1.2, 6);
        const gl = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.2);
        gl.addColorStop(0, 'rgba(255,230,150,0.95)'); gl.addColorStop(1, 'rgba(255,230,150,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, 7); ctx.fill();
      }
      // centreline dash
      const m1 = this.project(cam, 0, 0, rz + 8), m2 = this.project(cam, 0, 0, rz + 40);
      if (m1 && m2) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, m1.s * 1.4);
        ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke();
      }
    }
    // threshold piano keys + PAPI lights + windsock + tower at the near end
    const th = this.project(cam, 0, 0, zA);
    if (th && th.dz < 2400) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        const p1 = this.project(cam, i * 7 - 2, 0, zA + 4), p2 = this.project(cam, i * 7 + 2, 0, zA + 4);
        const p3 = this.project(cam, i * 7 + 2, 0, zA + 46), p4 = this.project(cam, i * 7 - 2, 0, zA + 46);
        if (p1 && p3) { ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.closePath(); ctx.fill(); }
      }
      for (let i = 0; i < 4; i++) { // PAPI: two white, two red on a good glidepath
        const p = this.project(cam, -42 - i * 7, 1.5, zA + 30);
        if (!p) continue;
        ctx.fillStyle = i < 2 ? '#ffffff' : '#ff4040';
        ctx.beginPath(); ctx.arc(p.x, p.y, WC.clamp(p.s * 1.5, 1.5, 7), 0, 7); ctx.fill();
      }
      const sock = this.project(cam, 52, 0, zA + 60);
      if (sock && sock.dz < 1600) {
        const hgt = 11 * sock.s;
        ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = Math.max(1, sock.s * 0.5);
        ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - hgt); ctx.stroke();
        const sway = Math.sin(f.t * 2.2) * 0.25 + f.weather.wind * 0.03;
        ctx.fillStyle = '#ff8c42';
        ctx.beginPath();
        ctx.moveTo(sock.x, sock.y - hgt);
        ctx.lineTo(sock.x + Math.cos(sway) * 7 * sock.s, sock.y - hgt + Math.sin(sway) * 7 * sock.s + 1.4 * sock.s);
        ctx.lineTo(sock.x, sock.y - hgt + 2.6 * sock.s);
        ctx.closePath(); ctx.fill();
      }
      const tower = this.project(cam, -95, 0, zA + 160);
      if (tower && tower.dz < 1800) this.building(ctx, tower, 17, 27, '#dfe6ee', '#3a7bd5', f, true);
      if (label === 'arrival' && th.dz < 1500) {
        ctx.font = `700 ${WC.clamp(th.s * 7, 11, 26)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillText('✉ ' + f.route.to.toUpperCase(), th.x, th.y - WC.clamp(th.s * 16, 18, 60));
      }
    }
  },

  // Seeded roadside scenery: each 80 m segment may plant a landmark object
  // on either side — trees, pagodas, lighthouses, neon towers, windmills…
  scenery(ctx, W, H, f, cam) {
    const SEG = 80;
    const zStart = Math.floor(cam.z / SEG) * SEG;
    for (let rz = zStart + 2200; rz >= zStart; rz -= SEG) {
      const seg = Math.round(rz / SEG);
      for (const side of [-1, 1]) {
        const h = WC.hash(seg * 733 + side * 17 + f.route.zone * 101);
        if (h < 0.30) continue; // gaps keep the route readable
        const types = f.zone.obj;
        let type = types[Math.floor(WC.hash(seg * 31 + side) * types.length) % types.length];
        if (['lighthouse','windmill','pagoda'].includes(type) && WC.hash(seg * 43 + side) > 0.30) type = 'tree';
        let ox = side * (135 + WC.hash(seg * 57 + side * 3) * 330);
        if (f.zone.kind === 'coast' && side > 0) ox = 150 + WC.hash(seg * 57) * 60; // beach side
        if (f.zone.kind === 'fjord') ox = side * (165 + WC.hash(seg * 57) * 200);
        const oz = rz + WC.hash(seg * 91 + side) * SEG;
        const p = this.project(cam, ox, 0, oz);
        if (!p || p.x < -160 || p.x > W + 160) continue;
        const fogT = WC.clamp(1 - Math.exp(-p.dz * (0.00016 + f.weather.fog * 0.00085)), 0, 0.92);
        ctx.save();
        ctx.globalAlpha = 1 - fogT * 0.85;
        this.object(ctx, type, p, f, seg * 2 + (side > 0 ? 1 : 0));
        ctx.restore();
      }
    }
  },
  object(ctx, type, p, f, seed) {
    const s = p.s, x = p.x, y = p.y;
    const shade = c => f.weather.light === 'night' ? this.mix(c, '#0c1226', 0.45) : c;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; // ground shadow
    ctx.beginPath(); ctx.ellipse(x + 3 * s, y, 7 * s, 1.6 * s, 0, 0, 7); ctx.fill();
    const tri = (x1, y1, x2, y2, x3, y3, c) => {
      ctx.fillStyle = shade(c); ctx.beginPath();
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
    };
    const rect = (rx, ry, rw, rh, c) => { ctx.fillStyle = shade(c); ctx.fillRect(rx, ry, rw, rh); };
    switch (type) {
      case 'tree': case 'jungletree': {
        const big = type === 'jungletree' ? 1.5 : 1;
        rect(x - 0.7 * s, y - 7 * s * big, 1.4 * s, 7 * s * big, '#6e4a2c');
        const greens = ['#2e7a3c', '#3a9148', '#256b32'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = shade(greens[i % 3]);
          ctx.beginPath();
          ctx.arc(x + (WC.hash(seed + i) - 0.5) * 8 * s * big,
                  y - (11 + i * 3.4) * s * big, (6.5 - i) * s * big, 0, 7);
          ctx.fill();
        }
        break;
      }
      case 'pine': case 'bamboo': {
        rect(x - 0.6 * s, y - 4 * s, 1.2 * s, 4 * s, '#5a3d24');
        for (let i = 0; i < 3; i++)
          tri(x - (7 - i * 1.8) * s, y - (4 + i * 5) * s, x + (7 - i * 1.8) * s, y - (4 + i * 5) * s,
              x, y - (13 + i * 5) * s, i % 2 ? '#2c5e46' : '#35704f');
        if (f.zone.kind === 'snow') tri(x - 2.4 * s, y - 19 * s, x + 2.4 * s, y - 19 * s, x, y - 23 * s, '#ffffff');
        break;
      }
      case 'palm': {
        ctx.strokeStyle = shade('#8a6a44'); ctx.lineWidth = Math.max(1, 1.1 * s);
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 2 * s, y - 9 * s, x + 5 * s, y - 15 * s); ctx.stroke();
        ctx.strokeStyle = shade('#2e9e5b'); ctx.lineWidth = Math.max(1, 0.8 * s);
        for (let i = 0; i < 6; i++) {
          const a = -0.4 - i * 0.5;
          ctx.beginPath(); ctx.moveTo(x + 5 * s, y - 15 * s);
          ctx.quadraticCurveTo(x + 5 * s + Math.cos(a) * 7 * s, y - 15 * s + Math.sin(a) * 5 * s - 2 * s,
                               x + 5 * s + Math.cos(a) * 11 * s, y - 15 * s + Math.sin(a) * 8 * s + 3 * s);
          ctx.stroke();
        }
        break;
      }
      case 'cactus': {
        ctx.fillStyle = shade('#3a8f5e');
        const w = 2.2 * s;
        ctx.fillRect(x - w / 2, y - 13 * s, w, 13 * s);
        ctx.fillRect(x - w / 2 - 3.4 * s, y - 10 * s, 3.4 * s, 1.6 * s);
        ctx.fillRect(x - w / 2 - 3.4 * s, y - 13 * s, 1.6 * s, 4.6 * s);
        ctx.fillRect(x + w / 2, y - 8 * s, 3.4 * s, 1.6 * s);
        ctx.fillRect(x + w / 2 + 1.8 * s, y - 11.5 * s, 1.6 * s, 5 * s);
        ctx.fillStyle = '#ff8fb3'; ctx.beginPath(); ctx.arc(x, y - 13.6 * s, 1.1 * s, 0, 7); ctx.fill();
        break;
      }
      case 'house': case 'barn': case 'cabin': case 'yurt': {
        const wall = type === 'barn' ? '#b03a30' : type === 'cabin' ? '#8a6a4a' : type === 'yurt' ? '#f0e6d2' : '#f4ead8';
        const roof = type === 'barn' ? '#7a2820' : type === 'yurt' ? '#c1443c' : '#a34d2e';
        rect(x - 8 * s, y - 8 * s, 16 * s, 8 * s, wall);
        tri(x - 9.5 * s, y - 8 * s, x + 9.5 * s, y - 8 * s, x, y - 14.5 * s, roof);
        rect(x - 1.8 * s, y - 5.5 * s, 3.6 * s, 5.5 * s, '#5a3d24');
        ctx.fillStyle = f.weather.light === 'day' ? '#bfe3f2' : '#ffd94d';
        ctx.fillRect(x - 6 * s, y - 6 * s, 3 * s, 3 * s);
        ctx.fillRect(x + 3.4 * s, y - 6 * s, 3 * s, 3 * s);
        if (type === 'cabin') { rect(x + 4.5 * s, y - 15 * s, 2.4 * s, 5 * s, '#6e6e6e');
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath(); ctx.arc(x + 6 * s + Math.sin(f.t + seed) * s, y - 17.5 * s, 2.2 * s, 0, 7); ctx.fill(); }
        break;
      }
      case 'windmill': {
        tri(x - 5 * s, y, x + 5 * s, y, x, y - 17 * s, '#e8ddc8');
        tri(x - 4 * s, y - 15 * s, x + 4 * s, y - 15 * s, x, y - 19.5 * s, '#a34d2e');
        ctx.save(); ctx.translate(x, y - 16.5 * s); ctx.rotate(f.t * 0.9 + seed);
        ctx.fillStyle = shade('#f4ead8');
        for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-0.9 * s, -11 * s, 1.8 * s, 11 * s); }
        ctx.restore();
        break;
      }
      case 'lighthouse': {
        for (let i = 0; i < 5; i++)
          rect(x - (3.6 - i * 0.35) * s, y - (i + 1) * 5.4 * s, (7.2 - i * 0.7) * s, 5.4 * s,
               i % 2 ? '#e8eef4' : '#d8402e');
        rect(x - 2.6 * s, y - 30 * s, 5.2 * s, 3.4 * s, '#2c2c34');
        const lampY = y - 28.3 * s;
        const gl = ctx.createRadialGradient(x, lampY, 0, x, lampY, 14 * s);
        gl.addColorStop(0, 'rgba(255,240,170,0.95)'); gl.addColorStop(1, 'rgba(255,240,170,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, lampY, 14 * s, 0, 7); ctx.fill();
        if (f.weather.light !== 'day') { // rotating beam
          const a = Math.sin(f.t * 0.8 + seed) * 0.5;
          ctx.fillStyle = 'rgba(255,240,170,0.16)';
          ctx.beginPath(); ctx.moveTo(x, lampY);
          ctx.lineTo(x + Math.cos(a) * 90 * s, lampY + Math.sin(a) * 90 * s - 8 * s);
          ctx.lineTo(x + Math.cos(a) * 90 * s, lampY + Math.sin(a) * 90 * s + 8 * s);
          ctx.closePath(); ctx.fill();
        }
        break;
      }
      case 'tower': case 'billboard': {
        if (type === 'billboard') {
          rect(x - 0.8 * s, y - 13 * s, 1.6 * s, 13 * s, '#3a3f52');
          const cols = ['#ff4fd8', '#37e0ff', '#ffd94d', '#7dff6e'];
          rect(x - 11 * s, y - 24 * s, 22 * s, 11 * s, cols[seed % 4]);
          ctx.fillStyle = 'rgba(10,12,30,0.85)';
          ctx.font = `800 ${Math.max(6, 5.4 * s)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(['MAIL!', '✉ POST', 'FLY!', '24H'][seed % 4], x, y - 16.4 * s);
        } else {
          const hgt = 34 + WC.hash(seed * 3) * 46;
          this.building(ctx, p, 17 + WC.hash(seed) * 10, hgt,
            ['#2c3152', '#363c63', '#262b47'][seed % 3], f.zone.accent, f, false);
        }
        break;
      }
      case 'pagoda': {
        for (let i = 0; i < 3; i++) {
          const wdt = (15 - i * 3.4) * s, yy = y - i * 8.5 * s;
          rect(x - wdt / 2 + 2 * s, yy - 6 * s, wdt - 4 * s, 6 * s, '#f0e2cc');
          tri(x - wdt / 2, yy - 6 * s, x + wdt / 2, yy - 6 * s, x, yy - 10.5 * s, '#3a5e52');
        }
        rect(x - 0.5 * s, y - 30 * s, 1 * s, 5 * s, '#c9a227');
        break;
      }
      case 'mesa': case 'rock': case 'arch': case 'ruin': {
        if (type === 'arch') {
          ctx.strokeStyle = shade('#b85c38'); ctx.lineWidth = 4.5 * s;
          ctx.beginPath(); ctx.arc(x, y - 2 * s, 11 * s, Math.PI, 0); ctx.stroke();
        } else if (type === 'ruin') {
          for (let i = -1; i <= 1; i++) rect(x + i * 6 * s - 1.6 * s, y - (13 - Math.abs(i) * 3) * s, 3.2 * s, (13 - Math.abs(i) * 3) * s, '#cfc4ae');
          rect(x - 10 * s, y - 15.5 * s, 20 * s, 2.6 * s, '#bfb298');
        } else {
          const wdt = (type === 'mesa' ? 34 : 13) * s, hgt = (type === 'mesa' ? 17 : 8) * s;
          ctx.fillStyle = shade(type === 'mesa' ? '#a34d2e' : '#7a7f88');
          ctx.beginPath();
          ctx.moveTo(x - wdt / 2, y); ctx.lineTo(x - wdt * 0.34, y - hgt);
          ctx.lineTo(x + wdt * 0.34, y - hgt); ctx.lineTo(x + wdt / 2, y);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = shade(type === 'mesa' ? '#c96f42' : '#979da6');
          ctx.fillRect(x - wdt * 0.34, y - hgt, wdt * 0.68, 1.8 * s);
        }
        break;
      }
      case 'boat': {
        ctx.fillStyle = shade('#e8eef4');
        ctx.beginPath(); ctx.moveTo(x - 8 * s, y); ctx.lineTo(x + 8 * s, y);
        ctx.lineTo(x + 5 * s, y + 2.6 * s); ctx.lineTo(x - 5 * s, y + 2.6 * s); ctx.closePath(); ctx.fill();
        tri(x, y - 13 * s, x, y - 1 * s, x + 6.5 * s, y - 1 * s, '#ffffff');
        tri(x, y - 11 * s, x, y - 1 * s, x - 5 * s, y - 1 * s, '#ffd94d');
        break;
      }
      default: break;
    }
  },
  building(ctx, p, wM, hM, wall, accent, f, tower) {
    const s = p.s, x = p.x, y = p.y;
    ctx.fillStyle = f.weather.light === 'night' ? this.mix(wall, '#0c1226', 0.35) : wall;
    ctx.fillRect(x - wM / 2 * s, y - hM * s, wM * s, hM * s);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x - wM / 2 * s, y - hM * s, wM * s * 0.3, hM * s);
    const lit = f.weather.light !== 'day';
    for (let wy = 3; wy < hM - 3; wy += 4.6)
      for (let wx = -wM / 2 + 2.4; wx < wM / 2 - 2; wx += 4.2) {
        const on = WC.hash(Math.round(x) + wy * 13 + wx * 7) > (lit ? 0.35 : 0.75);
        ctx.fillStyle = on ? (lit ? '#ffd978' : '#a8d4ea') : 'rgba(20,26,44,0.55)';
        ctx.fillRect(x + wx * s, y - (wy + 2.4) * s, 2.4 * s, 2.8 * s);
      }
    if (tower) { // control-tower cab
      ctx.fillStyle = '#2c3e50'; ctx.fillRect(x - wM * 0.62 * s, y - (hM + 6) * s, wM * 1.24 * s, 6 * s);
      ctx.fillStyle = '#aee6ff'; ctx.fillRect(x - wM * 0.58 * s, y - (hM + 5.2) * s, wM * 1.16 * s, 3.6 * s);
      ctx.fillStyle = Math.sin(f.t * 4) > 0 ? '#ff4040' : '#7a1f1f';
      ctx.beginPath(); ctx.arc(x, y - (hM + 8) * s, Math.max(1.4, 1.1 * s), 0, 7); ctx.fill();
    } else if (WC.hash(Math.round(x * 3)) > 0.6) { // neon roof strip
      ctx.fillStyle = accent; ctx.fillRect(x - wM / 2 * s, y - hM * s, wM * s, Math.max(1.2, 0.8 * s));
    }
  },

  clouds(ctx, W, H, f, cam, foreground) {
    const dark = f.weather.rain > 0.5 || f.zone.kind === 'storm';
    for (let i = 0; i < 24; i++) {
      const span = 2800;
      let cz = ((i * 173 + WC.hash(i * 7) * 400 - f.z) % span + span) % span + cam.z;
      const cx = (WC.hash(i * 13 + f.route.zone) - 0.5) * 1500;
      const cy = 205 + WC.hash(i * 29) * 130;
      const p = this.project(cam, cx, cy, cz);
      if (!p || p.x < -320 || p.x > W + 320) continue;
      const wdt = (38 + WC.hash(i * 41) * 48) * p.s;
      ctx.fillStyle = dark ? 'rgba(74,82,104,0.55)' : f.weather.light === 'night'
        ? 'rgba(38,44,74,0.75)' : 'rgba(255,255,255,0.82)';
      for (let j = 0; j < 5; j++) {
        ctx.beginPath();
        ctx.ellipse(p.x + (j - 2) * wdt * 0.3, p.y + Math.sin(j * 2.1 + i) * wdt * 0.10 - (2 - Math.abs(j - 2)) * wdt * 0.05,
                    wdt * (0.34 - Math.abs(j - 2) * 0.05), wdt * 0.17, 0, 0, 7);
        ctx.fill();
      }
      if (!dark && f.weather.light === 'dusk') { // pink-lit bellies
        ctx.fillStyle = 'rgba(255,170,140,0.35)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y + wdt * 0.09, wdt * 0.55, wdt * 0.07, 0, 0, 7); ctx.fill();
      }
    }
  },

  // THE wind ribbon: a flowing translucent stream with chevrons + sparkles.
  ribbon(ctx, W, H, f, cam) {
    if (f.z > f.world.runwayZ + 200) return;
    const pts = [];
    for (let z = Math.max(0, f.z + 24); z < Math.min(f.world.runwayZ + 300, f.z + 1650); z += 52) {
      const c = WC.ribbonAt(f.route, z);
      const p = this.project(cam, c.x, c.y, z);
      if (p) pts.push({ p, z, r: c.r });
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = pts.length - 2; i >= 0; i--) { // far to near, width by depth
      const a = pts[i], b = pts[i + 1];
      const fade = WC.clamp(1.25 - a.p.dz / 1500, 0.12, 1) * WC.clamp((f.world.runwayZ - a.z) / 650, 0, 1);
      ctx.strokeStyle = `rgba(64,224,255,${0.13 * fade})`;
      ctx.lineWidth = Math.min(H * 0.17, Math.max(2, a.r * 1.55 * a.p.s));
      ctx.beginPath(); ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y); ctx.stroke();
      ctx.strokeStyle = `rgba(170,248,255,${0.24 * fade})`;
      ctx.lineWidth = Math.min(H * 0.07, Math.max(1.2, a.r * 0.62 * a.p.s));
      ctx.beginPath(); ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y); ctx.stroke();
    }
    // flowing chevrons racing down the stream
    for (let i = 0; i < 26; i++) {
      const zz = f.z + ((i * 137 + f.t * (f.inRibbon ? 340 : 230)) % 1560);
      if (zz > f.world.runwayZ) continue;
      const c = WC.ribbonAt(f.route, zz);
      const swirl = f.t * 3 + i * 2.4;
      const p = this.project(cam, c.x + Math.cos(swirl) * c.r * 0.55,
                             c.y + Math.sin(swirl) * c.r * 0.55, zz);
      if (!p) continue;
      const sz = WC.clamp(p.s * 6, 2, 17);
      ctx.strokeStyle = `rgba(220,252,255,${WC.clamp(1.2 - p.dz / 1400, 0.15, 0.95) * WC.clamp((f.world.runwayZ - zz) / 650, 0, 1)})`;
      ctx.lineWidth = Math.max(1.4, sz * 0.22);
      ctx.beginPath();
      ctx.moveTo(p.x - sz, p.y - sz * 0.55); ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x - sz, p.y + sz * 0.55); ctx.stroke();
    }
  },

  rings(ctx, W, H, f, cam) {
    const list = f.world.rings.filter(r => r.z > cam.z + 14 && r.z < cam.z + 2500)
      .sort((a, b) => b.z - a.z);
    for (const ring of list) {
      const pose = WC.ringPose(ring, f.t, f.route.boss);
      const p = this.project(cam, pose.x, pose.y, ring.z);
      if (!p) continue;
      const R = pose.r * p.s;
      const isNext = ring.i === f.nextRing;
      const fade = WC.clamp(1.3 - p.dz / 2200, 0.25, 1);
      ctx.save();
      ctx.globalAlpha = fade;
      if (ring.state === 'hit') ctx.strokeStyle = '#51e07a';
      else if (ring.state === 'missed') ctx.strokeStyle = 'rgba(255,90,90,0.8)';
      else if (ring.boss) ctx.strokeStyle = '#c86bff';
      else ctx.strokeStyle = isNext ? '#ffd94d' : '#37e0ff';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = isNext || ring.boss ? 26 : 12;
      ctx.lineWidth = WC.clamp(R * 0.085, 2.5, 17);
      ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 7); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = ring.boss ? 'rgba(200,107,255,0.10)' : isNext ? 'rgba(255,217,77,0.08)' : 'rgba(55,224,255,0.06)';
      ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 7); ctx.fill();
      // inner dashed counter-ring, rotating
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = WC.clamp(R * 0.03, 1, 5);
      ctx.setLineDash([R * 0.22, R * 0.16]);
      ctx.lineDashOffset = -f.t * R * (ring.boss ? 1.6 : 0.7);
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.86, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      // beacon lights around the rim
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + f.t * (ring.boss ? 1.4 : 0.5);
        ctx.fillStyle = (Math.sin(f.t * 6 + i * 2) > 0) ? '#ffffff' : ctx.strokeStyle;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, WC.clamp(R * 0.045, 1.6, 7), 0, 7);
        ctx.fill();
      }
      if (ring.boss) { // lightning crawling around the boss gate
        ctx.strokeStyle = 'rgba(255,240,150,0.95)';
        ctx.lineWidth = WC.clamp(R * 0.035, 1.4, 5);
        for (let b = 0; b < 3; b++) {
          let a = f.t * 2.2 + b * 2.1;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R);
          for (let seg = 0; seg < 5; seg++) {
            a += 0.32;
            const rr = R * (1 + (WC.hash(Math.floor(f.t * 9) + b * 7 + seg) - 0.5) * 0.3);
            ctx.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr);
          }
          ctx.stroke();
        }
        if (p.dz < 1300) {
          ctx.font = `800 ${WC.clamp(R * 0.24, 12, 34)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#e9c6ff';
          ctx.shadowColor = '#7a2bd8'; ctx.shadowBlur = 14;
          ctx.fillText('⚡ ' + f.route.boss.name + ' ⚡', p.x, p.y - R - 14);
          ctx.shadowBlur = 0;
        }
      }
      if (isNext && !ring.boss && p.dz > 60) { // distance label on the active ring
        ctx.font = `700 ${WC.clamp(R * 0.26, 12, 30)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(8,14,28,0.55)';
        const label = Math.round(p.dz) + ' m';
        const tw = ctx.measureText(label).width;
        ctx.fillRect(p.x - tw / 2 - 8, p.y - R - 8 - WC.clamp(R * 0.34, 18, 38), tw + 16, WC.clamp(R * 0.34, 18, 38));
        ctx.fillStyle = '#ffe98a';
        ctx.fillText(label, p.x, p.y - R - 8 - WC.clamp(R * 0.34, 18, 38) / 2 + 1);
      }
      ctx.restore();
    }
  },

  birds(ctx, W, H, f, cam) {
    ctx.strokeStyle = 'rgba(20,26,40,0.75)';
    ctx.lineWidth = 2;
    for (let flock = 0; flock < 2; flock++) {
      const bz = cam.z + 500 + ((flock * 900 + f.t * 26) % 1400);
      const bx = Math.sin(f.t * 0.24 + flock * 3) * 180 + (flock ? 120 : -140);
      const by = 175 + flock * 36 + Math.sin(f.t * 0.8 + flock) * 8;
      for (let i = 0; i < 7; i++) {
        const p = this.project(cam, bx + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 13,
                               by - Math.ceil(i / 2) * 4, bz + Math.ceil(i / 2) * 15);
        if (!p) continue;
        const w = WC.clamp(p.s * 4.4, 3, 15);
        const flap = Math.sin(f.t * 9 + i * 1.7) * w * 0.5;
        ctx.beginPath();
        ctx.moveTo(p.x - w, p.y - flap); ctx.quadraticCurveTo(p.x - w * 0.4, p.y + w * 0.25, p.x, p.y);
        ctx.quadraticCurveTo(p.x + w * 0.4, p.y + w * 0.25, p.x + w, p.y - flap);
        ctx.stroke();
      }
    }
  },

  planeShadow(ctx, W, H, f, cam) {
    const p = this.project(cam, f.x, 0, f.z + 26);
    if (!p) return;
    const a = WC.clamp(0.42 - f.y / 420, 0.05, 0.42);
    ctx.fillStyle = `rgba(0,0,0,${a})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, WC.clamp(p.s * 15, 8, 90), WC.clamp(p.s * 3.4, 2, 20), 0, 0, 7);
    ctx.fill();
  },

  // The courier herself: detailed rear chase view, banking and pitching,
  // prop blur / jet glow, lit nav lights, mail pod slung under the belly.
  aircraft(ctx, W, H, f) {
    const ac = f.ac;
    const cx = W / 2 + WC.clamp(f.x * 0.55, -110, 110);
    const cy = H * 0.665 - f.pitch * H * 0.045 + Math.sin(f.t * 2.1) * 2.2;
    const S = W * 0.000235; // wingspan (13u) ≈ 0.31 W
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(f.roll * 0.88);
    ctx.scale(1, 1 - Math.abs(f.pitch) * 0.16);
    const u = 100 * S; // one "metre" of airframe in px (wingspan 12.4 u… scaled)
    const dark = c => this.mix(c, '#10141f', 0.32);
    const lite = c => this.mix(c, '#ffffff', 0.28);

    // slipstream swirls at the wingtips while riding the ribbon / boosting
    if (f.inRibbon || f.boosting) {
      ctx.strokeStyle = f.boosting ? 'rgba(140,240,255,0.9)' : 'rgba(110,230,255,0.65)';
      ctx.lineWidth = 3;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const rr = (0.55 + i * 0.34) * u;
          const a0 = f.t * 7 * side + i * 2.1;
          ctx.beginPath();
          ctx.arc(side * 6.1 * u, 0.35 * u, rr, a0, a0 + 2.4);
          ctx.stroke();
        }
      }
    }

    // wings (swept, dihedral, ailerons deflect against the roll)
    for (const side of [-1, 1]) {
      const tipY = -0.85 * u, rootY = 0.55 * u;
      const grad = ctx.createLinearGradient(0, rootY, side * 6.4 * u, tipY);
      grad.addColorStop(0, lite(ac.wing)); grad.addColorStop(1, dark(ac.wing));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(side * 0.7 * u, rootY - 0.75 * u);
      ctx.lineTo(side * 6.35 * u, tipY - 0.42 * u);
      ctx.lineTo(side * 6.5 * u, tipY + 0.30 * u);
      ctx.lineTo(side * 0.7 * u, rootY + 0.85 * u);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark(ac.wing); ctx.lineWidth = 2; ctx.stroke();
      // accent stripe + aileron
      ctx.fillStyle = ac.accent;
      ctx.beginPath();
      ctx.moveTo(side * 4.5 * u, -0.62 * u); ctx.lineTo(side * 6.35 * u, tipY - 0.40 * u);
      ctx.lineTo(side * 6.48 * u, tipY + 0.05 * u); ctx.lineTo(side * 4.5 * u, -0.05 * u);
      ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.translate(side * 5.1 * u, 0.28 * u);
      ctx.rotate(-side * f.roll * 0.35);
      ctx.fillStyle = dark(ac.wing);
      ctx.fillRect(side > 0 ? -1.25 * u : 0, -0.16 * u, 1.25 * u, 0.34 * u);
      ctx.restore();
      // roundel
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(side * 3.4 * u, -0.18 * u, 0.52 * u, 0, 7); ctx.fill();
      ctx.fillStyle = ac.trim;
      ctx.beginPath(); ctx.arc(side * 3.4 * u, -0.18 * u, 0.36 * u, 0, 7); ctx.fill();
      ctx.fillStyle = ac.accent;
      ctx.beginPath(); ctx.arc(side * 3.4 * u, -0.18 * u, 0.18 * u, 0, 7); ctx.fill();
    }

    // tail: fin + stabilisers
    ctx.fillStyle = ac.trim;
    ctx.beginPath();
    ctx.moveTo(-0.28 * u, -0.6 * u); ctx.lineTo(0, -3.1 * u); ctx.lineTo(0.55 * u, -3.0 * u);
    ctx.lineTo(0.42 * u, -0.5 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ac.accent;
    ctx.beginPath(); ctx.arc(0.12 * u, -2.45 * u, 0.34 * u, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${0.5 * u}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('✉', 0.12 * u, -2.28 * u);
    for (const side of [-1, 1]) {
      ctx.fillStyle = dark(ac.wing);
      ctx.beginPath();
      ctx.moveTo(side * 0.4 * u, 0.95 * u); ctx.lineTo(side * 2.5 * u, 0.45 * u);
      ctx.lineTo(side * 2.6 * u, 0.95 * u); ctx.lineTo(side * 0.4 * u, 1.45 * u);
      ctx.closePath(); ctx.fill();
    }

    // fuselage (rear view: rounded body, spine, canopy glass)
    const bodyGrad = ctx.createLinearGradient(-1.5 * u, 0, 1.5 * u, 0);
    bodyGrad.addColorStop(0, dark(ac.body)); bodyGrad.addColorStop(0.38, lite(ac.body));
    bodyGrad.addColorStop(0.62, ac.body); bodyGrad.addColorStop(1, dark(ac.body));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(0, -2.15 * u);
    ctx.bezierCurveTo(1.35 * u, -1.9 * u, 1.55 * u, -0.2 * u, 1.30 * u, 1.15 * u);
    ctx.bezierCurveTo(1.05 * u, 2.15 * u, 0.5 * u, 2.6 * u, 0, 2.6 * u);
    ctx.bezierCurveTo(-0.5 * u, 2.6 * u, -1.05 * u, 2.15 * u, -1.30 * u, 1.15 * u);
    ctx.bezierCurveTo(-1.55 * u, -0.2 * u, -1.35 * u, -1.9 * u, 0, -2.15 * u);
    ctx.fill();
    ctx.strokeStyle = dark(ac.body); ctx.lineWidth = 2; ctx.stroke();
    // cheatline stripe
    ctx.fillStyle = ac.trim;
    ctx.fillRect(-1.34 * u, 0.72 * u, 2.68 * u, 0.34 * u);
    ctx.fillStyle = ac.accent;
    ctx.fillRect(-1.34 * u, 1.06 * u, 2.68 * u, 0.13 * u);
    // canopy with sky reflection + pilot silhouette
    const glass = ctx.createLinearGradient(0, -2.1 * u, 0, -0.7 * u);
    glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(0.55, '#3f7fb8'); glass.addColorStop(1, '#1d3f63');
    ctx.fillStyle = glass;
    ctx.beginPath(); ctx.ellipse(0, -1.38 * u, 0.88 * u, 0.78 * u, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(10,20,36,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(16,24,40,0.85)';
    ctx.beginPath(); ctx.arc(0, -1.28 * u, 0.34 * u, 0, 7); ctx.fill(); // helmet
    ctx.fillRect(-0.42 * u, -1.02 * u, 0.84 * u, 0.5 * u);               // shoulders
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-0.34 * u, -1.72 * u, 0.30 * u, 0.16 * u, -0.6, 0, 7); ctx.fill();

    // engines by type
    if (ac.kind === 'prop') {
      ctx.fillStyle = 'rgba(30,34,44,0.20)';
      ctx.beginPath(); ctx.ellipse(0, -0.1 * u, 2.5 * u, 2.5 * u, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(30,34,44,0.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -0.1 * u, 2.5 * u, 0, 7); ctx.stroke();
      ctx.save(); ctx.translate(0, -0.1 * u); ctx.rotate(f.t * 42);
      ctx.fillStyle = 'rgba(24,28,38,0.75)';
      for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.fillRect(-0.13 * u, -2.45 * u, 0.26 * u, 2.45 * u); }
      ctx.restore();
      ctx.fillStyle = ac.accent;
      ctx.beginPath(); ctx.arc(0, -0.1 * u, 0.34 * u, 0, 7); ctx.fill();
    } else if (ac.kind === 'twin') {
      for (const side of [-1, 1]) {
        ctx.fillStyle = dark(ac.body);
        ctx.beginPath(); ctx.ellipse(side * 3.1 * u, 0.15 * u, 0.62 * u, 0.78 * u, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(30,34,44,0.22)';
        ctx.beginPath(); ctx.ellipse(side * 3.1 * u, 0.05 * u, 1.55 * u, 1.55 * u, 0, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(side * 3.1 * u, 0.05 * u); ctx.rotate(f.t * 38 * side);
        ctx.fillStyle = 'rgba(24,28,38,0.7)';
        for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.fillRect(-0.1 * u, -1.5 * u, 0.2 * u, 1.5 * u); }
        ctx.restore();
      }
    } else { // jet exhausts
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#232838';
        ctx.beginPath(); ctx.ellipse(side * 0.72 * u, 2.28 * u, 0.42 * u, 0.34 * u, 0, 0, 7); ctx.fill();
        const flame = (0.5 + f.throttle * 0.9 + (f.boosting ? 1.6 : 0)) * u;
        const fg = ctx.createLinearGradient(0, 2.4 * u, 0, 2.4 * u + flame);
        fg.addColorStop(0, f.boosting ? 'rgba(160,240,255,0.95)' : 'rgba(255,190,90,0.9)');
        fg.addColorStop(1, 'rgba(255,110,40,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(side * 0.72 * u - 0.3 * u, 2.45 * u);
        ctx.lineTo(side * 0.72 * u, 2.45 * u + flame * (1 + Math.sin(f.t * 47 + side) * 0.14));
        ctx.lineTo(side * 0.72 * u + 0.3 * u, 2.45 * u);
        ctx.closePath(); ctx.fill();
      }
    }

    // mail pod under the belly
    ctx.fillStyle = ac.trim;
    ctx.beginPath();
    const pw = 1.05 * u, ph = 0.85 * u, py = 2.35 * u;
    ctx.roundRect(-pw, py, pw * 2, ph, 0.3 * u); ctx.fill();
    ctx.strokeStyle = dark(ac.trim); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${0.62 * u}px system-ui, sans-serif`;
    ctx.fillText('✉ MAIL', 0, py + ph * 0.68);

    // landing gear when slow & low
    if (f.gear) {
      ctx.strokeStyle = '#2c313c'; ctx.lineWidth = Math.max(2, 0.16 * u);
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * 1.15 * u, 1.9 * u); ctx.lineTo(side * 1.5 * u, 3.6 * u); ctx.stroke();
        ctx.fillStyle = '#171a21';
        ctx.beginPath(); ctx.ellipse(side * 1.5 * u, 3.85 * u, 0.34 * u, 0.52 * u, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#9aa4b2';
        ctx.beginPath(); ctx.arc(side * 1.5 * u, 3.85 * u, 0.16 * u, 0, 7); ctx.fill();
      }
    }
    // nav lights: red left, green right, white strobe
    const blink = Math.sin(f.t * 5.2) > 0.55;
    for (const [side, col] of [[-1, '#ff3b30'], [1, '#30ff70']]) {
      const gl = ctx.createRadialGradient(side * 6.45 * u, -0.55 * u, 0, side * 6.45 * u, -0.55 * u, 0.85 * u);
      gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(side * 6.45 * u, -0.55 * u, 0.85 * u, 0, 7); ctx.fill();
    }
    if (blink) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(0, -3.15 * u, 0.22 * u, 0, 7); ctx.fill();
    }
    ctx.restore();
    return { x: cx, y: cy };
  },

  // Side profile for the hangar / aircraft-select cards.
  aircraftProfile(ctx, x, y, w, ac, t) {
    const u = w / 14;
    ctx.save(); ctx.translate(x, y);
    const dark = c => this.mix(c, '#10141f', 0.3);
    ctx.fillStyle = ac.body; // fuselage
    ctx.beginPath();
    ctx.moveTo(-6.4 * u, 0.2 * u);
    ctx.bezierCurveTo(-6.2 * u, -0.9 * u, -3.5 * u, -1.25 * u, -0.6 * u, -1.15 * u);
    ctx.bezierCurveTo(2.6 * u, -1.05 * u, 5.6 * u, -0.55 * u, 6.6 * u, 0.05 * u);
    ctx.bezierCurveTo(5.4 * u, 0.75 * u, 2.4 * u, 1.0 * u, -0.8 * u, 0.95 * u);
    ctx.bezierCurveTo(-3.8 * u, 0.9 * u, -6.2 * u, 0.75 * u, -6.4 * u, 0.2 * u);
    ctx.fill();
    ctx.fillStyle = ac.trim; ctx.fillRect(-6.2 * u, 0.28 * u, 12.4 * u, 0.3 * u);
    ctx.fillStyle = ac.accent; ctx.fillRect(-6.2 * u, 0.58 * u, 12.4 * u, 0.14 * u);
    // tail fin + stabiliser
    ctx.fillStyle = ac.trim;
    ctx.beginPath(); ctx.moveTo(-6.3 * u, -0.4 * u); ctx.lineTo(-5.1 * u, -2.7 * u);
    ctx.lineTo(-4.2 * u, -2.6 * u); ctx.lineTo(-4.6 * u, -0.5 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `800 ${0.85 * u}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText('✉', -5.05 * u, -1.55 * u);
    ctx.fillStyle = dark(ac.wing);
    ctx.beginPath(); ctx.moveTo(-6.4 * u, 0.5 * u); ctx.lineTo(-4.4 * u, 0.75 * u);
    ctx.lineTo(-4.6 * u, 1.25 * u); ctx.lineTo(-6.3 * u, 1.0 * u); ctx.closePath(); ctx.fill();
    // canopy
    const glass = ctx.createLinearGradient(0, -1.9 * u, 0, -0.8 * u);
    glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(1, '#2c5a8a');
    ctx.fillStyle = glass;
    ctx.beginPath(); ctx.ellipse(1.15 * u, -1.22 * u, 1.55 * u, 0.68 * u, -0.08, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(10,20,36,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    // main wing
    ctx.fillStyle = ac.wing;
    ctx.beginPath(); ctx.moveTo(-0.7 * u, 0.75 * u); ctx.lineTo(1.15 * u, 0.7 * u);
    ctx.lineTo(-0.15 * u, 2.55 * u); ctx.lineTo(-1.5 * u, 2.5 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ac.accent;
    ctx.beginPath(); ctx.moveTo(-0.32 * u, 2.1 * u); ctx.lineTo(0.28 * u, 2.12 * u);
    ctx.lineTo(-0.15 * u, 2.55 * u); ctx.lineTo(-0.75 * u, 2.52 * u); ctx.closePath(); ctx.fill();
    // mail pod
    ctx.fillStyle = ac.trim;
    ctx.beginPath(); ctx.roundRect(-1.7 * u, 0.95 * u, 3.6 * u, 0.85 * u, 0.35 * u); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `800 ${0.62 * u}px system-ui, sans-serif`;
    ctx.fillText('✉ MAIL', 0.1 * u, 1.55 * u);
    // engine
    if (ac.kind === 'jet') {
      ctx.fillStyle = '#232838';
      ctx.beginPath(); ctx.ellipse(-6.35 * u, 0.25 * u, 0.34 * u, 0.5 * u, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,170,80,0.75)';
      ctx.beginPath(); ctx.moveTo(-6.6 * u, -0.05 * u); ctx.lineTo(-8.1 * u, 0.25 * u);
      ctx.lineTo(-6.6 * u, 0.55 * u); ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(30,34,44,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(6.75 * u, -0.1 * u, 0.34 * u, 2.15 * u, 0, 0, 7); ctx.stroke();
      ctx.save(); ctx.translate(6.75 * u, -0.1 * u); ctx.rotate((t || 0) * 30);
      ctx.fillStyle = 'rgba(24,28,38,0.8)';
      ctx.fillRect(-0.11 * u, -2.1 * u, 0.22 * u, 4.2 * u);
      ctx.restore();
      ctx.fillStyle = ac.accent;
      ctx.beginPath(); ctx.arc(6.55 * u, -0.1 * u, 0.34 * u, 0, 7); ctx.fill();
    }
    // wheels
    ctx.strokeStyle = '#2c313c'; ctx.lineWidth = Math.max(2, 0.16 * u);
    ctx.beginPath(); ctx.moveTo(0.6 * u, 1.6 * u); ctx.lineTo(0.6 * u, 2.9 * u);
    ctx.moveTo(-5.3 * u, 0.95 * u); ctx.lineTo(-5.3 * u, 2.2 * u); ctx.stroke();
    ctx.fillStyle = '#171a21';
    ctx.beginPath(); ctx.arc(0.6 * u, 3.15 * u, 0.42 * u, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(-5.3 * u, 2.42 * u, 0.3 * u, 0, 7); ctx.fill();
    ctx.restore();
  },

  trail(ctx, W, H, f, dt) {
    // exhaust / slipstream particles streaming past the camera
    if (dt > 0 && !f.finished) {
      const n = f.boosting ? 5 : f.inRibbon ? 3 : 1;
      for (let i = 0; i < n; i++)
        this.particles.push({
          x: W / 2 + WC.clamp(f.x * 0.55, -110, 110) + (Math.random() - 0.5) * W * 0.30,
          y: H * 0.665 + (Math.random() - 0.5) * 26,
          vx: (Math.random() - 0.5) * 60, vy: 130 + Math.random() * 160 + f.speed * 2.2,
          life: 0.55, max: 0.55,
          col: f.boosting ? '140,240,255' : f.inRibbon ? '110,230,255' : '235,240,248',
        });
    }
    this.particles = this.particles.filter(p => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.strokeStyle = `rgba(${p.col},${0.5 * p.life / p.max})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.stroke();
    }
    if (f.boosting) { // speed lines at the frame edges
      ctx.strokeStyle = 'rgba(200,245,255,0.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const a = WC.hash(i * 17 + Math.floor(f.t * 14)) * Math.PI * 2;
        const r1 = H * (0.42 + WC.hash(i) * 0.25), r2 = r1 + 46;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1);
        ctx.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2);
        ctx.stroke();
      }
    }
  },

  weatherFx(ctx, W, H, f, dt) {
    const w = f.weather;
    if (w.rain > 0) {
      ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 1.4;
      const n = Math.floor(w.rain * 150);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const rx = (WC.hash(i * 31) * W + f.t * -260 * (0.5 + WC.hash(i))) % W;
        const ry = (WC.hash(i * 47) * H + f.t * 1050 * (0.7 + WC.hash(i * 3) * 0.6)) % H;
        ctx.moveTo((rx + W) % W, ry); ctx.lineTo((rx + W) % W - 7, ry + 21);
      }
      ctx.stroke();
    }
    if (w.snow > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      const n = Math.floor(w.snow * 170);
      for (let i = 0; i < n; i++) {
        const sx = (WC.hash(i * 37) * W + Math.sin(f.t * 1.6 + i) * 26 + f.t * -60) % W;
        const sy = (WC.hash(i * 53) * H + f.t * 120 * (0.5 + WC.hash(i * 5))) % H;
        ctx.beginPath(); ctx.arc((sx + W) % W, sy, 1.6 + WC.hash(i * 7) * 2.2, 0, 7); ctx.fill();
      }
    }
    if (w.fog > 0.3) { // drifting mist bands
      for (let i = 0; i < 4; i++) {
        const my = H * (0.34 + i * 0.13) + Math.sin(f.t * 0.4 + i * 2) * 12;
        const g = ctx.createLinearGradient(0, my - 34, 0, my + 34);
        g.addColorStop(0, 'rgba(235,242,248,0)');
        g.addColorStop(0.5, `rgba(235,242,248,${0.16 + w.fog * 0.2})`);
        g.addColorStop(1, 'rgba(235,242,248,0)');
        ctx.fillStyle = g; ctx.fillRect(0, my - 34, W, 68);
      }
    }
    // lightning on storm routes
    if ((f.route.boss || w.name === 'Thunderhead') && WC.hash(Math.floor(f.t * 0.9) * 13) > 0.86) {
      const lx = W * (0.2 + WC.hash(Math.floor(f.t * 0.9)) * 0.6);
      ctx.strokeStyle = 'rgba(255,248,190,0.95)'; ctx.lineWidth = 3;
      ctx.shadowColor = '#ffe94d'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.moveTo(lx, H * 0.06);
      let px = lx, py = H * 0.06;
      for (let i = 0; i < 6; i++) { px += (WC.hash(i + Math.floor(f.t * 9)) - 0.5) * 70; py += H * 0.075; ctx.lineTo(px, py); }
      ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(230,238,255,0.13)'; ctx.fillRect(0, 0, W, H);
    }
  },

  // ------------------------------------------------------------- HUD ------
  panel(ctx, x, y, w, h, r) {
    ctx.fillStyle = 'rgba(8,14,28,0.58)';
    ctx.strokeStyle = 'rgba(160,220,255,0.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r || 10); ctx.fill(); ctx.stroke();
  },
  hud(ctx, W, H, f, cam) {
    const altFt = Math.round(f.y * 10);
    const spdKt = Math.round(f.speed * 1.94);
    const heading = ((f.route.zone * 37 + 42 + f.heading) % 360 + 360) % 360;
    ctx.textBaseline = 'middle';

    // top-left: route + cargo
    this.panel(ctx, 14, 12, 318, 62);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff'; ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('✉ ' + f.route.name, 28, 33);
    ctx.fillStyle = '#a8d4f0'; ctx.font = '600 13.5px system-ui, sans-serif';
    ctx.fillText(f.zone.name + ' · ' + f.route.from + ' → ' + f.route.to, 28, 56);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffd98a'; ctx.font = '700 12.5px system-ui, sans-serif';
    ctx.fillText('✉ ' + f.route.cargo, 318, 33); ctx.textAlign = 'left';

    // top-centre: compass tape
    const cw = 340, cx0 = W / 2 - cw / 2;
    this.panel(ctx, cx0, 12, cw, 44);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(cx0 + 4, 14, cw - 8, 40, 8); ctx.clip();
    ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    const dirs = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    for (let d = -60; d <= 60; d += 5) {
      const hd = ((Math.round(heading / 5) * 5 + d) % 360 + 360) % 360;
      const x = W / 2 + (d - (heading % 5)) * 3.4;
      if (hd % 45 === 0) {
        ctx.fillStyle = hd === 0 ? '#ff8a7a' : '#ffffff';
        ctx.fillText(dirs[hd], x, 30);
        ctx.fillRect(x - 1, 40, 2, 8);
      } else if (hd % 15 === 0) {
        ctx.fillStyle = '#8fb8d8'; ctx.fillRect(x - 1, 42, 2, 7);
      }
    }
    ctx.restore();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.moveTo(W / 2 - 7, 14); ctx.lineTo(W / 2 + 7, 14); ctx.lineTo(W / 2, 24);
    ctx.closePath(); ctx.fill();
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(heading)).padStart(3, '0') + '°', W / 2, 66);

    // top-right: rings, score, clock
    this.panel(ctx, W - 332, 12, 318, 62);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff'; ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText('◎ ' + f.ringsHit + ' / ' + f.route.rings + ' rings', W - 28, 33);
    ctx.fillStyle = '#a8d4f0'; ctx.font = '700 14px system-ui, sans-serif';
    const mm = Math.floor(f.t / 60), ss = Math.floor(f.t % 60);
    ctx.fillText('Score ' + Math.round(f.score).toLocaleString() +
      '   ·   ' + mm + ':' + String(ss).padStart(2, '0') + ' / par ' +
      Math.floor(f.route.par / 60) + ':' + String(f.route.par % 60).padStart(2, '0'), W - 28, 57);
    if (f.combo >= 2) {
      ctx.fillStyle = '#ffd94d'; ctx.font = '800 15px system-ui, sans-serif';
      ctx.fillText('COMBO ×' + f.combo, W - 28, 88);
    }

    // side tapes: altitude (left), airspeed (right)
    this.tape(ctx, 18, H * 0.30, H * 0.40, altFt, 200, 50, 'ALT ft', '#7ae0ff');
    this.tape(ctx, W - 96, H * 0.30, H * 0.40, spdKt, 40, 10, 'KT', '#ffd98a');

    // vertical speed readout under altitude tape
    this.panel(ctx, 14, H * 0.72, 92, 34, 8);
    ctx.textAlign = 'center'; ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = f.vy >= 0 ? '#8affb0' : '#ffb08a';
    ctx.fillText((f.vy >= 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(f.vy * 60)) + ' fpm', 60, H * 0.72 + 18);

    // bottom-left: fuel + slipstream charge
    const bx = 14, by = H - 108;
    this.panel(ctx, bx, by, 272, 94);
    ctx.textAlign = 'left'; ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8ff'; ctx.fillText('⛽ FUEL', bx + 14, by + 20);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(bx + 14, by + 30, 244, 13, 6); ctx.fill();
    ctx.fillStyle = f.fuel < 22 ? (Math.sin(f.t * 8) > 0 ? '#ff5040' : '#a82c20') : '#ffb03c';
    ctx.beginPath(); ctx.roundRect(bx + 14, by + 30, 244 * f.fuel / 100, 13, 6); ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText('🌀 SLIPSTREAM', bx + 14, by + 60);
    if (f.inRibbon) { ctx.fillStyle = '#7ae0ff'; ctx.font = '800 11.5px system-ui, sans-serif';
      ctx.fillText('RIDING THE RIBBON!', bx + 128, by + 60); ctx.font = '700 13px system-ui, sans-serif'; }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(bx + 14, by + 70, 244, 13, 6); ctx.fill();
    const cg = ctx.createLinearGradient(bx, 0, bx + 272, 0);
    cg.addColorStop(0, '#1fb8d8'); cg.addColorStop(1, '#8af2ff');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.roundRect(bx + 14, by + 70, 244 * f.charge / 100, 13, 6); ctx.fill();
    if (f.charge > 25 && !f.boosting && !f.inRibbon) {
      ctx.fillStyle = Math.sin(f.t * 6) > -0.2 ? '#aef2ff' : '#5ec8e0';
      ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('SPACE=BOOST', bx + 258, by + 60);
    }

    // bottom-centre: lit instrument cluster (attitude, altimeter, speed)
    const gx = W / 2 - 168, gy = H - 112;
    this.panel(ctx, gx, gy, 336, 98, 14);
    this.attitude(ctx, gx + 62, gy + 49, 40, f);
    this.dial(ctx, gx + 168, gy + 49, 40, (altFt % 1000) / 1000, 'ALT×1000', Math.floor(altFt / 100) / 10 + 'k');
    this.dial(ctx, gx + 274, gy + 49, 40, WC.clamp(spdKt / 260, 0, 1), 'KNOTS', String(spdKt));

    // bottom-right: route minimap
    const mx = W - 118, my = H - 208;
    this.panel(ctx, mx, my, 104, 194, 12);
    ctx.textAlign = 'center'; ctx.fillStyle = '#a8d4f0';
    ctx.font = '700 11.5px system-ui, sans-serif';
    ctx.fillText('ROUTE MAP', mx + 52, my + 15);
    const mapTop = my + 30, mapBot = my + 178;
    const mapY = z => mapBot - WC.clamp(z / f.world.length, 0, 1) * (mapBot - mapTop);
    const mapX = x => mx + 52 + WC.clamp(x / 320, -1, 1) * 38;
    ctx.strokeStyle = 'rgba(110,230,255,0.75)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let z = 0; z <= f.world.runwayZ; z += 160) {
      const c = WC.ribbonAt(f.route, z);
      const px = mapX(c.x), py = mapY(z);
      z === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    for (const ring of f.world.rings) {
      ctx.fillStyle = ring.state === 'hit' ? '#51e07a' : ring.state === 'missed' ? '#ff5a5a'
        : ring.boss ? '#c86bff' : ring.i === f.nextRing ? '#ffd94d' : '#37e0ff';
      ctx.beginPath(); ctx.arc(mapX(ring.x), mapY(ring.z), ring.boss ? 5 : 3.6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#ffffff'; // destination runway
    ctx.fillRect(mx + 42, mapY(f.world.length) - 3, 20, 6);
    ctx.save(); // plane marker
    ctx.translate(mapX(f.x), mapY(f.z)); ctx.rotate(f.roll * 0.6);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6);
    ctx.closePath(); ctx.fill(); ctx.restore();

    // next-ring direction arrow + centre messages
    const ring = f.world.rings[f.nextRing];
    if (ring) {
      const pose = WC.ringPose(ring, f.t, f.route.boss);
      const p = this.project(cam, pose.x, pose.y, ring.z);
      if (p && (p.x < 90 || p.x > W - 90 || p.y < 90 || p.y > H - 130)) {
        const ax = WC.clamp(p.x, 70, W - 70), ay = WC.clamp(p.y, 100, H - 150);
        const ang = Math.atan2(p.y - H / 2, p.x - W / 2);
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
        ctx.fillStyle = ring.boss ? '#c86bff' : '#ffd94d';
        ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -13); ctx.lineTo(-5, 0); ctx.lineTo(-12, 13);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    } else if (!f.finished) {
      ctx.textAlign = 'center'; ctx.font = '800 21px system-ui, sans-serif';
      ctx.fillStyle = '#8affb0';
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
      ctx.fillText('✉ ALL RINGS DONE — LAND ON THE RUNWAY AHEAD', W / 2, 104);
      ctx.shadowBlur = 0;
    }
    if (f.messageT > 0) {
      ctx.textAlign = 'center';
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.globalAlpha = WC.clamp(f.messageT, 0, 1);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(20,120,200,0.9)'; ctx.shadowBlur = 16;
      ctx.fillText(f.message, W / 2, H * 0.175);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
    if (f.stall && Math.sin(f.t * 10) > -0.3) {
      ctx.textAlign = 'center'; ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillStyle = '#ff5040'; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10;
      ctx.fillText('⚠ STALL — NOSE DOWN, ADD POWER', W / 2, H * 0.27);
      ctx.shadowBlur = 0;
    }
    if (!f.inRibbon && f.weather.wind >= 8 && f.z > 0 && f.z < f.world.runwayZ) {
      ctx.textAlign = 'center'; ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,210,140,0.95)';
      ctx.fillText('💨 crosswind ' + f.weather.wind + ' kt — get back in the ribbon!', W / 2, H - 128);
    }
  },
  tape(ctx, x, y, h, value, major, minor, label, col) {
    this.panel(ctx, x, y, 78, h, 10);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x + 2, y + 24, 74, h - 30, 9); ctx.clip();
    ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'left';
    const pxPer = h / (major * 4);
    const start = Math.floor((value - major * 2) / minor) * minor;
    for (let v = start; v < value + major * 2.2; v += minor) {
      if (v < 0) continue;
      const ty = y + h / 2 - (v - value) * pxPer;
      if (v % major === 0) {
        ctx.fillStyle = '#cfe8ff'; ctx.fillText(String(v), x + 8, ty);
        ctx.fillRect(x + 52, ty - 1, 18, 2);
      } else {
        ctx.fillStyle = 'rgba(160,200,230,0.6)'; ctx.fillRect(x + 60, ty - 0.75, 10, 1.5);
      }
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(8,14,28,0.9)';
    ctx.strokeStyle = col; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(x + 4, y + h / 2 - 17, 70, 34, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(value), x + 39, y + h / 2 + 1);
    ctx.fillStyle = col; ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(label, x + 39, y + 13);
  },
  attitude(ctx, x, y, r, f) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
    ctx.translate(x, y); ctx.rotate(-f.roll);
    const pitchOff = f.pitch * r * 0.9;
    ctx.fillStyle = '#3f8fd2'; ctx.fillRect(-r * 1.5, -r * 1.5 + pitchOff, r * 3, r * 1.5);
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(-r * 1.5, pitchOff, r * 3, r * 1.5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 1.5, pitchOff - 1.2, r * 3, 2.4);
    ctx.restore();
    ctx.strokeStyle = 'rgba(180,225,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.62, y); ctx.lineTo(x - r * 0.2, y); ctx.lineTo(x - r * 0.2, y + 6);
    ctx.moveTo(x + r * 0.62, y); ctx.lineTo(x + r * 0.2, y); ctx.lineTo(x + r * 0.2, y + 6);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
  },
  dial(ctx, x, y, r, frac, label, readout) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, '#1c2942'); g.addColorStop(1, '#0a1120');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(180,225,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
      ctx.strokeStyle = i >= 9 ? '#ff8a7a' : '#a8d4f0'; ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
      ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
      ctx.stroke();
    }
    const na = Math.PI * 0.75 + WC.clamp(frac, 0, 1) * Math.PI * 1.5;
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(na) * r * 0.74, y + Math.sin(na) * r * 0.74); ctx.stroke();
    ctx.fillStyle = '#e8f2fc'; ctx.beginPath(); ctx.arc(x, y, 4.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#8fb8d8'; ctx.font = '700 10.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, y + r * 0.52);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(readout, x, y + r * 0.78);
  },
};
