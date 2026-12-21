import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadSongs } from './songs.js';

const assets = new Map();
for (const name of ['index.html', 'app.js', 'lyrics.js', 'fullscreen.js', 'icon.png', 'colindatori.webp', 'styles.css', 'star.svg', 'mark.svg',
  ...readdirSync(new URL('./public/fonts/', import.meta.url)).filter(f => f.endsWith('.woff2')).map(f => 'fonts/' + f)]) {
  const mime = { png: 'image/png', webp: 'image/webp', html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
  assets.set('/' + name, { mime: mime[name.split('.').pop()], body: readFileSync(new URL('./public/' + name, import.meta.url)) });
}

// A leader who saves the page to their phone should reopen the leader route.
const leaderHtml = assets.get('/index.html').body.toString().replace('/app.webmanifest', '/leader.webmanifest');

const digest = value => createHash('sha256').update(value).digest();
const lifetime = 12 * 60 * 60;

export function createApp({ password, file }) {
  if (!password) throw Error('Set LEADER_PASSWORD in .env before starting Colinde.');
  const secret = digest(password);
  const songs = loadSongs();
  const catalog = songs.map(({ sections, ...info }) => info);
  const clients = new Set();
  const attempts = new Map();
  let session, expires, current = null;
  if (file) {
    try {
      const id = readFileSync(file, 'utf8');
      current = songs.find(song => song.id === id) || null;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  const event = () => 'data: ' + JSON.stringify(current) + '\n\n';
  const timer = setInterval(() => {
    for (const res of clients) res.write('event: pulse\ndata: 1\n\n');
    for (const [ip, record] of attempts) if (record.until <= Date.now()) attempts.delete(ip);
  }, 15000).unref();

  const server = createServer(async (req, res) => {
    const route = req.url.split('?')[0];
    const json = (code, value = {}) => {
      res.writeHead(code, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(value));
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    const token = req.headers.cookie?.match(/(?:^|;\s*)colinde=([a-f0-9]+)(?:;|$)/)?.[1];
    const authorized = session && token === session && Date.now() < expires;
    if (req.method === 'GET') {
      if (route === '/app.webmanifest' || route === '/leader.webmanifest') {
        const leader = route === '/leader.webmanifest';
        const start = leader ? '/leader' : '/';
        res.writeHead(200, { 'Content-Type': 'application/manifest+json' });
        return res.end(JSON.stringify({
          id: start, name: leader ? 'Colinde · Lider' : 'Colinde', start_url: start,
          display: 'standalone', theme_color: '#000000', background_color: '#000000',
          icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }],
        }));
      }
      if (route === '/api/live') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no',
        });
        res.write('retry: 1500\n' + event());
        clients.add(res);
        res.on('close', () => clients.delete(res));
        return;
      }
      if (route === '/api/songs') return authorized ? json(200, catalog) : json(401);
      const asset = assets.get(['/', '/leader', '/leader/'].includes(route) ? '/index.html' : route);
      if (!asset) return json(404);
      if (asset.mime === 'font/woff2') res.setHeader('Cache-Control', 'public, max-age=604800');
      res.writeHead(200, { 'Content-Type': asset.mime });
      return res.end(route === '/leader' || route === '/leader/' ? leaderHtml : asset.body);
    }
    if (req.method !== 'POST') return json(405);
    if (req.headers['content-type'] !== 'application/json' ||
        (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)) return json(403);
    if (route !== '/api/login' && !authorized) return json(401);
    let data;
    try {
      let body = '';
      for await (const chunk of req.setEncoding('utf8')) {
        body += chunk;
        if (body.length > 2048) return json(413);
      }
      data = JSON.parse(body);
    } catch { return json(400); }
    const cookie = (value, age) => res.setHeader('Set-Cookie',
      'colinde=' + value + '; Path=/api; Max-Age=' + age + '; HttpOnly; SameSite=Strict');
    if (route === '/api/login') {
      const ip = req.socket.remoteAddress;
      let record = attempts.get(ip);
      if (!record || record.until <= Date.now()) record = { count: 0, until: Date.now() + 60000 };
      if (record.count >= 8) return json(429);
      if (typeof data?.password !== 'string' || !timingSafeEqual(secret, digest(data.password))) {
        record.count++;
        attempts.set(ip, record);
        return json(401);
      }
      attempts.delete(ip);
      session = randomBytes(32).toString('hex');
      expires = Date.now() + lifetime * 1000;
      cookie(session, lifetime);
      return json(200, catalog);
    }
    if (route === '/api/logout') {
      session = null;
      cookie('', 0);
      return json(200);
    }
    if (route !== '/api/select') return json(404);
    const song = data?.id === null ? null : songs.find(entry => entry.id === data?.id);
    if (song === undefined) return json(400);
    if (current !== song) {
      if (file) {
        try {
          writeFileSync(file + '.tmp', song?.id || '');
          renameSync(file + '.tmp', file);
        } catch { return json(500); }
      }
      current = song;
      const update = event();
      for (const client of clients) client.write(update);
    }
    return json(200, current);
  });
  server.on('close', () => clearInterval(timer));
  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  createApp({ password: process.env.LEADER_PASSWORD, file: resolve('.current') }).listen(port, host, () => {
    console.log('Colinde • http://' + host + ':' + port + '/  •  Leader /leader');
  });
}
