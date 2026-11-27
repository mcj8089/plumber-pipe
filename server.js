// Simple static file server for dev testing
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const ROOT = path.resolve(__dirname);
const PORT = 8000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function safeJoin(root, target) {
  const p = path.normalize(path.join(root, target));
  if (!p.startsWith(root)) return null;
  return p;
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  let pathname = decodeURIComponent(parsed.pathname);
  if (pathname === '/') pathname = '/index.html';

  const filepath = safeJoin(ROOT, pathname);
  if (!filepath) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  // Try filepath, or filepath/index.html for dirs
  let finalPath = filepath;
  if (!fs.existsSync(filepath)) {
    // Try with extensions or index
    const withExt = filepath + '.js';
    if (fs.existsSync(withExt)) finalPath = withExt;
    else {
      const idx = path.join(filepath, 'index.html');
      if (fs.existsSync(idx)) finalPath = idx;
      else {
        res.writeHead(404);
        res.end('Not Found: ' + pathname);
        console.log('[404]', pathname);
        return;
      }
    }
  } else if (fs.statSync(filepath).isDirectory()) {
    const idx = path.join(filepath, 'index.html');
    if (fs.existsSync(idx)) finalPath = idx;
  }

  const ext = path.extname(finalPath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';

  fs.readFile(finalPath, (err, data) => {
    if (err) {
      res.writeHead(500);
      return res.end('Server error');
    }
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`[Plumber Pipe] Server running at http://localhost:${PORT}`);
  console.log(`Root: ${ROOT}`);
});
