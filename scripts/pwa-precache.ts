import { readdir } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';

async function listPublicFiles(directory: string, root = directory): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listPublicFiles(fullPath, root);
    if (!entry.isFile()) return [];
    const relativePath = path.relative(root, fullPath).split(path.sep).join('/');
    return relativePath === 'sw.js' ? [] : [relativePath];
  }));
  return nested.flat();
}

export default function pwaPrecache(): Plugin {
  let config: ResolvedConfig;

  return {
    name: 'nusakata-pwa-precache',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    async generateBundle(_options, bundle) {
      const publicFiles = await listPublicFiles(config.publicDir);
      const outputFiles = Object.keys(bundle).filter((file) => file !== 'precache-manifest.json');
      const files = [...new Set([...outputFiles, ...publicFiles])].sort();
      this.emitFile({
        type: 'asset',
        fileName: 'precache-manifest.json',
        source: JSON.stringify({ files }),
      });
    },
  };
}
