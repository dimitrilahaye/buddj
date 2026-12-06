// Capture chaque maquette [data-screen] de la landing page en PNG dans public/assets/screens.
// Utilisé pour illustrer le README. Prérequis : npm install && npx playwright install chromium.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const page = new URL('../public/index.html', import.meta.url);
const outDir = fileURLToPath(new URL('../public/assets/screens/', import.meta.url));

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
const tab = await context.newPage();
await tab.goto(page.href, { waitUntil: 'networkidle' });
await tab.evaluate(() => document.fonts.ready);
// Fond transparent : les coins arrondis du téléphone restent propres sur un README clair ou sombre.
await tab.addStyleTag({ content: 'body { background: transparent; } body::before, body::after { display: none; }' });

const names = await tab.$$eval('[data-screen]', (els) => els.map((el) => el.dataset.screen));
for (const name of names) {
  const phone = tab.locator(`[data-screen="${name}"]`);
  await phone.screenshot({ path: `${outDir}${name}.png`, omitBackground: true });
  console.log(`✓ ${name}.png`);
}

await browser.close();
