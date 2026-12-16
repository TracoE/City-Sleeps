const SOUND_PREF_KEY = 'cdd_sound_enabled';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem(SOUND_PREF_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage errors
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundFx = {
  click() {
    playTone(520, 0.07, 'triangle', 0.05);
  },
  reveal() {
    playTone(220, 0.28, 'sine', 0.08, 0);
    playTone(330, 0.35, 'triangle', 0.06, 0.12);
  },
  nightfall() {
    playTone(293.66, 0.4, 'sine', 0.06, 0);
    playTone(220, 0.55, 'sine', 0.07, 0.18);
  },
  dawnShock() {
    playTone(146.83, 0.45, 'sawtooth', 0.05, 0);
    playTone(138.59, 0.5, 'sine', 0.08, 0.05);
  },
  saved() {
    playTone(392, 0.25, 'triangle', 0.07, 0);
    playTone(523.25, 0.35, 'triangle', 0.08, 0.12);
  },
  eliminated() {
    playTone(196, 0.3, 'triangle', 0.08, 0);
    playTone(130.81, 0.55, 'sine', 0.09, 0.18);
  },
  victory() {
    playTone(392, 0.2, 'triangle', 0.08, 0);
    playTone(493.88, 0.2, 'triangle', 0.08, 0.12);
    playTone(587.33, 0.25, 'triangle', 0.08, 0.24);
    playTone(783.99, 0.5, 'triangle', 0.09, 0.38);
  },
};
