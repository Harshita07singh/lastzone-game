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

function drawEnemy(ctx, enemy, image) {
  const scale = enemy.type === "tank" ? 1.4 : enemy.type === "runner" ? .78 : 1;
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
  ctx.fillStyle = "#cb7087";
  ctx.fillRect(-3 * scale, -enemy.r * 1.2, 6 * scale, 6 * scale);
  ctx.restore();
  if (enemy.hp < enemy.maxHp) {
    ctx.fillStyle = "#1d271b";
    ctx.fillRect(enemy.x - enemy.r, enemy.y - enemy.r - 9, enemy.r * 2, 4);
    ctx.fillStyle = "#cb7087";
    ctx.fillRect(enemy.x - enemy.r, enemy.y - enemy.r - 9, enemy.r * 2 * (enemy.hp / enemy.maxHp), 4);
  }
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

export function drawGame(ctx, state, assets) {
  const width = state.arena.width;
  const height = state.arena.height;
  const background = assets.background;

  if (background.complete && background.naturalWidth > 0) {
    const sourceRatio = background.naturalWidth / background.naturalHeight;
    const targetRatio = width / height;
    let sx = 0;
    let sy = 0;
    let sw = background.naturalWidth;
    let sh = background.naturalHeight;
    if (sourceRatio > targetRatio) {
      sw = background.naturalHeight * targetRatio;
      sx = (background.naturalWidth - sw) / 2;
    } else {
      sh = background.naturalWidth / targetRatio;
      sy = (background.naturalHeight - sh) / 2;
    }
    ctx.drawImage(background, sx, sy, sw, sh, 0, 0, width, height);
  } else {
    ctx.fillStyle = "#455230";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.fillStyle = "rgba(40, 51, 31, .12)";
  ctx.fillRect(0, 0, width, height);
  drawEnvironment(ctx, width, height);

  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / 0.4);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  state.bullets.forEach((bullet) => drawBullet(ctx, bullet));
  state.enemies.forEach((enemy) => drawEnemy(ctx, enemy, assets.enemy));
  drawPlayer(ctx, state.player, state.angle, state.muzzle, assets.player);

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
}
