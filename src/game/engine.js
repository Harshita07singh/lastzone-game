import { createBullet, updateBullet } from "./bullet.js";
import { circlesOverlap } from "./collision.js";
import { spawnEnemy, updateEnemy } from "./enemy.js";
import { ARENA, createPlayer, updatePlayer } from "./player.js";

const MAG_SIZE = 30;
const FIRE_DELAY = 0.14;
const RELOAD_TIME = 1.4;

export function createGameState(options = {}) {
  const { rng = Math.random } = options;
  const arena = { width: ARENA.width, height: ARENA.height };

  return {
    player: createPlayer(arena),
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
    mouse: { x: arena.width / 2 + 100, y: arena.height / 2 },
    firing: false,
    touchMove: { x: 0, y: 0 },
    reloadRequested: false,
    canvasWidth: arena.width,
    canvasHeight: arena.height,
    damageSoundCooldown: 0,
    arena,
    options,
    rng,
  };
}

function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng() * Math.PI * 2;
    const speed = 60 + state.rng() * 160;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.4,
      color,
    });
  }
}

export function updateGame(state, input, dt) {
  const events = [];
  const player = state.player;
  const aimX = input.aimX;
  const aimY = input.aimY;

  state.time += dt;
  state.damageSoundCooldown = Math.max(0, state.damageSoundCooldown - dt);
  state.mouse.x = aimX;
  state.mouse.y = aimY;
  state.firing = input.firing;
  updatePlayer(player, input.moveX, input.moveY, dt, state.arena);
  state.angle = Math.atan2(aimY - player.y, aimX - player.x);

  if (input.reload && !state.reloading && state.ammo < MAG_SIZE) {
    state.reloading = true;
    state.reloadLeft = RELOAD_TIME;
    events.push({ type: "reload_started" });
  }
  state.reloadRequested = false;
  if (state.reloading) {
    state.reloadLeft -= dt;
    if (state.reloadLeft <= 0) {
      state.reloading = false;
      state.ammo = MAG_SIZE;
      events.push({ type: "reload_complete" });
    }
  }

  state.cooldown -= dt;
  state.muzzle -= dt;
  if (input.firing && state.cooldown <= 0 && !state.reloading) {
    if (state.ammo > 0) {
      state.bullets.push(createBullet(player.x, player.y, state.angle));
      state.ammo--;
      state.cooldown = FIRE_DELAY;
      state.muzzle = 0.05;
      events.push({ type: "shot_fired" });
    } else {
      state.reloading = true;
      state.reloadLeft = RELOAD_TIME;
      events.push({ type: "reload_started" });
    }
  }

  state.spawnTimer -= dt;
  const maxEnemies = Math.floor(8 + state.time * 0.15);
  if (state.spawnTimer <= 0 && state.enemies.length < maxEnemies) {
    state.enemies.push(spawnEnemy(player, state.time, state.rng, state.arena));
    state.spawnTimer = Math.max(0.35, 1.4 - state.time * 0.012);
  }

  state.bullets = state.bullets.filter((bullet) =>
    updateBullet(bullet, dt, state.arena),
  );
  for (const enemy of state.enemies) {
    updateEnemy(enemy, player, dt, state.time);
    if (circlesOverlap(enemy, { x: player.x, y: player.y, r: player.r })) {
      if (state.damageSoundCooldown <= 0) {
        events.push({ type: "player_hit" });
        state.damageSoundCooldown = 0.42;
      }
      player.hp -= enemy.damage * dt;
      player.hurt = 0.15;
    }
  }
  for (const bullet of state.bullets) {
    for (const enemy of state.enemies) {
      if (enemy.hp > 0 && bullet.life > 0 && circlesOverlap(bullet, enemy)) {
        enemy.hp -= bullet.damage;
        enemy.flash = 0.08;
        bullet.life = 0;
        burst(state, bullet.x, bullet.y, enemy.color, 4);
        if (enemy.hp <= 0) {
          state.score += enemy.score;
          state.kills++;
          burst(state, enemy.x, enemy.y, enemy.color, 14);
          events.push({ type: "enemy_killed" });
        } else {
          events.push({ type: "enemy_hit" });
        }
        break;
      }
    }
  }
  state.bullets = state.bullets.filter((bullet) => bullet.life > 0);
  state.enemies = state.enemies.filter((enemy) => enemy.hp > 0);
  state.particles = state.particles.filter((particle) => {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
    return particle.life > 0;
  });

  state.hudTimer -= dt;
  if (state.hudTimer <= 0 || player.hp <= 0) {
    state.hudTimer = 0.1;
    events.push({ type: "hud_update" });
  }
  if (player.hp <= 0 && !state.over) {
    state.over = true;
    events.push({ type: "game_over" });
  }

  return events;
}

export function getHudSnapshot(state) {
  return {
    hp: Math.max(0, state.player.hp),
    maxHp: state.player.maxHp,
    ammo: state.ammo,
    magSize: MAG_SIZE,
    reloading: state.reloading,
    reloadProgress: state.reloading ? 1 - state.reloadLeft / RELOAD_TIME : 0,
    kills: state.kills,
    score: state.score,
    time: state.time,
    enemies: state.enemies.length,
  };
}
