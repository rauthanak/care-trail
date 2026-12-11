// Local dev server (no dependencies): static files + /api/* functions, with .env.local loaded.
// Usage: node dev-server.js  →  http://localhost:3000
const http = require('http'), fs = require('fs'), path = require('path');
try { process.loadEnvFile(path.join(__dirname, '.env.local')); } catch (e) { console.log('No .env.local — AI endpoints will return 503.'); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const PORT = process.env.PORT || 3000;

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const api = /^\/api\/([a-z-]+)$/.exec(url.pathname);
  if (api && fs.existsSync(path.join(__dirname, 'api', api[1] + '.js'))) {
    let raw = ''; for await (const c of req) raw += c;
    req.body = raw ? JSON.parse(raw) : {};
    res.status = c => (res.statusCode = c, res);
    res.json = b => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(b)); };
    return require('./api/' + api[1] + '.js')(req, res);
  }
  const file = path.join(__dirname, path.normalize(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(__dirname) || !fs.existsSync(file) || file.includes(`${path.sep}.env`)) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`CareTrail dev server: http://localhost:${PORT}`));
