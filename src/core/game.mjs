import { GAME, GEMS, UPGRADES } from '../config.mjs';
import { isBlocked, moveBody, getEnemyDirection } from './arena.mjs';
import { swingSword, updateBurn } from './combat.mjs';

function createRandom(seed) {
  let randomSeed = seed >>> 0;
  return () => {
    randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
    return randomSeed / 4294967296;
  };
}

export function createGame(seed = GAME.seed) {
  const state = {
    mode: 'intro', time: 0, wave: 1, kills: 0, nextId: 1, random: createRandom(seed),
    player: { x: 0, z: 11, yaw: Math.PI, pitch: 0, hp: 100, max: 100, xp: 0, need: 12,
      level: 1, damage: 30, speed: GAME.moveSpeed, rate: GAME.attackRate, range: GAME.attackRange, regen: 0 },
    enemies: [], drops: [], gems: [], slots: [null, null, null], choices: [], events: [],
    attack: 0, attackDuration: GAME.attackDuration, cooldown: 0, hitstop: 0, hurt: 0, shake: 0,
    spawnClock: 0, moving: false, won: false,
  };
  for (let index = 0; index < 7; index++) spawnEnemy(state);
  state.drops.push({ id: state.nextId++, x: 0, z: 8.8, type: 'gem', gem: 0 });
  return state;
}

export function spawnEnemy(state) {
  if (state.enemies.filter(enemy => enemy.hp > 0).length >= GAME.enemyLimit) return;
  for (let attempt = 0; attempt < 40; attempt++) {
    const angle = state.random() * Math.PI * 2;
    const radius = 10 + state.random() * 7;
    const position = { x: state.player.x + Math.sin(angle) * radius, z: state.player.z + Math.cos(angle) * radius };
    if (isBlocked(position, 0.6)) continue;
    const kind = state.time > 45 && state.random() < 0.1 ? 2 : state.random() < 0.5 ? 0 : 1;
    const health = kind === 2 ? 160 + state.wave * 10 : 42 + state.wave * 6;
    state.enemies.push({ id: state.nextId++, ...position, kind, hp: health, max: health,
      speed: kind === 2 ? 0.65 : kind === 1 ? 1.05 : 0.8, yaw: 0,
      hit: 0, burn: 0, burnDamage: 0, tick: 0, ice: 0, atk: 0 });
    return;
  }
}

function updatePlayer(state, input, seconds) {
  const player = state.player;
  player.yaw += input.turn * seconds * 2;
  const length = Math.hypot(input.forward, input.strafe) || 1;
  const speed = player.speed * (input.sprint ? 1.45 : 1) * seconds;
  state.moving = input.forward !== 0 || input.strafe !== 0;
  moveBody(player, {
    x: (Math.sin(player.yaw) * input.forward + Math.cos(player.yaw) * input.strafe) / length * speed,
    z: (Math.cos(player.yaw) * input.forward - Math.sin(player.yaw) * input.strafe) / length * speed,
  });
  state.cooldown -= seconds;
  state.attack = Math.max(0, state.attack - seconds);
  if (input.attack && state.cooldown <= 0) swingSword(state);
  state.hurt = Math.max(0, state.hurt - seconds);
  player.hp = Math.min(player.max, player.hp + player.regen * seconds);
}

function updateEnemies(state, seconds) {
  // PERF: One bounded pass; obstacle steering reuses the arena's collision contract.
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.hit = Math.max(0, enemy.hit - seconds);
    enemy.ice = Math.max(0, enemy.ice - seconds);
    enemy.atk -= seconds;
    updateBurn(state, enemy, seconds);
    if (enemy.hp <= 0) continue;
    const dx = state.player.x - enemy.x;
    const dz = state.player.z - enemy.z;
    const distance = Math.hypot(dx, dz);
    enemy.yaw = Math.atan2(dx, dz);
    if (distance > 0.9) {
      const direction = getEnemyDirection(enemy, state.player);
      const speed = enemy.speed * (1 + state.time / 600) * (enemy.ice > 0 ? 0.55 : 1) * seconds;
      moveBody(enemy, { x: direction.x * speed, z: direction.z * speed });
    } else if (enemy.atk <= 0 && state.hurt <= 0) {
      state.player.hp = Math.max(0, state.player.hp - (enemy.kind === 2 ? 18 : 8));
      enemy.atk = 1; state.hurt = 0.65; state.shake = 1;
      state.events.push({ type: 'hurt' });
      if (state.player.hp <= 0) { state.mode = 'end'; return; }
    }
  }
  state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
}

