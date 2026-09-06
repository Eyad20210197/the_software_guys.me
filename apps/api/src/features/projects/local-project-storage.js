import path from 'node:path';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const extensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

export function createLocalProjectStorage({ rootDirectory, publicApiUrl }) {
  return {
    accepts(mimeType) { return Object.hasOwn(extensions, mimeType); },
    async save(buffer, mimeType) {
      await mkdir(rootDirectory, { recursive: true });
      const storageKey = `${randomUUID()}${extensions[mimeType]}`;
      await writeFile(path.join(rootDirectory, storageKey), buffer, { flag: 'wx' });
      return { storageKey, url: `${publicApiUrl}/media/projects/${storageKey}` };
    },
    url(storageKey) { return `${publicApiUrl}/media/projects/${storageKey}`; },
    async remove(storageKey) {
      await unlink(path.join(rootDirectory, path.basename(storageKey))).catch(error => {
        if (error.code !== 'ENOENT') throw error;
      });
    },
  };
}
