import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, spawnEnemy, updateGame, equipGem, removeGem, chooseUpgrade, openUpgrade } from '../../src/core/game.mjs';
import { swingSword, applyDamage, applyBurn, updateBurn } from '../../src/core/combat.mjs';
import { GAME, GEMS } from '../../src/config.mjs';

const IDLE = Object.freeze({ forward: 0, strafe: 0, turn: 0, attack: false, sprint: false });

function prepareArena() {
  const state = createGame(173);
  state.mode = 'play'; state.spawnClock = 999;
  state.enemies = []; state.drops = []; state.events = [];
  return state;
}

function makeEnemy(overrides = {}) {
  return { id: 900, x: 0, z: 10, kind: 0, hp: 500, max: 500, speed: 0, yaw: 0,
    hit: 0, burn: 0, burnDamage: 0, tick: 0, ice: 0, atk: 999, ...overrides };
}

test('testInitializeFreshRunWhenGameIsCreated', () => {
  const state = createGame();
  assert.equal(state.enemies.length, 7);
  assert.equal(state.player.hp, 100);
  assert.equal(state.drops[0].type, 'gem');
  assert.equal(state.mode, 'intro');
});

test('testMoveTowardViewDirectionWhenForwardIsPressed', () => {
  const state = prepareArena();
  updateGame(state, { ...IDLE, forward: 1 }, 1 / 60);
  assert.ok(state.player.z < 11);
  assert.ok(Math.abs(state.player.x) < 0.00001);
});

for (const position of [{ x: 0, z: 11.8 }, { x: 0, z: 7 }, { x: 4, z: 11 }]) {
  test(`testRejectMeleeWhenEnemyIsOutsideArcOrRangeAt${position.x}_${position.z}`, () => {
    const state = prepareArena();
    state.enemies = [makeEnemy(position)];
    swingSword(state);
    assert.equal(state.enemies[0].hp, 500);
  });
}

test('testBlockMeleeWhenPillarOccludesEnemy', () => {
  const state = prepareArena();
  state.player.x = 6.8; state.player.z = 11.1;
  state.enemies = [makeEnemy({ x: 6.8, z: 8.9 })];
  swingSword(state);
  assert.equal(state.enemies[0].hp, 500);
});

test('testDropExperienceOnceWhenEnemyIsKilledTwice', () => {
  const state = prepareArena();
  const enemy = makeEnemy({ hp: 1 });
  applyDamage(state, enemy, 2);
  applyDamage(state, enemy, 2);
  assert.equal(state.kills, 1);
  assert.equal(state.drops.filter(drop => drop.type === 'xp').length, 3);
});

test('testPreventContactAttackWhenBurnKillsEnemy', () => {
  const state = prepareArena();
  state.enemies = [makeEnemy({ x: 0, z: 11, hp: 1, atk: 0, burn: 1, burnDamage: 8, tick: 0.01 })];
  updateGame(state, IDLE, 0.02);
  assert.equal(state.player.hp, 100);
  assert.equal(state.enemies.length, 0);
});

test('testPreserveBurnSnapshotWhenGemIsRemoved', () => {
  const state = prepareArena();
  const enemy = makeEnemy();
  state.slots[0] = GEMS[0];
  applyBurn(state, enemy);
  state.slots[0] = null;
  for (let index = 0; index < 240; index++) updateBurn(state, enemy, 1 / 60);
  assert.equal(enemy.hp, 476);
  assert.equal(enemy.burn, 0);
});

test('testKeepBurnCadenceWhenNewHitRefreshesSnapshot', () => {
  const state = prepareArena();
  const enemy = makeEnemy();
  state.slots[0] = GEMS[0]; state.slots[1] = GEMS[0];
  applyBurn(state, enemy); updateBurn(state, enemy, 0.5);
  state.slots[1] = null;
  applyBurn(state, enemy); updateBurn(state, enemy, 0.5);
  assert.equal(enemy.hp, 492);
});

for (const startingCount of [0, 99, 100]) {
  test(`testLimitWaveWhenStartingWith${startingCount}Enemies`, () => {
    const state = prepareArena();
    state.time = 270; state.spawnClock = 0;
    state.enemies = Array.from({ length: startingCount }, (_, id) => makeEnemy({ id, z: 4 }));
    updateGame(state, IDLE, 0.01);
    assert.equal(state.enemies.length, Math.min(100, startingCount + 3));
  });
}

