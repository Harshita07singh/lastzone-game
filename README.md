# LAST ZONE

LAST ZONE is a neon-styled survival arena built with React, Vite, and Canvas. It runs locally in the browser without a backend or additional runtime libraries.

## Features

- Five campaign levels with five waves each, obstacles, escalating difficulty, and a boss encounter.
- Optional Zone Survival mode, plus safe-zone pressure during the final waves of levels 4 and 5.
- Five weapons, ammo and reload management, milestone unlocks, pickups, temporary power-ups, and enemy projectiles.
- Eight enemy types, including a multi-phase boss.
- Synthesized Web Audio effects, volume and mute controls, screen-shake and effects settings, FPS display, and aim contrast.
- Keyboard-accessible menus, visible focus indicators, reduced-motion support, and touch controls. Best played on desktop with keyboard and mouse.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`. The project currently has no lint script configured.

## Controls

| Action | Control |
| --- | --- |
| Move | W, A, S, D or arrow keys |
| Aim | Mouse |
| Fire | Left mouse button or Space |
| Reload | R |
| Pause / resume | Escape or P |
| Switch weapon | Keys 1–5 or mouse wheel |
| Touch movement | Drag the on-screen movement pad |
| Touch fire / reload | On-screen FIRE / RELOAD buttons |

Walk over pickups to collect them. Use the main-menu Zone Survival toggle to enable zone pressure in every level. Level progress is stored in browser local storage as `lastzone_progress`; settings use `lastzone_settings`.

## Weapons

| Weapon | Magazine | Reserve (start / max) | Fire delay | Damage | Reload | Special |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Pistol | 12 | Infinite | 0.35 s | 1.5 | 1.0 s | Semi-automatic |
| Rifle | 30 | 120 / 240 | 0.14 s | 1 | 1.4 s | Automatic; starting weapon |
| Shotgun | 6 | 24 / 48 | 0.8 s | 7 pellets × 1 | 1.8 s | 0.35 rad spread; unlocked at 15 kills |
| SMG | 45 | 180 / 360 | 0.08 s | 0.7 | 1.6 s | 0.08 rad spread; unlocked at 40 kills |
| Sniper | 5 | 20 / 40 | 1.1 s | 5 | 2.2 s | Pierces up to 3 enemies; unlocked at 80 kills |

Weapons also have a reserve cap and reload duration. Their tuning and unlock data live in `src/game/weapons.js`.

## Enemies

| Enemy | HP | Behavior |
| --- | ---: | --- |
| Grunt | 2 | Standard chaser |
| Runner | 1 | Fast chaser |
| Tank | 6 | Slow, heavily armored chaser |
| Spitter | 2 | Keeps distance and fires slow acid projectiles |
| Bomber | 2 | Rushes the player and explodes on contact or death |
| Splitter | 4 | Spawns two small runners when defeated |
| Shielded | 5 | Blocks frontal shots; flank to deal damage |
| Boss | 120 | Cycles through charge, summon, and radial-shot phases |

## Levels

Each level has five waves, with the fifth wave reserved for its boss. Complete a level to unlock the next one.

| Level | Name | Goal |
| ---: | --- | --- |
| 1 | Overgrown Outpost | Clear the outpost and defeat its brute |
| 2 | Flooded Checkpoint | Hold the checkpoint and eliminate its commander |
| 3 | Toxic Greenhouse | Survive the infestation and defeat the toxic-core boss |
| 4 | Nightfall Depot | Clear the depot and bring down the night stalker |
| 5 | Redline Citadel | Clear the citadel and end the invasion |

## Screenshots

No release screenshots are checked into the repository yet. Capture the main menu, a gameplay HUD, and the level-select screen from the V2 build, then add the images under `docs/screenshots/` and embed them here.

## Project layout

- `src/game/` — simulation, rendering, weapons, enemies, pickups, campaign, audio, and collision helpers. `engine.js` stays independent of browser APIs.
- `src/hooks/` — keyboard input and the animation-frame game loop.
- `src/components/` — menus, HUD, settings, and result screens.
- `src/App.jsx` — screen state, campaign progress, and persisted settings.
