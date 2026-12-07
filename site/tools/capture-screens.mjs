// Capture les écrans de la vraie app (front-v3) en PNG dans public/assets/screens, pour la landing page et le README.
// L'app tourne en mode capture (`vite --mode capture`) : adapters en mémoire et données fictives,
// voir front-v3/src/capture. Prérequis : npm install dans site/ et front-v3/, puis npx playwright install chromium.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const frontDir = fileURLToPath(new URL('../../front-v3/', import.meta.url));
const outDir = fileURLToPath(new URL('../public/assets/screens/', import.meta.url));
const port = Number(process.env.CAPTURE_PORT ?? 3899);
const baseUrl = `http://localhost:${port}`;
// Les données fictives sont datées autour de ce jour (front-v3/src/capture/fixtures.ts).
/** Écran de téléphone ; un écran peut l'agrandir dans `prepare` pour montrer plus de contenu. */
const viewport = { width: 390, height: 844 };
const fixedNow = new Date('2026-12-07T10:00:00+01:00');

/** Écran : route, texte attendu une fois les données affichées, puis interactions éventuelles. */
const screens = [
  { name: 'charges', path: '/outflows/month-2026-12', ready: 'Abonnement cloud' },
  { name: 'budgets', path: '/budgets/month-2026-12', ready: 'Cadeaux de Noël' },
  { name: 'templates', path: '/templates/template-classic', ready: 'Charges récurrentes mensuelles' },
  {
    name: 'new-month',
    path: '/new-month',
    ready: '1. Mois et solde initial',
    async prepare(tab) {
      await tab.getByLabel('Solde initial').click();
      for (const digit of '2400') await tab.locator(`buddj-calculator-drawer [data-digit="${digit}"]`).click();
      await tab.locator('buddj-calculator-drawer .calculator-drawer-validate').click();
      await tab.getByRole('button', { name: 'Suivant' }).first().click();
    },
  },
  { name: 'annual-outflows', path: '/annual-outflows', ready: 'Abonnement cloud' },
  {
    name: 'spending-tracker',
    path: '/spending-tracker',
    ready: 'mar. 1 déc.',
    async prepare(tab) {
      // Déplie la période, puis agrandit l'écran pour garder la carte du total et tout le détail jour par jour.
      await tab.locator('.spending-tracker-bar[data-period]').click();
      const detail = tab.locator('.spending-tracker-detail');
      await detail.waitFor();
      const bottom = await detail.evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY);
      await tab.setViewportSize({ ...viewport, height: Math.ceil(bottom) + 16 });
    },
  },
  { name: 'savings-accounts', path: '/savings-accounts', ready: 'Trou de trésorerie' },
  { name: 'savings-goals', path: '/savings', ready: 'Ordinateur' },
  {
    name: 'simulations',
    path: '/overview/simulation-2027',
    ready: 'Bilan annuel',
    async prepare(tab) {
      await tab.locator('[data-overview-month-grid] [data-month-grid-index="6"]').click();
    },
  },
];

function startFront() {
  const vite = spawn('node_modules/.bin/vite', ['--mode', 'capture', '--port', String(port), '--strictPort'], {
    cwd: frontDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Promise((resolve, reject) => {
    let output = '';
    const onData = (chunk) => {
      output += chunk;
      if (output.includes(`localhost:${port}`)) resolve(vite);
    };
    vite.stdout.on('data', onData);
    vite.stderr.on('data', onData);
    vite.on('exit', (code) => reject(new Error(`Vite s'est arrêté (code ${code}) :\n${output}`)));
  });
}

const vite = await startFront();
const browser = await chromium.launch({ args: ['--lang=fr-FR'] });
try {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
  });
  const tab = await context.newPage();
  await tab.clock.setFixedTime(fixedNow);
  const errors = [];
  tab.on('pageerror', (err) => errors.push(err.message));

  for (const screen of screens) {
    await tab.setViewportSize(viewport);
    await tab.goto(`${baseUrl}${screen.path}`);
    await tab.getByText(screen.ready).first().waitFor();
    if (screen.prepare) await screen.prepare(tab);
    await tab.evaluate(() => document.fonts.ready);
    // Laisse finir les transitions (tiroirs, onglets) avant la capture.
    await tab.waitForTimeout(600);
    await tab.screenshot({ path: `${outDir}${screen.name}.png` });
    console.log(`✓ ${screen.name}.png`);
  }
  if (errors.length > 0) throw new Error(`Erreurs dans la page :\n${errors.join('\n')}`);
} finally {
  await browser.close();
  vite.kill();
}
