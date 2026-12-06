import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ARTIFACTS = path.join(ROOT, 'work/validation/knight');
const VIEWPORT = { width: 1440, height: 900 };
await mkdir(ARTIFACTS, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
const network = [];
const results = [];

async function prepareEncounter(page, positions) {
  await page.evaluate(enemyPositions => {
    init();
    mode = 'play';
    spawnClock = 999;
    drops = [];
    enemies = enemyPositions.map(({ side = 0, forward = 2, health = 500 }) => ({
      x: player.x + side, y: player.y - forward,
      kind: 0, hp: health, max: health, speed: 0, hit: 0,
      burn: 0, burnDamage: 0, ice: 0, tick: 0, atk: 999,
    }));
    hud();
  }, positions);
}

try {
  const page = await browser.newPage({ viewport: VIEWPORT });
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) network.push(request.url());
  });
  await page.goto(pathToFileURL(path.join(ROOT, 'outputs/ashen-vigil.html')).href);
  await page.getByRole('button', { name: /踏入长夜/ }).click();
  await page.waitForFunction(() => mode === 'play');
  await page.screenshot({ path: path.join(ARTIFACTS, 'gameplay.png') });
  assert.equal(await page.evaluate(() => audio.state), 'running');
  results.push('Offline start and Web Audio activation');

  await page.mouse.move(720, 450);
  await prepareEncounter(page, [{ forward: 1.7 }]);
  await page.mouse.down();
  await page.waitForFunction(() => attack > 0);
  assert.equal(await page.evaluate(() => enemies[0].hp), 500);
  await page.waitForFunction(() => enemies[0].hp < 500);
  await page.screenshot({ path: path.join(ARTIFACTS, 'sword-impact.png') });
  const swordHealth = await page.evaluate(() => enemies[0].hp);
  await page.waitForTimeout(850);
  assert.equal(await page.evaluate(() => enemies[0].hp), swordHealth);
  assert.equal(await page.evaluate(() => player.combat.sequence), 1);
  await page.mouse.up();
  results.push('Mouse click windup, contact feedback, no hold-to-repeat');

  await prepareEncounter(page, [{ forward: 3 }, { forward: 5 }, { forward: 4, side: 2.2 }]);
  await page.keyboard.press('q');
  await page.waitForFunction(() => player.skills.cast?.kind === 'cleave');
  assert.equal(await page.evaluate(() => enemies[0].hp), 500);
  await page.waitForFunction(() => enemies[0].hp === 410);
  await page.waitForTimeout(170);
  await page.screenshot({ path: path.join(ARTIFACTS, 'cleave.png') });
  assert.equal(await page.evaluate(() => enemies[1].hp), 410);
  assert.equal(await page.evaluate(() => enemies[2].hp), 500);
  assert.match(await page.locator('#cd-cleave').innerText(), /s$/);
  results.push('Q delayed lane damage, side miss, ground fissure and cooldown');

  await prepareEncounter(page, [{ forward: 2.7 }, { forward: 3.5, side: -1.7 }, { forward: 7 }]);
  await page.keyboard.press('r');
  await page.waitForFunction(() => enemies[0].hp === 440);
  await page.waitForTimeout(140);
  await page.screenshot({ path: path.join(ARTIFACTS, 'storm.png') });
  assert.ok(await page.evaluate(() => enemies[0].stagger > 1));
  assert.equal(await page.evaluate(() => enemies[2].hp), 500);
  const cooldown = await page.evaluate(() => player.skills.cooldowns.storm);
  await page.keyboard.press('r');
  assert.ok(await page.evaluate(() => player.skills.cooldowns.storm) <= cooldown);
  results.push('R radial damage, stun, knockback, electric ring and recast rejection');

  await prepareEncounter(page, []);
  await page.keyboard.down('d');
  const originalX = await page.evaluate(() => player.x);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => player.skills.dashTime > 0);
  await page.screenshot({ path: path.join(ARTIFACTS, 'dash.png') });
  await page.keyboard.up('d');
  await page.waitForFunction(() => player.skills.dashTime === 0);
  assert.ok(await page.evaluate(() => player.x) - originalX > 4);
  assert.equal(await page.evaluate(() => player.combat.sequence), 0);
  results.push('Space plus direction dashes without triggering a sword swing');

  await page.keyboard.press('e');
  await page.waitForFunction(() => mode === 'pause');
  const pausedCooldown = await page.evaluate(() => player.skills.cooldowns.dash);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => player.skills.cooldowns.dash), pausedCooldown);
  await page.getByRole('button', { name: /返回战斗/ }).click();
  await page.waitForFunction(() => mode === 'play');
  await page.keyboard.press('j');
  await page.waitForFunction(() => attack > 0);
  results.push('Inventory pause freezes cooldown, resume and keyboard sword input work');

  await prepareEncounter(page, [{ forward: 1.4, health: 20 }]);
  await page.keyboard.press('j');
  await page.waitForFunction(() => kills === 1);
  await page.evaluate(() => {
    drops = [{ x: player.x, y: player.y, type: 'gem', gem: TYPES[0], phase: 0 }];
  });
  await page.waitForFunction(() => gems.length === 1);
  await page.keyboard.press('e');
  await page.getByRole('button', { name: /◆ 余烬红玉/ }).click();
  assert.equal(await page.evaluate(() => slots[0]?.kind), 'fire');
  await page.getByRole('button', { name: /返回战斗/ }).click();
  await page.evaluate(() => { player.xp = player.need; });
  await page.waitForFunction(() => mode === 'pause' && player.level === 2);
  await page.locator('.card').first().click();
  await page.waitForFunction(() => mode === 'play');
  await page.evaluate(() => {
    player.hp = 1;
    hurt = 0;
    enemies = [{ x: player.x, y: player.y, kind: 0, hp: 100, max: 100,
      speed: 0, hit: 0, burn: 0, ice: 0, tick: 0, atk: 0 }];
  });
  await page.waitForFunction(() => mode === 'end');
  await page.getByRole('button', { name: /再次踏入长夜/ }).click();
  await page.waitForFunction(() => mode === 'play');
  assert.equal(await page.evaluate(() => player.hp), 100);
  assert.equal(await page.evaluate(() => player.skills.cooldowns.cleave), 0);
  assert.equal(await page.evaluate(() => player.skills.cast), null);
  results.push('Sword kill, gem pickup and equip, upgrade, defeat and clean restart');

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.screenshot({ path: path.join(ARTIFACTS, 'gameplay-720p.png') });
  const layout = await page.locator('.skillbar').boundingBox();
  assert.ok(layout.x > 0 && layout.x + layout.width < 1280);
  assert.equal(errors.length, 0, errors.join('\n'));
  assert.equal(network.length, 0);
  await writeFile(path.join(ARTIFACTS, 'browser.json'), JSON.stringify({
    browser: browser.version(), viewport: VIEWPORT, results, errors, network,
    limitation: 'Controlled encounters validate real input/render/audio activation; subjective sound and hand feel require user play.',
  }, null, 2));
  console.log(JSON.stringify({ results, errors, externalRequests: network.length }, null, 2));
} finally {
  await browser.close();
}
