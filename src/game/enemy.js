import { ARENA } from "./player.js";

const SPEED_SCALE_PER_SECOND = 0.004;
const MAX_SPEED_SCALE = 0.8;
const SEPARATION_PADDING = 10;
const SEPARATION_STRENGTH = 8;

function playerVector(enemy, player) {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy) || 1;
  return { dx, dy, distance, angle: Math.atan2(dy, dx) };
}

function moveEnemy(enemy, x, y, speed, dt) {
  enemy.x += x * speed * dt;
  enemy.y += y * speed * dt;
}

function moveToward(enemy, player, dt, context, speed = enemy.speed) {
  const vector = playerVector(enemy, player);
  enemy.angle = vector.angle;
  const scale = 1 + Math.min(context.time * SPEED_SCALE_PER_SECOND, MAX_SPEED_SCALE);
  moveEnemy(enemy, vector.dx / vector.distance, vector.dy / vector.distance, speed * scale, dt);
  return vector;
}

function chaseBehavior(enemy, player, dt, context) {
  moveToward(enemy, player, dt, context);
}

function spitterBehavior(enemy, player, dt, context) {
  const vector = playerVector(enemy, player);
  enemy.angle = vector.angle;
  const scale = 1 + Math.min(context.time * SPEED_SCALE_PER_SECOND, MAX_SPEED_SCALE);
  if (vector.distance > enemy.keepDistance + enemy.distanceBuffer) {
    moveEnemy(enemy, vector.dx / vector.distance, vector.dy / vector.distance, enemy.speed * scale, dt);
  } else if (vector.distance < enemy.keepDistance - enemy.distanceBuffer) {
    moveEnemy(enemy, -vector.dx / vector.distance, -vector.dy / vector.distance, enemy.speed * scale, dt);
  }

  enemy.attackTimer -= dt;
  if (enemy.attackTimer <= 0 && vector.distance <= enemy.attackRange) {
    context.enemyBullets.push(
      createEnemyBullet(enemy.x, enemy.y, vector.angle, enemy),
    );
    enemy.attackTimer = enemy.attackInterval;
  }
}

function bomberBehavior(enemy, player, dt, context) {
  const vector = moveToward(enemy, player, dt, context);
  enemy.warning = vector.distance <= enemy.warningRange;
}

function shieldedBehavior(enemy, player, dt, context) {
  moveToward(enemy, player, dt, context);
}

function summonGrunts(enemy, context) {
  const startAngle = context.rng() * Math.PI * 2;
  for (let index = 0; index < enemy.summonCount; index++) {
    const angle = startAngle + (index * Math.PI * 2) / enemy.summonCount;
    const x = Math.min(context.arena.width - 20, Math.max(20, enemy.x + Math.cos(angle) * enemy.summonRadius));
    const y = Math.min(context.arena.height - 20, Math.max(20, enemy.y + Math.sin(angle) * enemy.summonRadius));
    context.spawnedEnemies.push(createEnemy("grunt", x, y));
  }
}

function bossBehavior(enemy, player, dt, context) {
  const vector = playerVector(enemy, player);
  enemy.angle = vector.angle;
  const healthRatio = enemy.hp / enemy.maxHp;
  const phase = healthRatio > 2 / 3 ? 1 : healthRatio > 1 / 3 ? 2 : 3;
  if (phase !== enemy.phase) {
    enemy.phase = phase;
    enemy.attackTimer = 0;
    enemy.summonTimer = enemy.summonInterval;
  }

  if (phase === 1) {
    if (enemy.isCharging) {
      moveEnemy(enemy, enemy.chargeX, enemy.chargeY, enemy.chargeSpeed, dt);
      enemy.chargeTimer -= dt;
      if (enemy.chargeTimer <= 0) enemy.isCharging = false;
      return;
    }
    moveToward(enemy, player, dt, context, enemy.speed * enemy.phaseOneSpeedScale);
    enemy.attackTimer -= dt;
    if (enemy.attackTimer <= 0) {
      enemy.chargeX = vector.dx / vector.distance;
      enemy.chargeY = vector.dy / vector.distance;
      enemy.chargeTimer = enemy.chargeDuration;
      enemy.attackTimer = enemy.chargeInterval;
      enemy.isCharging = true;
    }
    return;
  }

  if (phase === 2) {
    moveToward(enemy, player, dt, context, enemy.speed * enemy.phaseTwoSpeedScale);
    enemy.summonTimer -= dt;
    if (enemy.summonTimer <= 0) {
      summonGrunts(enemy, context);
      enemy.summonTimer = enemy.summonInterval;
    }
    return;
  }

  moveToward(enemy, player, dt, context, enemy.speed * enemy.phaseThreeSpeedScale);
  enemy.attackTimer -= dt;
  if (enemy.attackTimer <= 0) {
    for (let index = 0; index < enemy.radialBulletCount; index++) {
      const angle = enemy.radialOffset + (index * Math.PI * 2) / enemy.radialBulletCount;
      context.enemyBullets.push(
        createEnemyBullet(enemy.x, enemy.y, angle, enemy, {
          speed: enemy.radialBulletSpeed,
          damage: enemy.radialBulletDamage,
          life: enemy.radialBulletLife,
          radius: enemy.radialBulletRadius,
        }),
      );
    }
    enemy.radialOffset += enemy.radialRotation;
    enemy.attackTimer = enemy.radialInterval;
  }
}

