import { GAME } from '../config.mjs';
import { advanceClock, updateGame } from '../core/game.mjs';

/** Each session owns its clock, so pauses and new runs cannot inherit elapsed time. */
export function createSession(state) {
  let previousTime = null;
  let accumulator = 0;
  return {
    resetClock() { previousTime = null; accumulator = 0; },
    advance(timestamp, input) {
      const elapsed = previousTime === null ? 0 : Math.max(0, (timestamp - previousTime) / 1000);
      previousTime = timestamp;
      if (state.mode !== 'play') { accumulator = 0; return; }
      accumulator += Math.min(GAME.maxDelta, elapsed);
      // PERF: Fixed steps preserve combat timing; catch-up is bounded after tab stalls.
      while (accumulator + GAME.epsilon >= GAME.step && state.mode === 'play') {
        accumulator = Math.max(0, accumulator - GAME.step);
        const stopped = Math.min(state.hitstop, GAME.step);
        state.hitstop = Math.max(0, state.hitstop - stopped);
        if (stopped > 0) advanceClock(state, stopped);
        if (state.mode === 'play' && stopped < GAME.step) updateGame(state, input, GAME.step - stopped);
      }
    },
  };
}
