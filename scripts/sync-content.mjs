import { access, cp, mkdir, readdir } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(root, 'public');
// Merge media sources into public instead of deleting existing public assets.
async function syncMediaDirectory(source, destination) {
  try {
    await access(source, constants.R_OK);
    await mkdir(destination, { recursive: true });
    const entries = await readdir(source, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === '.DS_Store') continue;
      await cp(path.join(source, entry.name), path.join(destination, entry.name), {
        recursive: true,
        force: true,
      });
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

await syncMediaDirectory(path.join(root, 'images'), path.join(publicRoot, 'images'));
await syncMediaDirectory(path.join(root, 'media'), path.join(publicRoot, 'media'));

console.log('Đã đồng bộ images/ và media/ vào public/.');
