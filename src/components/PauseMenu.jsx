export default function PauseMenu({ onResume, onRestart, onQuit, highContrastAim, onToggleAim, soundOn, onToggleSound }) {
  return (
    <div className="overlay">
      <div className="panel">
        <h2>Paused</h2>
        <button className="btn" onClick={onResume}>Resume</button>
        <button className="btn ghost" onClick={onRestart}>Restart</button>
        <button className="btn ghost" onClick={onToggleAim}>
          Aim: {highContrastAim ? 'High contrast' : 'Standard'}
        </button>
        <button className="btn ghost" onClick={onToggleSound} aria-pressed={soundOn}>
          Sound effects: {soundOn ? 'On' : 'Off'}
        </button>
        <button className="btn ghost" onClick={onQuit}>Main menu</button>
      </div>
    </div>
  )
}
