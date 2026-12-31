import { useState } from "react";
import SettingsPanel from "./SettingsPanel";

export default function MainMenu({ onStart, onLevelSelect, unlockedLevel, zoneSurvival, onToggleZoneSurvival, best, settings, onSettingsChange }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <div className="screen menu">
      <p className="menu-mark">Field report // Sector 07</p>
      <h1 className="title">LAST<span>ZONE</span></h1>
      <p className="subtitle">A last stand in the overgrowth</p>
      <p className="touch-notice">Best played on desktop with keyboard and mouse</p>
      <button className="btn" onClick={onStart}>Deploy</button>
      <button className="btn ghost" onClick={onLevelSelect}>Level Select <small>UNLOCKED: {unlockedLevel}/5</small></button>
      <button className="btn ghost small" onClick={onToggleZoneSurvival} aria-pressed={zoneSurvival}>
        Zone survival: {zoneSurvival ? 'On' : 'Off'}
      </button>
      <button className="btn ghost small" onClick={() => setSettingsOpen(true)}>Settings</button>
      <p className="menu-mark">Field guide</p>
      <ul className="controls">
        <li><b>W A S D</b> or arrows: move</li>
        <li><b>Mouse</b>: aim &nbsp; <b>Click</b> or <b>Space</b>: shoot</li>
        <li><b>R</b>: reload &nbsp; <b>Esc</b> or <b>P</b>: pause</li>
      </ul>
      {best > 0 && <p className="best">Best score: {best}</p>}
      {settingsOpen && (
        <div className="settings-overlay">
          <SettingsPanel
            settings={settings}
            onChange={onSettingsChange}
            onClose={() => setSettingsOpen(false)}
          />
        </div>
      )}
    </div>
  )
}