test('testKeepEnemyCapWhenDirectSpawnIsCalled', () => {
  const state = prepareArena();
  state.enemies = Array.from({ length: GAME.enemyLimit }, makeEnemy);
  spawnEnemy(state);
  assert.equal(state.enemies.length, GAME.enemyLimit);
});

test('testEquipAndRemoveGemWhenSlotIsAvailable', () => {
  const state = prepareArena();
  state.gems = [{ ...GEMS[0], id: 1 }];
  assert.equal(equipGem(state, 1), true);
  assert.equal(state.slots[0].kind, 'fire');
  assert.equal(removeGem(state, 0), true);
  assert.equal(state.slots[0], null);
  assert.equal(state.gems.length, 1);
});

test('testRejectEquipWhenIdIsInvalidOrAlreadyEquipped', () => {
  const state = prepareArena();
  state.gems = [{ ...GEMS[0], id: 1 }];
  assert.equal(equipGem(state, 999), false);
  equipGem(state, 1);
  assert.equal(equipGem(state, 1), false);
  assert.equal(state.slots.filter(Boolean).length, 1);
});

test('testRejectEquipWhenAllThreeSlotsAreOccupied', () => {
  const state = prepareArena();
  state.gems = Array.from({ length: 4 }, (_, id) => ({ ...GEMS[0], id }));
  for (let id = 0; id < 3; id++) assert.equal(equipGem(state, id), true);
  assert.equal(equipGem(state, 3), false);
  assert.equal(removeGem(state, -1), false);
  assert.equal(removeGem(state, 3), false);
});

test('testExtendIceWhenMultipleIceGemsAreEquipped', () => {
  const state = prepareArena();
  state.slots = [GEMS[1], GEMS[1], null];
  state.enemies = [makeEnemy()];
  swingSword(state);
  assert.equal(state.enemies[0].ice, 6);
});

test('testChainLightningWhenTargetsAreNearby', () => {
  const state = prepareArena();
  state.slots[0] = GEMS[2];
  state.enemies = [makeEnemy(), makeEnemy({ id: 901, x: 2, z: 10 }), makeEnemy({ id: 902, x: 6, z: 10 })];
  swingSword(state);
  assert.ok(state.events.some(event => event.type === 'lightning'));
  assert.ok(state.enemies[1].hp < 500);
  assert.equal(state.enemies[2].hp, 500);
});

test('testOfferThreeDistinctUpgradesWhenExperienceReachesThreshold', () => {
  const state = prepareArena();
  state.player.xp = state.player.need;
  updateGame(state, IDLE, 1 / 60);
  assert.equal(state.mode, 'upgrade');
  assert.equal(new Set(state.choices.map(choice => choice.kind)).size, 3);
  assert.equal(chooseUpgrade(state, -1), false);
  assert.equal(chooseUpgrade(state, 0), true);
  assert.equal(state.mode, 'play');
});

test('testRepeatUpgradeChoiceWhenExperienceCoversMultipleLevels', () => {
  const state = prepareArena();
  state.player.xp = 100;
  openUpgrade(state);
  chooseUpgrade(state, 0);
  assert.equal(state.mode, 'upgrade');
  assert.equal(state.player.level, 3);
});

test('testRestoreOnlyToMaximumWhenHealthPickupIsCollected', () => {
  const state = prepareArena();
  state.player.hp = 95;
  state.drops = [{ id: 1000, type: 'health', x: 0, z: 11 }];
  updateGame(state, IDLE, 1 / 60);
  assert.equal(state.player.hp, 100);
});

test('testShortenAnimationWhenAttackRateExceedsOriginalAnimation', () => {
  const state = prepareArena();
  state.player.rate = 0.1;
  swingSword(state);
  assert.equal(state.attackDuration, 0.1);
});

test('testEndRunWhenTouchDamageExhaustsHealth', () => {
  const state = prepareArena();
  state.player.hp = 1;
  state.enemies = [makeEnemy({ z: 11, atk: 0 })];
  updateGame(state, IDLE, 0.02);
  assert.equal(state.mode, 'end');
  assert.equal(state.player.hp, 0);
});
