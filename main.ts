// WINDWARD COURIER: ride visible wind ribbons through storm rings to
// deliver the mail — 36 routes, 8 aircraft, 12 terrain zones, 240 rings,
// 18 weather patterns, 24 upgrades, 6 storm bosses.
//
// A flight game for the make.fun best-flight-game bounty. The game itself is
// the static site in game/ (plain HTML/CSS/JS, canvas 2D, procedural
// WebAudio, zero network requests — open game/index.html in desktop Chrome,
// online or off). This program is the hand-in step: it copies game/ and
// screenshots/ to the output directory and writes dossier.json, the summary
// the judge reads, using the vendored make.fun library in vendor/.
//
// Run it locally (Node 22+, standard library only):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it locally:
//   open game/index.html            (works from disk, no server needed)
//   — or serve the folder:  npx serve game   /   python3 -m http.server -d game
//
// Source map (the judge's outline):
//   game/src/data.js    36 routes, 8 aircraft, 12 zones, 240 rings,
//                       18 weathers, 24 upgrades, 6 storm bosses, 48 landmarks
//   game/src/engine.js  flight model: wind-ribbon slipstream charge/boost,
//                       crosswind, stall, ring threading, landing, scoring
//   game/src/render.js  pseudo-3D chase view: terrain grid per zone, ribbon,
//                       rings, boss lightning gates, aircraft, lit HUD
//   game/src/ui.js      menu, campaign map, hangar, workshop, briefing,
//                       results, help, pause
//   game/src/audio.js   procedural WebAudio engine/wind/chimes/thunder
//   game/src/input.js   keyboard + mouse steering
//   game/src/main.js    game shell, autopilot backdrop, ?shot=1..4 scenes

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text budget, at most 4 screenshots of 256 KiB,
// and game/ tree limits (993 entries, 48 MiB, 1000-byte paths).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`windward-courier: game/ + screenshots/ + dossier.json written to ${out}`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    // The grader keeps a run's output from you, so surface the refusal here,
    // where a local run can still fix the entry before submitting.
    console.error(`windward-courier: dossier refused — ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
