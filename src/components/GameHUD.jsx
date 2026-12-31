import FPSCounter from "./FPSCounter";

export function formatTime(t) {
  const m = Math.floor(t / 60)
  const s = Math.floor(t % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function GameHUD({ hud, best, onPause, settings }) {
  const pct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))
  return (
    <header className={`hud ${hud.pickupFlashTimer > 0 ? 'pickup-flash' : ''}`} aria-label="Game status">
      <div className="hud-brand">
        <span className="brand-mark" aria-hidden="true">LZ</span>
        <span className="brand-name">
          LAST ZONE
          <small>LEVEL {hud.level} // WAVE {hud.wave}/{hud.totalWaves}</small>
          <FPSCounter fps={hud.fps} visible={settings && settings.showFps} />
        </span>
      </div>
      <div className="hud-block hud-health">
        <div className="hud-heading">
          <span className="hud-label">Vitality</span>
          <span className="hud-value">{Math.ceil(hud.hp)}<small> / {hud.maxHp}</small></span>
        </div>
        <div className="bar"><div className={`bar-fill ${pct < 30 ? 'low' : ''}`} style={{ width: `${pct}%` }} /></div>
      </div>
      <div className="hud-block hud-stat"><span className="hud-label">Score</span><span className="hud-value">{hud.score}</span></div>
      <div className="hud-block hud-stat"><span className="hud-label">Record</span><span className="hud-value">{Math.max(best, hud.score)}</span></div>
      <div className="hud-block hud-stat"><span className="hud-label">Eliminations</span><span className="hud-value">{hud.kills}</span></div>
      <div className="hud-block hud-stat hud-hostiles">
        <span className="hud-label">Hostiles</span>
        <span className="hud-value"><span className="hostile-mark" aria-hidden="true">▰</span>{hud.enemies}</span>
      </div>
      <div className="hud-block hud-stat"><span className="hud-label">Time</span><span className="hud-value">{formatTime(hud.time)}</span></div>
      <div className="hud-block hud-ammo">
        <div className="weapon-heading">
          <span className="hud-label" style={{ color: hud.weaponColor }}>{hud.weaponName}</span>
          <span className="weapon-status">{hud.switchCooldown > 0 ? 'SWITCHING' : hud.reloading ? 'RELOADING' : ''}</span>
        </div>
        <span className="hud-value accent">
          {hud.ammo} / {Number.isFinite(hud.reserveAmmo) ? hud.reserveAmmo : '∞'}
        </span>
        <div className="reload-track" aria-hidden="true">
          <div className="reload-fill" style={{ width: `${hud.reloading ? hud.reloadProgress * 100 : 0}%` }} />
        </div>
        <div className="weapon-slots" aria-label="Weapon slots">
          {hud.weapons.map((weapon) => (
            <span
              key={weapon.id}
              className={`weapon-slot ${weapon.owned ? 'owned' : ''} ${weapon.selected ? 'selected' : ''}`}
              style={{ '--weapon-color': weapon.color }}
              aria-label={`${weapon.name}, slot ${weapon.slot}${weapon.owned ? ', owned' : ', locked'}${weapon.selected ? ', selected' : ''}`}
              aria-current={weapon.selected ? 'true' : undefined}
            >{weapon.slot}</span>
          ))}
        </div>
        <div className="powerup-tray" aria-label="Active power-ups">
          {hud.activePowerups.map((powerup) => (
            <div className="powerup-indicator" key={powerup.id} aria-label={`${powerup.name}, ${Math.ceil(powerup.timeLeft)} seconds remaining`}>
              <span className="powerup-icon" style={{ color: powerup.color }}>{powerup.icon}</span>
              <span className="powerup-label">{powerup.name}</span>
              <span className="powerup-time">{Math.ceil(powerup.timeLeft)}s</span>
              <span className="powerup-countdown" aria-hidden="true">
                <span
                  style={{
                    width: `${Math.max(0, Math.min(100, (powerup.timeLeft / powerup.duration) * 100))}%`,
                    backgroundColor: powerup.color,
                  }}
                />
              </span>
            </div>
          ))}
        </div>
      </div>
      <button className="btn small hud-pause" onClick={onPause}><span aria-hidden="true">Ⅱ</span> Pause</button>
      {hud.weaponNotice && (
        <div className="weapon-notice" role="status">WEAPON UNLOCKED: {hud.weaponNotice}</div>
      )}
    </header>
  )
}
