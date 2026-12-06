import { logError } from './logger.mjs';

export function createAudio() {
  let context;
  async function unlock() {
    try {
      context ??= new AudioContext();
      await context.resume();
    } catch (error) { logError('audio', error); }
  }
  function tone(options) {
    if (!context || context.state !== 'running') return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = options.wave ?? 'triangle';
    oscillator.frequency.setValueAtTime(options.from, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(options.to, context.currentTime + options.duration);
    gain.gain.setValueAtTime(options.volume ?? 0.035, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + options.duration);
    oscillator.connect(gain); gain.connect(context.destination);
    oscillator.start(); oscillator.stop(context.currentTime + options.duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  return {
    unlock,
    consume(events) {
      const played = new Set();
      for (const event of events) {
        if (played.has(event.type)) continue;
        played.add(event.type);
        if (event.type === 'swing') tone({ from: 220, to: 45, duration: 0.16, wave: 'sawtooth', volume: 0.018 });
        if (event.type === 'hit') tone({ from: 95, to: 30, duration: 0.12, wave: 'square' });
        if (event.type === 'kill') tone({ from: 120, to: 40, duration: 0.2 });
        if (event.type === 'hurt') tone({ from: 70, to: 28, duration: 0.25, wave: 'sawtooth' });
        if (event.type === 'pickup') tone({ from: event.kind === 'gem' ? 800 : 650, to: 1100, duration: 0.1, wave: 'sine', volume: 0.018 });
        if (event.type === 'upgrade') tone({ from: 440, to: 880, duration: 0.5, wave: 'sine' });
      }
    },
  };
}
