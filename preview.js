// Mostra o site montado no seu computador, do jeito que o GitHub Pages mostra.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const DIST = new URL('./dist/', import.meta.url);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const PORT = process.env.PORT ?? 3000;

createServer(async (req, res) => {
  let path = new URL(req.url, 'http://x').pathname;
  if (path === '/') path = '/index.html';
  else if (!extname(path)) path += '.html';
  const safe = /^\/(fonts\/|assistir\/)?[\w-]+\.\w+$/.test(path);
  const file = safe ? await readFile(new URL(`.${path}`, DIST)).catch(() => null) : null;
  res.writeHead(file ? 200 : 404, { 'Content-Type': file ? TYPES[extname(path)] ?? 'application/octet-stream' : TYPES['.html'] });
  res.end(file ?? await readFile(new URL('404.html', DIST)));
}).listen(PORT, '127.0.0.1', () => console.log(`Prévia em http://localhost:${PORT}`));
