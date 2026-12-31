import { useEffect, useState } from 'react'
import MainMenu from './components/MainMenu'
import GameCanvas from './components/GameCanvas'
import GameHUD from './components/GameHUD'
import PauseMenu from './components/PauseMenu'
import GameOver from './components/GameOver'
import LevelComplete from './components/LevelComplete'
import LevelSelect from './components/LevelSelect'
import { setAudioSettings, unlockAudio } from './game/audio'
import { DEFAULT_WEAPON, STARTING_WEAPONS, WEAPON_ORDER, WEAPONS } from './game/weapons'
import { LEVELS } from './game/levels'

const EMPTY_HUD = {
  hp: 100,
  maxHp: 100,
  ammo: WEAPONS[DEFAULT_WEAPON].magSize,
  reserveAmmo: WEAPONS[DEFAULT_WEAPON].reserveAmmo,
  magSize: WEAPONS[DEFAULT_WEAPON].magSize,
  reloading: false,
  reloadProgress: 0,
  weaponId: DEFAULT_WEAPON,
  weaponName: WEAPONS[DEFAULT_WEAPON].name,
  weaponColor: WEAPONS[DEFAULT_WEAPON].color,
  weapons: WEAPON_ORDER.map((id, index) => ({
    id,
    name: WEAPONS[id].name,
    color: WEAPONS[id].color,
    slot: index + 1,
    owned: STARTING_WEAPONS.includes(id),
    selected: id === DEFAULT_WEAPON,
  })),
  switchCooldown: 0,
  weaponNotice: null,
  pickupFlash: null,
  pickupFlashTimer: 0,
  activePowerups: [],
  kills: 0,
  score: 0,
  time: 0,
  fps: 0,
  enemies: 0,
  level: 1,
  levelName: LEVELS[0].name,
  wave: 1,
  totalWaves: LEVELS[0].waves.length,
  wavePhase: 'incoming',
  waveCountdown: 5,
  levelGoal: LEVELS[0].goal,
  zone: { active: false },
}
const BEST_SCORE_KEY = 'last-zone-best-score'
const PROGRESS_KEY = 'lastzone_progress'
const SETTINGS_KEY = 'lastzone_settings'

function defaultSettings() {
  return {
    volume: 0.65,
    muted: false,
    screenShake: true,
    showFps: false,
    reducedEffects: Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    highContrastAim: false,
  }
}

function readSettings() {
  const defaults = defaultSettings()
  const saved = window.localStorage.getItem(SETTINGS_KEY)
  if (!saved) return defaults

  let parsed
  try {
    parsed = JSON.parse(saved)
  } catch (error) {
    console.warn('Invalid LAST ZONE settings; using defaults.', error)
    return defaults
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    console.warn('Invalid LAST ZONE settings; using defaults.')
    return defaults
  }
  return {
    volume: Number.isFinite(parsed.volume) ? Math.max(0, Math.min(1, parsed.volume)) : defaults.volume,
    muted: typeof parsed.muted === 'boolean' ? parsed.muted : defaults.muted,
    screenShake: typeof parsed.screenShake === 'boolean' ? parsed.screenShake : defaults.screenShake,
    showFps: typeof parsed.showFps === 'boolean' ? parsed.showFps : defaults.showFps,
    reducedEffects: typeof parsed.reducedEffects === 'boolean' ? parsed.reducedEffects : defaults.reducedEffects,
    highContrastAim: typeof parsed.highContrastAim === 'boolean' ? parsed.highContrastAim : defaults.highContrastAim,
  }
}

function readBestScore() {
  const score = Number(window.localStorage.getItem(BEST_SCORE_KEY))
  return Number.isFinite(score) && score > 0 ? score : 0
}

function readUnlockedLevel() {
  const saved = Number(window.localStorage.getItem(PROGRESS_KEY))
  return Number.isInteger(saved) ? Math.max(1, Math.min(LEVELS.length, saved)) : 1
}

