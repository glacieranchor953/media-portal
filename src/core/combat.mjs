import { GAME } from '../config.mjs';
import { hasLineOfSight, moveBody } from './arena.mjs';

export function applyDamage(state, enemy, amount) {
  if (enemy.hp <= 0) return;
  enemy.hp -= amount;
  enemy.hit = 0.18;
  state.events.push({ type: 'hit', x: enemy.x, z: enemy.z, amount: Math.round(amount) });
  if (enemy.hp > 0) return;
  state.kills++;
  state.events.push({ type: 'kill', x: enemy.x, z: enemy.z, kind: enemy.kind });
  const count = enemy.kind === 2 ? 8 : 3;
  for (let index = 0; index < count; index++) {
    state.drops.push({ id: state.nextId++, type: 'xp', x: enemy.x + (state.random() - 0.5) * 0.6, z: enemy.z + (state.random() - 0.5) * 0.6 });
  }
  if (state.random() < 0.16 || enemy.kind === 2) state.drops.push({
    id: state.nextId++, type: 'gem', gem: Math.floor(state.random() * 3), x: enemy.x, z: enemy.z,
  });
  if (state.random() < 0.07) state.drops.push({ id: state.nextId++, type: 'health', x: enemy.x, z: enemy.z });
}

export function applyBurn(state, enemy) {
  const count = state.slots.filter(gem => gem?.kind === 'fire').length;
  if (!count || enemy.hp <= 0) return;
  if (enemy.burn <= GAME.epsilon) enemy.tick = GAME.burnInterval;
  enemy.burn = GAME.burnDuration;
  enemy.burnDamage = count * GAME.burnDamage;
}

/** Damage is captured at impact; unequipping cannot change an existing burn. */
export function updateBurn(state, enemy, seconds) {
  if (enemy.burn <= GAME.epsilon) { enemy.burn = 0; return; }
  const activeSeconds = Math.min(seconds, enemy.burn);
  enemy.burn = Math.max(0, enemy.burn - activeSeconds);
  if (enemy.burn < GAME.epsilon) enemy.burn = 0;
  enemy.tick -= activeSeconds;
  while (enemy.tick <= GAME.epsilon && enemy.hp > 0) {
    applyDamage(state, enemy, enemy.burnDamage);
    enemy.tick += GAME.burnInterval;
  }
}

function applyElements(state, enemy) {
  applyBurn(state, enemy);
  for (const gem of state.slots.filter(Boolean)) {
    if (gem.kind === 'fire') applyDamage(state, enemy, 6);
    if (gem.kind === 'ice') enemy.ice = 3 * state.slots.filter(slot => slot?.kind === 'ice').length;
    if (gem.kind === 'lightning') {
      const nearby = state.enemies.filter(target => target !== enemy && target.hp > 0
        && Math.hypot(target.x - enemy.x, target.z - enemy.z) < 3).slice(0, 2);
      for (const target of nearby) {
        applyDamage(state, target, 14);
        state.events.push({ type: 'lightning', from: { x: enemy.x, z: enemy.z }, to: { x: target.x, z: target.z } });
      }
    }
  }
}

export function swingSword(state) {
  const player = state.player;
  state.attackDuration = Math.min(GAME.attackDuration, player.rate);
  state.attack = state.attackDuration;
  state.cooldown = player.rate;
  state.events.push({ type: 'swing' });
  let didHit = false;
  // PERF: Bounded by the enforced 100-enemy cap; no renderer or physics dependency.
  for (const enemy of state.enemies) {
    const distance = Math.hypot(enemy.x - player.x, enemy.z - player.z);
    const angle = Math.atan2(enemy.x - player.x, enemy.z - player.z) - player.yaw;
    if (enemy.hp <= 0 || distance >= player.range
      || Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) >= GAME.attackArc
      || !hasLineOfSight(player, enemy)) continue;
    applyDamage(state, enemy, player.damage * (state.random() < 0.15 ? 1.8 : 1));
    moveBody(enemy, { x: (enemy.x - player.x) / (distance || 1) * 0.38, z: (enemy.z - player.z) / (distance || 1) * 0.38 });
    applyElements(state, enemy);
    didHit = true;
  }
  if (didHit) { state.hitstop = 0.045; state.shake = 1; }
}