export const TYPES = {
  grunt: {
    hp: 2,
    r: 14,
    speed: 70,
    damage: 15,
    score: 10,
    color: "#ff861f",
    shape: "grunt",
    behavior: chaseBehavior,
    spawnWeight: 1,
    unlockAt: 0,
    levelWeight: 0.08,
  },
  runner: {
    hp: 1,
    r: 10,
    speed: 135,
    damage: 10,
    score: 15,
    color: "#ffad42",
    shape: "runner",
    behavior: chaseBehavior,
    spawnWeight: 0.7,
    unlockAt: 15,
    levelWeight: 0.12,
  },
  tank: {
    hp: 6,
    r: 22,
    speed: 45,
    damage: 28,
    score: 40,
    color: "#e96b18",
    shape: "tank",
    behavior: chaseBehavior,
    spawnWeight: 0.35,
    unlockAt: 40,
    levelWeight: 0.14,
  },
  spitter: {
    hp: 2,
    r: 14,
    speed: 65,
    damage: 10,
    score: 25,
    color: "#ff9830",
    shape: "spitter",
    behavior: spitterBehavior,
    spawnWeight: 0.45,
    unlockAt: 30,
    levelWeight: 0.12,
    keepDistance: 250,
    distanceBuffer: 20,
    attackRange: 520,
    attackInterval: 2,
    projectileSpeed: 220,
    projectileDamage: 12,
    projectileLife: 4,
    projectileRadius: 5,
    projectileColor: "#b8ff5a",
  },
  bomber: {
    hp: 2,
    r: 15,
    speed: 115,
    damage: 0,
    score: 25,
    color: "#ff572e",
    shape: "bomber",
    behavior: bomberBehavior,
    spawnWeight: 0.4,
    unlockAt: 65,
    levelWeight: 0.14,
    warningRange: 150,
    explosionRadius: 70,
    explosionDamage: 35,
  },
  splitter: {
    hp: 4,
    r: 16,
    speed: 75,
    damage: 14,
    score: 30,
    color: "#ff781c",
    shape: "splitter",
    behavior: chaseBehavior,
    spawnWeight: 0.35,
    unlockAt: 105,
    levelWeight: 0.16,
    onDeath(enemy) {
      return [
        createEnemy("runner", enemy.x - enemy.splitOffset, enemy.y, {
          hp: enemy.splitRunnerHp,
          r: enemy.splitRunnerRadius,
          speed: enemy.splitRunnerSpeed,
          score: enemy.splitRunnerScore,
        }),
        createEnemy("runner", enemy.x + enemy.splitOffset, enemy.y, {
          hp: enemy.splitRunnerHp,
          r: enemy.splitRunnerRadius,
          speed: enemy.splitRunnerSpeed,
          score: enemy.splitRunnerScore,
        }),
      ];
    },
    splitOffset: 12,
    splitRunnerHp: 1,
    splitRunnerRadius: 7,
    splitRunnerSpeed: 165,
    splitRunnerScore: 5,
  },
  shielded: {
    hp: 5,
    r: 18,
    speed: 60,
    damage: 18,
    score: 40,
    color: "#ff9b32",
    shieldColor: "#49d6ff",
    shape: "shielded",
    behavior: shieldedBehavior,
    spawnWeight: 0.28,
    unlockAt: 145,
    levelWeight: 0.18,
    shieldArcDegrees: 150,
  },
  boss: {
    hp: 120,
    r: 42,
    speed: 62,
    damage: 35,
    score: 300,
    color: "#ff4f16",
    shape: "boss",
    behavior: bossBehavior,
    spawnWeight: 0,
    unlockAt: Infinity,
    spawnable: false,
    chargeSpeed: 340,
    chargeDuration: 0.65,
    chargeInterval: 2.8,
    phaseOneSpeedScale: 0.75,
    phaseTwoSpeedScale: 0.55,
    phaseThreeSpeedScale: 0.4,
    summonCount: 3,
    summonRadius: 60,
    summonInterval: 4,
    radialBulletCount: 14,
    radialBulletSpeed: 190,
    radialBulletDamage: 10,
    radialBulletLife: 5,
    radialBulletRadius: 6,
    radialInterval: 1.4,
    radialRotation: 0.18,
  },
};

