let context: AudioContext | null = null;

type SoundKind = 'correct' | 'wrong' | 'finish' | 'click' | 'achievement';

const NOTES: Record<SoundKind, Array<[number, number, number]>> = {
  // [частота, задержка перед нотой, длительность] в секундах
  correct: [
    [660, 0, 0.08],
    [990, 0.07, 0.12],
  ],
  wrong: [
    [220, 0, 0.12],
    [165, 0.1, 0.18],
  ],
  finish: [
    [523, 0, 0.12],
    [659, 0.11, 0.12],
    [784, 0.22, 0.12],
    [1047, 0.33, 0.24],
  ],
  click: [[440, 0, 0.05]],
  achievement: [
    [880, 0, 0.09],
    [1175, 0.09, 0.16],
  ],
};

/** Короткие игровые сигналы через WebAudio, без внешних файлов. */
export function playSound(kind: SoundKind, enabled: boolean): void {
  if (!enabled) return;
  try {
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    context ??= new AudioCtor();
    if (context.state === 'suspended') void context.resume();
    const now = context.currentTime;
    for (const [frequency, delay, duration] of NOTES[kind]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = kind === 'wrong' ? 'sawtooth' : 'triangle';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(kind === 'wrong' ? 0.12 : 0.16, now + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now + delay);
      oscillator.stop(now + delay + duration + 0.02);
    }
  } catch {
    // Звук не критичен для игры — молча игнорируем любые ошибки WebAudio.
  }
}
