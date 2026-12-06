import { GAME } from './config.mjs';
import { createGame, chooseUpgrade, equipGem, removeGem } from './core/game.mjs';
import { createSession } from './services/session.mjs';
import { createRenderer } from './adapters/render/renderer.mjs';
import { createInput } from './adapters/input.mjs';
import { createAudio } from './adapters/audio.mjs';
import { createUi } from './adapters/ui.mjs';
import { logError } from './adapters/logger.mjs';

// Composition root: this function owns the lifetime of the small demo and wires its adapters.
// Kept together beyond 40 lines so state replacement and event ordering stay explicit.
async function startApplication() {
  const canvas = document.getElementById('view');
  let state = createGame();
  let session = createSession(state);
  const renderer = createRenderer(canvas);
  const audio = createAudio();
  let input;
  function pause() {
    if (state.mode !== 'play') return;
    state.mode = 'pause'; input.clear(); input.unlock(); session.resetClock();
  }
  function resume() {
    if (!['pause', 'inventory'].includes(state.mode)) return;
    state.mode = 'play'; input.clear(); session.resetClock(); void input.lock(); void audio.unlock();
  }
  function inventory() {
    if (!['play', 'pause'].includes(state.mode)) return;
    state.mode = 'inventory'; input.clear(); input.unlock(); session.resetClock();
  }
  const ui = createUi({
    start() {
      state = createGame(Date.now() >>> 0);
      state.mode = 'play'; session = createSession(state); renderer.reset(); input.clear();
      void audio.unlock(); void input.lock();
      ui.notify('拾取前方红玉 · 按 E 为武器镶嵌');
    },
    resume, inventory,
    equip(id) { if (!equipGem(state, id)) ui.notify('槽位已满，请先取下一枚宝石'); ui.refreshPanel(state); },
    remove(index) { removeGem(state, index); ui.refreshPanel(state); },
    upgrade(index) {
      if (!chooseUpgrade(state, index)) return;
      input.clear(); session.resetClock();
      if (state.mode === 'play') void input.lock();
      else ui.refreshPanel(state);
    },
  });
  input = createInput(canvas, {
    pause, inventory, notify: ui.notify,
    look(delta) {
      if (state.mode !== 'play') return;
      state.player.yaw += delta.yaw;
      state.player.pitch = Math.max(-GAME.maxPitch, Math.min(GAME.maxPitch, state.player.pitch + delta.pitch));
    },
  });
  window.addEventListener('resize', () => renderer.resize());
  window.addEventListener('pagehide', () => input.unlock());
  function frame(timestamp) {
    const previousMode = state.mode;
    session.advance(timestamp, input.read());
    if (previousMode === 'play' && state.mode !== 'play') { input.clear(); input.unlock(); session.resetClock(); }
    renderer.render(state, timestamp);
    audio.consume(state.events);
    ui.update(state, timestamp);
    state.events.length = 0;
    requestAnimationFrame(frame);
  }
  renderer.render(state, performance.now());
  await renderer.ready();
  document.documentElement.dataset.ready = 'true';
  ui.ready();
  requestAnimationFrame(frame);
  // Read-only diagnostics for real-browser verification; no gameplay mutation hooks.
  Object.defineProperty(window, '__ASHEN_DIAGNOSTICS__', {
    get: () => ({ ...renderer.diagnostics(), mode: state.mode, time: state.time, enemies: state.enemies.length,
      player: { x: state.player.x, z: state.player.z, hp: state.player.hp }, kills: state.kills,
      gems: state.gems.length, slots: state.slots.map(gem => gem?.kind ?? null) }),
  });
}

try { await startApplication(); }
catch (error) {
  logError('startup', error);
  document.getElementById('loading-status').textContent = '画面未能启动，请使用开启图形加速的桌面 Edge 或 Chrome。';
  document.getElementById('start-label').textContent = '暂时无法进入';
}
