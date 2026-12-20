export default function MainMenu({ onStart, best, highContrastAim, onToggleAim, soundOn, onToggleSound }) {
  return (
    <div className="screen menu">
      <p className="menu-mark">Field report // Sector 07</p>
      <h1 className="title">LAST<span>ZONE</span></h1>
      <p className="subtitle">A last stand in the overgrowth</p>
      <button className="btn" onClick={onStart}>Deploy</button>
      <button className="btn ghost small" onClick={onToggleAim}>
        Settings: {highContrastAim ? 'High-contrast aim' : 'Standard aim'}
      </button>
      <button className="btn ghost small" onClick={onToggleSound} aria-pressed={soundOn}>
        Sound effects: {soundOn ? 'On' : 'Off'}
      </button>
      <p className="menu-mark">Field guide</p>
      <ul className="controls">
        <li><b>W A S D</b> or arrows: move</li>
        <li><b>Mouse</b>: aim &nbsp; <b>Click</b> or <b>Space</b>: shoot</li>
        <li><b>R</b>: reload &nbsp; <b>Esc</b> or <b>P</b>: pause</li>
      </ul>
      {best > 0 && <p className="best">Best score: {best}</p>}
    </div>
  )
}