export default function App() {
  const [screen, setScreen] = useState('menu') // menu | levelselect | playing | paused | gameover | levelcomplete
  const [gameId, setGameId] = useState(0)      // changing this restarts the game
  const [selectedLevel, setSelectedLevel] = useState(1)
  const [hud, setHud] = useState(EMPTY_HUD)
  const [result, setResult] = useState(null)
  const [best, setBest] = useState(readBestScore)
  const [newBest, setNewBest] = useState(false)
  const [unlockedLevel, setUnlockedLevel] = useState(readUnlockedLevel)
  const [zoneSurvival, setZoneSurvival] = useState(false)
  const [settings, setSettings] = useState(readSettings)

  const start = (level = selectedLevel) => {
    unlockAudio()
    setSelectedLevel(level)
    setHud({
      ...EMPTY_HUD,
      level,
      levelName: LEVELS[level - 1].name,
      totalWaves: LEVELS[level - 1].waves.length,
      levelGoal: LEVELS[level - 1].goal,
      zone: { active: zoneSurvival },
    })
    setGameId((id) => id + 1)
    setScreen('playing')
  }
  const updateSettings = (key, value) => setSettings((current) => ({ ...current, [key]: value }))
  const gameOver = (r) => {
    setResult(r)
    setNewBest(r.score > best)
    const updatedBest = Math.max(best, r.score)
    if (updatedBest > best) {
      window.localStorage.setItem(BEST_SCORE_KEY, String(updatedBest))
      setBest(updatedBest)
    }
    setScreen('gameover')
  }
  const levelComplete = (r) => {
    setResult(r)
    const nextUnlocked = Math.min(LEVELS.length, Math.max(unlockedLevel, r.level + 1))
    if (nextUnlocked !== unlockedLevel) {
      window.localStorage.setItem(PROGRESS_KEY, String(nextUnlocked))
      setUnlockedLevel(nextUnlocked)
    }
    setScreen('levelcomplete')
  }

  // Esc / P toggles pause
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Escape' && e.code !== 'KeyP') return
      setScreen((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    setAudioSettings(settings)
  }, [settings])

  if (screen === 'menu') return <MainMenu onStart={() => start(1)} onLevelSelect={() => setScreen('levelselect')} unlockedLevel={unlockedLevel} zoneSurvival={zoneSurvival} onToggleZoneSurvival={() => setZoneSurvival((enabled) => !enabled)} best={best} settings={settings} onSettingsChange={updateSettings} />
  if (screen === 'levelselect') return <LevelSelect unlockedLevel={unlockedLevel} onSelect={start} onBack={() => setScreen('menu')} />

  return (
    <div className="game-wrap">
      <GameHUD hud={hud} best={best} settings={settings} onPause={() => setScreen('paused')} />
      <div className="stage">
        <GameCanvas key={gameId} level={selectedLevel} zoneSurvival={zoneSurvival} settings={settings} paused={screen !== 'playing'} onHud={setHud} onGameOver={gameOver} onLevelComplete={levelComplete} highContrastAim={settings.highContrastAim} />
        {screen === 'paused' && (
            <PauseMenu onResume={() => setScreen('playing')} onRestart={() => start(selectedLevel)} onQuit={() => setScreen('menu')} settings={settings} onSettingsChange={updateSettings} />
        )}
        {screen === 'gameover' && (
          <GameOver result={result} best={best} newBest={newBest} onRestart={() => start(selectedLevel)} onQuit={() => setScreen('menu')} />
        )}
        {screen === 'levelcomplete' && result && (
          <LevelComplete
            result={result}
            isFinal={result.level >= LEVELS.length}
            onContinue={() => result.level >= LEVELS.length ? setScreen('menu') : start(result.level + 1)}
            onLevelSelect={() => setScreen('levelselect')}
          />
        )}
      </div>
    </div>
  )
}
