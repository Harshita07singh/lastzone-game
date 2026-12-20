import { useEffect, useRef } from "react";
import useGameLoop from "../hooks/useGameLoop";
import useKeyboard from "../hooks/useKeyboard";
import { ARENA, createPlayer, updatePlayer, drawPlayer } from "../game/player";
import { createBullet, updateBullet, drawBullet } from "../game/bullet";
import { spawnEnemy, updateEnemy, drawEnemy } from "../game/enemy";
import { circlesOverlap } from "../game/collision";
import { playSound, unlockSound } from "../game/sound";

const MAG_SIZE = 30;
const FIRE_DELAY = 0.14;
const RELOAD_TIME = 1.4;

// Background image: put background.png inside the public/ folder
const bgImg = new Image();
bgImg.src = "/background.png";

function createState() {
  return {
    player: createPlayer(),
    enemies: [],
    bullets: [],
    particles: [],
    time: 0,
    score: 0,
    kills: 0,
    ammo: MAG_SIZE,
    reloading: false,
    reloadLeft: 0,
    cooldown: 0,
    muzzle: 0,
    spawnTimer: 1,
    hudTimer: 0,
    angle: 0,
    over: false,
    mouse: { x: ARENA.width / 2 + 100, y: ARENA.height / 2 },
    firing: false,
    touchMove: { x: 0, y: 0 },
    reloadRequested: false,
    canvasWidth: ARENA.width,
    canvasHeight: ARENA.height,
    damageSoundCooldown: 0,
  };
}

function drawEnvironment(ctx, width, height) {
  const scaleX = width / 960;
  const scaleY = height / 640;
  const unit = Math.min(scaleX, scaleY);
  const trees = [
    [105, 118, 1], [190, 500, .8], [838, 116, 1.1], [738, 520, .9],
    [54, 280, .75], [901, 340, .8], [305, 88, .68], [646, 566, .7],
  ];
  for (const [baseX, baseY, size] of trees) {
    const x = baseX * scaleX;
    const y = baseY * scaleY;
    const scale = size * unit;
    ctx.fillStyle = "rgba(29, 39, 27, .42)";
    ctx.fillRect(x - 15 * scale, y + 9 * scale, 37 * scale, 17 * scale);
    ctx.fillStyle = "#28331f";
    ctx.fillRect(x - 5 * scale, y + 2 * scale, 13 * scale, 19 * scale);
    ctx.fillStyle = "#455230";
    ctx.fillRect(x - 20 * scale, y - 16 * scale, 29 * scale, 25 * scale);
    ctx.fillRect(x - 10 * scale, y - 25 * scale, 26 * scale, 22 * scale);
    ctx.fillStyle = "#5b6940";
    ctx.fillRect(x - 14 * scale, y - 23 * scale, 13 * scale, 8 * scale);
    ctx.fillRect(x + 2 * scale, y - 10 * scale, 8 * scale, 9 * scale);
  }

  const buildings = [[55, 405, 102, 69], [800, 390, 105, 74]];
  for (const [baseX, baseY, baseWidth, baseHeight] of buildings) {
    const x = baseX * scaleX;
    const y = baseY * scaleY;
    const w = baseWidth * unit;
    const h = baseHeight * unit;
    ctx.fillStyle = "rgba(29, 39, 27, .48)";
    ctx.fillRect(x + 5, y + h - 2, w, 13);
    ctx.fillStyle = "#28331f";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#455230";
    ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
    ctx.fillStyle = "#cb7087";
    ctx.fillRect(x + 12, y + 10, w - 24, 7);
    ctx.fillStyle = "#1d271b";
    ctx.fillRect(x + w * .42, y + h - 27, w * .2, 22);
    ctx.fillRect(x + 17, y + 27, 16, 13);
    ctx.fillRect(x + w - 33, y + 27, 16, 13);
    ctx.fillStyle = "#edbeca";
    ctx.fillRect(x + 20, y + 30, 10, 3);
    ctx.fillRect(x + w - 30, y + 30, 10, 3);
  }

  const crates = [[240, 150], [700, 150], [250, 476], [708, 454]];
  for (const [baseX, baseY] of crates) {
    const x = baseX * scaleX;
    const y = baseY * scaleY;
    ctx.fillStyle = "rgba(29, 39, 27, .42)";
    ctx.fillRect(x + 3, y + 14, 28, 8);
    ctx.fillStyle = "#28331f";
    ctx.fillRect(x, y, 27, 19);
    ctx.fillStyle = "#5b6940";
    ctx.fillRect(x + 3, y + 3, 21, 12);
    ctx.fillStyle = "#cb7087";
    ctx.fillRect(x + 12, y + 3, 4, 12);
    ctx.fillRect(x + 4, y + 8, 19, 3);
  }

  const walls = [[388, 78, 60, 12], [505, 550, 68, 12], [367, 560, 34, 11], [570, 80, 38, 11]];
  for (const [baseX, baseY, baseWidth, baseHeight] of walls) {
    const x = baseX * scaleX;
    const y = baseY * scaleY;
    const w = baseWidth * unit;
    const h = baseHeight * unit;
    ctx.fillStyle = "rgba(29, 39, 27, .38)";
    ctx.fillRect(x + 3, y + h, w, 6);
    ctx.fillStyle = "#28331f";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#5b6940";
    for (let offset = 2; offset < w - 6; offset += 18) {
      ctx.fillRect(x + offset, y + 2, 14, h - 4);
    }
  }
}

