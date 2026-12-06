import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ARTIFACTS = path.join(ROOT, 'work/validation/three_d');
await mkdir(ARTIFACTS, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text().slice(0, 400)); });
  await page.goto(pathToFileURL(path.join(ROOT, 'outputs/ashen-vigil-3d.html')).href);
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, { timeout: 45000 });
  await page.waitForFunction(() => window.__ASHEN_DIAGNOSTICS__?.frames > 40);
  await page.screenshot({ path: path.join(ARTIFACTS, 'title.png') });
  await page.getByRole('button', { name: /踏入长夜/ }).click();
  await page.waitForFunction(() => window.__ASHEN_DIAGNOSTICS__?.mode === 'play');
  await page.screenshot({ path: path.join(ARTIFACTS, 'gameplay.png') });
  const report = { diagnostics: await page.evaluate(() => window.__ASHEN_DIAGNOSTICS__), errors };
  await writeFile(path.join(ARTIFACTS, 'preview.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
