// Short sounds, made on the spot so there is nothing to download. None of them gives a secret away.
import { store } from './connection.ts';

export type Sound = 'turn' | 'hurry' | 'vote' | 'liberal' | 'fascist' | 'out' | 'won' | 'lost' | 'chat';

/** Notes as [pitch in Hz, start, length], in seconds. */
const TUNES: Record<Sound, { wave: OscillatorType; volume: number; notes: [number, number, number][] }> = {
  turn: { wave: 'triangle', volume: 0.35, notes: [[659, 0, 0.14], [880, 0.13, 0.3]] },
  hurry: { wave: 'square', volume: 0.08, notes: [[880, 0, 0.08], [880, 0.16, 0.08], [880, 0.32, 0.08]] },
  vote: { wave: 'triangle', volume: 0.2, notes: [[392, 0, 0.1], [523, 0.09, 0.16]] },
  liberal: { wave: 'triangle', volume: 0.3, notes: [[523, 0, 0.16], [659, 0.12, 0.16], [784, 0.24, 0.36]] },
  fascist: { wave: 'sawtooth', volume: 0.12, notes: [[220, 0, 0.2], [208, 0.18, 0.2], [165, 0.36, 0.5]] },
  out: { wave: 'sawtooth', volume: 0.12, notes: [[330, 0, 0.12], [110, 0.14, 0.6]] },
  won: { wave: 'triangle', volume: 0.3, notes: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.5]] },
  lost: { wave: 'triangle', volume: 0.25, notes: [[392, 0, 0.22], [349, 0.2, 0.22], [294, 0.4, 0.5]] },
  chat: { wave: 'sine', volume: 0.15, notes: [[740, 0, 0.08]] },
};

let context: AudioContext | null = null;

export const isSoundOn = (): boolean => store.get<boolean>('sound') ?? true;

export function setSound(on: boolean): void {
  store.set('sound', on);
  if (on) play('turn');
}

export function play(sound: Sound): void {
  if (!isSoundOn() || context?.state !== 'running') return;
  const { wave, volume, notes } = TUNES[sound];
  for (const [pitch, start, length] of notes) {
    const from = context.currentTime + 0.02 + start;
    const oscillator = new OscillatorNode(context, { type: wave, frequency: pitch });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0, from);
    gain.gain.linearRampToValueAtTime(volume, from + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, from + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(from);
    oscillator.stop(from + length);
  }
}

/** Browsers allow sound only after a touch, and phones stop it again when the page is hidden. */
export function prepareSound(): void {
  const wake = () => {
    if (!isSoundOn()) return;
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume().catch(() => {});
  };
  document.addEventListener('pointerup', wake);
  document.addEventListener('keydown', wake);
}