function burst(s, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 160;
    s.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.4,
      color,
    });
  }
}

export default function GameCanvas({ paused, onHud, onGameOver, highContrastAim }) {
  const canvasRef = useRef(null);
  const state = useRef(createState());
  const keys = useKeyboard();
  const handlers = useRef({});
  handlers.current = { onHud, onGameOver };

  // mouse input
  useEffect(() => {
    const canvas = canvasRef.current;
    const toArena = (e) => {
      const rect = canvas.getBoundingClientRect();
      state.current.mouse = {
        x: ((e.clientX - rect.left) / rect.width) * ARENA.width,
        y: ((e.clientY - rect.top) / rect.height) * ARENA.height,
      };
    };
    const down = (e) => {
      if (e.button === 0) unlockSound();
      if (e.button === 0 && e.pointerType !== "touch") {
        toArena(e);
        state.current.firing = true;
      }
    };
    const keyDown = (e) => {
      if (e.code === "Space" || e.code === "KeyR") unlockSound();
    };
    const up = () => {
      state.current.firing = false;
    };
    canvas.addEventListener("pointermove", toArena);
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("keydown", keyDown);
    return () => {
      canvas.removeEventListener("pointermove", toArena);
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("keydown", keyDown);
    };
  }, []);

  const update = (dt) => {
    const s = state.current;
    const k = keys.current;
    const p = s.player;
    s.time += dt;
    s.damageSoundCooldown = Math.max(0, s.damageSoundCooldown - dt);
    updatePlayer(p, k, dt, s.touchMove);
    s.angle = Math.atan2(s.mouse.y - p.y, s.mouse.x - p.x);

    // reload
    if ((k.has("KeyR") || s.reloadRequested) && !s.reloading && s.ammo < MAG_SIZE) {
      s.reloading = true;
      s.reloadLeft = RELOAD_TIME;
      playSound("reload");
    }
    s.reloadRequested = false;
    if (s.reloading) {
      s.reloadLeft -= dt;
      if (s.reloadLeft <= 0) {
        s.reloading = false;
        s.ammo = MAG_SIZE;
        playSound("reloadComplete");
      }
    }
    // shooting
    s.cooldown -= dt;
    s.muzzle -= dt;
    if ((s.firing || k.has("Space")) && s.cooldown <= 0 && !s.reloading) {
      if (s.ammo > 0) {
        s.bullets.push(createBullet(p.x, p.y, s.angle));
        s.ammo--;
        s.cooldown = FIRE_DELAY;
        s.muzzle = 0.05;
        playSound("shot");
      } else {
        s.reloading = true;
        s.reloadLeft = RELOAD_TIME;
        playSound("reload");
      }
    }

    // spawning (gets harder with time)
    s.spawnTimer -= dt;
    const maxEnemies = Math.floor(8 + s.time * 0.15);
    if (s.spawnTimer <= 0 && s.enemies.length < maxEnemies) {
      s.enemies.push(spawnEnemy(p, s.time));
      s.spawnTimer = Math.max(0.35, 1.4 - s.time * 0.012);
    }

    // bullets + enemies
    s.bullets = s.bullets.filter((b) => updateBullet(b, dt));
    for (const e of s.enemies) {
      updateEnemy(e, p, dt, s.time);
      if (circlesOverlap(e, { x: p.x, y: p.y, r: p.r })) {
        // contact damage
        if (s.damageSoundCooldown <= 0) {
          playSound("damage");
          s.damageSoundCooldown = 0.42;
        }
        p.hp -= e.damage * dt;
        p.hurt = 0.15;
      }
    }
    for (const b of s.bullets) {
      for (const e of s.enemies) {
        if (e.hp > 0 && b.life > 0 && circlesOverlap(b, e)) {
          e.hp -= b.damage;
          e.flash = 0.08;
          b.life = 0;
          burst(s, b.x, b.y, e.color, 4);
          playSound(e.hp <= 0 ? "elimination" : "hit");
          if (e.hp <= 0) {
            s.score += e.score;
            s.kills++;
            burst(s, e.x, e.y, e.color, 14);
          }
          break;
        }
      }
    }
    s.bullets = s.bullets.filter((b) => b.life > 0);
    s.enemies = s.enemies.filter((e) => e.hp > 0);
    s.particles = s.particles.filter((q) => {
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.life -= dt;
      return q.life > 0;
    });

    // HUD updates 10x per second (not every frame) to avoid extra re-renders
    s.hudTimer -= dt;
    if (s.hudTimer <= 0 || p.hp <= 0) {
      s.hudTimer = 0.1;
      handlers.current.onHud({
        hp: Math.max(0, p.hp),
        maxHp: p.maxHp,
        ammo: s.ammo,
        magSize: MAG_SIZE,
        reloading: s.reloading,
        reloadProgress: s.reloading ? 1 - s.reloadLeft / RELOAD_TIME : 0,
        kills: s.kills,
        score: s.score,
        time: s.time,
        enemies: s.enemies.length,
      });
    }
    if (p.hp <= 0 && !s.over) {
      s.over = true;
      playSound("gameOver");
      handlers.current.onGameOver({
        score: s.score,
        kills: s.kills,
        time: s.time,
      });
    }
  };

  const draw = () => {
    const ctx = canvasRef.current.getContext("2d");
    const s = state.current;
    const W = ARENA.width;
    const H = ARENA.height;

    // The supplied terrain is already voxel-styled and shares the game's palette.
    if (bgImg.complete && bgImg.naturalWidth > 0) {
      const sourceRatio = bgImg.naturalWidth / bgImg.naturalHeight;
      const targetRatio = W / H;
      let sx = 0;
      let sy = 0;
      let sw = bgImg.naturalWidth;
      let sh = bgImg.naturalHeight;
      if (sourceRatio > targetRatio) {
        sw = bgImg.naturalHeight * targetRatio;
        sx = (bgImg.naturalWidth - sw) / 2;
      } else {
        sh = bgImg.naturalWidth / targetRatio;
        sy = (bgImg.naturalHeight - sh) / 2;
      }
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#455230";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = "rgba(40, 51, 31, .12)";
    ctx.fillRect(0, 0, W, H);
    drawEnvironment(ctx, W, H);
    for (const q of s.particles) {
      ctx.globalAlpha = Math.max(0, q.life / 0.4);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - 2, q.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    s.bullets.forEach((b) => drawBullet(ctx, b));
    s.enemies.forEach((e) => drawEnemy(ctx, e));
    drawPlayer(ctx, s.player, s.angle, s.muzzle);

    ctx.strokeStyle = "#ffd6dc";
    ctx.lineWidth = highContrastAim ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(s.mouse.x, s.mouse.y, highContrastAim ? 12 : 9, 0, Math.PI * 2);
    ctx.moveTo(s.mouse.x - 14, s.mouse.y);
    ctx.lineTo(s.mouse.x + 14, s.mouse.y);
    ctx.moveTo(s.mouse.x, s.mouse.y - 14);
    ctx.lineTo(s.mouse.x, s.mouse.y + 14);
    ctx.stroke();
  };

  useGameLoop((dt) => {
    if (!state.current.over) update(dt);
    draw();
  }, !paused);

  useEffect(() => {
    const canvas = canvasRef.current;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const scaleX = width / ARENA.width;
      const scaleY = height / ARENA.height;
      const s = state.current;
      if (scaleX !== 1 || scaleY !== 1) {
        for (const entity of [s.player, ...s.enemies, ...s.bullets, ...s.particles]) {
          entity.x *= scaleX;
          entity.y *= scaleY;
          if ("vx" in entity) entity.vx *= scaleX;
          if ("vy" in entity) entity.vy *= scaleY;
        }
        s.mouse.x *= scaleX;
        s.mouse.y *= scaleY;
        s.canvasWidth = width;
        s.canvasHeight = height;
        ARENA.width = width;
        ARENA.height = height;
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
  }, [highContrastAim]);

  // draw one frame at start, and again when the background finishes loading
  // (needed when the game is paused or the image loads late)
  useEffect(() => {
    draw();
    bgImg.addEventListener("load", draw);
    return () => bgImg.removeEventListener("load", draw);
  }, [highContrastAim]);

  const moveTouch = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width * .38);
    const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height * .38);
    const length = Math.hypot(dx, dy);
    const scale = length > 1 ? 1 / length : 1;
    state.current.touchMove = { x: dx * scale, y: dy * scale };
  };
  const clearTouch = () => { state.current.touchMove = { x: 0, y: 0 }; };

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
              state.current.reloadRequested = true;
            }}
          >RELOAD</button>
          <button
            className="touch-button fire"
            aria-label="Fire"
            onPointerDown={(event) => {
              event.preventDefault();
              unlockSound();
              state.current.firing = true;
            }}
            onPointerUp={() => { state.current.firing = false; }}
            onPointerCancel={() => { state.current.firing = false; }}
            onLostPointerCapture={() => { state.current.firing = false; }}
          >FIRE</button>
        </div>
      </div>
    </>
  );
}
