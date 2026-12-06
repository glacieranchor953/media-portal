import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const [template, style, license] = await Promise.all([
  readFile(path.join(PROJECT_ROOT, 'src/index.html'), 'utf8'),
  readFile(path.join(PROJECT_ROOT, 'src/style.css'), 'utf8'),
  readFile(path.join(PROJECT_ROOT, 'node_modules/@babylonjs/core/license.md'), 'utf8'),
]);
const result = await build({
  entryPoints: [path.join(PROJECT_ROOT, 'src/main.mjs')], bundle: true, minify: true,
  format: 'esm', target: 'es2022', write: false, legalComments: 'inline',
});
const javascript = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = template.replace('/* APP_STYLE */', () => style).replace('/* APP_SCRIPT */', () => `\n(async()=>{\n${javascript}\n})();\n`);
await mkdir(path.join(PROJECT_ROOT, 'outputs'), { recursive: true });
await writeFile(path.join(PROJECT_ROOT, 'outputs/ashen-vigil-3d.html'), html);
await writeFile(path.join(PROJECT_ROOT, 'outputs/BABYLON-LICENSE.txt'), license);
console.log(`Built separate 3D backup: ${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MiB`);
