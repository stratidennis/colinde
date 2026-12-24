import { readdirSync, readFileSync } from 'node:fs';

const order = [
  'frumoasa-zi-de-bucurii', 'ingeri-mii-in-ceruri-canta', 'inimi-pline',
  'deschideti-portile-colind', 'o-noapte-sfanta-binecuvantata', 'o-ce-veste-minunata',
  'veniti-sa-ne-nchinam-lui', 'isus-se-naste-azi', 'printul-pacii', 'sarbatori-fericite-n-isus',
];
const titles = {
  'ingeri-mii-in-ceruri-canta': 'Îngeri mii în ceruri cântă',
  'deschideti-portile-colind': 'Deschideți porțile - colind',
  'o-noapte-sfanta-binecuvantata': 'O noapte sfântă, binecuvântată',
  'o-ce-veste-minunata': 'O, ce veste minunată',
  'isus-se-naste-azi': 'Isus se naște azi',
  'printul-pacii': 'Prințul păcii a venit',
};

const sharp = 'C C# D D# E F F# G G# A A# B'.split(' ');
const flat = 'C Db D Eb E F Gb G Ab A Bb B'.split(' ');
function pitch(key) {
  const root = key?.match(/^[A-G][#b]?/)?.[0];
  return Math.max(sharp.indexOf(root), flat.indexOf(root));
}

function transpose(line, key, target) {
  const delta = pitch(target) - pitch(key);
  if (!delta || pitch(target) < 0 || pitch(key) < 0) return line;
  const scale = target.includes('b') ? flat : sharp;
  return line.replace(/\[([^\]]+)\]/g, (_, chord) =>
    '[' + chord.replace(/(^|[\s/])([A-G][#b]?)/g, (original, separator, root) =>
      pitch(root) < 0 ? original : separator + scale[(pitch(root) + delta + 12) % 12]) + ']');
}

export function parseSong(id, source) {
  const meta = {};
  const sections = [];
  let section, type, repeat;
  for (const raw of source.normalize().split(/\r?\n/)) {
    const line = raw.trim().replace(/[şţŞŢ]/g, c => 'șțȘȚ'['şţŞŢ'.indexOf(c)]);
    const directive = line.match(/^\{([\w-]+)(?::\s*(.*?))?\}$/);
    if (directive) {
      const [, name, value] = directive;
      if (name.startsWith('start_of_') || name === 'soc') {
        section = { type: type || (name === 'soc' ? 'chorus' : name.slice(9)),
          repeat: repeat || 1, lines: [] };
        type = repeat = undefined;
      } else if (name.startsWith('end_of_') || name === 'eoc') {
        section = undefined;
      } else if (name === 'x_type') type = value.toLowerCase();
      else if (name === 'x_repeat') repeat = Number(value);
      else if (name === 'comment' || name === 'c') {
        sections.push({ type: 'note', repeat: 1, lines: [value] });
        section = undefined;
      } else meta[name] = value;
    } else if (!line) {
      section = undefined;
    } else if (!line.startsWith('#')) {
      section ??= { type: 'verse', repeat: 1, lines: [] };
      if (!section.lines.length) sections.push(section);
      section.lines.push(line);
    }
  }
  const key = meta.x_performance_key || meta.key || '';
  for (const part of sections) {
    part.lines = part.lines.map(line => transpose(line, meta.key, key));
  }
  return { id, title: titles[id] || meta.title || meta.t || id, key, sections };
}

export function loadSongs() {
  const dir = new URL('./songs/', import.meta.url);
  const files = readdirSync(dir).filter(name => name.endsWith('.chopro'));
  const ids = files.map(file => file.slice(0, -7));
  const sorted = [...order.filter(id => ids.includes(id)), ...ids.filter(id => !order.includes(id)).sort()];
  return sorted.map((id, i) => ({
    ...parseSong(id, readFileSync(new URL(encodeURIComponent(id) + '.chopro', dir), 'utf8')),
    number: i + 1,
  }));
}
