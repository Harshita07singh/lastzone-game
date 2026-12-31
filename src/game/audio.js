let audioContext;
let masterGain;
let masterVolume = 0.65;
let muted = false;

const SOUNDS = {
  shoot: {
    pistol: [{ wave: "square", start: 190, end: 65, duration: 0.055, volume: 0.04 }],
    rifle: [{ wave: "sawtooth", start: 150, end: 75, duration: 0.07, volume: 0.035 }],
    shotgun: [
      { wave: "triangle", start: 115, end: 45, duration: 0.12, volume: 0.06 },
      { wave: "square", start: 260, end: 100, duration: 0.07, volume: 0.025, offset: 0.01 },
    ],
    smg: [{ wave: "square", start: 260, end: 100, duration: 0.04, volume: 0.025 }],
    sniper: [{ wave: "sine", start: 95, end: 38, duration: 0.18, volume: 0.07 }],
  },
  reload: [{ wave: "triangle", start: 170, end: 110, duration: 0.12, volume: 0.045 }],
  reloadComplete: [{ wave: "triangle", start: 390, end: 590, duration: 0.11, volume: 0.045 }],
  hit: [{ wave: "triangle", start: 420, end: 190, duration: 0.075, volume: 0.045 }],
  damage: [{ wave: "sawtooth", start: 120, end: 55, duration: 0.14, volume: 0.055 }],
  enemyDeath: [{ wave: "triangle", start: 620, end: 360, duration: 0.13, volume: 0.045 }],
  pickup: {
    health: [{ wave: "sine", start: 440, end: 760, duration: 0.14, volume: 0.04 }],
    ammo: [{ wave: "square", start: 260, end: 430, duration: 0.09, volume: 0.035 }],
    weaponCrate: [{ wave: "triangle", start: 340, end: 720, duration: 0.18, volume: 0.045 }],
    shield: [{ wave: "sine", start: 220, end: 520, duration: 0.2, volume: 0.04 }],
    speed: [{ wave: "square", start: 390, end: 680, duration: 0.12, volume: 0.035 }],
  },
  zoneWarning: [
    { wave: "sawtooth", start: 240, end: 180, duration: 0.22, volume: 0.055 },
    { wave: "sawtooth", start: 180, end: 120, duration: 0.25, volume: 0.055, offset: 0.24 },
  ],
  gameOver: [
    { wave: "triangle", start: 260, end: 190, duration: 0.22, volume: 0.05 },
    { wave: "triangle", start: 175, end: 95, duration: 0.3, volume: 0.05, offset: 0.2 },
  ],
};

function updateMasterGain() {
  if (!audioContext || !masterGain) return;
  const target = muted ? 0 : masterVolume;
  masterGain.gain.setTargetAtTime(target, audioContext.currentTime, 0.02);
}

export function setAudioSettings(settings) {
  masterVolume = Math.max(0, Math.min(1, Number(settings.volume) || 0));
  muted = settings.muted === true;
  updateMasterGain();
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;
  if (!audioContext) {
    audioContext = new AudioContextConstructor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = muted ? 0 : masterVolume;
    masterGain.connect(audioContext.destination);
  }
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.warn("Unable to resume game audio.", error);
    });
  }
}

export function playSound(name, variant) {
  if (!audioContext || audioContext.state !== "running" || muted || masterVolume <= 0) return;
  const sound = SOUNDS[name];
  const tones = Array.isArray(sound)
    ? sound
    : sound && (sound[variant] || sound.default);
  if (!tones) return;

  for (const tone of tones) {
    const startTime = audioContext.currentTime + (tone.offset || 0);
    const endTime = startTime + tone.duration;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.type = tone.wave;
    oscillator.frequency.setValueAtTime(tone.start, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(tone.end, endTime);
    volume.gain.setValueAtTime(0.0001, startTime);
    volume.gain.exponentialRampToValueAtTime(tone.volume, startTime + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(volume);
    volume.connect(masterGain);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  }
}
