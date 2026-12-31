export default function FPSCounter({ fps, visible }) {
  if (!visible) return null;
  return <small className="fps-counter" aria-label={`${fps} frames per second`}>FPS {fps}</small>;
}
