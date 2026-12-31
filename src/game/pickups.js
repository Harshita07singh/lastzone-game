export const PICKUP_RADIUS = 12;
export const PICKUP_LIFETIME = 15;
export const PICKUP_BLINK_DURATION = 3;
export const PICKUP_SPAWN_INTERVAL = 25;
export const PICKUP_WALL_MARGIN = 36;
export const PICKUP_SPAWN_ATTEMPTS = 20;
export const PICKUP_BOB_AMPLITUDE = 3;
export const PICKUP_BOB_SPEED = 3.2;
export const PICKUP_GLOW_BASE = 0.55;
export const PICKUP_GLOW_RANGE = 0.3;
export const PICKUP_GLOW_SPEED = 4;
export const PICKUP_TEXT_DURATION = 1.2;
export const PICKUP_TEXT_RISE_SPEED = 28;
export const PICKUP_PARTICLE_COUNT = 10;
export const PICKUP_FLASH_DURATION = 0.65;
export const LOW_AMMO_WEIGHT_MULTIPLIER = 3;
export const LOW_HEALTH_WEIGHT_MULTIPLIER = 3;
export const INFINITE_AMMO_WEIGHT_MULTIPLIER = 0.2;

export const ENEMY_DROP_CHANCE = {
  grunt: 0.08,
  runner: 0.06,
  tank: 0.3,
};

export const PICKUP_TYPES = {
  health: {
    name: "Health",
    color: "#39ff14",
    icon: "cross",
    dropWeight: 1,
    healthRestore: 25,
  },
  ammo: {
    name: "Ammo",
    color: "#ff7a1a",
    icon: "crate",
    dropWeight: 1,
    reserveRefillFraction: 0.5,
  },
  weaponCrate: {
    name: "Weapon crate",
    color: "#ffd166",
    icon: "crate",
    dropWeight: 0.7,
  },
  shield: {
    name: "Shield",
    color: "#42b8ff",
    icon: "shield",
    dropWeight: 0.8,
    damageCapacity: 30,
    duration: 10,
    hudIcon: "SH",
  },
  speed: {
    name: "Speed",
    color: "#8cff66",
    icon: "speed",
    dropWeight: 0.8,
    speedMultiplier: 1.3,
    duration: 8,
    hudIcon: "SPD",
  },
};
