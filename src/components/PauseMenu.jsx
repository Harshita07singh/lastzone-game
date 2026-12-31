import { useState } from "react";
import SettingsPanel from "./SettingsPanel";

export default function PauseMenu({ onResume, onRestart, onQuit, settings, onSettingsChange }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <div className="overlay">
      {settingsOpen ? (
        <SettingsPanel
          settings={settings}
          onChange={onSettingsChange}
          onClose={() => setSettingsOpen(false)}
          closeLabel="Back to pause"
        />
      ) : (
        <div className="panel">
          <h2>Paused</h2>
          <button className="btn" onClick={onResume}>Resume</button>
          <button className="btn ghost" onClick={onRestart}>Restart</button>
          <button className="btn ghost" onClick={() => setSettingsOpen(true)}>Settings</button>
          <button className="btn ghost" onClick={onQuit}>Main menu</button>
        </div>
      )}
    </div>
  )
}
