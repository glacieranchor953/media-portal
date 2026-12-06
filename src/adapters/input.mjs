import { GAME } from '../config.mjs';
import { logError } from './logger.mjs';

export function createInput(canvas, actions) {
  const pressed = new Set();
  let attacking = false;
  const handledKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'KeyE', 'Escape']);
  function clear() { pressed.clear(); attacking = false; }
  window.addEventListener('keydown', event => {
    if (!handledKeys.has(event.code) || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (event.code !== 'Escape') event.preventDefault();
    pressed.add(event.code);
    if (!event.repeat && event.code === 'KeyE') actions.inventory();
    if (!event.repeat && event.code === 'Escape') actions.pause();
  });
  window.addEventListener('keyup', event => pressed.delete(event.code));
  window.addEventListener('blur', () => { clear(); actions.pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clear(); actions.pause(); } });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvas) { clear(); actions.pause(); }
  });
  canvas.addEventListener('mousedown', event => {
    if (event.button !== 0) return;
    attacking = true;
    if (document.pointerLockElement !== canvas) void lock();
  });
  window.addEventListener('mouseup', () => { attacking = false; });
  window.addEventListener('mousemove', event => {
    if (document.pointerLockElement === canvas) actions.look({
      yaw: event.movementX * GAME.sensitivity, pitch: event.movementY * GAME.sensitivity,
    });
  });
  async function lock() {
    try { await canvas.requestPointerLock(); }
    catch (error) { logError('input', error); actions.notify('鼠标未锁定 · 可用方向键转向，空格挥剑'); }
  }
  return {
    clear, lock,
    unlock() { if (document.pointerLockElement === canvas) document.exitPointerLock(); },
    read() {
      return {
        forward: Number(pressed.has('KeyW') || pressed.has('ArrowUp')) - Number(pressed.has('KeyS') || pressed.has('ArrowDown')),
        strafe: Number(pressed.has('KeyD')) - Number(pressed.has('KeyA')),
        turn: Number(pressed.has('ArrowRight')) - Number(pressed.has('ArrowLeft')),
        sprint: pressed.has('ShiftLeft'), attack: attacking || pressed.has('Space'),
      };
    },
  };
}
