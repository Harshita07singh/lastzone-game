import { useEffect, useRef } from 'react'

// Calls callback(dt) every frame (dt in seconds) while `running` is true.
export default function useGameLoop(callback, running) {
  const cb = useRef(callback)
  cb.current = callback
  useEffect(() => {
    if (!running) return
    let id
    let last = performance.now()
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05) // cap to avoid huge jumps
      last = now
      cb.current(dt)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [running])
}
