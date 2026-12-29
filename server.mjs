import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const types = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', webp: 'image/webp' };
const port = Number(process.argv[2] || 4173);
createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!/^(index\.html|src\/[\w-]+\.(mjs|css)|data\/[\w-]+\.json|assets\/social\/[\w-]+\.(?:png|webp))$/.test(file)) {
      response.writeHead(404).end();
      return;
    }
    const body = await readFile(new URL(file, root));
    response.writeHead(200, { 'Content-Type': types[file.split('.').pop()], 'X-Content-Type-Options': 'nosniff' }).end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('PharmaMap: http://127.0.0.1:' + port));

