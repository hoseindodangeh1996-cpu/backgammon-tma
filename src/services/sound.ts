import { useAppStore } from '@/store/appStore';

export type SoundName = 'tap' | 'roll' | 'move' | 'hit' | 'win' | 'lose' | 'warn';

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  c: AudioContext,
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  endFreq?: number,
): void {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

function noise(
  c: AudioContext,
  start: number,
  dur: number,
  vol: number,
  centerFreq: number,
): void {
  const length = Math.max(1, Math.floor(c.sampleRate * dur));
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = centerFreq;
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(start);
}

/** Short game sounds made with code (no audio files needed). */
export function playSound(name: SoundName): void {
  if (!useAppStore.getState().soundEnabled) return;
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime;

  switch (name) {
    case 'tap':
      tone(c, 880, t, 0.05, 'sine', 0.12);
      break;
    case 'roll':
      for (let i = 0; i < 6; i++) noise(c, t + i * 0.07, 0.05, 0.3, 2200);
      break;
    case 'move':
      tone(c, 220, t, 0.12, 'triangle', 0.35, 110);
      noise(c, t, 0.03, 0.2, 1500);
      break;
    case 'hit':
      tone(c, 140, t, 0.22, 'sawtooth', 0.3, 60);
      noise(c, t, 0.15, 0.3, 900);
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone(c, f, t + i * 0.12, 0.25, 'triangle', 0.25),
      );
      break;
    case 'lose':
      [392, 329.63, 261.63].forEach((f, i) =>
        tone(c, f, t + i * 0.18, 0.3, 'sine', 0.25),
      );
      break;
    case 'warn':
      tone(c, 660, t, 0.12, 'square', 0.12);
      tone(c, 660, t + 0.18, 0.12, 'square', 0.12);
      break;
  }
}
