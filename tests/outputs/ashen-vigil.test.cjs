const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createGameHarness, prepareArena } = require('../helpers/game-harness.cjs');

const CLOCK_TOLERANCE = 0.000001;

test('testKeepPlayerUnhurtWhenBurnKillsTouchingEnemy', () => {
  const run = createGameHarness();
  prepareArena(run);
  run(`enemies=[createEnemy()]; slots[0]={...TYPES[0],id:0}; strike();
    enemies[0].hp=1; enemies[0].x=player.x; enemies[0].y=player.y;
    enemies[0].atk=0; enemies[0].tick=0.01; update(0.01);`);
  assert.equal(run('kills'), 1);
  assert.equal(run('player.hp'), 100);
  assert.equal(run('enemies.length'), 0);
});

test('testSkipActionWhenEnemyWasAlreadyDead', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy({x:player.x,y:player.y,hp:0,atk:0})]; update(0.01);');
  assert.equal(run('player.hp'), 100);
  assert.equal(run('kills'), 0);
});

test('testPreserveBurnDamageWhenFireGemIsRemoved', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy()]; slots[0]={...TYPES[0],id:0}; strike();');
  const previousHealth = run('enemies[0].hp');
  run('slots[0]=null; update(0.5); update(0.5);');
  assert.equal(previousHealth - run('enemies[0].hp'), 8);
});

test('testPreserveStackedBurnDamageWhenEquipmentChanges', () => {
  const run = createGameHarness();
  prepareArena(run);
  run(`enemies=[createEnemy()]; slots[0]={...TYPES[0],id:0};
    slots[1]={...TYPES[0],id:1}; strike(); slots[1]=null;`);
  const previousHealth = run('enemies[0].hp');
  run('update(1);');
  assert.equal(previousHealth - run('enemies[0].hp'), 16);
});

test('testStopBurnDamageWhenThreeSecondEffectExpires', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy()]; slots[0]={...TYPES[0],id:0}; strike();');
  const previousHealth = run('enemies[0].hp');
  run('slots[0]=null; for(let step=0;step<180;step++)update(1/60);');
  assert.equal(previousHealth - run('enemies[0].hp'), 24);
  assert.equal(run('enemies[0].burn'), 0);
  run('for(let step=0;step<120;step++)update(1/60);');
  assert.equal(previousHealth - run('enemies[0].hp'), 24);
});

test('testRefreshBurnSnapshotWhenNewHitUsesDifferentEquipment', () => {
  const run = createGameHarness();
  prepareArena(run);
  run(`enemies=[createEnemy()]; slots[0]={...TYPES[0],id:0};
    slots[1]={...TYPES[0],id:1}; strike(); update(0.5);
    slots[1]=null; strike(); slots[0]=null;`);
  const previousHealth = run('enemies[0].hp');
  run('update(0.5);');
  assert.equal(previousHealth - run('enemies[0].hp'), 8);
});

for (const startingCount of [0, 99, 100]) {
  test(`testRespectEnemyLimitWhenWaveStartsWith${startingCount}Enemies`, () => {
    const run = createGameHarness();
    prepareArena(run);
    run(`t=270; spawnClock=0;
      enemies=Array.from({length:${startingCount}},()=>createEnemy({y:player.y-8}));
      update(0.01);`);
    assert.equal(run('enemies.length'), Math.min(100, startingCount + 3));
  });
}

test('testRejectExtraSpawnWhenEnemyLimitIsAlreadyReached', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=Array.from({length:100},()=>createEnemy()); spawn();');
  assert.equal(run('enemies.length'), 100);
});

for (const frameRate of [10, 30, 60, 144]) {
  test(`testAdvanceOneSecondWhenRenderingAt${frameRate}FramesPerSecond`, () => {
    const run = createGameHarness();
    prepareArena(run);
    run(`frame(0); for(let index=1;index<=${frameRate};index++)frame(index*1000/${frameRate});`);
    assert.ok(Math.abs(run('t') - 1) < CLOCK_TOLERANCE);
  });
}

