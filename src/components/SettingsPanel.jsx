export default function SettingsPanel({ settings, onChange, onClose, closeLabel = "Close settings" }) {
  return (
    <div
      className="panel settings-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <h2 id="settings-title">Settings</h2>
      <label className="setting-row">
        <span>Master volume <b>{Math.round(settings.volume * 100)}%</b></span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={settings.volume}
          aria-label="Master volume"
          onChange={(event) => onChange("volume", Number(event.target.value))}
        />
      </label>
      <label className="setting-check">
        <input type="checkbox" checked={settings.muted} onChange={(event) => onChange("muted", event.target.checked)} />
        Mute audio
      </label>
      <label className="setting-check">
        <input type="checkbox" checked={settings.screenShake} onChange={(event) => onChange("screenShake", event.target.checked)} />
        Screen shake
      </label>
      <label className="setting-check">
        <input type="checkbox" checked={settings.showFps} onChange={(event) => onChange("showFps", event.target.checked)} />
        Show FPS
      </label>
      <label className="setting-check">
        <input type="checkbox" checked={settings.reducedEffects} onChange={(event) => onChange("reducedEffects", event.target.checked)} />
        Reduced effects
      </label>
      <label className="setting-check">
        <input type="checkbox" checked={settings.highContrastAim} onChange={(event) => onChange("highContrastAim", event.target.checked)} />
        High-contrast aim
      </label>
      <button className="btn ghost" onClick={onClose}>{closeLabel}</button>
    </div>
  );
}
