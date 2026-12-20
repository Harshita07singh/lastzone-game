let audioContext;
let soundOn = true;

const SOUNDS = {
  shot: [{ wave: "square", start: 190, end: 65, duration: 0.055, volume: 0.022 }],
  hit: [{ wave: "triangle", start: 420, end: 190, duration: 0.075, volume: 0.035 }],
  elimination: [{ wave: "triangle", start: 620, end: 360, duration: 0.13, volume: 0.035 }],
  reload: [{ wave: "triangle", start: 170, end: 110, duration: 0.12, volume: 0.03 }],
  reloadComplete: [{ wave: "triangle", start: 390, end: 590, duration: 0.11, volume: 0.032 }],
  damage: [{ wave: "sawtooth", start: 120, end: 55, duration: 0.14, volume: 0.045 }],
  gameOver: [
    { wave: "triangle", start: 260, end: 190, duration: 0.22, volume: 0.04 },
    { wave: "triangle", start: 175, end: 95, duration: 0.3, volume: 0.04, offset: 0.2 },
  ],
};

export function setSoundOn(enabled) {
  soundOn = enabled;
}

export function unlockSound() {
  if (!soundOn || typeof window === "undefined") return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;
  if (!audioContext) audioContext = new AudioContextConstructor();
  if (audioContext.state === "suspended") audioContext.resume();
}

export function playSound(name) {
  if (!soundOn || !audioContext || audioContext.state !== "running") return;
  const tones = SOUNDS[name];
  if (!tones) return;

  for (const tone of tones) {
    const startTime = audioContext.currentTime + (tone.offset || 0);
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const endTime = startTime + tone.duration;
    oscillator.type = tone.wave;
    oscillator.frequency.setValueAtTime(tone.start, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(tone.end, endTime);
    volume.gain.setValueAtTime(0.0001, startTime);
    volume.gain.exponentialRampToValueAtTime(tone.volume, startTime + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  }
}