test('testKeepRunClockMovingWhenHitFeedbackFreezesActions', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('hitstop=0.5; frame(0); for(let index=1;index<=10;index++)frame(index*100);');
  assert.ok(Math.abs(run('t') - 1) < CLOCK_TOLERANCE);
});

test('testExcludePausedTimeWhenBattleResumes', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('frame(0); frame(100); pause(); frame(10100);');
  const pausedTime = run('t');
  run('resume(); frame(10200); frame(10300);');
  assert.ok(Math.abs(run('t') - pausedTime - 0.1) < CLOCK_TOLERANCE);
});

test('testLimitCatchUpWhenWindowStallsForOneMinute', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('frame(0); frame(60000);');
  assert.ok(Math.abs(run('t') - 0.25) < CLOCK_TOLERANCE);
});

test('testFinishRunWhenDeadlineFallsDuringHitFeedback', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('t=299.9; hitstop=1; frame(0); frame(200);');
  assert.equal(run('mode'), 'end');
  assert.equal(run('t'), 300);
});

test('testShortenSwingAnimationWhenAttackIntervalBecomesFaster', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('for(let index=0;index<5;index++)upgrades[1].apply(); swing();');
  assert.ok(run('attack') <= run('player.rate'));
  assert.ok(run('attack') > 0);
});

test('testKeepOriginalSwingDurationWhenAttackIntervalIsSlower', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('swing();');
  assert.equal(run('attack'), run('BASE_ATTACK_DURATION'));
});

test('testResetTimingAndEffectsWhenNewRunStarts', () => {
  const run = createGameHarness();
  prepareArena(run);
  run(`frame(0); frame(100); mouse=true; keys.KeyW=true;
    hitstop=0.5; shake=8; player.damage=200; gems.push({...TYPES[0],id:0});
    slots[0]=gems[0]; init(); resume(); frame(60000);`);
  assert.equal(run('t'), 0);
  assert.equal(run('player.damage'), 30);
  assert.equal(run('gems.length'), 0);
  assert.equal(run('slots.every(slot=>slot===null)'), true);
  assert.equal(run('mouse'), false);
  assert.equal(run('Object.keys(keys).length'), 0);
  assert.equal(run('hitstop'), 0);
  assert.equal(run('shake'), 0);
});

test('testKeepEnemyUnhurtWhenSwordIsStillWindingUp', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy()]; swing();');
  assert.equal(run('enemies[0].hp'), 500);
  run('update(0.06);');
  assert.equal(run('enemies[0].hp'), 500);
});

test('testDamageEnemyOnceWhenBladeReachesContact', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy()]; swing(); updateSword(0.27);');
  const contactHealth = run('enemies[0].hp');
  assert.ok(contactHealth < 500);
  assert.ok(run('hitstop') > 0);
  assert.ok(run('enemies[0].stagger') > 0);
  run('updateSword(1);');
  assert.equal(run('enemies[0].hp'), contactHealth);
});

test('testKeepSwordMissQuietWhenEnemyIsOutsideFacingCone', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy({x:player.x+1,y:player.y})]; swing(); updateSword(1);');
  assert.equal(run('enemies[0].hp'), 500);
  assert.equal(run('hitstop'), 0);
});

test('testKeepEnemyUnhurtWhenWallBlocksSword', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('map[19][20]=1; enemies=[createEnemy({y:18.5})]; swing(); updateSword(1);');
  assert.equal(run('enemies[0].hp'), 500);
});

test('testFollowMouseFacingWhenBladeReachesContact', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy(),createEnemy({y:player.y+1})]; swing(); player.a+=Math.PI; updateSword(1);');
  assert.equal(run('enemies[0].hp'), 500);
  assert.ok(run('enemies[1].hp') < 500);
});

test('testRejectSwordAttackWhenPlayerIsDead', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('player.hp=0;');
  assert.equal(run('swing()'), false);
  assert.equal(run('attack'), 0);
});

test('testSwingOnlyOnceWhenMouseButtonRemainsHeld', () => {
  const run = createGameHarness();
  prepareArena(run);
  run(`enemies=[createEnemy()]; queueSwing(); mouse=true;
    for(let index=0;index<120;index++)update(1/60);`);
  assert.equal(run('player.combat.sequence'), 1);
});

