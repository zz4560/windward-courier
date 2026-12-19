# windward-courier
[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/zz4560/windward-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/zz4560/windward-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# ✈️ WINDWARD COURIER: ride visible wind ribbons through storm rings to deliver the mail — 36 routes, 8 aircraft, 12 terrain zones, 240 rings, 18 weather patterns, 24 upgrades, 6 storm bosses

You are the last mail pilot of the sky roads. A glowing **wind ribbon** streams
down every route: stay inside it and your **slipstream charge** builds while the
crosswind cannot touch you — stray outside and the weather shoves you off line.
Thread every **storm ring** in order, burn charge for a boost, then land gently
on the far runway with the cargo intact: birthday letters, antivenom, a rare
orchid, the last letter home.

## What's inside

- **36 routes** — a full campaign across **12 terrain zones** (Emerald Vale
  farms, Azure Coast, Amber Desert, Frostpine Highlands, Neon Harbor City,
  Crimson Canyon, Misty Rice Terraces, Volcano Isles, Golden Steppe, Crystal
  Fjord, Twilight Jungle, Stormspire Peaks), each with its own palette,
  scenery and **48 named landmarks** between them.
- **240 rings** to thread, in order, with combos, distance readouts and a
  route minimap — then a runway landing judged on smoothness.
- **8 aircraft** — Sparrow Mk.I trainer to the legendary Windward Prime:
  prop, twin and jet couriers with distinct speed/agility/cargo/fuel/grip,
  unlocked by delivering routes and bought with earnings.
- **18 weather patterns** — crosswind alleys, monsoon bursts, blizzards,
  neon rain, volcanic ash, fjord funnels and the eye of the storm, all
  pushing on the flight model and the visibility.
- **24 upgrades** — 6 families × 4 ranks (engine, wings, fuel, slipstream
  coil, cargo bay, weatherproofing) in the workshop between routes.
- **6 storm bosses** — GALEHOUND, FROSTMAW, EMBERJACK, MOTHER ASH,
  TIDEWRAITH and THE POSTMASTER: rotating lightning gates that drift and
  shrink while the storm does its worst.
- A real flight model: throttle, bank-to-turn, pitch/speed trade, stalls,
  fuel burn, gear, ground effect landings — plus a lit HUD (compass tape,
  altitude/speed tapes, attitude ball, dials, minimap), procedural WebAudio
  engine/wind/chimes/thunder, campaign progress saved in `localStorage`,
  and an autopilot courier flying the title-screen backdrop.

## How to play

| Control | Action |
|---|---|
| ← / → or A / D | bank left / right |
| ↑ / ↓ | climb / dive |
| W / S (or Shift / Ctrl) | throttle up / down |
| SPACE | burn slipstream charge — BOOST |
| B | brake |
| Hold mouse off-centre | steer toward the pointer |
| P / Esc | pause · M sound · R restart route |

Ride the cyan ribbon to charge up, thread the gold ring, land slow, level
and centred for three stars.

## Run it

No build step, no dependencies, no network: open `game/index.html` in
desktop Chrome (works offline, straight from disk), or serve the folder:

```sh
python3 -m http.server -d game 8080   # then http://localhost:8080
```

The hand-in program (Node 22+, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged from the game itself via `game/index.html?shot=1..4`.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
