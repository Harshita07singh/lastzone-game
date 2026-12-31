import { createBullet, updateBullet } from "./bullet.js";
import {
  circleRectOverlap,
  circlesOverlap,
  moveCircleWithObstacles,
  segmentIntersectsRect,
} from "./collision.js";
import {
  bulletHitsFrontShield,
  createEnemy,
  separateEnemies,
  TYPES,
  updateEnemy,
  updateEnemyBullet,
} from "./enemy.js";
import { ARENA, createPlayer, updatePlayer } from "./player.js";
import {
  ENEMY_DROP_CHANCE,
  INFINITE_AMMO_WEIGHT_MULTIPLIER,
  LOW_AMMO_WEIGHT_MULTIPLIER,
  LOW_HEALTH_WEIGHT_MULTIPLIER,
  PICKUP_FLASH_DURATION,
  PICKUP_LIFETIME,
  PICKUP_PARTICLE_COUNT,
  PICKUP_RADIUS,
  PICKUP_SPAWN_ATTEMPTS,
  PICKUP_SPAWN_INTERVAL,
  PICKUP_TEXT_DURATION,
  PICKUP_TEXT_RISE_SPEED,
  PICKUP_TYPES,
  PICKUP_WALL_MARGIN,
} from "./pickups.js";
import {
  DEFAULT_WEAPON,
  STARTING_WEAPONS,
  WEAPON_ORDER,
  WEAPON_SWITCH_COOLDOWN,
  WEAPON_UNLOCK_NOTICE_DURATION,
  WEAPONS,
} from "./weapons.js";
import { LEVELS } from "./levels.js";
import { ZONE_PHASES } from "./zone.js";

const MAX_PARTICLES = 300;
const TANK_KILL_HIT_STOP = 0.03;
const DAMAGE_NUMBER_INTERVAL = 0.1;

function createZoneState(arena, active) {
  const x = arena.width / 2;
  const y = arena.height / 2;
  const radius = Math.hypot(x, y);
  return {
    active,
    x,
    y,
    radius,
    targetRadius: radius,
    phase: ZONE_PHASES.initialPhase,
    phaseState: "safe",
    timer: ZONE_PHASES.interval,
    damagePerSecond: ZONE_PHASES.damagePerSecond[0],
    phaseReached: active ? ZONE_PHASES.initialPhase : 0,
    outside: false,
    nextX: x,
    nextY: y,
    startX: x,
    startY: y,
    startRadius: radius,
    shrinkElapsed: 0,
  };
}

export function createGameState(options = {}) {
  const { rng = Math.random } = options;
  const level = Number.isFinite(options.level)
    ? Math.max(1, Math.min(LEVELS.length, Math.floor(options.level)))
    : 1;
  const levelConfig = LEVELS[level - 1];
  const arena = { width: ARENA.width, height: ARENA.height };
  const zoneSurvival = options.zoneSurvival === true;
  const weaponAmmo = Object.fromEntries(WEAPON_ORDER.map((id) => {
    const weapon = WEAPONS[id];
    return [id, { mag: weapon.magSize, reserve: weapon.reserveAmmo }];
  }));

  return {
    player: createPlayer(arena),
    enemies: [],
    enemyBullets: [],
    bullets: [],
    particles: [],
    pickups: [],
    floatingTexts: [],
    pickupSpawnTimer: PICKUP_SPAWN_INTERVAL,
    powerups: {
      shield: { damageRemaining: 0, timeLeft: 0 },
      speed: { timeLeft: 0 },
    },
    pickupFlash: null,
    pickupFlashTimer: 0,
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
    spawnTimer: 0,
    waveIndex: 0,
    wavePhase: "incoming",
    waveCountdown: 5,
    spawnQueue: [],
    levelComplete: false,
    cameraShake: 0,
    hitStopTimer: 0,
    fps: 0,
    settings: options.settings || {
      screenShake: true,
      reducedEffects: false,
    },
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
    level,
    levelConfig,
    obstacles: levelConfig.obstacles.map((obstacle) => ({ ...obstacle })),
    zone: createZoneState(arena, zoneSurvival),
    zoneSurvival,
    options,
    rng,
  };
}

