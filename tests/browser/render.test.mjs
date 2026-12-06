import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ARTIFACTS = path.join(ROOT, 'work/validation/three_d');
const result = await build({ entryPoints: [path.join(ROOT, 'tests/browser/render-fixture.mjs')],
  bundle: true, minify: true, format: 'esm', write: false, target: 'es2022' });
const html = `<html><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script>
  (async()=>{${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}})();</script></html>`;
const fixturePath = path.join(ARTIFACTS, 'render-fixture.html');
await writeFile(fixturePath, html);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL(fixturePath).href);
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.waitForFunction(() => window.fixture.stats().frames > 40);
  const baseline = await page.evaluate(() => window.fixture.stats());
  await page.evaluate(() => window.fixture.setCase('hundred'));
  await page.waitForFunction(() => window.fixture.stats().recordedFrames.length >= 300);
  const stress = await page.evaluate(() => window.fixture.stats());
  assert.equal(stress.enemies, 100);
  await page.screenshot({ path: path.join(ARTIFACTS, 'hundred-enemies.png') });
  await page.evaluate(() => window.fixture.setCase('elements'));
  await page.waitForFunction(() => window.fixture.stats().recordedFrames.length >= 20);
  await page.screenshot({ path: path.join(ARTIFACTS, 'elements.png') });
  for (let attempt = 0; attempt < 5; attempt++) {
    await page.evaluate(() => window.fixture.setCase('baseline'));
    await page.waitForFunction(() => window.fixture.stats().recordedFrames.length >= 5);
  }
  const afterReset = await page.evaluate(() => window.fixture.stats());
  assert.equal(afterReset.meshes, baseline.meshes, 'Repeated resets must not retain enemy or drop meshes.');
  assert.deepEqual(errors, []);
  const samples = stress.recordedFrames.slice(30).sort((a, b) => a - b);
  const report = {
    viewport: '1440x900', browser: await browser.version(), workload: '100 visible/culled animated enemy rigs; renderer fixture, not full gameplay',
    baseline: { fps: baseline.fps, meshes: baseline.meshes, drawCalls: baseline.drawCalls },
    stress: { fps: stress.fps, meshes: stress.meshes, drawCalls: stress.drawCalls, p95FrameMs: samples[Math.floor(samples.length * 0.95)] },
    afterReset: { meshes: afterReset.meshes }, lights: await page.evaluate(() => window.fixture.lights()), errors,
  };
  await writeFile(path.join(ARTIFACTS, 'render.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally { await browser.close(); }
