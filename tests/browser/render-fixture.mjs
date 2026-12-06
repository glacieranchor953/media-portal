import { EngineStore } from '@babylonjs/core';
import { createRenderer } from '../../src/adapters/render/renderer.mjs';
import { createGame, spawnEnemy } from '../../src/core/game.mjs';
import { GEMS } from '../../src/config.mjs';

const renderer = createRenderer(document.querySelector('canvas'));
let state = createGame(173);
let lastTime;
let recordedFrames = [];
state.mode = 'play';

function setCase(name) {
  renderer.reset();
  state = createGame(173);
  state.mode = 'play';
  if (name === 'hundred') {
    state.enemies = [];
    for (let index = 0; index < 120; index++) spawnEnemy(state);
  }
  if (name === 'elements') {
    state.enemies = state.enemies.slice(0, 3);
    state.enemies.forEach((enemy, index) => {
      enemy.x = (index - 1) * 2; enemy.z = 6;
      enemy.burn = index === 0 ? 3 : 0;
      enemy.ice = index === 1 ? 3 : 0;
      enemy.yaw = 0;
    });
    state.slots = [...GEMS];
  }
  recordedFrames = [];
}

function frame(timestamp) {
  if (lastTime !== undefined) recordedFrames.push(timestamp - lastTime);
  lastTime = timestamp;
  state.time = timestamp / 1000;
  renderer.render(state, timestamp);
  requestAnimationFrame(frame);
}

renderer.render(state, performance.now());
await renderer.ready();
window.fixture = {
  setCase,
  stats() { return { ...renderer.diagnostics(), enemies: state.enemies.length, recordedFrames }; },
  lights() {
    return EngineStore.LastCreatedScene.lights.map(light => ({
      name: light.name, intensity: light.intensity, enabled: light.isEnabled(), type: light.getTypeID(),
    }));
  },
};
document.documentElement.dataset.ready = 'true';
requestAnimationFrame(frame);
