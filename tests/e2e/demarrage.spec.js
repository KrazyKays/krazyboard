import { execSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

const hash = execSync('git rev-parse --short=7 HEAD').toString().trim();
const capture = (page, testInfo, nom) =>
  page.screenshot({ path: `test-results/captures/${testInfo.project.name}-${nom}.png` });

// Tout test échoue sur une erreur console, une exception ou un fichier introuvable.
let erreurs;
test.beforeEach(({ page }) => {
  erreurs = [];
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  page.on('pageerror', (e) => erreurs.push(e.message));
});
test.afterEach(() => expect(erreurs).toEqual([]));

test('le jeu se charge et affiche sa version', async ({ page }, testInfo) => {
  await page.goto('./');
  await expect(page.locator('.logo')).toHaveText('Krazy Sea');
  await capture(page, testInfo, 'titre');
  await page.locator('.title-screen .meta').scrollIntoViewIfNeeded();
  await expect(page.locator('.title-screen .meta')).toContainText(`v${hash}`);
  await capture(page, testInfo, 'version');
  await expect(page.locator('#debug')).toHaveCount(0);
});

test('une expédition démarre et reprend après rechargement', async ({ page }, testInfo) => {
  await page.goto('./');
  await page.locator('[data-action=newrun]').click();
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('.draft')).toBeVisible();
    if (i === 0) await capture(page, testInfo, 'preparation');
    // Appui direct sur l'élément : une Découverte peut recouvrir l'écran.
    await page.locator('[data-action=draft]').first().dispatchEvent('click');
  }
  await expect(page.locator('.map-screen')).toBeVisible();
  await capture(page, testInfo, 'carte');

  await page.reload();
  await page.locator('[data-action=continue]').click();
  await expect(page.locator('.map-screen')).toBeVisible();
});

test('toucher une créature proposée ne la prend pas, le bouton « Prendre » oui', async ({ page }) => {
  await page.goto('./?debug');
  await page.locator('[data-action=newrun]').click();
  await page.locator('[data-action=tipok]').click();
  // Offre fixée : une créature à éclosion a toujours une bulle, quel que soit le tirage.
  await page.evaluate(() => {
    window.S.run.draft.options[0] = 'larve';
    window.render();
  });
  await page.locator('.offer .card').first().click();
  await expect(page.locator('.draft h2')).toContainText('choix 1/3');
  await page.keyboard.press('Tab');
  const prendre = page.getByRole('button', { name: 'Prendre' }).first();
  // Le premier focus peut faire défiler la page, ce qui referme la bulle : on refocalise une fois le bouton visible.
  await expect(async () => {
    await prendre.blur();
    await prendre.focus();
    await expect(page.locator('#zoom')).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 5000 });
  await prendre.click();
  await expect(page.locator('.draft h2')).toContainText('choix 2/3');
});

test('au doigt : boutons d’au moins 44 px et consignes tactiles', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'écran tactile seulement');
  await page.goto('./');
  await page.locator('[data-action=newrun]').click();
  await expect(page.locator('.tuto-bubble')).toContainText('Touchez-les');
  await page.locator('[data-action=options]').dispatchEvent('click');
  const petits = await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter((b) => b.offsetWidth < 44 || b.offsetHeight < 44)
      .map((b) => b.textContent.trim()),
  );
  expect(petits).toEqual([]);
});

test('le manifest et ses icônes sont servis', async ({ page, request }) => {
  await page.goto('./');
  const url = await page.locator('link[rel=manifest]').evaluate((l) => l.href);
  const manifest = await (await request.get(url)).json();
  for (const icone of manifest.icons) {
    expect((await request.get(new URL(icone.src, url).href)).headers()['content-type']).toBe('image/png');
  }
});

test('le tutoriel ouvre la première plongée', async ({ page }, testInfo) => {
  await page.goto('./');
  await page.locator('[data-action=tuto]').click();
  await expect(page.locator('.dive-screen')).toBeVisible();
  await expect(page.locator('.tuto-bubble')).toBeVisible();
  await capture(page, testInfo, 'plongee');
});

test('?debug=1 : une erreur s’affiche et se retrouve dans le rapport copié', async ({ page, context }, testInfo) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./?debug=1');
  await expect(page.locator('#debug')).toContainText(`v${hash}`);
  await page.evaluate(() => setTimeout(() => Promise.reject(new Error('essai')), 0));
  await expect(page.locator('#debug')).toContainText('Promesse rejetée : Error: essai');
  await page.getByRole('button', { name: 'Copier le rapport' }).click();
  await expect(page.getByRole('button', { name: 'Copié !' })).toBeVisible();
  await capture(page, testInfo, 'debug');
  const rapport = await page.evaluate(() => navigator.clipboard.readText());
  expect(rapport).toContain(`Krazy Sea ${hash}`);
  expect(rapport).toContain('- Promesse rejetée : Error: essai');
  expect(erreurs).toEqual(['essai']); // l'erreur provoquée, et rien d'autre
  erreurs = [];
});
