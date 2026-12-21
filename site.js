import { readFileSync, readdirSync } from 'node:fs';

function manifest(leader) {
  const start = leader ? '/leader' : '/';
  return JSON.stringify({
    id: start, name: leader ? 'Colinde · Lider' : 'Colinde', start_url: start,
    display: 'standalone', theme_color: '#000000', background_color: '#000000',
    icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }],
  });
}

// Share the same explicit list of browser files locally and on the CDN.
export function siteFiles() {
  const files = new Map();
  const base = new URL('./public/', import.meta.url);
  const fonts = readdirSync(new URL('fonts/', base)).filter(f => /\.(woff2|txt)$/.test(f));
  for (const name of ['index.html', 'app.js', 'lyrics.js', 'fullscreen.js', 'icon.png',
    'colindatori.webp', 'styles.css', 'star.svg', 'mark.svg', ...fonts.map(f => 'fonts/' + f)]) {
    files.set(name, readFileSync(new URL(name, base)));
  }
  files.set('leader.html', files.get('index.html').toString().replace('/app.webmanifest', '/leader.webmanifest'));
  files.set('app.webmanifest', manifest(false));
  files.set('leader.webmanifest', manifest(true));
  return files;
}
