/**
 * Lightweight Web Audio API sound effects for Practice Game Mode.
 * No external mp3 files required; fails silently if audio is blocked/unavailable.
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {
      // Ignore autoplay restriction errors
    });
  }
  return sharedCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delaySec = 0,
  endFreq?: number
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignore sound playback errors
  }
}

export function playGameSound(
  kind: 'correct' | 'combo' | 'wrong' | 'lifeline' | 'boost' | 'finish' | 'gameover',
  enabled: boolean
): void {
  if (!enabled) return;
  switch (kind) {
    case 'correct':
      playTone(523.25, 0.14, 'triangle', 0.09, 0);
      playTone(659.25, 0.2, 'triangle', 0.09, 0.07);
      break;
    case 'combo':
      playTone(523.25, 0.11, 'triangle', 0.09, 0);
      playTone(659.25, 0.11, 'triangle', 0.09, 0.06);
      playTone(783.99, 0.14, 'triangle', 0.1, 0.12);
      playTone(1046.5, 0.24, 'sine', 0.09, 0.18);
      break;
    case 'wrong':
      playTone(260, 0.18, 'sawtooth', 0.055, 0, 180);
      playTone(195, 0.26, 'sawtooth', 0.055, 0.12, 145);
      break;
    case 'lifeline':
      playTone(440, 0.12, 'sine', 0.08, 0, 880);
      playTone(880, 0.16, 'sine', 0.07, 0.09, 1320);
      break;
    case 'boost':
      playTone(320, 0.22, 'triangle', 0.08, 0, 760);
      playTone(640, 0.18, 'sine', 0.07, 0.12, 1120);
      break;
    case 'finish':
      playTone(523.25, 0.14, 'triangle', 0.09, 0);
      playTone(659.25, 0.14, 'triangle', 0.09, 0.1);
      playTone(783.99, 0.14, 'triangle', 0.09, 0.2);
      playTone(1046.5, 0.36, 'triangle', 0.11, 0.3);
      break;
    case 'gameover':
      playTone(330, 0.22, 'triangle', 0.08, 0);
      playTone(293.66, 0.22, 'triangle', 0.08, 0.16);
      playTone(246.94, 0.35, 'triangle', 0.08, 0.32);
      break;
  }
}

export const GAME_SOUND_STORAGE_KEY = 'diem10_practice_game_sound_v1';

export function readGameSoundPreference(): boolean {
  try {
    const raw = localStorage.getItem(GAME_SOUND_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function writeGameSoundPreference(enabled: boolean): void {
  try {
    localStorage.setItem(GAME_SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage error
  }
}