function updateDrops(state, seconds) {
  for (let index = state.drops.length - 1; index >= 0; index--) {
    const drop = state.drops[index];
    const distance = Math.hypot(drop.x - state.player.x, drop.z - state.player.z);
    if (distance < GAME.magnetRadius) {
      drop.x += (state.player.x - drop.x) * Math.min(1, seconds * 4);
      drop.z += (state.player.z - drop.z) * Math.min(1, seconds * 4);
    }
    if (distance >= GAME.pickupRadius) continue;
    if (drop.type === 'xp') state.player.xp++;
    if (drop.type === 'health') state.player.hp = Math.min(state.player.max, state.player.hp + 20);
    if (drop.type === 'gem') state.gems.push({ ...GEMS[drop.gem], id: drop.id });
    state.events.push({ type: 'pickup', kind: drop.type, name: drop.type === 'gem' ? GEMS[drop.gem].name : '' });
    state.drops.splice(index, 1);
  }
}

export function advanceClock(state, seconds) {
  state.time = Math.min(GAME.duration, state.time + seconds);
  if (state.time >= GAME.duration - GAME.epsilon) { state.time = GAME.duration; state.won = true; state.mode = 'end'; }
}

export function updateGame(state, input, seconds) {
  if (state.mode !== 'play') return;
  advanceClock(state, seconds);
  if (state.mode !== 'play') return;
  state.wave = 1 + Math.floor(state.time / 45);
  state.spawnClock -= seconds;
  if (state.spawnClock <= 0) {
    state.spawnClock = Math.max(0.32, 1.6 - state.time * 0.004);
    for (let index = 0; index < 1 + Math.floor(state.wave / 3); index++) spawnEnemy(state);
  }
  updatePlayer(state, input, seconds);
  updateEnemies(state, seconds);
  if (state.mode !== 'play') return;
  updateDrops(state, seconds);
  if (state.player.xp >= state.player.need) openUpgrade(state);
  state.shake *= 0.85;
}

export function openUpgrade(state) {
  state.player.xp -= state.player.need;
  state.player.level++;
  state.player.need = Math.ceil(state.player.need * 1.32);
  const candidates = [...UPGRADES];
  state.choices = [];
  for (let index = 0; index < 3; index++) state.choices.push(candidates.splice(Math.floor(state.random() * candidates.length), 1)[0]);
  state.mode = 'upgrade';
  state.events.push({ type: 'upgrade' });
}

export function chooseUpgrade(state, index) {
  if (state.mode !== 'upgrade' || !state.choices[index]) return false;
  const player = state.player;
  const kind = state.choices[index].kind;
  if (kind === 'damage') player.damage *= 1.25;
  if (kind === 'speed') player.rate *= 0.82;
  if (kind === 'health') { player.max += 25; player.hp = Math.min(player.max, player.hp + 40); }
  if (kind === 'range') player.range += 0.5;
  if (kind === 'regen') player.regen++;
  if (kind === 'move') player.speed *= 1.15;
  state.mode = 'play';
  if (player.xp >= player.need) openUpgrade(state);
  return true;
}

export function equipGem(state, id) {
  const gem = state.gems.find(candidate => candidate.id === id);
  const emptySlot = state.slots.indexOf(null);
  if (!gem || emptySlot < 0 || state.slots.includes(gem)) return false;
  state.slots[emptySlot] = gem;
  return true;
}

export function removeGem(state, index) {
  if (!Number.isInteger(index) || index < 0 || index >= state.slots.length) return false;
  state.slots[index] = null;
  return true;
}