test('testStartBufferedSwordAttackWhenRecoveryEnds', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('swing(); updateSword(1); cooldown=0.1; queueSwing(); update(0.11);');
  assert.equal(run('player.combat.sequence'), 2);
  assert.ok(run('attack') > 0);
});

test('testDamageLaneTargetsWhenCleaveFinishesWindup', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy({y:player.y-4})]; castSkill("cleave"); updateHero(0.1);');
  assert.equal(run('enemies[0].hp'), 500);
  run('updateHero(0.4);');
  assert.equal(run('enemies[0].hp'), 410);
  assert.ok(run('enemies[0].stagger') > 0);
  assert.ok(run('player.combat.effects.length') > 0);
});

test('testMissSideTargetWhenCleaveTravelsAlongFacingLane', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy({x:player.x+2,y:player.y-4})]; castSkill("cleave"); updateHero(1);');
  assert.equal(run('enemies[0].hp'), 500);
});

test('testKeepCleaveFromHittingThroughWalls', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('map[19][20]=1; enemies=[createEnemy({y:18})]; castSkill("cleave"); updateHero(1);');
  assert.equal(run('enemies[0].hp'), 500);
});

test('testDamageAndStunSurroundingEnemiesWhenStormDetonates', () => {
  const run = createGameHarness();
  prepareArena(run);
  run(`enemies=[createEnemy({x:player.x+3,y:player.y}),
    createEnemy({x:player.x-3,y:player.y}),createEnemy({y:player.y+3})];
    castSkill("storm"); updateHero(0.4);`);
  assert.equal(run('enemies.every(enemy=>enemy.hp===440)'), true);
  assert.equal(run('enemies.every(enemy=>enemy.stagger>=1.5)'), true);
});

test('testKeepDistantEnemyUnhurtWhenStormDetonates', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy({y:player.y-7})]; castSkill("storm"); updateHero(1);');
  assert.equal(run('enemies[0].hp'), 500);
});

test('testKeepStormFromHittingThroughWalls', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('map[19][20]=1; enemies=[createEnemy({y:18.5})]; castSkill("storm"); updateHero(1);');
  assert.equal(run('enemies[0].hp'), 500);
});

test('testRejectSkillWhenCooldownHasNotExpired', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('castSkill("cleave"); updateHero(1);');
  assert.equal(run('castSkill("cleave")'), false);
  assert.ok(run('player.skills.cooldowns.cleave') > 0);
});

test('testRejectSkillWhenBattleIsPaused', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('pause();');
  assert.equal(run('castSkill("storm")'), false);
});

test('testDashForwardWhenNoMovementDirectionIsHeld', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('castSkill("dash"); updateHero(0.25);');
  assert.ok(Math.abs(run('player.y') - 16.3) < CLOCK_TOLERANCE);
  assert.equal(run('player.skills.dashTime'), 0);
});

test('testStopDashWhenWallBlocksItsPath', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('map[19][20]=1; castSkill("dash"); updateHero(0.25);');
  assert.ok(run('player.y') >= 20.23);
});

test('testDashSidewaysWhenStrafeInputIsHeld', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('keys.KeyD=true; castSkill("dash"); updateHero(0.25);');
  assert.ok(run('player.x') > 24);
  assert.ok(Math.abs(run('player.y') - 20.5) < CLOCK_TOLERANCE);
});

test('testPreventContactDamageWhenPlayerIsDashing', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('enemies=[createEnemy({y:player.y,atk:0})]; castSkill("dash"); updateEnemyAction(enemies[0],0.01);');
  assert.equal(run('player.hp'), 100);
});

test('testClearHeroStateWhenNewRunStarts', () => {
  const run = createGameHarness();
  prepareArena(run);
  run('castSkill("storm"); updateHero(0.4); init();');
  assert.equal(run('player.skills.cast'), null);
  assert.equal(run('player.skills.dashTime'), 0);
  assert.equal(run('Object.values(player.skills.cooldowns).every(seconds=>seconds===0)'), true);
  assert.equal(run('player.combat.effects.length'), 0);
});
