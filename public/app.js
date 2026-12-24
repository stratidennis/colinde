import './fullscreen.js';
import { render } from './lyrics.js';

const $ = id => document.getElementById(id);
const leader = location.pathname.startsWith('/leader');
const picker = $('picker');
let current, stream, watchdog, busy = false;
let chords = false;
try { chords = localStorage.getItem('chords') === 'on'; } catch {}
$('chords').setAttribute('aria-checked', String(chords));

async function api(action, data) {
  const options = data === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  };
  const response = await fetch('/api/' + action, { ...options, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('HTTP ' + response.status, { cause: response.status });
  return response.json();
}

// Only keep the display awake while a song is visible. The OS can release
// the lock at any time, so retry on return or on the next tap.
let wakeLock, requesting = false;
function releaseScreen() {
  $('keep-awake').hidden = true;
  wakeLock?.release().catch(() => {});
  wakeLock = null;
}

async function stayAwake() {
  if (!current || document.hidden) return releaseScreen();
  if (!navigator.wakeLock || wakeLock || requesting) return;
  requesting = true;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!current || document.hidden || lock.released) {
      await lock.release();
      return;
    }
    wakeLock = lock;
    lock.addEventListener('release', () => {
      if (wakeLock === lock) wakeLock = null;
    }, { once: true });
    $('keep-awake').hidden = true;
  } catch {
    // Offer a tap only if the page hasn't received a user gesture yet.
    $('keep-awake').hidden = !current || document.hidden || navigator.userActivation?.hasBeenActive !== false;
  } finally {
    requesting = false;
  }
}
document.addEventListener('visibilitychange', stayAwake);
document.addEventListener('click', stayAwake);
window.addEventListener('pagehide', releaseScreen);
window.addEventListener('pageshow', stayAwake);

function connection(online) {
  const status = $('connection');
  status.classList.toggle('offline', !online);
  const text = online ? 'Conectat' : 'Reconectare…';
  if (status.textContent !== text) status.textContent = text;
  status.hidden = Boolean(online && current);
  clearTimeout(watchdog);
  watchdog = setTimeout(connect, online ? 35000 : 10000);
}

function showSong(song, force = false) {
  if (!force && current !== undefined && current?.id === song?.id) return;
  current = song;
  document.body.classList.toggle('singing', !!song);
  $('title').textContent = song?.title || 'Colinde';
  document.title = (song ? song.title + ' · ' : '') + (leader ? 'Colinde · Lider' : 'Colinde');
  $('key').textContent = song?.key || '';
  $('key').hidden = !chords || !song?.key;
  $('reader').hidden = !song;
  $('waiting').hidden = !!song;
  $('clear').hidden = !song;
  $('connection').hidden = !!song && !$('connection').classList.contains('offline');
  for (const button of $('songs').children) {
    if (button.dataset.id === song?.id) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  if (song) render(song, chords);
  else $('lyrics').replaceChildren();
  stayAwake();
}

function connect() {
  stream?.close();
  clearTimeout(watchdog);
  if (stream && !navigator.onLine) {
    connection(false);
    return;
  }
  stream = new EventSource('/api/live');
  stream.onmessage = event => {
    showSong(JSON.parse(event.data));
    connection(true);
  };
  stream.addEventListener('pulse', () => connection(true));
  stream.addEventListener('renew', connect);
  stream.onerror = () => connection(false);
  watchdog = setTimeout(() => { connection(false); connect(); }, 10000);
}

window.addEventListener('online', () => { if (stream) connect(); });
window.addEventListener('offline', () => {
  if (stream) {
    stream.close();
    connection(false);
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && stream) connect();
});
window.addEventListener('pageshow', event => { if (event.persisted && stream) connect(); });

$('chords').onclick = () => {
  chords = !chords;
  $('chords').setAttribute('aria-checked', String(chords));
  try { localStorage.setItem('chords', chords ? 'on' : 'off'); } catch {}
  if (current) showSong(current, true);
};

function openMenu() {
  $('feedback').textContent = '';
  picker.showModal();
  $('songs').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}
$('menu').onclick = $('choose').onclick = openMenu;
$('close').onclick = () => picker.close();
picker.onclick = event => {
  const bounds = picker.getBoundingClientRect();
  if (event.target === picker && (event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom)) picker.close();
};

function login(message = '') {
  stream?.close();
  stream = null;
  clearTimeout(watchdog);
  picker.close();
  current = undefined;
  releaseScreen();
  $('songs').replaceChildren();
  $('lyrics').replaceChildren();
  for (const id of ['menu', 'chords', 'reader', 'key', 'waiting', 'connection']) $(id).hidden = true;
  $('brand').hidden = $('login').hidden = false;
  document.body.classList.remove('singing');
  $('title').textContent = 'Colinde';
  document.title = 'Colinde · Lider';
  $('error').textContent = message;
  $('password').value = '';
  reveal(false);
}

function start(catalog) {
  $('login').hidden = true;
  $('chords').hidden = false;
  if (leader) {
    $('menu').hidden = $('choose').hidden = false;
    $('brand').hidden = $('message').hidden = true;
    for (const song of catalog) {
      const button = document.createElement('button');
      button.dataset.id = song.id;
      for (const value of [song.number, song.title, song.key]) {
        const span = document.createElement('span');
        span.textContent = value;
        button.append(span);
      }
      button.onclick = () => manage('select', song.id);
      $('songs').append(button);
    }
  }
  connect();
}

async function manage(action, id) {
  if (busy) return;
  busy = true;
  $('feedback').textContent = '';
  picker.setAttribute('aria-busy', 'true');
  try {
    const result = await api(action, { id });
    if (action === 'logout') login();
    else {
      showSong(result);
      picker.close();
    }
  } catch (error) {
    if (error.cause === 401) login('Sesiunea a expirat. Introdu parola din nou.');
    else $('feedback').textContent = 'Nu am primit confirmarea. Verifică semnalul și încearcă din nou.';
  } finally {
    busy = false;
    picker.removeAttribute('aria-busy');
  }
}

$('clear').onclick = () => manage('select', null);
$('logout').onclick = () => manage('logout');

function reveal(visible) {
  $('password').type = visible ? 'text' : 'password';
  $('reveal').setAttribute('aria-pressed', String(visible));
  $('slash').style.display = visible ? '' : 'none';
}
$('reveal').onclick = () => reveal($('password').type === 'password');
document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('[type=submit]');
  button.disabled = true;
  $('error').textContent = '';
  try {
    start(await api('login', { password: $('password').value }));
    $('password').value = '';
    openMenu();
  } catch (error) {
    $('error').textContent = ({
      401: 'Parolă incorectă. Încearcă din nou.',
      429: 'Prea multe încercări. Așteaptă un minut.',
    })[error.cause] || 'Conectarea a eșuat. Încearcă din nou.';
    $('password').select();
  } finally {
    button.disabled = false;
  }
};

// A dropped connection does not mean the leader's session has expired.
async function restoreLeader(delay = 2000) {
  let catalog;
  try {
    catalog = await api('songs');
  } catch (error) {
    if (error.cause === 401) return login();
    const status = $('connection');
    status.hidden = false;
    status.classList.add('offline');
    status.textContent = 'Reconectare…';
    setTimeout(() => restoreLeader(Math.min(delay * 2, 30000)), delay);
    return;
  }
  start(catalog);
}

if (leader) restoreLeader();
else start();
