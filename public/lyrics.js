const reader = document.querySelector('#reader');
const lyrics = document.querySelector('#lyrics');
const labels = { prechorus: 'Pre-refren', chorus: 'Refren', bridge: 'Punte', ending: 'Final' };

function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

// Keep each syllable and its chord in one grid cell pair. Only break at word
// boundaries, even when a chord is inserted halfway through a word.
function lyricLine(raw, chords) {
  const line = node('div', 'line');
  raw = raw.replace(/(\p{L})-(?=\p{L})/gu, '$1‑');
  if (!chords || !raw.includes('[')) {
    line.textContent = raw.replace(/\[[^\]]+\]/g, '').replace(/\s+/g, ' ');
    return line;
  }
  line.classList.add('tune');
  const text = raw.replace(/(\[[^\]]+\])\s+(?=[^\s[])/g, ' $1');
  for (const token of text.match(/(?:\[[^\]]+\]|[^\s[])+/g) || []) {
    if (line.childNodes.length) line.append(' ');
    const word = node('span', 'word');
    const parts = token.split(/\[([^\]]+)\]/);
    if (parts[0]) word.append(node('span', '', parts[0]));
    for (let i = 1; i < parts.length; i += 2) {
      const beat = node('span', 'beat');
      beat.append(node('b', '', parts[i]), node('span', '', parts[i + 1]));
      word.append(beat);
    }
    line.append(word);
  }
  return line;
}

export function render(song, chords) {
  const parts = document.createDocumentFragment();
  let verse = 0, chorus = 0;
  const choruses = song.sections.filter(s => s.type === 'chorus').length;
  for (const part of song.sections) {
    const { type, repeat, lines } = part;
    const direction = ['intro', 'instrumental'].includes(type);
    if (direction && !chords) continue;
    const reprise = type === 'ending' && lines[0].startsWith('Bridge ');
    const cue = direction || reprise || type === 'note';
    const section = node('section', cue ? 'cue' : type);
    let label = labels[type] || '';
    if (type === 'verse' && song.sections.length > 1) {
      section.append(node('span', 'verse-no', String(++verse)));
    }
    if (type === 'chorus' && choruses > 1) label += ' ' + (++chorus);
    if (label && !reprise) section.append(node('h2', 'label', label));
    if (cue) {
      let note = lines.join(' + ').replace(/\bx1\b/g, '').replace(/\bx(\d)/g, '×$1').trim()
        .replace('Intrare directa', 'Intrare directă');
      if (reprise) {
        note = 'Punte ×' + repeat + (chords ? ' (toți, apoi doar pian)' : '');
      }
      const previous = parts.lastElementChild;
      if ((type === 'note' || reprise) && previous?.classList.contains('cue')) {
        previous.lastElementChild.append(' · ', note);
        continue;
      }
      section.append(lyricLine(note, chords));
    } else {
      for (const line of lines) section.append(lyricLine(line, chords));
      // Keep repeat signs beside the sung words, below any chord on that syllable.
      if (repeat > 1) {
        const first = section.querySelector('.line');
        const last = section.lastElementChild;
        if (!lines[0].startsWith('/:')) (first.firstElementChild || first).prepend('/:\u00a0');
        if (!lines.at(-1).endsWith(':/')) (last.lastElementChild || last).append('\u00a0:/');
      }
    }
    parts.append(section);
  }
  lyrics.replaceChildren(parts);
  lyrics.classList.toggle('with-chords', !!lyrics.querySelector('.beat'));
  reader.scrollTop = 0;
  fit();
}

// Measure the actual formatted text, including wraps, font metrics and chords.
// Balance whole stanzas across columns. Only chord sheets have a size floor.
const chordFloor = 15;
const precision = 4; // quarter pixels
function fit() {
  if (reader.hidden) return;
  // Trial sizes can add or remove a desktop scrollbar. Keep the available
  // width constant until the final layout, then allow long sheets to scroll.
  reader.style.overflow = 'hidden';
  try {
    if (reader.clientWidth) fitLyrics();
  } finally {
    reader.style.removeProperty('overflow');
  }
  updateEdge();
}

function fitLyrics() {
  const width = reader.clientWidth;
  const height = reader.clientHeight;
  const short = lyrics.children.length === 1 && lyrics.querySelectorAll('.line').length <= 6;
  lyrics.classList.toggle('short', short);
  lyrics.classList.remove('compact');
  const landscape = width > height;
  const maxColumns = Math.min(lyrics.children.length, landscape ? 3 : 2,
    Math.max(1, Math.floor(width / (landscape ? 190 : 340))));
  function setLayout(size, columns) {
    lyrics.style.fontSize = size + 'px';
    // WebKit can retain the previous column height after a large reduction.
    // Rebalance from a single flow so it measures the current size.
    lyrics.style.columnCount = 'auto';
    if (columns > 1) {
      void lyrics.offsetHeight;
      lyrics.style.columnCount = columns;
    }
  }
  function measure(columns) {
    let low = 0, high = 80 * precision + 1;
    while (low + 1 < high) {
      const mid = Math.floor((low + high) / 2);
      setLayout(mid / precision, columns);
      // WebKit can exclude overflowing content from a column's scrollWidth.
      const contentWidth = short ? lyrics.firstElementChild.offsetWidth : lyrics.scrollWidth;
      if (lyrics.offsetHeight <= height - 2 && contentWidth <= width) low = mid;
      else high = mid;
    }
    return low / precision;
  }
  function chooseLayout() {
    let best = { size: 0, columns: 1 };
    for (let columns = 1; columns <= maxColumns; columns++) {
      const size = measure(columns);
      // Favor a single column when the gain is small and the text fits.
      if (size > best.size * (best.size >= chordFloor ? 1.06 : 1)) best = { size, columns };
    }
    return best;
  }
  let best = chooseLayout();
  if (short && best.size < 20) {
    lyrics.classList.remove('short');
    best.size = measure(1);
  }
  if (best.size < chordFloor) {
    lyrics.classList.add('compact');
    best = chooseLayout();
  }
  const floor = lyrics.classList.contains('with-chords') ? chordFloor : 1;
  setLayout(Math.max(floor, best.size), best.columns);
}

function updateEdge() {
  const remaining = reader.scrollHeight - reader.clientHeight - reader.scrollTop;
  reader.classList.toggle('more', remaining > 1);
}
reader.addEventListener('scroll', updateEdge, { passive: true });

new ResizeObserver(fit).observe(reader);
document.fonts.addEventListener('loadingdone', fit);
