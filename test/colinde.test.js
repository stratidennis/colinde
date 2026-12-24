import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.js';
import { loadSongs, parseSong } from '../songs.js';

const songs = loadSongs();
const password = 'testing-only';

async function serverFor(t, file) {
  const server = createApp({ password, file }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const get = path => fetch(base + path);
  const post = (action, data, cookie = '', origin = base) => fetch(base + '/api/' + action, {
    method: 'POST', headers: { cookie, origin, 'content-type': 'application/json' },
    body: JSON.stringify(data),
  });
  async function login() {
    const response = await post('login', { password });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).length, songs.length);
    return response.headers.get('set-cookie').split(';')[0];
  }
  async function follow() {
    const response = await get('/api/live');
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    return async () => {
      while (true) {
        while (!buffer.includes('\n\n')) {
          const { value, done } = await reader.read();
          assert(!done);
          buffer += value;
        }
        const index = buffer.indexOf('\n\n');
        const event = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        if (!event.startsWith('event: pulse')) return JSON.parse(event.match(/data: (.*)/)[1]);
      }
    };
  }
  return { get, post, login, follow };
}

test('loads the provided songbook in performance order, including all verses and repeats', () => {
  assert.deepEqual(songs.map(s => s.id), [
    'frumoasa-zi-de-bucurii', 'ingeri-mii-in-ceruri-canta', 'inimi-pline',
    'deschideti-portile-colind', 'o-noapte-sfanta-binecuvantata', 'o-ce-veste-minunata',
    'veniti-sa-ne-nchinam-lui', 'isus-se-naste-azi', 'printul-pacii', 'sarbatori-fericite-n-isus',
  ]);
  assert.deepEqual(songs.map(s => s.key), ['Em', 'C', 'E', 'A', 'A', 'E', 'G', 'E', 'E', 'E']);
  assert.equal(songs[1].sections.filter(s => s.type === 'verse').length, 3);
  const chorus = songs[1].sections.find(s => s.type === 'chorus');
  assert.equal(chorus.repeat, 2);
  assert.equal(chorus.lines.length, 2);
  assert.match(chorus.lines[0], /orie,$/);
  assert.match(chorus.lines[1], /^\[C\]S-a/);
  assert.equal(songs[3].title, 'Deschideți portile / Colindăm colindăm');
  assert.deepEqual(songs[3].sections.at(-1).lines, ['Refren ×2', 'Punte ×2']);
  assert.match(songs[4].sections[0].lines[0], /^\[A\]O noapte/);
  assert.match(songs[5].sections[0].lines[3], /\[G#m\].*\[C#m\]/);
  assert.deepEqual(songs[7].sections.at(-1), { type: 'note', repeat: 1, lines: ['Punte ×2'] });
  assert.equal(songs[8].title, 'Prințul păcii a venit');
  assert.deepEqual(songs[8].sections.map(s => s.type), ['verse', 'prechorus', 'chorus', 'note', 'verse', 'note']);
  assert.equal(songs[8].sections[0].lines[0], '[A]Noaptea nu va dom[E]ni, răul se va sfâ[B]rși');
  assert.equal(songs[8].sections[2].repeat, 2);
  assert.match(songs[9].sections[0].lines[2], /\[C#m\]Isus/);
  assert.ok(songs.every(s => s.title && s.sections.length > 0));
});

test('Chords include bass notes, compound changes, suffixes and Romanian text', () => {
  const song = parseSong('demo', '{title: Test}\n{key: D}\n{x_performance_key: E}\n{soc}\n[D/F#]Şi [Bm7]cânţi [G A7]\n{eoc}');
  assert.deepEqual(song.sections, [{ type: 'chorus', repeat: 1, lines: ['[E/G#]Și [C#m7]cânți [A B7]'] }]);
});

test('protects song changes and signs out only the requesting device', async t => {
  const { get, post, login } = await serverFor(t);
  const choice = { id: songs[0].id };
  assert.equal((await get('/')).status, 200);
  assert.equal((await get('/leader')).status, 200);
  assert.equal((await get('/.env')).status, 404);
  assert.equal((await get('/api/songs')).status, 401);
  assert.equal((await post('select', choice)).status, 401);
  assert.equal((await post('login', { password: 'bad' })).status, 401);
  const otherDevice = await login();
  const cookie = await login();
  assert.equal((await post('select', choice, otherDevice)).status, 200);
  assert.equal((await post('select', choice, cookie, 'https://other.invalid')).status, 403);
  assert.equal((await post('select', { id: 'missing' }, cookie)).status, 400);
  assert.equal((await post('logout', {}, cookie)).status, 200);
  assert.equal((await post('select', choice, cookie)).status, 401);
  assert.equal((await post('select', { id: null }, otherDevice)).status, 200);
});

test('leader login lasts 72 hours from sign-in, even across repeated visits', async t => {
  const { post, login } = await serverFor(t);
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const response = await post('login', { password });
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /Max-Age=259200;/);
  const choose = () => post('select', { id: songs[0].id }, cookie.split(';')[0]);
  now += 24 * 60 * 60 * 1000;
  const secondDevice = await login();
  now += 48 * 60 * 60 * 1000 - 1;
  assert.equal((await choose()).status, 200);
  now += 1;
  assert.equal((await choose()).status, 401);
  assert.equal((await post('select', { id: null }, secondDevice)).status, 200);
});

test('fans out once per change and catches up late joiners', { timeout: 5000 }, async t => {
  const { follow, post, login } = await serverFor(t);
  const cookie = await login();
  const choose = id => post('select', { id }, cookie);
  const followers = await Promise.all(Array.from({ length: 20 }, follow));
  for (const next of followers) assert.equal(await next(), null);
  await choose(songs[0].id);
  followers.push(await follow());
  for (const next of followers) assert.deepEqual(await next(), songs[0]);
  await choose(songs[0].id);
  await choose(songs[1].id);
  for (const next of followers) assert.deepEqual(await next(), songs[1]);
  await choose(null);
  for (const next of followers) assert.equal(await next(), null);
});

test('restores a selection on startup and remembers a cleared screen', { timeout: 5000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'colinde-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'current');
  const app = await serverFor(t, file);
  const cookie = await app.login();
  await app.post('select', { id: songs[4].id }, cookie);
  const restored = await serverFor(t, file);
  assert.deepEqual(await (await restored.follow())(), songs[4]);
  await restored.post('select', { id: null }, await restored.login());
  const cleared = await serverFor(t, file);
  assert.equal(await (await cleared.follow())(), null);
});

test('home screen icons launch the saved role and stay in standalone mode', async t => {
  const { get } = await serverFor(t);
  for (const [route, start] of [['/', '/'], ['/leader', '/leader'], ['/leader/', '/leader']]) {
    const html = await (await get(route)).text();
    const manifestPath = html.match(/rel="manifest" href="([^"]+)"/)[1];
    const manifest = await (await get(manifestPath)).json();
    assert.equal(manifest.start_url, start);
    assert.equal(manifest.id, start);
    assert.equal(manifest.display, 'standalone');
    assert.equal((await get(manifest.icons[0].src)).headers.get('content-type'), 'image/png');
  }
  assert.equal((await get('/colindatori.webp')).headers.get('content-type'), 'image/webp');
});
