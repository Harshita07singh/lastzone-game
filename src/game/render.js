import {
  PICKUP_BLINK_DURATION,
  PICKUP_BOB_AMPLITUDE,
  PICKUP_BOB_SPEED,
  PICKUP_GLOW_BASE,
  PICKUP_GLOW_RANGE,
  PICKUP_GLOW_SPEED,
  PICKUP_TYPES,
} from "./pickups.js";
import { TYPES } from "./enemy.js";
import { ZONE_PHASES } from "./zone.js";

const CAMERA_SHAKE_DECAY = 0.82;
const CAMERA_SHAKE_FREQUENCY = 42;

function drawObstacles(ctx, obstacles) {
  for (const obstacle of obstacles) {
    const { x, y, width, height, type } = obstacle;
    ctx.save();
    ctx.fillStyle = "rgba(18, 24, 16, .55)";
    ctx.fillRect(x + 4, y + height - 1, width, 8);
    if (type === "sandbags") {
      ctx.fillStyle = "#6b6244";
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = "#99845a";
      const bagWidth = Math.max(12, Math.min(20, width / 4));
      for (let offset = 2; offset < width - 4; offset += bagWidth) {
        ctx.fillRect(x + offset, y + 3, Math.min(bagWidth - 2, width - offset - 2), height * .38);
        ctx.fillRect(x + offset + bagWidth / 2, y + height * .5, Math.min(bagWidth - 2, width - offset - 2), height * .38);
      }
      ctx.strokeStyle = "#403b2c";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, width, height);
    } else if (type === "crate") {
      ctx.fillStyle = "#28331f";
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = "#5b6940";
      ctx.fillRect(x + 4, y + 4, width - 8, height - 8);
      ctx.strokeStyle = "#cb7087";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 6);
      ctx.lineTo(x + width - 6, y + height - 6);
      ctx.moveTo(x + width - 6, y + 6);
      ctx.lineTo(x + 6, y + height - 6);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#28331f";
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = "#5b6940";
      for (let offset = 3; offset < width - 4; offset += 20) {
        ctx.fillRect(x + offset, y + 3, Math.min(16, width - offset - 3), height - 6);
      }
      ctx.strokeStyle = "#1d271b";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, width, height);
    }
    ctx.restore();
  }
}

function drawWaveStatus(ctx, state, width) {
  if (state.wavePhase !== "incoming") return;
  const wave = state.levelConfig.waves[state.waveIndex];
  const label = wave.boss ? "BOSS WAVE INCOMING" : `WAVE ${state.waveIndex + 1} INCOMING`;
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(29, 39, 27, .82)";
  ctx.fillRect(width / 2 - 170, 52, 340, 66);
  ctx.strokeStyle = "#edbeca";
  ctx.lineWidth = 2;
  ctx.strokeRect(width / 2 - 170, 52, 340, 66);
  ctx.fillStyle = "#ffd6dc";
  ctx.font = "900 17px ui-monospace, 'Courier New', monospace";
  ctx.fillText(label, width / 2, 78);
  ctx.fillStyle = "#edbeca";
  ctx.font = "700 13px ui-monospace, 'Courier New', monospace";
  ctx.fillText(`DEPLOYING IN ${Math.ceil(state.waveCountdown)}`, width / 2, 101);
  ctx.restore();
}

