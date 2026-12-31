import { formatTime } from "./GameHUD";

export default function LevelComplete({ result, isFinal, onContinue, onLevelSelect }) {
  return (
    <div className="overlay">
      <div className="panel">
        <p className="menu-mark">Zone {String(result.level).padStart(2, "0")} secured</p>
        <h2>Level Complete</h2>
        <p className="level-complete-name">{result.levelName}</p>
        <div className="stats">
          <div><span>Score</span><b>{result.score}</b></div>
          <div><span>Eliminations</span><b>{result.kills}</b></div>
          <div><span>Time</span><b>{formatTime(result.time)}</b></div>
          <div><span>Waves cleared</span><b>{result.wave}</b></div>
        </div>
        <button className="btn" onClick={onContinue}>{isFinal ? "Campaign complete" : "Continue"}</button>
        <button className="btn ghost" onClick={onLevelSelect}>Level select</button>
      </div>
    </div>
  );
}
