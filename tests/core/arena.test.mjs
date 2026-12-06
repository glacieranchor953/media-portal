import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isBlocked, moveBody, hasLineOfSight } from '../../src/core/arena.mjs';

test('testAllowMovementWhenFloorIsClear', () => {
  const body = { x: 0, z: 0 };
  moveBody(body, { x: 0.1, z: 0.1 });
  assert.deepEqual(body, { x: 0.1, z: 0.1 });
  assert.equal(hasLineOfSight(body, { x: 0, z: -5 }), true);
});
test('testBlockBodyWhenItOverlapsPillarOrArenaBoundary', () => {
  assert.equal(isBlocked({ x: 6.8, z: 10 }), true);
  assert.equal(isBlocked({ x: 13, z: 0 }), true);
  assert.equal(isBlocked({ x: 0, z: 21 }), true);
});
test('testStopMeleeWhenAltarOccludesTarget', () => {
  assert.equal(hasLineOfSight({ x: 0, z: -15 }, { x: 0, z: -19 }), false);
});
