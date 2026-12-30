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

## How it is organised
- `src/game/`      `engine.js` simulation, `weapons.js` weapon data, `render.js`
  canvas drawing, and player / enemy / bullet / collision helpers
- `src/hooks/`     `useGameLoop` (requestAnimationFrame) and `useKeyboard`
- `src/components/` screens and HUD. `GameCanvas` keeps the fast-changing game state in a ref
  (not React state) and only sends the HUD numbers to React 10 times per second.
- `src/App.jsx`    switches between menu / playing / paused / gameover
