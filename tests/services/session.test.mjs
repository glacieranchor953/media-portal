import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/core/game.mjs';
import { createSession } from '../../src/services/session.mjs';

const IDLE = Object.freeze({ forward: 0, strafe: 0, turn: 0, attack: false, sprint: false });
function prepareSession() {
  const state = createGame();
  state.mode = 'play'; state.enemies = []; state.drops = []; state.spawnClock = 999;
  return { state, session: createSession(state) };
}
for (const fps of [10, 30, 60, 144]) {
  test(`testAdvanceOneSecondWhenRenderingAt${fps}FramesPerSecond`, () => {
    const { state, session } = prepareSession();
    session.advance(0, IDLE);
    for (let frame = 1; frame <= fps; frame++) session.advance(frame * 1000 / fps, IDLE);
    assert.ok(Math.abs(state.time - 1) < 0.000001);
  });
}
test('testCountActiveTimeWhenActionsAreFrozenByImpact', () => {
  const { state, session } = prepareSession();
  state.hitstop = 1;
  session.advance(0, IDLE); session.advance(200, IDLE);
  assert.ok(Math.abs(state.time - 0.2) < 0.000001);
});
test('testExcludeElapsedPauseWhenClockIsReset', () => {
  const { state, session } = prepareSession();
  session.advance(0, IDLE); session.advance(100, IDLE);
  state.mode = 'pause'; session.advance(5000, IDLE);
  state.mode = 'play'; session.resetClock(); session.advance(10000, IDLE); session.advance(10100, IDLE);
  assert.ok(Math.abs(state.time - 0.2) < 0.000001);
});
test('testBoundCatchUpWhenBrowserStallsForOneMinute', () => {
  const { state, session } = prepareSession();
  session.advance(0, IDLE); session.advance(60000, IDLE);
  assert.ok(Math.abs(state.time - 0.25) < 0.000001);
});
test('testWinWhenDeadlineOccursDuringHitStop', () => {
  const { state, session } = prepareSession();
  state.time = 299.9; state.hitstop = 1;
  session.advance(0, IDLE); session.advance(200, IDLE);
  assert.equal(state.mode, 'end'); assert.equal(state.won, true); assert.equal(state.time, 300);
});
test('testResetAllProgressWhenNewStateAndSessionAreCreated', () => {
  const first = prepareSession();
  first.state.player.damage = 200;
  first.state.time = 40;
  const second = prepareSession();
  second.session.advance(60000, IDLE);
  assert.equal(second.state.time, 0);
  assert.equal(second.state.player.damage, 30);
  assert.equal(second.state.gems.length, 0);
});
