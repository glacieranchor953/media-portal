import { ARENA, GAME } from '../config.mjs';

/** Return whether a horizontal body intersects the authored arena. */
export function isBlocked(position, radius = GAME.playerRadius) {
  if (Math.abs(position.x) + radius > ARENA.width / 2 - 0.3
    || Math.abs(position.z) + radius > ARENA.depth / 2 - 0.3) return true;
  if (ARENA.pillars.some(pillar => Math.hypot(position.x - pillar.x, position.z - pillar.z) < radius + pillar.radius)) return true;
  return ARENA.blocks.some(block => Math.abs(position.x - block.x) < block.halfX + radius
    && Math.abs(position.z - block.z) < block.halfZ + radius);
}

export function moveBody(body, delta) {
  if (!isBlocked({ x: body.x + delta.x, z: body.z })) body.x += delta.x;
  if (!isBlocked({ x: body.x, z: body.z + delta.z })) body.z += delta.z;
}

/** Shared collision geometry prevents melee hits through pillars and the altar. */
export function hasLineOfSight(start, end) {
  const distance = Math.hypot(end.x - start.x, end.z - start.z);
  const steps = Math.ceil(distance / 0.15);
  // PERF: Melee rays are short and use the same compact obstacle list as movement.
  for (let index = 1; index < steps; index++) {
    const fraction = index / steps;
    if (isBlocked({ x: start.x + (end.x - start.x) * fraction, z: start.z + (end.z - start.z) * fraction }, 0.03)) return false;
  }
  return true;
}

export function getEnemyDirection(enemy, player) {
  let dx = player.x - enemy.x;
  let dz = player.z - enemy.z;
  const length = Math.hypot(dx, dz) || 1;
  dx /= length;
  dz /= length;
  for (const pillar of ARENA.pillars) {
    const px = enemy.x - pillar.x;
    const pz = enemy.z - pillar.z;
    const distance = Math.hypot(px, pz);
    if (distance < 1.9 && distance > 0.01) {
      const weight = (1.9 - distance) / 1.2;
      dx += px / distance * weight;
      dz += pz / distance * weight;
    }
  }
  const magnitude = Math.hypot(dx, dz) || 1;
  return { x: dx / magnitude, z: dz / magnitude };
}
