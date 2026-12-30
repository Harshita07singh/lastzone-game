import { createBullet, updateBullet } from "./bullet.js";
import { circlesOverlap } from "./collision.js";
import { spawnEnemy, updateEnemy } from "./enemy.js";
import { ARENA, createPlayer, updatePlayer } from "./player.js";
import {
  DEFAULT_WEAPON,
  STARTING_WEAPONS,
  WEAPON_ORDER,
  WEAPON_SWITCH_COOLDOWN,
  WEAPON_UNLOCK_NOTICE_DURATION,
  WEAPONS,
} from "./weapons.js";

export function createGameState(options = {}) {
  const { rng = Math.random } = options;
  const arena = { width: ARENA.width, height: ARENA.height };
  const weaponAmmo = Object.fromEntries(WEAPON_ORDER.map((id) => {
    const weapon = WEAPONS[id];
    return [id, { mag: weapon.magSize, reserve: weapon.reserveAmmo }];
  }));

  return {
    player: createPlayer(arena),
    enemies: [],
    bullets: [],
    particles: [],
    time: 0,
    score: 0,
    kills: 0,
    weapons: [...STARTING_WEAPONS],
    currentWeapon: DEFAULT_WEAPON,
    weaponAmmo,
    reloading: false,
    reloadLeft: 0,
    cooldown: 0,
    switchCooldown: 0,
    triggerWasDown: false,
    weaponNotice: null,
    weaponNoticeTimer: 0,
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

function getSwitchTarget(state, input) {
  if (input.switchWeapon) return input.switchWeapon;
  if (!input.switchStep || state.weapons.length < 2) return null;
  const currentIndex = state.weapons.indexOf(state.currentWeapon);
  const step = Math.sign(input.switchStep);
  return state.weapons[
    (currentIndex + step + state.weapons.length) % state.weapons.length
  ];
}

function switchWeapon(state, input, events) {
  if (state.switchCooldown > 0) return false;
  const target = getSwitchTarget(state, input);
  if (!target || target === state.currentWeapon || !state.weapons.includes(target)) {
    return false;
  }
  state.currentWeapon = target;
  state.reloading = false;
  state.reloadLeft = 0;
  state.switchCooldown = WEAPON_SWITCH_COOLDOWN;
  events.push({ type: "weapon_switched", weapon: target });
  return true;
}

function canReload(ammo, weapon) {
  return ammo.mag < weapon.magSize && ammo.reserve > 0;
}

function startReload(state, ammo, weapon, events) {
  if (state.reloading || !canReload(ammo, weapon)) return;
  state.reloading = true;
  state.reloadLeft = weapon.reload;
  events.push({ type: "reload_started" });
}

function finishReload(state, ammo, weapon, events) {
  const needed = weapon.magSize - ammo.mag;
  const loaded = Math.min(needed, ammo.reserve);
  ammo.mag += loaded;
  if (ammo.reserve !== Infinity) ammo.reserve -= loaded;
  state.reloading = false;
  state.reloadLeft = 0;
  events.push({ type: "reload_complete" });
}

function unlockAvailableWeapons(state, events) {
  for (const id of WEAPON_ORDER) {
    const condition = WEAPONS[id].unlockCondition;
    if (
      condition
      && !state.weapons.includes(id)
      && Object.entries(condition).every(([metric, threshold]) => state[metric] >= threshold)
    ) {
      state.weapons.push(id);
      state.weaponNotice = WEAPONS[id].name;
      state.weaponNoticeTimer = WEAPON_UNLOCK_NOTICE_DURATION;
      events.push({ type: "weapon_unlocked", weapon: id });
    }
  }
}

export function updateGame(state, input, dt) {
  const events = [];
  const player = state.player;
  state.time += dt;
  state.damageSoundCooldown = Math.max(0, state.damageSoundCooldown - dt);
  state.switchCooldown = Math.max(0, state.switchCooldown - dt);
  state.weaponNoticeTimer = Math.max(0, state.weaponNoticeTimer - dt);
  if (state.weaponNoticeTimer === 0) state.weaponNotice = null;
  state.mouse.x = input.aimX;
  state.mouse.y = input.aimY;
  state.firing = input.firing;
  updatePlayer(player, input.moveX, input.moveY, dt, state.arena);
  state.angle = Math.atan2(input.aimY - player.y, input.aimX - player.x);

  const switched = switchWeapon(state, input, events);
  const weapon = WEAPONS[state.currentWeapon];
  const ammo = state.weaponAmmo[state.currentWeapon];
  const triggerPressed = input.firing && !state.triggerWasDown;
  state.triggerWasDown = input.firing;

  if (state.switchCooldown <= 0 && input.reload) {
    startReload(state, ammo, weapon, events);
  }
  state.reloadRequested = false;
  if (state.reloading) {
    state.reloadLeft -= dt;
    if (state.reloadLeft <= 0) finishReload(state, ammo, weapon, events);
  }

  state.cooldown -= dt;
  state.muzzle -= dt;
  const canFire = weapon.autoFire ? input.firing : triggerPressed;
  if (!switched && state.switchCooldown <= 0 && canFire && state.cooldown <= 0 && !state.reloading) {
    if (ammo.mag > 0) {
      for (let pellet = 0; pellet < weapon.pellets; pellet++) {
        const spread = weapon.spread
          ? (state.rng() * 2 - 1) * weapon.spread
          : 0;
        state.bullets.push(
          createBullet(player.x, player.y, state.angle + spread, weapon),
        );
      }
      ammo.mag--;
      state.cooldown = weapon.fireDelay;
      state.muzzle = 0.05;
      events.push({ type: "shot_fired", weapon: state.currentWeapon });
    } else {
      startReload(state, ammo, weapon, events);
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
      if (
        enemy.hp > 0
        && bullet.life > 0
        && !bullet.hitEnemies.includes(enemy)
        && circlesOverlap(bullet, enemy)
      ) {
        bullet.hitEnemies.push(enemy);
        enemy.hp -= bullet.damage;
        enemy.flash = 0.08;
        bullet.hitsRemaining--;
        if (bullet.hitsRemaining <= 0) bullet.life = 0;
        burst(state, bullet.x, bullet.y, enemy.color, 4);
        if (enemy.hp <= 0) {
          state.score += enemy.score;
          state.kills++;
          burst(state, enemy.x, enemy.y, enemy.color, 14);
          events.push({ type: "enemy_killed" });
        } else {
          events.push({ type: "enemy_hit" });
        }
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

  unlockAvailableWeapons(state, events);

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
  const weapon = WEAPONS[state.currentWeapon];
  const ammo = state.weaponAmmo[state.currentWeapon];
  return {
    hp: Math.max(0, state.player.hp),
    maxHp: state.player.maxHp,
    ammo: ammo.mag,
    reserveAmmo: ammo.reserve,
    magSize: weapon.magSize,
    reloading: state.reloading,
    reloadProgress: state.reloading ? 1 - state.reloadLeft / weapon.reload : 0,
    weaponId: state.currentWeapon,
    weaponName: weapon.name,
    weaponColor: weapon.color,
    weapons: WEAPON_ORDER.map((id, index) => ({
      id,
      name: WEAPONS[id].name,
      color: WEAPONS[id].color,
      slot: index + 1,
      owned: state.weapons.includes(id),
      selected: state.currentWeapon === id,
    })),
    switchCooldown: state.switchCooldown,
    weaponNotice: state.weaponNotice,
    kills: state.kills,
    score: state.score,
    time: state.time,
    enemies: state.enemies.length,
  };
}
