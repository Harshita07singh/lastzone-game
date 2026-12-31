import { formatTime } from './GameHUD'

export default function GameOver({ result, best, newBest, onRestart, onQuit }) {
  return (
    <div className="overlay">
      <div className="panel">
        <h2 className="danger">You were overrun</h2>
        {newBest && <p className="best">New session best!</p>}
        <div className="stats">
          <div><span>Score</span><b>{result.score}</b></div>
          <div><span>Eliminations</span><b>{result.kills}</b></div>
          <div><span>Survived</span><b>{formatTime(result.time)}</b></div>
          <div><span>Session best</span><b>{best}</b></div>
          <div><span>Zone phase reached</span><b>{result.zonePhaseReached || '—'}</b></div>
        </div>
        <button className="btn" onClick={onRestart}>Play again</button>
        <button className="btn ghost" onClick={onQuit}>Main menu</button>
      </div>
    </div>
  )
}
