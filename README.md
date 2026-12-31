# LAST ZONE – Survival Arena (Version 1) -->  https://last-zone-nine.vercel.app/

React + Vite + Canvas. No backend, no extra libraries.

## Run
    npm install
    npm run dev

## Controls
- Move: W A S D / arrow keys
- Aim: mouse. Shoot: left click or Space
- Reload: R. Pause: Esc or P
- Switch weapons: keys 1–5 or mouse wheel. Start with pistol and rifle; unlock
  shotgun at 15 kills, SMG at 40, and sniper at 80.
- Walk over pickups for health, ammo, weapon crates, shields, and speed boosts.
- Toggle Zone Survival on the main menu for safe-zone pressure in every level.
- Main-menu and pause settings store audio volume/mute, screen shake, FPS,
  reduced effects, and aim contrast in `lastzone_settings`.

## How it is organised
- `src/game/`      `engine.js` simulation, `weapons.js` weapon data, `render.js`
  canvas drawing, `levels.js` campaign and wave data, `zone.js` safe-zone tuning,
  `pickups.js` pickup definitions, `audio.js` synthesized sound, and player /
  enemy / bullet / collision helpers
- `src/hooks/`     `useGameLoop` (requestAnimationFrame) and `useKeyboard`
- `src/components/` screens and HUD. `GameCanvas` keeps the fast-changing game state in a ref
  (not React state) and only sends the HUD numbers to React 10 times per second.
- `src/App.jsx`    switches between menu / level select / playing / paused /
  level complete / game over

## Campaign and survival modes
- The campaign has five levels with five waves each, a boss wave, level-specific
  obstacle layouts, background crops, and difficulty scaling.
- Level completion unlocks the next level in order. The highest unlocked level
  is stored in browser local storage as `lastzone_progress`.
- Toggle Zone Survival on the main menu to enable timed safe-zone phases in
  any level. Levels 4 and 5 also enable the zone during their boss wave.
- Safe-zone phase timings, radii, damage, and minimap dimensions are tuned in
  `src/game/zone.js`.
- Enemy waves, boss scheduling, obstacle collision, and campaign progress are
  defined in `src/game/levels.js` and simulated by `src/game/engine.js`.
