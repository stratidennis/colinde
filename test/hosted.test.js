import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/[action].js';
import { store } from '../live-store.js';
import { siteFiles } from '../site.js';

test('browser build contains only public files', () => {
  const files = siteFiles();
  for (const page of ['index.html', 'leader.html']) {
    const html = files.get(page).toString();
    assert.match(html, /<html lang="ro" translate="no">/);
    assert.match(html, /<meta name="google" content="notranslate">/);
  }
  for (const name of files.keys()) {
    assert.match(name, /^(?:fonts\/[\w.-]+\.(?:woff2|txt)|[\w-]+\.(?:html|css|js|webp|svg|png|webmanifest))$/);
    assert.doesNotMatch(name, /server|live-store|songs|\.env/);
  }
});

test('hosted API keeps the leader cookie private and broadcasts only changed songs', async t => {
  const env = process.env.LEADER_PASSWORD;
  process.env.LEADER_PASSWORD = 'temporary-test';
  t.after(() => {
    if (env === undefined) delete process.env.LEADER_PASSWORD;
    else process.env.LEADER_PASSWORD = env;
  });

  const base = 'https://reader.example';
  function call(route, data, cookie = '', origin = base) {
    return handler.fetch(new Request(base + '/api/' + route, {
      method: data ? 'POST' : 'GET',
      headers: { origin, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    }));
  }

  const sessions = new Set();
  let publish;
  t.mock.method(store, 'ready', () => false);
  assert.equal((await call('login', {})).status, 503);
  store.ready.mock.mockImplementation(() => true);
  t.mock.method(store, 'allowLogin', async () => true);
  t.mock.method(store, 'login', async (hash, lifetime) => {
    assert.equal(lifetime, 259200);
    sessions.add(hash);
  });
  t.mock.method(store, 'authorized', async hash => sessions.has(hash));
  t.mock.method(store, 'logout', async hash => sessions.delete(hash));
  t.mock.method(store, 'select', async (hash, id) => {
    if (!sessions.has(hash)) return false;
    publish(id);
    return true;
  });
  t.mock.method(store, 'follow', (signal, callback) => new Promise(resolve => {
    signal.addEventListener('abort', () => resolve(), { once: true });
    publish = callback;
    callback('');
  }));

  const stream = await call('live');
  const reader = stream.body.getReader();
  t.after(() => reader.cancel());
  const read = async () => new TextDecoder().decode((await reader.read()).value);
  assert.match(await read(), /retry:/);
  assert.match(await read(), /data: null/);
  assert.equal((await call('login', { password: 'bad' })).status, 401);
  const credentials = { password: process.env.LEADER_PASSWORD };
  assert.equal((await call('login', credentials, '', 'https://example.net')).status, 403);
  const response = await call('login', credentials);
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /Max-Age=259200;/);
  assert.match(cookie, /Secure; HttpOnly; SameSite=Strict/);
  for (const hash of sessions) assert.ok(!cookie.includes(hash));
  const key = cookie.split(';')[0];
  const songs = await response.json();
  const second = await call('login', credentials);
  const otherKey = second.headers.get('set-cookie').split(';')[0];
  assert.notEqual(key, otherKey);
  assert.equal((await call('songs', undefined, key)).status, 200);
  assert.equal((await call('select', { id: songs[0].id })).status, 401);
  for (const index of [0, 0, 1]) {
    assert.equal((await call('select', { id: songs[index].id }, key)).status, 200);
  }
  for (const index of [0, 1]) {
    assert.equal(JSON.parse((await read()).slice(6)).id, songs[index].id);
  }
  assert.equal((await call('select', { id: null }, key)).status, 200);
  assert.match(await read(), /data: null/);
  assert.equal((await call('logout', {}, key)).status, 200);
  assert.equal((await call('select', { id: null }, key)).status, 401);
  assert.equal((await call('songs', undefined, otherKey)).status, 200);
  assert.equal((await call('select', { id: songs[1].id }, otherKey)).status, 200);
  assert.equal(JSON.parse((await read()).slice(6)).id, songs[1].id);
});
