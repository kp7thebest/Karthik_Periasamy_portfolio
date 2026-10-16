// Visual + behaviour check for the built index.html.
//   npm i -D playwright && npx playwright install chromium   (once)
//   node tools/check.mjs [desktop|mobile]                      (default: both)
// Writes screenshots to tools/shots/. LOOK AT THEM — numbers alone have hidden
// bugs before (the "blank intro" bug passed every numeric check).
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = pathToFileURL(path.join(ROOT, 'index.html')).href;
const OUT = path.join(ROOT, 'tools', 'shots');
mkdirSync(OUT, { recursive: true });

async function run(mode) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(mode === 'mobile'
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(PAGE, { waitUntil: 'commit' });

  // 1. "Rush" test: scroll hard from the very first moment, like an impatient visitor.
  const cdp = mode === 'mobile' ? await ctx.newCDPSession(page) : null;
  const rows = [];
  for (let k = 0; k < 30; k++) {
    if (cdp) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 700 }] });
      for (let q = 1; q <= 6; q++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 700 - q * 80 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else { await page.mouse.move(700, 450); await page.mouse.wheel(0, 600); }
    await page.waitForTimeout(150);
    rows.push(await page.evaluate(() => ({
      y: Math.round(scrollY),
      loading: document.documentElement.classList.contains('loading'),
      held: document.documentElement.classList.contains('held'),
      fl: document.getElementById('fl')?.textContent,
    })));
    if (k % 5 === 4) await page.screenshot({ path: `${OUT}/${mode}-rush${String(k).padStart(2, '0')}.png` });
  }

  // 2. Every section, then a horizontal-overflow check.
  for (const id of ['about', 'interests', 'experience', 'projects', 'skills', 'education', 'contact']) {
    await page.evaluate(id => document.getElementById(id).scrollIntoView(), id);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${mode}-s-${id}.png` });
  }
  const overflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth }));
  console.log(JSON.stringify({ mode, rush: rows.filter((_, i) => i % 3 === 0), overflow, errors }, null, 1));
  await browser.close();
}

const modes = process.argv[2] ? [process.argv[2]] : ['desktop', 'mobile'];
for (const m of modes) await run(m);
console.log('Screenshots in', OUT);
