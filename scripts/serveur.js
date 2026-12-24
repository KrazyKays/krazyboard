// Serveur statique local, sous /krazyboard/ comme sur GitHub Pages.
// Usage : node scripts/serveur.js <dossier> <port>
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const BASE = '/krazyboard/';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
const [dossier = '.', port = '8000'] = process.argv.slice(2);

createServer((req, res) => {
  const chemin = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (chemin === '/') return res.writeHead(302, { location: BASE }).end();
  const fichier = join(dossier, chemin.slice(BASE.length) || 'index.html');
  if (!chemin.startsWith(BASE) || !statSync(fichier, { throwIfNoEntry: false })?.isFile())
    return res.writeHead(404).end();
  const type = TYPES[extname(fichier)] ?? 'application/octet-stream';
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
  createReadStream(fichier).pipe(res);
}).listen(Number(port), () => console.log(`http://localhost:${port}${BASE}`));