export function createEnemy(type, x, y, overrides = {}) {
  const definition = { ...TYPES[type] };
  delete definition.behavior;
  delete definition.onDeath;
  const enemy = {
    ...definition,
    ...overrides,
    type,
    x,
    y,
    flash: 0,
    angle: 0,
    maxHp: overrides.hp ?? definition.hp,
    attackTimer: definition.attackInterval ?? definition.chargeInterval ?? 0,
    summonTimer: definition.summonInterval ?? 0,
    radialOffset: 0,
    phase: 1,
    isCharging: false,
    chargeTimer: 0,
    chargeX: 0,
    chargeY: 0,
    warning: false,
    shieldFlash: 0,
    exploded: false,
  };
  return enemy;
}

export function spawnEnemy(player, time, rng, arena = ARENA, level = 1) {
  const candidates = Object.entries(TYPES)
    .filter(([, type]) => type.spawnable !== false && type.unlockAt <= time)
    .map(([id, type]) => {
      const levelScale = Math.max(0, level - 1) * type.levelWeight;
      return [id, type.spawnWeight * (1 + levelScale)];
    });
  const totalWeight = candidates.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * totalWeight;
  let kind = candidates[candidates.length - 1][0];
  for (const [id, weight] of candidates) {
    roll -= weight;
    if (roll < 0) {
      kind = id;
      break;
    }
  }

  let x = 0;
  let y = 0;
  for (let attempt = 0; attempt < 12; attempt++) {
    const angle = rng() * Math.PI * 2;
    const distance = 320 + rng() * 160;
    x = Math.min(
      arena.width - 20,
      Math.max(20, player.x + Math.cos(angle) * distance),
    );
    y = Math.min(
      arena.height - 20,
      Math.max(20, player.y + Math.sin(angle) * distance),
    );
    if (Math.hypot(x - player.x, y - player.y) > 280) break;
  }
  return createEnemy(kind, x, y);
}

export function updateEnemy(enemy, player, dt, context) {
  TYPES[enemy.type].behavior(enemy, player, dt, context);
  enemy.flash = Math.max(0, enemy.flash - dt);
  enemy.shieldFlash = Math.max(0, enemy.shieldFlash - dt);
}

export function createEnemyBullet(x, y, angle, enemy, overrides = {}) {
  const speed = overrides.speed ?? enemy.projectileSpeed;
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: overrides.radius ?? enemy.projectileRadius,
    damage: overrides.damage ?? enemy.projectileDamage,
    life: overrides.life ?? enemy.projectileLife,
    color: enemy.projectileColor ?? enemy.color,
  };
}

export function updateEnemyBullet(bullet, dt, arena = ARENA) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  bullet.life -= dt;
  return bullet.life > 0
    && bullet.x > 0
    && bullet.x < arena.width
    && bullet.y > 0
    && bullet.y < arena.height;
}

export function bulletHitsFrontShield(enemy, bullet) {
  if (enemy.type !== "shielded") return false;
  const incomingAngle = Math.atan2(-bullet.vy, -bullet.vx);
  const angleDifference = Math.atan2(
    Math.sin(incomingAngle - enemy.angle),
    Math.cos(incomingAngle - enemy.angle),
  );
  const halfArc = (TYPES.shielded.shieldArcDegrees * Math.PI) / 360;
  return Math.abs(angleDifference) <= halfArc;
}

export function separateEnemies(enemies, dt, arena = ARENA) {
  const separationScale = Math.min(1, dt * SEPARATION_STRENGTH);
  for (let first = 0; first < enemies.length; first++) {
    const a = enemies[first];
    for (let second = first + 1; second < enemies.length; second++) {
      const b = enemies[second];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let distance = Math.hypot(dx, dy);
      const minimumDistance = a.r + b.r + SEPARATION_PADDING;
      if (distance >= minimumDistance) continue;
      if (distance === 0) {
        dx = 1;
        dy = 0;
        distance = 1;
      }
      const push = ((minimumDistance - distance) * separationScale) / 2;
      const moveX = (dx / distance) * push;
      const moveY = (dy / distance) * push;
      a.x -= moveX;
      a.y -= moveY;
      b.x += moveX;
      b.y += moveY;
    }
  }
  for (const enemy of enemies) {
    enemy.x = Math.min(arena.width - enemy.r, Math.max(enemy.r, enemy.x));
    enemy.y = Math.min(arena.height - enemy.r, Math.max(enemy.r, enemy.y));
  }
}
