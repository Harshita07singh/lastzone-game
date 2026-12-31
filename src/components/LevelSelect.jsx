import { LEVELS } from "../game/levels.js";

export default function LevelSelect({ unlockedLevel, onSelect, onBack }) {
  return (
    <div className="screen level-select">
      <p className="menu-mark">Field report // Campaign access</p>
      <h1 className="title">LEVEL<span> SELECT</span></h1>
      <p className="subtitle">Choose an unlocked deployment zone</p>
      <div className="level-grid">
        {LEVELS.map((level) => {
          const unlocked = level.id <= unlockedLevel;
          return (
            <button
              className={`level-card ${unlocked ? "" : "locked"}`}
              key={level.id}
              aria-disabled={!unlocked}
              onClick={() => {
                if (unlocked) onSelect(level.id);
              }}
            >
              <span className="level-card-number">ZONE {String(level.id).padStart(2, "0")}</span>
              <b>{unlocked ? level.name : "LOCKED"}</b>
              <small>{unlocked ? level.goal : `Complete level ${level.id - 1} to unlock`}</small>
            </button>
          );
        })}
      </div>
      <button className="btn ghost" onClick={onBack}>Main menu</button>
    </div>
  );
}
