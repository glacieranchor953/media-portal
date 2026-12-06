import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { writeFile } from 'node:fs/promises';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ARTIFACTS = path.join(ROOT, 'work/validation/three_d');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  const externalRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) externalRequests.push(request.url()); });
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(path.join(ROOT, 'outputs/ashen-vigil-3d.html')).href);
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  const read = () => page.evaluate(() => window.__ASHEN_DIAGNOSTICS__);
  assert.equal((await read()).webgl, 2);
  results.push('Offline startup with real WebGL 2');
  await page.getByRole('button', { name: /踏入长夜/ }).click();
  await page.waitForFunction(() => window.__ASHEN_DIAGNOSTICS__.mode === 'play');
  const startZ = (await read()).player.z;
  await page.keyboard.down('w');
  await page.waitForFunction(start => window.__ASHEN_DIAGNOSTICS__.player.z < start - 0.6, startZ);
  await page.keyboard.up('w');
  assert.ok((await read()).player.z < startZ - 0.6);
  results.push('WASD movement updates the 3D camera position');
  await page.waitForFunction(() => window.__ASHEN_DIAGNOSTICS__.gems > 0);
  await page.keyboard.press('e');
  await page.waitForFunction(() => window.__ASHEN_DIAGNOSTICS__.mode === 'inventory');
  await page.locator('[data-action="equip"]').first().click();
  assert.equal((await read()).slots[0], 'fire');
  await page.screenshot({ path: path.join(ARTIFACTS, 'inventory.png') });
  await page.locator('[data-action="remove"][data-value="0"]').click();
  assert.equal((await read()).slots[0], null);
  await page.locator('[data-action="equip"]').first().click();
  results.push('Gem pickup, equip, remove and re-equip');
  const pauseTime = (await read()).time;
  const frameBefore = (await read()).frames;
  await page.waitForFunction(frame => window.__ASHEN_DIAGNOSTICS__.frames > frame + 30, frameBefore);
  assert.equal((await read()).time, pauseTime);
  await page.locator('[data-action="resume"]').click();
  await page.waitForFunction(() => window.__ASHEN_DIAGNOSTICS__.mode === 'play');
  results.push('Inventory pause excludes elapsed time, resume restores play');
  await page.keyboard.down('Space');
  let upgraded = false;
  let died = false;
  for (let index = 0; index < 180; index++) {
    await page.waitForTimeout(300);
    const snapshot = await read();
    if (snapshot.mode === 'upgrade') {
      await page.screenshot({ path: path.join(ARTIFACTS, 'upgrade.png') });
      await page.locator('[data-action="upgrade"]').first().click();
      upgraded = true;
      if (!results.includes('Combat kills and experience produce upgrade choices')) results.push('Combat kills and experience produce upgrade choices');
    }
    if (snapshot.mode === 'end') { died = true; break; }
    if (!upgraded) {
      await page.keyboard.down('Space');
      await page.keyboard.down('ArrowRight');
    } else {
      await page.keyboard.up('Space');
      await page.keyboard.up('ArrowRight');
    }
  }
  await page.keyboard.up('Space'); await page.keyboard.up('ArrowRight');
  assert.ok(upgraded, 'Real inputs must complete combat and reach a level-up.');
  assert.ok(died, 'Stopping attacks must allow the defeat flow to complete.');
  const finalRun = await read();
  await page.screenshot({ path: path.join(ARTIFACTS, 'defeat.png') });
  await page.locator('#panel [data-action="start"]').click();
  await page.waitForFunction(() => window.__ASHEN_DIAGNOSTICS__.mode === 'play');
  const restarted = await read();
  assert.equal(restarted.kills, 0);
  assert.equal(restarted.player.hp, 100);
  assert.deepEqual(restarted.slots, [null, null, null]);
  assert.ok(restarted.time < 2);
  results.push('Defeat and restart clear prior combat progress');
  assert.deepEqual(errors, []);
  assert.deepEqual(externalRequests, []);
  await writeFile(path.join(ARTIFACTS, 'gameplay.json'), JSON.stringify({ results, finalRun, restarted, errors, externalRequests }, null, 2));
  console.log(JSON.stringify({ results, errors, externalRequests }, null, 2));
} finally {
  await browser.close();
}
