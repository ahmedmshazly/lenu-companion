// Tiny static file server for E2E targets that vite preview cannot serve
// (the no-API variant in apps/marketing/dist-noapi). SPA fallback: any
// unknown path serves index.html, mirroring the Firebase Hosting rewrite.
// Serves directories via their index.html (so /demos/<slug>/ works).
// Usage: node e2e/serve.mjs <root-dir> <port>
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const [rootArg, portArg] = process.argv.slice(2);
if (!rootArg || !portArg) {
  console.error('usage: node e2e/serve.mjs <root-dir> <port>');
  process.exit(1);
}
const root = resolve(rootArg);
const port = Number(portArg);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
};

async function serveFile(path, res) {
  const data = await readFile(path);
  res.writeHead(200, {
    'content-type': MIME[extname(path)] || 'application/octet-stream',
  });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let path = normalize(join(root, url));
    if (!path.startsWith(root)) {
      res.writeHead(403);
      res.end();
      return;
    }
    try {
      const st = await stat(path);
      if (st.isDirectory()) path = join(path, 'index.html');
      await serveFile(path, res);
      return;
    } catch {
      // fall through to SPA fallback
    }
    await serveFile(join(root, 'index.html'), res);
  } catch {
    res.writeHead(404);
    res.end();
  }
});

server.listen(port, () => {
  console.log(`e2e static server: ${root} on :${port}`);
});
