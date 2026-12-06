import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeNormalMap } from '../../src/utils/normal-map.mjs';

test('testEncodeFlatNormalWhenHeightIsConstant', () => {
  assert.deepEqual([...encodeNormalMap({ width: 1, height: 1, pixels: new Uint8ClampedArray([50, 50, 50, 255]) })], [128, 128, 255, 255]);
});
test('testKeepNormalFacingOutWhenSurfaceHasSteepHeightDifference', () => {
  const pixels = new Uint8ClampedArray([0, 0, 0, 255, 120, 120, 120, 255, 255, 255, 255, 255]);
  const normals = encodeNormalMap({ width: 3, height: 1, pixels });
  assert.ok(normals[4] < 128);
  assert.ok(normals[6] > 128);
  assert.equal(normals[5], 128);
});
test('testWrapEdgesWhenTextureRepeats', () => {
  const pixels = new Uint8ClampedArray(16).fill(255);
  const normals = encodeNormalMap({ width: 2, height: 2, pixels });
  assert.deepEqual([...normals], [128,128,255,255,128,128,255,255,128,128,255,255,128,128,255,255]);
});
