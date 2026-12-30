import { useEffect, useState } from 'react'
import MainMenu from './components/MainMenu'
import GameCanvas from './components/GameCanvas'
import GameHUD from './components/GameHUD'
import PauseMenu from './components/PauseMenu'
import GameOver from './components/GameOver'
import { setSoundOn, unlockSound } from './game/sound'
import { DEFAULT_WEAPON, STARTING_WEAPONS, WEAPON_ORDER, WEAPONS } from './game/weapons'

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
  kills: 0,
  score: 0,
  time: 0,
  enemies: 0,
}
const BEST_SCORE_KEY = 'last-zone-best-score'

function readBestScore() {
  const score = Number(window.localStorage.getItem(BEST_SCORE_KEY))
  return Number.isFinite(score) && score > 0 ? score : 0
}

export default function App() {
  const [screen, setScreen] = useState('menu') // menu | playing | paused | gameover
  const [gameId, setGameId] = useState(0)      // changing this restarts the game
  const [hud, setHud] = useState(EMPTY_HUD)
  const [result, setResult] = useState(null)
  const [best, setBest] = useState(readBestScore)
  const [newBest, setNewBest] = useState(false)
  const [highContrastAim, setHighContrastAim] = useState(false)
  const [soundOn, setSoundOnState] = useState(true)

  const start = () => { unlockSound(); setHud(EMPTY_HUD); setGameId((id) => id + 1); setScreen('playing') }
  const toggleAimContrast = () => setHighContrastAim((value) => !value)
  const toggleSound = () => setSoundOnState((value) => {
    const next = !value
    setSoundOn(next)
    return next
  })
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

  // Esc / P toggles pause
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Escape' && e.code !== 'KeyP') return
      setScreen((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (screen === 'menu') return <MainMenu onStart={start} best={best} highContrastAim={highContrastAim} onToggleAim={toggleAimContrast} soundOn={soundOn} onToggleSound={toggleSound} />

  return (
    <div className="game-wrap">
      <GameHUD hud={hud} best={best} onPause={() => setScreen('paused')} />
      <div className="stage">
        <GameCanvas key={gameId} paused={screen !== 'playing'} onHud={setHud} onGameOver={gameOver} highContrastAim={highContrastAim} />
        {screen === 'paused' && (
            <PauseMenu onResume={() => setScreen('playing')} onRestart={start} onQuit={() => setScreen('menu')} highContrastAim={highContrastAim} onToggleAim={toggleAimContrast} soundOn={soundOn} onToggleSound={toggleSound} />
        )}
        {screen === 'gameover' && (
          <GameOver result={result} best={best} newBest={newBest} onRestart={start} onQuit={() => setScreen('menu')} />
        )}
      </div>
    </div>
  )
}
