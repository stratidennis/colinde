// Optional browser check with Chrome and Playwright installed. Run node checks/reader-fit.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { loadSongs } = require('../songs.js');

async function check() {
  const browser = await chromium.launch({
    channel: 'chrome',
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--disable-features=OverlayScrollbar'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 797 } });
    await page.route('https://reader.test/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ path: __dirname + '/../public' + (path === '/' ? '/index.html' : path) });
    });
    await page.addInitScript(song => {
      window.EventSource = class extends EventTarget {
        set onmessage(handler) { handler({ data: JSON.stringify(song) }); }
        close() {}
      };
    }, loadSongs().find(song => song.id === 'printul-pacii'));

    async function layout() {
      return page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const style = getComputedStyle(document.querySelector('#lyrics'));
        return { size: style.fontSize, columns: style.columnCount };
      });
    }

    await page.goto('https://reader.test/');
    const words = await layout();
    await page.click('#chords');
    const chords = await layout();
    assert.ok(await page.locator('#lyrics .beat').count(), 'Chords should be visible');
    assert.ok(parseFloat(chords.size) > 15, 'Desktop text should exceed the minimum size');
    await page.reload();
    assert.deepEqual(chords, await layout(), 'Enabling chords should match loading with chords');
    await page.click('#chords');
    assert.deepEqual(await layout(), words, 'Disabling chords should restore the lyrics layout');
  } finally {
    await browser.close();
  }
}

check();