function burst(state, x, y, color, count) {
  const requestedCount = state.settings.reducedEffects
    ? Math.ceil(count * 0.4)
    : count;
  const particleCount = Math.min(requestedCount, MAX_PARTICLES - state.particles.length);
  for (let i = 0; i < particleCount; i++) {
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

function addFloatingText(state, x, y, text, color, duration = PICKUP_TEXT_DURATION) {
  state.floatingTexts.push({
    x,
    y,
    text,
    color,
    life: duration,
    duration,
  });
}

function createPickup(state, kind, x, y) {
  state.pickups.push({
    kind,
    x,
    y,
    r: PICKUP_RADIUS,
    age: 0,
    life: PICKUP_LIFETIME,
    phase: state.rng() * Math.PI * 2,
  });
}

function getPickupKind(state) {
  const weapon = WEAPONS[state.currentWeapon];
  const ammo = state.weaponAmmo[state.currentWeapon];
  const weights = Object.entries(PICKUP_TYPES).map(([kind, pickup]) => {
    let weight = pickup.dropWeight;
    if (kind === "health" && state.player.hp < state.player.maxHp * 0.5) {
      weight *= LOW_HEALTH_WEIGHT_MULTIPLIER;
    }
    if (kind === "ammo") {
      if (ammo.reserve === Infinity) {
        weight *= INFINITE_AMMO_WEIGHT_MULTIPLIER;
      } else if (
        ammo.mag <= weapon.magSize * 0.3
        || ammo.reserve <= weapon.maxReserve * 0.25
      ) {
        weight *= LOW_AMMO_WEIGHT_MULTIPLIER;
      }
    }
    return [kind, weight];
  });
  const totalWeight = weights.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = state.rng() * totalWeight;
  for (const [kind, weight] of weights) {
    roll -= weight;
    if (roll < 0) return kind;
  }
  return weights[weights.length - 1][0];
}

function findFreePickupSpot(state) {
  const margin = PICKUP_WALL_MARGIN;
  for (let attempt = 0; attempt < PICKUP_SPAWN_ATTEMPTS; attempt++) {
    const candidate = {
      x: margin + state.rng() * (state.arena.width - margin * 2),
      y: margin + state.rng() * (state.arena.height - margin * 2),
      r: PICKUP_RADIUS,
    };
    if (circlesOverlap(candidate, state.player)) continue;
    if (state.enemies.some((enemy) => circlesOverlap(candidate, enemy))) continue;
    if (state.pickups.some((pickup) => circlesOverlap(candidate, pickup))) continue;
    if (state.obstacles.some((obstacle) => circleRectOverlap(candidate, obstacle))) continue;
    return candidate;
  }
  return null;
}

function spawnRandomPickup(state) {
  const spot = findFreePickupSpot(state);
  if (spot) createPickup(state, getPickupKind(state), spot.x, spot.y);
}

function dropPickup(state, enemy) {
  const chance = ENEMY_DROP_CHANCE[enemy.type] || 0;
  if (state.rng() < chance) {
    createPickup(state, getPickupKind(state), enemy.x, enemy.y);
  }
}

function damagePlayerFromEnemy(state, damage, events) {
  if (state.damageSoundCooldown <= 0) {
    events.push({ type: "player_hit" });
    state.damageSoundCooldown = 0.42;
  }
  damagePlayer(state, damage);
}

function findZonePosition(state, radius) {
  const zone = state.zone;
  const maxRadius = Math.max(0, zone.radius - radius);
  let position = { x: zone.x, y: zone.y };
  for (let attempt = 0; attempt < 30; attempt++) {
    const angle = state.rng() * Math.PI * 2;
    const distance = Math.sqrt(state.rng()) * maxRadius;
    position = {
      x: Math.min(state.arena.width - radius, Math.max(radius, zone.x + Math.cos(angle) * distance)),
      y: Math.min(state.arena.height - radius, Math.max(radius, zone.y + Math.sin(angle) * distance)),
    };
    if (!state.obstacles.some((obstacle) => circleRectOverlap({ ...position, r: radius }, obstacle))) {
      return position;
    }
  }
  return position;
}

function activateZone(state) {
  if (state.zone.active) return;
  state.zone = createZoneState(state.arena, true);
}

function prepareNextZone(state) {
  const zone = state.zone;
  const nextRadius = Math.hypot(state.arena.width / 2, state.arena.height / 2)
    * ZONE_PHASES.radii[zone.phase];
  const maxShift = Math.max(0, zone.radius - nextRadius);
  const angle = state.rng() * Math.PI * 2;
  const distance = Math.sqrt(state.rng()) * maxShift;
  zone.nextX = zone.x + Math.cos(angle) * distance;
  zone.nextY = zone.y + Math.sin(angle) * distance;
  zone.targetRadius = nextRadius;
  zone.phaseState = "warning";
  zone.timer = ZONE_PHASES.warningDuration;
}

function updateZone(state, dt, events) {
  const zone = state.zone;
  if (!zone.active) return;

  if (zone.phaseState === "safe") {
    if (zone.phase >= ZONE_PHASES.radii.length) {
      zone.timer = 0;
    } else {
      zone.timer -= dt;
    }
    if (zone.timer <= 0 && zone.phase < ZONE_PHASES.radii.length) {
      prepareNextZone(state);
      events.push({ type: "zone_warning", phase: zone.phase + 1 });
    }
  } else if (zone.phaseState === "warning") {
    zone.timer -= dt;
    if (zone.timer <= 0) {
      zone.phaseState = "shrinking";
      zone.shrinkElapsed = 0;
      zone.startX = zone.x;
      zone.startY = zone.y;
      zone.startRadius = zone.radius;
      events.push({ type: "zone_shrinking", phase: zone.phase + 1 });
    }
  } else {
    zone.shrinkElapsed += dt;
    const progress = Math.min(1, zone.shrinkElapsed / ZONE_PHASES.shrinkDuration);
    const smooth = progress * progress * (3 - 2 * progress);
    zone.x = zone.startX + (zone.nextX - zone.startX) * smooth;
    zone.y = zone.startY + (zone.nextY - zone.startY) * smooth;
    zone.radius = zone.startRadius + (zone.targetRadius - zone.startRadius) * smooth;
    if (progress === 1) {
      zone.phase++;
      zone.phaseReached = Math.max(zone.phaseReached, zone.phase);
      zone.damagePerSecond = ZONE_PHASES.damagePerSecond[
        Math.min(zone.phase - 1, ZONE_PHASES.damagePerSecond.length - 1)
      ];
      zone.phaseState = "safe";
      zone.timer = ZONE_PHASES.interval;
      events.push({ type: "zone_phase", phase: zone.phase });
    }
  }

  zone.outside = Math.hypot(state.player.x - zone.x, state.player.y - zone.y) > zone.radius;
  if (zone.outside) damagePlayerFromEnemy(state, zone.damagePerSecond * dt, events);
}

function appendSpawnedEnemies(state, spawnedEnemies) {
  if (state.zone.active) {
    for (const enemy of spawnedEnemies) {
      const distance = Math.hypot(enemy.x - state.zone.x, enemy.y - state.zone.y);
      if (distance + enemy.r > state.zone.radius) {
        const position = findZonePosition(state, enemy.r);
        enemy.x = position.x;
        enemy.y = position.y;
      }
    }
  }
  state.enemies.push(...spawnedEnemies);
}

function registerEnemyDeath(state, enemy, events, killedBy, spawnedEnemies, explosions) {
  if (enemy.defeated) return;
  enemy.defeated = true;
  enemy.hp = 0;
  state.score += enemy.score;
  state.kills++;
  burst(state, enemy.x, enemy.y, enemy.color, 12);
  if (enemy.type === "tank") {
    state.hitStopTimer = Math.max(state.hitStopTimer, TANK_KILL_HIT_STOP);
  }
  if (enemy.explosionRadius) state.cameraShake = Math.max(state.cameraShake, 9);
  dropPickup(state, enemy);
  events.push({ type: "enemy_killed" });
  events.push({
    type: "enemyKilledBy",
    enemyType: enemy.type,
    killedBy,
  });
  const onDeath = TYPES[enemy.type].onDeath;
  if (onDeath) spawnedEnemies.push(...onDeath(enemy));
  if (enemy.explosionRadius) explosions.push(enemy);
}

function damageEnemy(state, enemy, damage, events, killedBy, spawnedEnemies, explosions) {
  if (enemy.hp <= 0) return;
  enemy.hp -= damage;
  enemy.flash = 0.08;
  if (
    !Number.isFinite(enemy.lastDamageNumberTime)
    || state.time - enemy.lastDamageNumberTime >= DAMAGE_NUMBER_INTERVAL
  ) {
    addFloatingText(state, enemy.x, enemy.y - enemy.r, `${Math.ceil(damage)}`, "#ffd166", 0.7);
    enemy.lastDamageNumberTime = state.time;
  }
  if (enemy.hp <= 0) {
    registerEnemyDeath(state, enemy, events, killedBy, spawnedEnemies, explosions);
  }
}

function resolveBomberExplosions(state, explosions, events, spawnedEnemies) {
  for (let index = 0; index < explosions.length; index++) {
    const bomber = explosions[index];
    if (bomber.exploded) continue;
    bomber.exploded = true;
    state.cameraShake = Math.max(state.cameraShake, 10);
    const blast = { x: bomber.x, y: bomber.y, r: bomber.explosionRadius };
    if (circlesOverlap(state.player, blast)) {
      damagePlayerFromEnemy(state, bomber.explosionDamage, events);
    }
    for (const enemy of state.enemies) {
      if (enemy !== bomber && enemy.hp > 0 && circlesOverlap(enemy, blast)) {
        damageEnemy(
          state,
          enemy,
          bomber.explosionDamage,
          events,
          "bomber",
          spawnedEnemies,
          explosions,
        );
      }
    }
  }
}

function refillCurrentWeapon(state) {
  const weapon = WEAPONS[state.currentWeapon];
  const ammo = state.weaponAmmo[state.currentWeapon];
  if (weapon.maxReserve === Infinity) return 0;
  const refill = Math.ceil(weapon.maxReserve * PICKUP_TYPES.ammo.reserveRefillFraction);
  const nextReserve = Math.min(weapon.maxReserve, ammo.reserve + refill);
  const gained = nextReserve - ammo.reserve;
  ammo.reserve = nextReserve;
  return gained;
}

function grantWeaponFromCrate(state, events) {
  const unowned = WEAPON_ORDER.filter((id) => !state.weapons.includes(id));
  if (unowned.length === 0) return false;
  const weapon = unowned[Math.floor(state.rng() * unowned.length)];
  state.weapons.push(weapon);
  state.weaponNotice = WEAPONS[weapon].name;
  state.weaponNoticeTimer = WEAPON_UNLOCK_NOTICE_DURATION;
  events.push({ type: "weapon_unlocked", weapon });
  return true;
}

function applyPickup(state, pickup, events) {
  const definition = PICKUP_TYPES[pickup.kind];
  let text;
  if (pickup.kind === "health") {
    state.player.hp = Math.min(
      state.player.maxHp,
      state.player.hp + definition.healthRestore,
    );
    text = `+${definition.healthRestore} HP`;
  } else if (pickup.kind === "ammo") {
    const gained = refillCurrentWeapon(state);
    text = gained > 0 ? `+${gained} AMMO` : "AMMO FULL";
  } else if (pickup.kind === "weaponCrate") {
    const unlocked = grantWeaponFromCrate(state, events);
    if (!unlocked) {
      const gained = refillCurrentWeapon(state);
      text = gained > 0 ? `+${gained} AMMO` : "AMMO FULL";
    } else {
      text = `${state.weaponNotice.toUpperCase()} UNLOCKED`;
    }
  } else if (pickup.kind === "shield") {
    state.powerups.shield.damageRemaining = definition.damageCapacity;
    state.powerups.shield.timeLeft = definition.duration;
    text = "SHIELD";
  } else {
    state.powerups.speed.timeLeft = definition.duration;
    text = "SPEED";
  }

  burst(state, pickup.x, pickup.y, definition.color, PICKUP_PARTICLE_COUNT);
  addFloatingText(state, pickup.x, pickup.y, text, definition.color);
  state.pickupFlash = pickup.kind;
  state.pickupFlashTimer = PICKUP_FLASH_DURATION;
  events.push({ type: "pickup", kind: pickup.kind });
}

function updatePowerups(state, dt) {
  state.powerups.shield.timeLeft = Math.max(0, state.powerups.shield.timeLeft - dt);
  state.powerups.speed.timeLeft = Math.max(0, state.powerups.speed.timeLeft - dt);
  if (state.powerups.shield.timeLeft === 0) {
    state.powerups.shield.damageRemaining = 0;
  }
  state.pickupFlashTimer = Math.max(0, state.pickupFlashTimer - dt);
  if (state.pickupFlashTimer === 0) state.pickupFlash = null;
}

function damagePlayer(state, damage) {
  const shield = state.powerups.shield;
  if (shield.timeLeft > 0 && shield.damageRemaining > 0) {
    const absorbed = Math.min(damage, shield.damageRemaining);
    shield.damageRemaining -= absorbed;
    damage -= absorbed;
    if (shield.damageRemaining === 0) shield.timeLeft = 0;
  }
  state.player.hp -= damage;
  state.player.hurt = 0.15;
  state.cameraShake = Math.max(state.cameraShake, 5);
}

function updatePickups(state, dt, events) {
  state.pickups = state.pickups.filter((pickup) => {
    pickup.age += dt;
    pickup.life -= dt;
    if (pickup.life <= 0) return false;
    if (circlesOverlap(state.player, pickup)) {
      applyPickup(state, pickup, events);
      return false;
    }
    return true;
  });
  state.floatingTexts = state.floatingTexts.filter((text) => {
    text.y -= PICKUP_TEXT_RISE_SPEED * dt;
    text.life -= dt;
    return text.life > 0;
  });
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

function scaledEnemy(state, type) {
  const definition = TYPES[type];
  const difficulty = state.levelConfig.difficulty;
  return createEnemy(type, 0, 0, {
    hp: Math.max(1, Math.ceil(definition.hp * difficulty.hp)),
    speed: definition.speed * difficulty.speed,
  });
}

function findBossPosition(state) {
  if (state.zone.active) return findZonePosition(state, TYPES.boss.r);
  const candidates = [
    { x: state.arena.width - 80, y: 82 },
    { x: 80, y: 82 },
    { x: state.arena.width - 80, y: state.arena.height - 82 },
    { x: 80, y: state.arena.height - 82 },
  ];
  return candidates.find((candidate) =>
    !state.obstacles.some((obstacle) => circleRectOverlap({ ...candidate, r: TYPES.boss.r }, obstacle))
  ) || candidates[0];
}

function beginWave(state, events) {
  const wave = state.levelConfig.waves[state.waveIndex];
  if (wave.boss && state.level >= 4) activateZone(state);
  state.wavePhase = "active";
  state.waveCountdown = 0;
  state.spawnQueue = [];
  state.spawnTimer = 0;
  if (wave.boss) {
    const position = findBossPosition(state);
    const boss = scaledEnemy(state, state.levelConfig.bossType);
    boss.x = position.x;
    boss.y = position.y;
    state.enemies.push(boss);
  } else {
    for (const entry of wave.enemies) {
      const count = Math.ceil(entry.count * state.levelConfig.difficulty.spawnCount);
      for (let index = 0; index < count; index++) state.spawnQueue.push(entry.type);
    }
  }
  events.push({ type: "wave_started", wave: state.waveIndex + 1 });
}

function updateLevelFlow(state, dt, events) {
  if (state.levelComplete || state.over) return;
  if (state.wavePhase === "incoming") {
    state.waveCountdown -= dt;
    if (state.waveCountdown <= 0) beginWave(state, events);
    return;
  }

  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const type = state.spawnQueue.shift();
      const enemy = scaledEnemy(state, type);
      const spawned = findEnemySpawn(state, type);
      enemy.x = spawned.x;
      enemy.y = spawned.y;
      state.enemies.push(enemy);
      state.spawnTimer = 0.55;
    }
  }

  if (state.spawnQueue.length === 0 && state.enemies.length === 0) {
    if (state.waveIndex === state.levelConfig.waves.length - 1) {
      state.levelComplete = true;
      events.push({ type: "level_complete" });
      return;
    }
    state.waveIndex++;
    state.wavePhase = "incoming";
    state.waveCountdown = 5;
    spawnRandomPickup(state);
    events.push({ type: "wave_breather", wave: state.waveIndex + 1 });
  }
}

function findEnemySpawn(state, type) {
  const radius = TYPES[type].r;
  if (state.zone.active) return findZonePosition(state, radius);
  let position = { x: radius + 1, y: radius + 1 };
  for (let attempt = 0; attempt < 30; attempt++) {
    const angle = state.rng() * Math.PI * 2;
    const distance = 320 + state.rng() * 160;
    position = {
      x: Math.min(state.arena.width - radius, Math.max(radius, state.player.x + Math.cos(angle) * distance)),
      y: Math.min(state.arena.height - radius, Math.max(radius, state.player.y + Math.sin(angle) * distance)),
    };
    if (
      Math.hypot(position.x - state.player.x, position.y - state.player.y) > 280
      && !state.obstacles.some((obstacle) => circleRectOverlap({ ...position, r: radius }, obstacle))
    ) return position;
  }
  return position;
}

export function updateGame(state, input, dt) {
  const events = [];
  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    return events;
  }
  const player = state.player;
  state.time += dt;
  updatePowerups(state, dt);
  state.damageSoundCooldown = Math.max(0, state.damageSoundCooldown - dt);
  state.switchCooldown = Math.max(0, state.switchCooldown - dt);
  state.weaponNoticeTimer = Math.max(0, state.weaponNoticeTimer - dt);
  if (state.weaponNoticeTimer === 0) state.weaponNotice = null;
  state.mouse.x = input.aimX;
  state.mouse.y = input.aimY;
  state.firing = input.firing;
  const speedMultiplier = state.powerups.speed.timeLeft > 0
    ? PICKUP_TYPES.speed.speedMultiplier
    : 1;
  updatePlayer(
    player,
    input.moveX,
    input.moveY,
    dt,
    state.arena,
    speedMultiplier,
    state.obstacles,
  );
  updateZone(state, dt, events);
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

  updateLevelFlow(state, dt, events);
  state.pickupSpawnTimer -= dt;
  if (state.pickupSpawnTimer <= 0) {
    spawnRandomPickup(state);
    state.pickupSpawnTimer += PICKUP_SPAWN_INTERVAL;
  }

  state.bullets = state.bullets.filter((bullet) => {
    const previousX = bullet.x;
    const previousY = bullet.y;
    return updateBullet(bullet, dt, state.arena)
      && !state.obstacles.some((obstacle) =>
        segmentIntersectsRect(previousX, previousY, bullet.x, bullet.y, obstacle, bullet.r)
      );
  });
  const spawnedEnemies = [];
  const explosions = [];
  const enemyContext = {
    time: state.time,
    arena: state.arena,
    enemyBullets: state.enemyBullets,
    spawnedEnemies,
    rng: state.rng,
  };
  for (const enemy of state.enemies) {
    const previousX = enemy.x;
    const previousY = enemy.y;
    updateEnemy(enemy, player, dt, enemyContext);
    const nextX = enemy.x;
    const nextY = enemy.y;
    enemy.x = previousX;
    enemy.y = previousY;
    moveCircleWithObstacles(
      enemy,
      nextX - previousX,
      nextY - previousY,
      state.obstacles,
      state.arena,
    );
  }
  appendSpawnedEnemies(state, spawnedEnemies);
  spawnedEnemies.length = 0;
  separateEnemies(state.enemies, dt, state.arena);
  for (const enemy of state.enemies) {
    for (const obstacle of state.obstacles) {
      if (circleRectOverlap(enemy, obstacle)) moveCircleWithObstacles(enemy, 0, 0, [obstacle], state.arena);
    }
  }
  for (const enemy of state.enemies) {
    if (circlesOverlap(enemy, { x: player.x, y: player.y, r: player.r })) {
      if (enemy.explosionRadius) {
        registerEnemyDeath(
          state,
          enemy,
          events,
          "contact",
          spawnedEnemies,
          explosions,
        );
      } else {
        damagePlayerFromEnemy(state, enemy.damage * dt, events);
      }
    }
  }
  resolveBomberExplosions(state, explosions, events, spawnedEnemies);
  appendSpawnedEnemies(state, spawnedEnemies);
  spawnedEnemies.length = 0;

  state.enemyBullets = state.enemyBullets.filter((bullet) => {
    const previousX = bullet.x;
    const previousY = bullet.y;
    if (!updateEnemyBullet(bullet, dt, state.arena)) return false;
    if (state.obstacles.some((obstacle) =>
      segmentIntersectsRect(previousX, previousY, bullet.x, bullet.y, obstacle, bullet.r)
    )) return false;
    if (circlesOverlap(bullet, player)) {
      damagePlayerFromEnemy(state, bullet.damage, events);
      return false;
    }
    return true;
  });

  const bulletExplosions = [];
  for (const bullet of state.bullets) {
    for (const enemy of state.enemies) {
      if (
        enemy.hp > 0
        && bullet.life > 0
        && !bullet.hitEnemies.includes(enemy)
        && circlesOverlap(bullet, enemy)
      ) {
        bullet.hitEnemies.push(enemy);
        if (bulletHitsFrontShield(enemy, bullet)) {
          enemy.shieldFlash = 0.12;
          bullet.life = 0;
          burst(state, bullet.x, bullet.y, enemy.shieldColor, 4);
          continue;
        }
        bullet.hitsRemaining--;
        if (bullet.hitsRemaining <= 0) bullet.life = 0;
        burst(state, bullet.x, bullet.y, enemy.color, 4);
        damageEnemy(
          state,
          enemy,
          bullet.damage,
          events,
          "player",
          spawnedEnemies,
          bulletExplosions,
        );
        if (enemy.hp > 0) events.push({ type: "enemy_hit" });
      }
    }
  }
  resolveBomberExplosions(state, bulletExplosions, events, spawnedEnemies);
  appendSpawnedEnemies(state, spawnedEnemies);
  state.bullets = state.bullets.filter((bullet) => bullet.life > 0);
  state.enemies = state.enemies.filter((enemy) => enemy.hp > 0);
  updatePickups(state, dt, events);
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
    pickupFlash: state.pickupFlash,
    pickupFlashTimer: state.pickupFlashTimer,
    activePowerups: ["shield", "speed"]
      .filter((id) => state.powerups[id].timeLeft > 0)
      .map((id) => ({
        id,
        name: PICKUP_TYPES[id].name,
        icon: PICKUP_TYPES[id].hudIcon,
        color: PICKUP_TYPES[id].color,
        timeLeft: state.powerups[id].timeLeft,
        duration: PICKUP_TYPES[id].duration,
      })),
    kills: state.kills,
    score: state.score,
    time: state.time,
    enemies: state.enemies.length,
    fps: state.fps,
    level: state.level,
    levelName: state.levelConfig.name,
    wave: state.waveIndex + 1,
    totalWaves: state.levelConfig.waves.length,
    wavePhase: state.wavePhase,
    waveCountdown: Math.max(0, state.waveCountdown),
    levelGoal: state.levelConfig.goal,
    zone: {
      active: state.zone.active,
      enabledByMode: state.zoneSurvival,
      x: state.zone.x,
      y: state.zone.y,
      radius: state.zone.radius,
      targetRadius: state.zone.targetRadius,
      nextX: state.zone.nextX,
      nextY: state.zone.nextY,
      phase: state.zone.phase,
      phaseReached: state.zone.phaseReached,
      phaseState: state.zone.phaseState,
      timer: state.zone.timer,
      damagePerSecond: state.zone.damagePerSecond,
      outside: state.zone.outside,
    },
  };
}
