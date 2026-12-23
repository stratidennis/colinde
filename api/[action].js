import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { leaderSessionSeconds } from '../session.js';
import { loadSongs } from '../songs.js';
import { store } from '../live-store.js';

const songs = loadSongs();
const catalog = songs.map(({ sections, ...info }) => info);
const songFor = id => songs.find(song => song.id === id) || null;
const digest = value => createHash('sha256').update(value).digest();
const noCache = { 'Cache-Control': 'private, no-store, no-transform' };

function json(status, data = {}, token) {
  const headers = new Headers(noCache);
  if (token !== undefined) {
    headers.set('Set-Cookie', 'colinde=' + token + '; Path=/api; Max-Age=' +
      (token ? leaderSessionSeconds : 0) + '; Secure; HttpOnly; SameSite=Strict');
  }
  return Response.json(data, { status, headers });
}

// Renew before the host's five-minute request limit. Every new stream
// starts with the latest selection, including after a phone wakes up.
function live(request) {
  const stop = new AbortController();
  const signal = AbortSignal.any([request.signal, stop.signal]);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = text => {
        if (!signal.aborted) controller.enqueue(encoder.encode(text + '\n\n'));
      };
      let previous;
      const update = id => {
        const song = songFor(id);
        if (previous !== song) send('data: ' + JSON.stringify(song));
        previous = song;
      };
      const ping = setInterval(() => send('event: pulse\ndata: 1'), 15000);
      const renew = setTimeout(() => {
        send('event: renew\ndata: 1');
        stop.abort();
      }, 240000);
      signal.addEventListener('abort', () => {
        clearInterval(ping);
        clearTimeout(renew);
        try { controller.close(); } catch { /* browser already disconnected */ }
      }, { once: true });
      send('retry: 1500');
      store.follow(signal, update).catch(() => {
        if (!signal.aborted) console.error('Song stream interrupted');
      }).finally(() => stop.abort());
    },
    cancel() { stop.abort(); },
  });
  return new Response(stream, { headers: { ...noCache, 'Content-Type': 'text/event-stream; charset=utf-8' } });
}

async function handle(request) {
  const password = process.env.LEADER_PASSWORD;
  if (!password || !store.ready()) return json(503);
  const url = new URL(request.url);
  const route = url.pathname;
  if (request.method === 'GET' && route === '/api/live') return live(request);
  const token = request.headers.get('cookie')?.match(/(?:^|;\s*)colinde=([a-f0-9]{64})(?:;|$)/)?.[1];
  const session = token && digest(password + ':' + token).toString('hex');
  if (request.method === 'GET' && route === '/api/songs') {
    return session && await store.authorized(session) ? json(200, catalog) : json(401);
  }
  if (request.method !== 'POST') return json(405);
  const origin = request.headers.get('origin');
  if ((origin && origin !== url.origin) || request.headers.get('content-type') !== 'application/json') {
    return json(403);
  }
  if (Number(request.headers.get('content-length')) > 2048) return json(413);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return json(413);
    body = JSON.parse(raw);
  } catch { return json(400); }
  if (route === '/api/login') {
    const ip = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const bucket = digest(ip).toString('hex');
    if (!await store.allowLogin(bucket)) return json(429);
    if (typeof body?.password !== 'string' || !timingSafeEqual(digest(body.password), digest(password))) {
      return json(401);
    }
    const next = randomBytes(32).toString('hex');
    await store.login(digest(password + ':' + next).toString('hex'), leaderSessionSeconds, bucket);
    return json(200, catalog, next);
  }
  if (!session) return json(401);
  if (route === '/api/logout') {
    return await store.logout(session) ? json(200, {}, '') : json(401);
  }
  if (route !== '/api/select') return json(404);
  const song = songFor(body?.id);
  if (!song && body?.id !== null) return json(400);
  return await store.select(session, song?.id || '') ? json(200, song) : json(401);
}

export default {
  async fetch(request) {
    try { return await handle(request); }
    catch {
      console.error('Shared song state unavailable');
      return json(503);
    }
  },
};
