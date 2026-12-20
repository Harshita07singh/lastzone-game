export function formatTime(t) {
  const m = Math.floor(t / 60)
  const s = Math.floor(t % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function GameHUD({ hud, best, onPause }) {
  const pct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))
  return (
    <header className="hud" aria-label="Game status">
      <div className="hud-brand">
        <span className="brand-mark" aria-hidden="true">LZ</span>
        <span className="brand-name">LAST ZONE<small>FIELD OPS</small></span>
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
        <span className="hud-label">Magazine <i>/ reserve</i></span>
        <span className="hud-value accent">{hud.reloading ? 'Reloading' : `${hud.ammo} / ∞`}</span>
        <div className="reload-track" aria-hidden="true">
          <div className="reload-fill" style={{ width: `${hud.reloading ? hud.reloadProgress * 100 : 0}%` }} />
        </div>
      </div>
      <button className="btn small hud-pause" onClick={onPause}><span aria-hidden="true">Ⅱ</span> Pause</button>
    </header>
  )
}
