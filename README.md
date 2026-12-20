# LAST ZONE – Survival Arena (Version 1) -->  https://last-zone-nine.vercel.app/

React + Vite + Canvas. No backend, no extra libraries.

## Run
    npm install
    npm run dev

## Controls
- Move: W A S D / arrow keys
- Aim: mouse. Shoot: left click or Space
- Reload: R. Pause: Esc or P

## How it is organised
- `src/game/`      pure game logic and drawing (player, enemy, bullet, collision)
- `src/hooks/`     `useGameLoop` (requestAnimationFrame) and `useKeyboard`
- `src/components/` screens and HUD. `GameCanvas` keeps the fast-changing game state in a ref
  (not React state) and only sends the HUD numbers to React 10 times per second.
- `src/App.jsx`    switches between menu / playing / paused / gameover
