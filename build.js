import { mkdirSync, writeFileSync } from 'node:fs';
import { siteFiles } from './site.js';
import { loadSongs } from './songs.js';

const songs = loadSongs();
if (!songs.length || songs.some(song => !song.sections.length)) throw Error('Empty song or songbook');
mkdirSync('dist/fonts', { recursive: true });
for (const [name, content] of siteFiles()) writeFileSync('dist/' + name, content);
console.log('Prepared the reader and validated ' + songs.length + ' carols.');
