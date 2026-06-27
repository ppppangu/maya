import { createReadStream, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

export async function readStorybookIndex(storybookRoot) {
  const indexPath = path.join(storybookRoot, 'index.json');
  if (!existsSync(indexPath) || !existsSync(path.join(storybookRoot, 'iframe.html'))) {
    throw new Error(`Missing Storybook static build at ${storybookRoot}. Run pnpm verify:ui-storybook-build first.`);
  }
  return JSON.parse(await readFile(indexPath, 'utf8'));
}

export function storybookStoryUrl(baseUrl, storyId, globals = {}) {
  const params = new URLSearchParams({ id: storyId, viewMode: 'story' });
  const globalsText = Object.entries(globals)
    .map(([key, value]) => `${key}:${String(value)}`)
    .join(';');
  if (globalsText) params.set('globals', globalsText);
  return `${baseUrl}/iframe.html?${params.toString()}`;
}

export async function startStaticServer(root) {
  const server = http.createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');
    const decodedPath = decodeURIComponent(url.pathname);
    const requestedPath = decodedPath === '/' ? '/index.html' : decodedPath;
    const filePath = path.resolve(root, `.${requestedPath}`);

    if (!filePath.startsWith(path.resolve(root))) {
      response.writeHead(403);
      response.end('Forbidden');
      return;
    }

    if (!existsSync(filePath)) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }

    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Type': mimeTypes[path.extname(filePath)] ?? 'application/octet-stream',
    });
    createReadStream(filePath).pipe(response);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Could not start Storybook static server.');

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    stop: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}
