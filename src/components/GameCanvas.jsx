import { useEffect, useRef } from "react";
import useGameLoop from "../hooks/useGameLoop";
import useKeyboard from "../hooks/useKeyboard";
import { ARENA } from "../game/player";
import { createGameState, getHudSnapshot, updateGame } from "../game/engine";
import { drawGame } from "../game/render";
import { WEAPON_ORDER } from "../game/weapons";
import { playSound, unlockSound } from "../game/sound";

const WEAPON_KEY_MAP = Object.fromEntries(
  WEAPON_ORDER.flatMap((weapon, index) => [
    [`Digit${index + 1}`, weapon],
    [`Numpad${index + 1}`, weapon],
  ]),
);

const SOUND_EVENTS = {
  reload_started: "reload",
  reload_complete: "reloadComplete",
  shot_fired: "shot",
  player_hit: "damage",
  enemy_hit: "hit",
  enemy_killed: "elimination",
};

export default function GameCanvas({ paused, onHud, onGameOver, highContrastAim }) {
  const canvasRef = useRef(null);
  const state = useRef(createGameState());
  const keys = useKeyboard();
  const mouse = useRef({ x: ARENA.width / 2 + 100, y: ARENA.height / 2 });
  const pointerFiring = useRef(false);
  const touchFiring = useRef(false);
  const touchMove = useRef({ x: 0, y: 0 });
  const reloadRequested = useRef(false);
  const pendingWeapon = useRef(null);
  const pendingWeaponStep = useRef(0);
  const handlers = useRef({});
  handlers.current = { onHud, onGameOver };

  const assets = useRef(null);
  if (!assets.current) {
    const background = new Image();
    const player = new Image();
    const enemy = new Image();
    background.src = "/background.png";
    player.src = "/player.png";
    enemy.src = "/enemy.png";
    assets.current = { background, player, enemy, highContrastAim };
  }
  assets.current.highContrastAim = highContrastAim;

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawGame(canvas.getContext("2d"), state.current, assets.current);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const toArena = (event) => {
      const rect = canvas.getBoundingClientRect();
      mouse.current = {
        x: ((event.clientX - rect.left) / rect.width) * state.current.arena.width,
        y: ((event.clientY - rect.top) / rect.height) * state.current.arena.height,
      };
    };
    const down = (event) => {
      if (event.button === 0) unlockSound();
      if (event.button === 0 && event.pointerType !== "touch") {
        toArena(event);
        pointerFiring.current = true;
      }
    };
    const keyDown = (event) => {
      if (event.code === "Space" || event.code === "KeyR") unlockSound();
      if (!paused && !event.repeat && WEAPON_KEY_MAP[event.code]) {
        pendingWeapon.current = WEAPON_KEY_MAP[event.code];
      }
    };
    const wheel = (event) => {
      if (paused || event.deltaY === 0) return;
      event.preventDefault();
      pendingWeaponStep.current = Math.sign(event.deltaY);
    };
    const up = () => {
      pointerFiring.current = false;
    };
    canvas.addEventListener("pointermove", toArena);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("keydown", keyDown);
    return () => {
      canvas.removeEventListener("pointermove", toArena);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("wheel", wheel);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("keydown", keyDown);
    };
  }, [paused]);

  useGameLoop((dt) => {
    const current = state.current;
    if (!current.over) {
      const pressed = keys.current;
      let moveX = (pressed.has("KeyD") || pressed.has("ArrowRight") ? 1 : 0)
        - (pressed.has("KeyA") || pressed.has("ArrowLeft") ? 1 : 0);
      let moveY = (pressed.has("KeyS") || pressed.has("ArrowDown") ? 1 : 0)
        - (pressed.has("KeyW") || pressed.has("ArrowUp") ? 1 : 0);
      moveX += touchMove.current.x;
      moveY += touchMove.current.y;
      const input = {
        moveX,
        moveY,
        aimX: mouse.current.x,
        aimY: mouse.current.y,
        firing: pointerFiring.current || touchFiring.current || pressed.has("Space"),
        reload: pressed.has("KeyR") || reloadRequested.current,
        switchWeapon: pendingWeapon.current,
        switchStep: pendingWeaponStep.current,
      };
      reloadRequested.current = false;
      pendingWeapon.current = null;
      pendingWeaponStep.current = 0;

      const events = updateGame(current, input, dt);
      for (const event of events) {
        if (SOUND_EVENTS[event.type]) {
          playSound(SOUND_EVENTS[event.type]);
        } else if (event.type === "hud_update") {
          handlers.current.onHud(getHudSnapshot(current));
        } else if (event.type === "weapon_switched" || event.type === "weapon_unlocked") {
          handlers.current.onHud(getHudSnapshot(current));
        } else if (event.type === "game_over") {
          playSound("gameOver");
          handlers.current.onGameOver({
            score: current.score,
            kills: current.kills,
            time: current.time,
          });
        }
      }
    }
    draw();
  }, !paused);

  useEffect(() => {
    const canvas = canvasRef.current;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const current = state.current;
      const scaleX = width / current.arena.width;
      const scaleY = height / current.arena.height;
      if (scaleX !== 1 || scaleY !== 1) {
        for (const entity of [current.player, ...current.enemies, ...current.bullets, ...current.particles]) {
          entity.x *= scaleX;
          entity.y *= scaleY;
          if ("vx" in entity) entity.vx *= scaleX;
          if ("vy" in entity) entity.vy *= scaleY;
        }
        current.mouse.x *= scaleX;
        current.mouse.y *= scaleY;
        mouse.current.x *= scaleX;
        mouse.current.y *= scaleY;
        current.canvasWidth = width;
        current.canvasHeight = height;
        current.arena.width = width;
        current.arena.height = height;
      }
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.getContext("2d").setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas.parentElement);
    window.addEventListener("resize", resize);
    resize();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    draw();
    const background = assets.current.background;
    background.addEventListener("load", draw);
    return () => background.removeEventListener("load", draw);
  }, [highContrastAim]);

  const moveTouch = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width * .38);
    const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height * .38);
    const length = Math.hypot(dx, dy);
    const scale = length > 1 ? 1 / length : 1;
    touchMove.current = { x: dx * scale, y: dy * scale };
  };
  const clearTouch = () => { touchMove.current = { x: 0, y: 0 }; };

  return (
    <>
      <canvas
        ref={canvasRef}
        className="game-canvas"
        width={960}
        height={640}
        aria-label="LAST ZONE battlefield. Move with WASD, aim with the mouse, and fire with left click."
      />
      <div className="touch-controls" aria-label="Touch controls">
        <div
          className="touch-pad"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            moveTouch(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) moveTouch(event);
          }}
          onPointerUp={clearTouch}
          onPointerCancel={clearTouch}
        />
        <div className="touch-actions">
          <button
            className="touch-button"
            aria-label="Reload"
            onPointerDown={(event) => {
              event.preventDefault();
              unlockSound();
              reloadRequested.current = true;
            }}
          >RELOAD</button>
          <button
            className="touch-button fire"
            aria-label="Fire"
            onPointerDown={(event) => {
              event.preventDefault();
              unlockSound();
              touchFiring.current = true;
            }}
            onPointerUp={() => { touchFiring.current = false; }}
            onPointerCancel={() => { touchFiring.current = false; }}
            onLostPointerCapture={() => { touchFiring.current = false; }}
          >FIRE</button>
        </div>
      </div>
    </>
  );
}
