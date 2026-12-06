import { copyFile } from 'node:fs/promises';

// The accepted 2.5D baseline is the default build; experimental 3D has a separate entry.
await copyFile(
  new URL('../outputs/ashen-vigil-2d.html', import.meta.url),
  new URL('../outputs/ashen-vigil.html', import.meta.url),
);
console.log('Built the current 2.5D knight demo to outputs/ashen-vigil.html.');
