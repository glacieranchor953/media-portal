import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUTPUT_ROOT = fileURLToPath(new URL('../outputs/', import.meta.url));
const PREVIEW_HOST = process.env.PREVIEW_HOST ?? '127.0.0.1';
const PREVIEW_PORT = Number(process.env.PREVIEW_PORT ?? 4173);
if (PREVIEW_HOST !== '127.0.0.1' || !Number.isInteger(PREVIEW_PORT) || PREVIEW_PORT < 1024 || PREVIEW_PORT > 65535) {
  throw new Error('Preview requires localhost and a port between 1024 and 65535.');
}
createServer(async (request, response) => {
  const filename = request.url === '/' ? 'ashen-vigil.html' : request.url?.slice(1);
  if (!['ashen-vigil.html', 'ashen-vigil-2d.html', 'BABYLON-LICENSE.txt'].includes(filename)) {
    response.writeHead(404); response.end('Not found'); return;
  }
  try {
    const content = await readFile(path.join(OUTPUT_ROOT, filename));
    response.writeHead(200, { 'Content-Type': filename.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8' });
    response.end(content);
  } catch (error) {
    console.error(`[preview][ERROR] Cannot load preview | context: ${JSON.stringify({ code: error.code })}`);
    response.writeHead(500); response.end('Preview unavailable');
  }
}).listen(PREVIEW_PORT, PREVIEW_HOST, () => console.log(`Preview: http://${PREVIEW_HOST}:${PREVIEW_PORT}`));
