import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(path.join(ROOT, 'outputs/ashen-vigil-3d.html')).href);
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  const levels = await page.evaluate(() => window.__ASHEN_DIAGNOSTICS__.surfaceTextureLevels);
  for (const material of levels) {
    assert.equal(material.albedo, 1, `${material.name}: relief strength must not dim the base color`);
    assert.ok(material.bump < 0.2, `${material.name}: relief remains subtle`);
  }
  console.log('PASS: stone relief and surface color have independent strengths.');
} finally {
  await browser.close();
}
