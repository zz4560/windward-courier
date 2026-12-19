// WINDWARD COURIER — flight model & game state.
// The core mechanic: a glowing wind ribbon streams down every route.
// Stay inside it and slipstream charge builds (Space = boost) while the
// crosswind cannot touch you; stray outside and the weather shoves you
// off line. Thread every ring in order, then land on the far runway
// with the cargo intact before fuel or the par clock runs out.
'use strict';

// Deterministic RNG so routes, terrain and screenshot scenes are stable.
WC.rng = function (seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
WC.hash = function (n) { // stable 0..1 from any integer (terrain cells etc.)
  let x = Math.imul(n ^ (n >>> 16), 2246822507);
  x = Math.imul(x ^ (x >>> 13), 3266489909);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
WC.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
WC.lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------- save / meta
WC.SAVE_KEY = 'windward-courier-save-v1';
WC.newSave = () => ({
  money: 400, aircraft: 0, owned: [true], upgrades: {}, // family -> rank owned
  stars: {}, best: {}, completed: 0, sound: true, flights: 0,
});
WC.loadSave = function () {
  try {
    const s = JSON.parse(localStorage.getItem(WC.SAVE_KEY));
    if (s && typeof s.money === 'number') return Object.assign(WC.newSave(), s);
  } catch (e) { /* fresh save */ }
  return WC.newSave();
};
WC.storeSave = function (save) {
  try { localStorage.setItem(WC.SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ }
};
WC.upgradeRank = (save, family) => save.upgrades[family] || 0;

// ------------------------------------------------------------------- world
// Coordinates: z = metres along the route, x = lateral metres (0 = centre),
// y = altitude metres. The ribbon centreline is a smooth double sine; rings
// are seeded near it so the fast line and the scoring line agree.
WC.RING_SPACING = 460;
WC.ribbonAt = function (route, z) {
  const p = route.seed * 0.001;
  return {
    x: Math.sin(z * 0.0016 + p) * 95 + Math.sin(z * 0.0041 + p * 2.7) * 34,
    y: 118 + Math.sin(z * 0.0021 + p * 1.3) * 42 + Math.sin(z * 0.0053 + p) * 14,
    r: 40,
  };
};
WC.buildRoute = function (route) {
  const rand = WC.rng(route.seed);
  const rings = [];
  for (let i = 0; i < route.rings; i++) {
    const z = 620 + i * WC.RING_SPACING;
    const c = WC.ribbonAt(route, z);
    const bossRing = !!route.boss && i === route.rings - 1;
    rings.push({
      i, z, boss: bossRing,
      x: WC.clamp(c.x + (rand() - 0.5) * 70, -170, 170),
      y: WC.clamp(c.y + (rand() - 0.5) * 56, 42, 215),
      r: bossRing ? 46 : 34 + rand() * 8,
      state: 'pending', // pending | hit | missed
      phase: rand() * Math.PI * 2,
    });
  }
  const length = 620 + route.rings * WC.RING_SPACING + 1050;
  return { rings, length, runwayZ: length - 820 };
};
// Boss rings drift and breathe; ordinary rings sit still.
WC.ringPose = function (ring, t, boss) {
  if (!ring.boss || !boss) return { x: ring.x, y: ring.y, r: ring.r };
  return {
    x: ring.x + Math.sin(t * 0.9 + ring.phase) * 46,
    y: ring.y + Math.cos(t * 0.7 + ring.phase) * 26,
    r: ring.r * (0.78 + 0.22 * Math.sin(t * 1.6 + ring.phase)),
  };
};

// ------------------------------------------------------------------ flight
WC.newFlight = function (save, routeIdx) {
  const route = WC.ROUTES[routeIdx];
  const ac = WC.AIRCRAFT[save.aircraft];
  const world = WC.buildRoute(route);
  const up = f => WC.upgradeRank(save, f);
  return {
    route, routeIdx, ac, world,
    zone: WC.ZONES[route.zone], weather: WC.WEATHER[route.weather],
    t: 0, z: -420, x: 0, y: 34, vx: 0, vy: 6,
    speed: 52, throttle: 0.72, roll: 0, pitch: 0.12, heading: 0,
    fuel: 100, charge: 18, inRibbon: false, ribbonTime: 0,
    ringsHit: 0, nextRing: 0, score: 0, combo: 0, bestCombo: 0,
    stall: false, boosting: false, gear: true, crashed: false,
    landed: false, finished: false, message: '', messageT: 0,
    shake: 0, flash: 0, events: [],
    stats: {
      topSpeed: 58 + ac.speed * 5.2 + up('engine') * 4,
      accel: 7 + ac.speed * 0.9 + up('engine') * 1.6,
      agility: 0.75 + ac.agility * 0.11 + up('wings') * 0.13,
      fuelTank: 70 + ac.fuel * 9 + up('tank') * 16,
      burn: 1.0 - up('tank') * 0.09,
      grip: 0.7 + ac.grip * 0.16 + up('coil') * 0.35,
      boostPower: 20 + up('coil') * 5,
      cargoBonus: 1 + ac.cargo * 0.05 + up('cargo') * 0.16,
      weatherproof: up('armor') * 0.18,
    },
  };
};

// One simulation step. input: {pitch, roll, throttleDelta, boost, brake}
// each -1..1 / boolean. Pushes event strings ('ring','miss','stall',...)
// onto f.events for audio + HUD callouts.
WC.stepFlight = function (f, input, dt) {
  if (f.finished) return;
  f.t += dt;
  const st = f.stats, w = f.weather;
  const prevZ = f.z;

  // --- controls: roll banks the plane, bank turns it; pitch trades speed
  const rollTarget = input.roll * 1.05;
  f.roll += (rollTarget - f.roll) * Math.min(1, dt * 3.2 * st.agility);
  const pitchTarget = input.pitch * 0.62;
  f.pitch += (pitchTarget - f.pitch) * Math.min(1, dt * 2.6 * st.agility);
  f.throttle = WC.clamp(f.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  f.heading = f.roll * 38; // displayed heading offset, degrees

  // --- ribbon: inside = charge + calm air; outside = weather pushes you
  const rib = WC.ribbonAt(f.route, f.z);
  const ribDist = Math.hypot(f.x - rib.x, f.y - rib.y);
  f.inRibbon = ribDist < rib.r && f.z > 0 && f.z < f.world.runwayZ;
  if (f.inRibbon) {
    f.ribbonTime += dt;
    f.charge = WC.clamp(f.charge + dt * 13 * st.grip, 0, 100);
    f.score += dt * 14;
    f.vx += (rib.x - f.x) * dt * 0.35; // the stream gently centres you
  } else {
    const gust = Math.sin(f.t * 1.7 + f.z * 0.01) + Math.sin(f.t * 4.3) * 0.6;
    const push = (w.wind * 0.55 + gust * w.gust * 1.5) * (1 - st.weatherproof);
    f.vx += push * dt * 2.2;
    if (f.route.boss && f.route.boss.name === 'EMBERJACK') f.vy += dt * 3.2; // thermals
  }

  // --- boost: burn slipstream charge for speed and a score multiplier feel
  f.boosting = input.boost && f.charge > 1 && f.fuel > 0;
  if (f.boosting) {
    f.charge = Math.max(0, f.charge - dt * 26);
    f.score += dt * 30;
  }

  // --- longitudinal: engine vs drag vs gravity along the flight path
  const target = st.topSpeed * (0.38 + 0.62 * f.throttle) + (f.boosting ? st.boostPower : 0);
  const accel = (target - f.speed) * 0.32 * (st.accel / 10) - Math.sin(f.pitch) * 17
    - (input.brake ? 14 : 0) + (f.inRibbon ? 3.2 : 0);
  f.speed = WC.clamp(f.speed + accel * dt, 12, st.topSpeed + 34);

  // --- stall: too slow and the nose drops whether you like it or not
  const stallSpeed = 34 - WC.upgradeRank(WC.game.save, 'armor') * 1.2;
  f.stall = f.speed < stallSpeed && f.y > 10;
  if (f.stall) { f.pitch -= dt * 0.9; f.shake = Math.max(f.shake, 0.35); }

  // --- integrate position
  f.vx += Math.sin(f.roll) * f.speed * dt * 0.62 * st.agility;
  f.vx *= Math.pow(0.32, dt); // lateral damping
  f.x = WC.clamp(f.x + f.vx * dt, -300, 300);
  const climb = Math.sin(f.pitch) * f.speed * 0.62 - (f.stall ? 13 : 0)
    + (f.inRibbon ? 1.6 : 0);
  f.vy += (climb - f.vy) * Math.min(1, dt * 2.4);
  f.y += f.vy * dt;
  f.z += f.speed * dt * Math.cos(f.roll * 0.4);
  f.gear = f.y < 46 && f.speed < 62;
  f.shake = Math.max(0, f.shake - dt * 1.4);
  f.flash = Math.max(0, f.flash - dt * 2.2);
  if (f.messageT > 0) f.messageT -= dt;

  // --- fuel
  f.fuel = Math.max(0, f.fuel - dt * f.stats.burn * (0.35 + f.throttle) * (100 / st.fuelTank) * (f.boosting ? 1.7 : 1));
  if (f.fuel <= 0) f.throttle = 0;

  // --- rings: crossing the ring plane decides hit or miss, in order
  const ring = f.world.rings[f.nextRing];
  if (ring && prevZ < ring.z && f.z >= ring.z) {
    const pose = WC.ringPose(ring, f.t, f.route.boss);
    const d = Math.hypot(f.x - pose.x, f.y - pose.y);
    if (d <= pose.r) {
      ring.state = 'hit'; f.ringsHit++; f.combo++;
      f.bestCombo = Math.max(f.bestCombo, f.combo);
      const pts = (ring.boss ? 1500 : 500) + f.combo * 60 + (f.inRibbon ? 150 : 0);
      f.score += pts;
      f.charge = WC.clamp(f.charge + (ring.boss ? 45 : 14), 0, 100);
      f.message = ring.boss ? 'STORM BROKEN! +' + pts : 'RING ' + f.ringsHit + '/' + f.route.rings + '  +' + pts;
      f.events.push(ring.boss ? 'boss' : 'ring');
    } else {
      ring.state = 'missed'; f.combo = 0;
      f.message = d <= pose.r * 1.7 ? 'SO CLOSE — ring missed' : 'Ring missed';
      f.events.push('miss');
    }
    f.messageT = 2.2;
    f.nextRing++;
  }

  // --- ground: runway landing, rough landing, or crash
  if (f.y <= 3.2) { // gear-height touchdown
    const onRunway = f.z > f.world.runwayZ - 60 && f.z < f.world.length + 200 && Math.abs(f.x) < 30;
    const gentle = f.vy > -11 && f.speed < 66 && Math.abs(f.roll) < 0.5;
    if (onRunway && gentle && f.nextRing >= f.route.rings) {
      f.landed = true; f.finished = true; f.y = 3.2;
      const centre = 1 - Math.abs(f.x) / 30;
      f.landingQuality = WC.clamp(0.45 + centre * 0.4 + (f.vy > -5 ? 0.15 : 0), 0, 1);
      f.events.push('landed');
    } else if (gentle && f.speed < 52 && f.z > 0) {
      f.landed = true; f.finished = true; f.y = 3.2; f.roughLanding = true;
      f.landingQuality = 0.25; f.events.push('landed');
    } else if (f.z > -80) {
      f.crashed = true; f.finished = true; f.y = 3.2; f.shake = 1;
      f.events.push('crash');
    } else {
      f.y = 3.2; f.vy = Math.max(f.vy, 0); // still rolling on departure runway
    }
  }
  if (f.y > 300) { f.y = 300; f.vy = Math.min(f.vy, 0); }
  if (f.z > f.world.length + 900 && !f.finished) { // flew past everything
    f.finished = true; f.overshot = true; f.events.push('overshot');
  }
};

// Stars + earnings for the results screen. Delivery is the job: landing on
// the runway with every ring threaded is the three-star courier standard.
WC.scoreFlight = function (f) {
  const ringFrac = f.ringsHit / f.route.rings;
  const timeBonus = Math.max(0, f.route.par - f.t) * 12;
  const landingPts = f.landed ? Math.round(900 * (f.landingQuality || 0.3)) : 0;
  const total = Math.round(f.score + timeBonus + landingPts);
  let stars = 0;
  if (f.landed && !f.roughLanding) stars = 1;
  if (stars && ringFrac >= 0.7) stars = 2;
  if (stars === 2 && ringFrac === 1 && f.t <= f.route.par * 1.15) stars = 3;
  const earnings = f.crashed ? Math.round(f.ringsHit * 25)
    : Math.round((f.route.reward * (0.35 + 0.65 * ringFrac) + total * 0.04) * f.stats.cargoBonus);
  return { total, stars, earnings, timeBonus: Math.round(timeBonus), landingPts, ringFrac };
};
