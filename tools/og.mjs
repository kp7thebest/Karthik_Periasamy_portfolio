// Link-preview image (og.jpg, 1200x630) from the built page: the golden-hour intro with the jet.
//   node tools/og.mjs      (after python3 build.py)
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href + '?sky=golden');
await page.waitForFunction(() => getComputedStyle(document.getElementById('loader')).display === 'none', null, { timeout: 15000 });
await page.waitForTimeout(2600); // the entrance dolly, then a settled frame
await page.addStyleTag({ content: '.hud-br,.hud-tr,.alt{visibility:hidden}' }); // no clock or "scroll to fly" in a still image
await page.screenshot({ path: path.join(ROOT, 'og.jpg'), type: 'jpeg', quality: 86 });
await browser.close();
console.log('wrote og.jpg');