function drawZoneOverlay(ctx, state, width, height) {
  const zone = state.zone;
  if (!zone.active) return;

  ctx.save();
  ctx.fillStyle = `rgba(3, 5, 6, ${ZONE_PHASES.outsideShadeAlpha})`;
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "#ff8a24";
  ctx.lineWidth = ZONE_PHASES.ringWidth;
  ctx.shadowColor = "#ff7a1a";
  ctx.shadowBlur = state.settings && state.settings.reducedEffects ? 0 : ZONE_PHASES.ringGlow;
  ctx.beginPath();
  ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
  ctx.stroke();
  if (zone.phaseState === "warning") {
    const pulse = ZONE_PHASES.warningPulseMin
      + ((Math.sin(state.time * ZONE_PHASES.warningPulseSpeed) + 1) / 2)
        * ZONE_PHASES.warningPulseRange;
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = "#ff3028";
    ctx.lineWidth = ZONE_PHASES.warningRingWidth;
    ctx.shadowColor = "#ff3028";
    ctx.beginPath();
    ctx.arc(zone.nextX, zone.nextY, zone.targetRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(zone.nextX, zone.nextY, zone.targetRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  if (zone.phaseState === "warning") {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(29, 10, 10, .88)";
    ctx.fillRect(
      width / 2 - ZONE_PHASES.warningBannerWidth / 2,
      ZONE_PHASES.warningBannerY,
      ZONE_PHASES.warningBannerWidth,
      ZONE_PHASES.warningBannerHeight,
    );
    ctx.strokeStyle = "#ff3028";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      width / 2 - ZONE_PHASES.warningBannerWidth / 2,
      ZONE_PHASES.warningBannerY,
      ZONE_PHASES.warningBannerWidth,
      ZONE_PHASES.warningBannerHeight,
    );
    ctx.fillStyle = "#ffd6dc";
    ctx.font = "900 16px ui-monospace, 'Courier New', monospace";
    ctx.fillText("ZONE SHRINKING", width / 2, ZONE_PHASES.warningTextY);
    ctx.restore();
  }

  if (zone.outside) {
    const pulse = ZONE_PHASES.outsidePulseAlpha
      * (ZONE_PHASES.outsidePulseBase
        + ZONE_PHASES.outsidePulseRange * Math.sin(state.time * ZONE_PHASES.outsidePulseSpeed));
    const gradient = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * ZONE_PHASES.outsideGradientInner,
      width / 2,
      height / 2,
      Math.max(width, height) * ZONE_PHASES.outsideGradientOuter,
    );
    gradient.addColorStop(0, "rgba(255, 0, 0, 0)");
    gradient.addColorStop(1, `rgba(255, 20, 25, ${pulse})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.fillStyle = "#ff3028";
    ctx.font = "900 16px ui-monospace, 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = "#1d271b";
    ctx.shadowBlur = 5;
    ctx.fillText("OUTSIDE ZONE", width / 2, height - ZONE_PHASES.outsideTextBottom);
    ctx.restore();
  }
}

export function drawMiniMap(ctx, state) {
  const width = ZONE_PHASES.minimapWidth;
  const height = ZONE_PHASES.minimapHeight;
  const scaleX = width / state.arena.width;
  const scaleY = height / state.arena.height;
  const dot = (entity, radius, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(entity.x * scaleX, entity.y * scaleY, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(16, 23, 16, .9)";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#edbeca";
  ctx.lineWidth = 1;
  ctx.strokeRect(
    ZONE_PHASES.minimapPadding,
    ZONE_PHASES.minimapPadding,
    width - ZONE_PHASES.minimapPadding * 2,
    height - ZONE_PHASES.minimapPadding * 2,
  );
  if (state.zone.active) {
    ctx.strokeStyle = "#ff8a24";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(
      state.zone.x * scaleX,
      state.zone.y * scaleY,
      state.zone.radius * scaleX,
      state.zone.radius * scaleY,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  state.pickups.forEach((pickup) =>
    dot(pickup, ZONE_PHASES.minimapPickupRadius, "#ffbf4a")
  );
  state.enemies.forEach((enemy) =>
    dot(enemy, ZONE_PHASES.minimapEnemyRadius, "#ff6d22")
  );
  dot(state.player, ZONE_PHASES.minimapPlayerRadius, "#ffd6dc");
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

function drawBullet(ctx, bullet) {
  ctx.save();
  ctx.strokeStyle = bullet.color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(bullet.x, bullet.y);
  ctx.lineTo(bullet.x - bullet.vx * 0.02, bullet.y - bullet.vy * 0.02);
  ctx.stroke();
  ctx.fillStyle = "#ffd6dc";
  ctx.fillRect(bullet.x - 2, bullet.y - 2, 4, 4);
  ctx.restore();
}

function drawLegacyEnemy(ctx, enemy, image) {
  const scale = { grunt: 1, runner: .78, tank: 1.4 }[enemy.shape];
  const size = enemy.r * 2.7 * scale;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.fillStyle = "rgba(29, 39, 27, 0.45)";
  ctx.fillRect(-size * .34, size * .2, size * .76, size * .22);
  if (image.complete && image.naturalWidth > 0) {
    ctx.filter = enemy.flash > 0 ? "brightness(1.7) saturate(.8)" : "brightness(.78) saturate(.65)";
    ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.filter = "none";
  } else {
    ctx.fillStyle = "#455230";
    ctx.fillRect(-11 * scale, -8 * scale, 22 * scale, 20 * scale);
    ctx.fillStyle = "#cb7087";
    ctx.fillRect(-5 * scale, -13 * scale, 11 * scale, 8 * scale);
  }
  ctx.fillStyle = enemy.color;
  ctx.fillRect(-3 * scale, -enemy.r * 1.2, 6 * scale, 6 * scale);
  if (enemy.type === "runner") {
    ctx.fillRect(-size * .42, -2, 6, 4);
    ctx.fillRect(-size * .32, -6, 4, 3);
  } else if (enemy.type === "tank") {
    ctx.strokeStyle = enemy.color;
    ctx.lineWidth = 3;
    ctx.strokeRect(-size * .34, -size * .3, size * .68, size * .6);
  }
  ctx.restore();
}

function drawSpitter(ctx, enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.angle);
  ctx.fillStyle = enemy.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, enemy.r, enemy.r * .75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffb54a";
  ctx.fillRect(enemy.r * .35, -4, enemy.r + 6, 8);
  ctx.fillStyle = "#b8ff5a";
  ctx.fillRect(enemy.r + 4, -2, 5, 4);
  ctx.restore();
}

function drawBomber(ctx, enemy, time) {
  ctx.save();
  if (enemy.warning) {
    ctx.globalAlpha = .25 + (Math.sin(time * 12) + 1) * .2;
    ctx.strokeStyle = "#ff3b30";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.explosionRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.translate(enemy.x, enemy.y);
  ctx.fillStyle = enemy.warning && Math.sin(time * 12) > 0 ? "#ff3b30" : enemy.color;
  ctx.beginPath();
  for (let point = 0; point < 12; point++) {
    const angle = (point * Math.PI) / 6;
    const radius = point % 2 === 0 ? enemy.r : enemy.r * .72;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1d271b";
  ctx.beginPath();
  ctx.arc(0, 0, enemy.r * .38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSplitter(ctx, enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = enemy.color;
  ctx.fillRect(-enemy.r * .72, -enemy.r * .72, enemy.r * 1.44, enemy.r * 1.44);
  ctx.fillStyle = "#ffbd4a";
  ctx.fillRect(-2, -enemy.r * .65, 4, enemy.r * 1.3);
  ctx.fillRect(-enemy.r * .65, -2, enemy.r * 1.3, 4);
  ctx.restore();
}

function drawShielded(ctx, enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.fillStyle = enemy.color;
  ctx.beginPath();
  ctx.moveTo(-enemy.r, -enemy.r * .55);
  ctx.lineTo(-enemy.r * .4, -enemy.r);
  ctx.lineTo(enemy.r * .65, -enemy.r * .82);
  ctx.lineTo(enemy.r, 0);
  ctx.lineTo(enemy.r * .65, enemy.r * .82);
  ctx.lineTo(-enemy.r * .4, enemy.r);
  ctx.lineTo(-enemy.r, enemy.r * .55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const halfArc = (TYPES.shielded.shieldArcDegrees * Math.PI) / 360;
  ctx.save();
  ctx.globalAlpha = enemy.shieldFlash > 0 ? 1 : .8;
  ctx.strokeStyle = enemy.shieldFlash > 0 ? "#ffffff" : enemy.shieldColor;
  ctx.lineWidth = enemy.shieldFlash > 0 ? 5 : 4;
  ctx.shadowColor = enemy.shieldColor;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, enemy.r + 5, enemy.angle - halfArc, enemy.angle + halfArc);
  ctx.stroke();
  ctx.restore();
}

function drawBoss(ctx, enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.angle);
  ctx.fillStyle = enemy.color;
  ctx.beginPath();
  for (let point = 0; point < 16; point++) {
    const angle = (point * Math.PI) / 8;
    const radius = point % 2 === 0 ? enemy.r : enemy.r * .78;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1d271b";
  ctx.beginPath();
  ctx.arc(0, 0, enemy.r * .48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffbf4a";
  ctx.fillRect(enemy.r * .2, -5, enemy.r * .7, 10);
  ctx.restore();
}

const ENEMY_DRAWERS = {
  grunt: drawLegacyEnemy,
  runner: drawLegacyEnemy,
  tank: drawLegacyEnemy,
  spitter: drawSpitter,
  bomber: drawBomber,
  splitter: drawSplitter,
  shielded: drawShielded,
  boss: drawBoss,
};

function drawEnemy(ctx, enemy, image, time) {
  ENEMY_DRAWERS[enemy.shape](ctx, enemy, image, time);
  if (enemy.hp < enemy.maxHp && enemy.shape !== "boss") {
    ctx.fillStyle = "#1d271b";
    ctx.fillRect(enemy.x - enemy.r, enemy.y - enemy.r - 9, enemy.r * 2, 4);
    ctx.fillStyle = enemy.color;
    ctx.fillRect(enemy.x - enemy.r, enemy.y - enemy.r - 9, enemy.r * 2 * (enemy.hp / enemy.maxHp), 4);
  }
}

function drawEnemyBullet(ctx, bullet) {
  ctx.save();
  ctx.fillStyle = bullet.color;
  ctx.shadowColor = bullet.color;
  ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.arc(bullet.x, bullet.y, bullet.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBossHealthBar(ctx, boss, width) {
  const barWidth = Math.min(width - 48, 560);
  const left = (width - barWidth) / 2;
  ctx.save();
  ctx.fillStyle = "#1d271b";
  ctx.fillRect(left, 12, barWidth, 14);
  ctx.fillStyle = boss.color;
  ctx.fillRect(left, 12, barWidth * Math.max(0, boss.hp / boss.maxHp), 14);
  ctx.strokeStyle = "#ffbf4a";
  ctx.lineWidth = 2;
  ctx.strokeRect(left, 12, barWidth, 14);
  ctx.fillStyle = "#ffd6dc";
  ctx.font = "700 11px ui-monospace, 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.fillText(`BOSS  PHASE ${boss.phase}`, width / 2, 39);
  ctx.restore();
}

function drawPlayer(ctx, player, angle, muzzle, image) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = "rgba(29, 39, 27, 0.42)";
  ctx.fillRect(-17, -10, 37, 26);
  ctx.rotate(angle + Math.PI / 4);
  if (image.complete && image.naturalWidth > 0) {
    const size = 48;
    ctx.filter = player.hurt > 0 ? "brightness(1.35) saturate(.7)" : "saturate(.72) sepia(.18)";
    ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.filter = "none";
    ctx.fillStyle = "#cb7087";
    ctx.fillRect(-8, 5, 7, 5);
  } else {
    ctx.fillStyle = player.hurt > 0 ? "#ffd6dc" : "#cb7087";
    ctx.fillRect(-9, -5, 20, 16);
    ctx.fillStyle = "#edbeca";
    ctx.fillRect(-5, -12, 11, 9);
    ctx.fillStyle = "#28331f";
    ctx.fillRect(5, -2, 17, 4);
  }
  if (muzzle > 0) {
    ctx.fillStyle = "#ffd6dc";
    ctx.fillRect(22, -3, 6, 6);
  }
  ctx.restore();
}

function drawMuzzleLight(ctx, player, angle, muzzle, settings) {
  if (muzzle <= 0 || settings.reducedEffects) return;
  const x = player.x + Math.cos(angle) * 28;
  const y = player.y + Math.sin(angle) * 28;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 42);
  glow.addColorStop(0, "rgba(255, 242, 174, .72)");
  glow.addColorStop(0.35, "rgba(255, 143, 45, .32)");
  glow.addColorStop(1, "rgba(255, 100, 25, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.fill();
}

const PICKUP_ICON_DRAWERS = {
  cross(ctx, color) {
    ctx.fillStyle = color;
    ctx.fillRect(-2, -7, 4, 14);
    ctx.fillRect(-7, -2, 14, 4);
  },
  crate(ctx, color) {
    ctx.fillStyle = color;
    ctx.fillRect(-7, -6, 14, 12);
    ctx.strokeStyle = "#1d271b";
    ctx.lineWidth = 2;
    ctx.strokeRect(-7, -6, 14, 12);
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(5, 4);
    ctx.moveTo(5, -4);
    ctx.lineTo(-5, 4);
    ctx.stroke();
  },
  shield(ctx, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, -5);
    ctx.lineTo(6, 3);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 3);
    ctx.lineTo(-7, -5);
    ctx.closePath();
    ctx.fill();
  },
  speed(ctx, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = "square";
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-7, 5);
    ctx.moveTo(0, -5);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 5);
    ctx.stroke();
  },
};

function drawPickup(ctx, pickup, time) {
  const definition = PICKUP_TYPES[pickup.kind];
  if (
    pickup.life <= PICKUP_BLINK_DURATION
    && Math.floor(time * PICKUP_GLOW_SPEED * 2) % 2 === 0
  ) return;

  const bob = Math.sin(time * PICKUP_BOB_SPEED + pickup.phase) * PICKUP_BOB_AMPLITUDE;
  const glow = PICKUP_GLOW_BASE + Math.sin(time * PICKUP_GLOW_SPEED + pickup.phase) * PICKUP_GLOW_RANGE;
  ctx.save();
  ctx.globalAlpha = glow;
  ctx.shadowColor = definition.color;
  ctx.shadowBlur = 4 + glow * 8;
  ctx.fillStyle = definition.color;
  ctx.beginPath();
  ctx.arc(pickup.x, pickup.y + bob, pickup.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#1d271b";
  ctx.beginPath();
  ctx.arc(pickup.x, pickup.y + bob, pickup.r * .66, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(pickup.x, pickup.y + bob);
  PICKUP_ICON_DRAWERS[definition.icon](ctx, definition.color);
  ctx.restore();
}

function drawShield(ctx, player, shield, time) {
  if (shield.timeLeft <= 0 || shield.damageRemaining <= 0) return;
  ctx.save();
  ctx.globalAlpha = .65 + Math.sin(time * PICKUP_GLOW_SPEED) * .2;
  ctx.strokeStyle = PICKUP_TYPES.shield.color;
  ctx.lineWidth = 3;
  ctx.shadowColor = PICKUP_TYPES.shield.color;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.r + 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFloatingText(ctx, floatingText) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, floatingText.life / floatingText.duration);
  ctx.fillStyle = floatingText.color;
  ctx.shadowColor = "#1d271b";
  ctx.shadowBlur = 3;
  ctx.font = "700 14px ui-monospace, 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.fillText(floatingText.text, floatingText.x, floatingText.y);
  ctx.restore();
}

export function drawGame(ctx, state, assets) {
  const width = state.arena.width;
  const height = state.arena.height;
  const background = assets.background;
  const shake = state.cameraShake;
  const settings = state.settings || {};
  ctx.save();
  if (shake > 0 && settings.screenShake !== false && !settings.reducedEffects) {
    ctx.translate(
      Math.sin(state.time * CAMERA_SHAKE_FREQUENCY) * shake,
      Math.cos(state.time * CAMERA_SHAKE_FREQUENCY * 0.73) * shake,
    );
  }

  if (background.complete && background.naturalWidth > 0) {
    const sourceRatio = background.naturalWidth / background.naturalHeight;
    const targetRatio = width / height;
    const crop = state.levelConfig.backgroundCrop;
    let sx = crop ? crop.x : 0;
    let sy = crop ? crop.y : 0;
    let sw = crop ? crop.width : background.naturalWidth;
    let sh = crop ? crop.height : background.naturalHeight;
    if (!crop && sourceRatio > targetRatio) {
      sw = background.naturalHeight * targetRatio;
      sx = (background.naturalWidth - sw) / 2;
    } else if (!crop) {
      sh = background.naturalWidth / targetRatio;
      sy = (background.naturalHeight - sh) / 2;
    }
    ctx.drawImage(background, sx, sy, sw, sh, 0, 0, width, height);
  } else {
    ctx.fillStyle = "#455230";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.fillStyle = state.levelConfig.tint;
  ctx.fillRect(0, 0, width, height);
  drawEnvironment(ctx, width, height);
  drawObstacles(ctx, state.obstacles);
  state.pickups.forEach((pickup) => drawPickup(ctx, pickup, state.time));

  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / 0.4);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  state.bullets.forEach((bullet) => drawBullet(ctx, bullet));
  state.enemyBullets.forEach((bullet) => drawEnemyBullet(ctx, bullet));
  state.enemies.forEach((enemy) => drawEnemy(ctx, enemy, assets.enemy, state.time));
  drawPlayer(ctx, state.player, state.angle, state.muzzle, assets.player);
  drawMuzzleLight(ctx, state.player, state.angle, state.muzzle, settings);
  drawShield(ctx, state.player, state.powerups.shield, state.time);

  const aim = assets.highContrastAim;
  ctx.strokeStyle = "#ffd6dc";
  ctx.lineWidth = aim ? 3 : 1.5;
  ctx.beginPath();
  ctx.arc(state.mouse.x, state.mouse.y, aim ? 12 : 9, 0, Math.PI * 2);
  ctx.moveTo(state.mouse.x - 14, state.mouse.y);
  ctx.lineTo(state.mouse.x + 14, state.mouse.y);
  ctx.moveTo(state.mouse.x, state.mouse.y - 14);
  ctx.lineTo(state.mouse.x, state.mouse.y + 14);
  ctx.stroke();
  state.floatingTexts.forEach((floatingText) => drawFloatingText(ctx, floatingText));
  const boss = state.enemies.find((enemy) => enemy.type === "boss");
  if (boss) drawBossHealthBar(ctx, boss, width);
  drawWaveStatus(ctx, state, width);
  drawZoneOverlay(ctx, state, width, height);
  ctx.restore();
  state.cameraShake = Math.max(0, state.cameraShake * CAMERA_SHAKE_DECAY);
  if (state.cameraShake < 0.1) state.cameraShake = 0;
}
