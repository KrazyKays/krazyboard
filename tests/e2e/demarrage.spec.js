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

/** Ouvre une plongée avec 4 créatures posées sur le premier corail et 2 sur le second. */
async function preparerMaree(page, objectif) {
  await page.goto('./?debug');
  await page.locator('[data-action=newrun]').click();
  await page.locator('[data-action=tipsoff]').click();
  await poserMaree(page, objectif);
}
async function poserMaree(page, objectif) {
  await page.evaluate((cible) => {
    const { S, E } = window;
    S.screen = 'game';
    const run = E.newRun({ seed: 1, kit: { corals: ['table', 'cerveau'], bag: Array(8).fill('crabe') } });
    const noeud = E.availableNodes(run)[0];
    E.enterNode(run, noeud.row, noeud.lane);
    run.dive.target = cible;
    for (const [ci, s] of ['0N', '0E', '0S', '0W', '1N', '1S']) E.place(run, run.dive.hand[0], +ci, s);
    S.run = run;
    window.render();
  }, objectif);
}

test('la marée fait monter le total corail par corail, puis dévoile l’issue', async ({ page }, testInfo) => {
  await preparerMaree(page, 50);
  await page.locator('[data-action=launch]').click();
  const bouton = page.locator('[data-action=next]');
  await expect(bouton).toHaveText('Passer ⏩');
  await expect(page.locator('.wave')).toHaveCount(2);
  await expect(page.locator('.fill.ok')).toHaveCount(0);
  await page.waitForTimeout(900);
  await capture(page, testInfo, 'maree');
  await expect(bouton).toContainText('Objectif atteint', { timeout: 5000 });
  await expect(page.locator('.wave')).toHaveCount(0);
  await expect(page.locator('.fill.ok')).toHaveCount(1);
  const total = await page.evaluate(() => window.S.run.dive.last.total);
  expect((await page.locator('.tide-total').textContent()).replace(/\D/g, '')).toBe(String(total));
});

test('un appui pendant la marée affiche le résultat sans passer à la suivante', async ({ page }) => {
  await preparerMaree(page, 1e6);
  await page.locator('[data-action=launch]').click();
  await page.locator('[data-action=next]').click();
  await expect(page.locator('[data-action=next]')).toHaveText('Marée suivante →');
  expect(await page.evaluate(() => window.S.run.dive.phase)).toBe('scored');
  await page.locator('[data-action=next]').click();
  expect(await page.evaluate(() => window.S.run.dive.tide)).toBe(2);
});

test('vitesse « Instantanée » : le résultat s’affiche aussitôt', async ({ page }) => {
  await preparerMaree(page, 1e6);
  await page.locator('[data-action=options]').first().click();
  await page.locator('[data-action=animspeed][data-v=off]').click();
  await page.locator('.options [data-action=closemodal]').click();
  await page.locator('[data-action=launch]').click();
  await expect(page.locator('[data-action=next]')).toHaveText('Marée suivante →', { timeout: 300 });
});

test('sons : la marée joue des notes et la victoire, « Coupé » les arrête et reste réglé', async ({ page }) => {
  await page.addInitScript(() => {
    window.notes = 0;
    const { start } = OscillatorNode.prototype;
    OscillatorNode.prototype.start = function (...a) {
      window.notes++;
      return start.apply(this, a);
    };
  });
  await preparerMaree(page, 50);
  await page.locator('[data-action=launch]').click();
  await expect(page.locator('[data-action=next]')).toContainText('Objectif atteint', { timeout: 5000 });
  // 6 créatures, 2 coraux (3 notes chacun), 4 notes de victoire
  expect(await page.evaluate(() => window.notes)).toBe(16);

  await page.locator('[data-action=options]').first().click();
  await page.locator('[data-action=volume][data-v=off]').click();
  await page.reload(); // remet aussi le compteur à zéro
  await poserMaree(page, 50);
  await page.locator('[data-action=launch]').click();
  await expect(page.locator('[data-action=next]')).toContainText('Objectif atteint', { timeout: 5000 });
  expect(await page.evaluate(() => window.notes)).toBe(0);

  // Effacer ses données remet le volume par défaut tout de suite.
  await page.locator('[data-action=options]').first().click();
  await page.locator('[data-action=wipeask]').click();
  await page.locator('[data-action=wipeok]').click();
  await poserMaree(page, 50);
  await page.locator('[data-action=tipsoff]').click(); // les Découvertes reviennent aussi
  await page.locator('[data-action=launch]').click();
  await expect(page.locator('[data-action=next]')).toContainText('Objectif atteint', { timeout: 5000 });
  expect(await page.evaluate(() => window.notes)).toBe(16);
});

test('sons : le contexte audio s’ouvre pendant le geste, avant la première note', async ({ page }) => {
  await page.addInitScript(() => {
    window.ouvertures = 0;
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        window.ouvertures++;
      }
    };
  });
  await page.goto('./');
  expect(await page.evaluate(() => window.ouvertures)).toBe(0);
  await page.locator('[data-action=options]').click();
  expect(await page.evaluate(() => window.ouvertures)).toBe(1);
});

test('un récif de 4 coraux tient dans l’écran, avec des cases assez grandes', async ({ page }, testInfo) => {
  await page.goto('./?debug');
  await page.locator('[data-action=newrun]').click();
  await page.locator('[data-action=tipsoff]').click();
  const cases = await page.evaluate(() => {
    const { S, E } = window;
    const run = E.newRun({
      seed: 1,
      kit: { corals: ['table', 'cerveau', 'anemone', 'bulle'], bag: Array(8).fill('crabe') },
    });
    const noeud = E.availableNodes(run)[0];
    E.enterNode(run, noeud.row, noeud.lane);
    S.run = run;
    window.render();
    // Une longue formule ne doit pas ajouter de ligne au récif.
    for (const f of document.querySelectorAll('.formula')) f.textContent = '1 240 × 128 = 158 720 🐉 ÷2';
    return [...document.querySelectorAll('.reef .slot, .reef .bridge')].map((e) => {
      const r = e.getBoundingClientRect();
      return { pont: e.matches('.bridge'), gauche: r.left, droite: r.right, largeur: r.width, ecran: innerWidth };
    });
  });
  await capture(page, testInfo, 'recif-4');
  const lignes = await page.evaluate(
    () => new Set([...document.querySelectorAll('.coral-wrap')].map((e) => e.offsetTop)).size,
  );
  expect(lignes).toBe(testInfo.project.name === 'desktop' ? 1 : 2);
  for (const c of cases) {
    expect(c.gauche).toBeGreaterThanOrEqual(0);
    expect(c.droite).toBeLessThanOrEqual(c.ecran);
    if (!c.pont) expect(c.largeur).toBeGreaterThanOrEqual(44);
  }
});

test('habillage : le fond suit la zone et une pose fait remonter des bulles, sauf si les animations sont réduites', async ({
  page,
}) => {
  await page.goto('./?debug');
  await page.locator('[data-action=newrun]').click();
  await page.locator('[data-action=tipsoff]').click();
  const poser = () =>
    page.evaluate(() => {
      const { S, E } = window;
      const run = E.newRun({ seed: 1, kit: { corals: ['table', 'cerveau'], bag: Array(8).fill('crabe') } });
      run.zone = 2;
      const noeud = E.availableNodes(run)[0];
      E.enterNode(run, noeud.row, noeud.lane);
      S.run = run;
      window.render();
      document.querySelector('.hand [data-action=hand]').click();
      document.querySelector('.slot.target').click();
      return {
        zone: document.getElementById('fond').dataset.zone,
        bulles: document.querySelectorAll('.bulle').length,
      };
    });
  expect(await poser()).toEqual({ zone: '2', bulles: 7 });
  await expect(page.locator('.bulle')).toHaveCount(0); // elles se retirent toutes seules
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await poser()).toEqual({ zone: '2', bulles: 0 });
});

test('cartes : les noms du Bestiaire et les textes des créatures tiennent en entier', async ({ page }, testInfo) => {
  await page.goto('./?debug');
  const version = await page.evaluate(() => document.querySelector('script[src*="ui.js"]').src.split('?')[1]);
  const especes = await page.evaluate(async (v) => {
    const { CREATURES, CORALS } = await import(new URL(`js/data.js?${v}`, location.href).href);
    const meta = JSON.parse(localStorage.getItem('krazy-sea-meta-v2')) ?? {};
    Object.assign(meta, { seenC: Object.keys(CREATURES), seenK: Object.keys(CORALS), tipsOff: true });
    localStorage.setItem('krazy-sea-meta-v2', JSON.stringify(meta));
    return Object.keys(CREATURES);
  }, version);
  await page.reload();
  await page.locator('[data-action=bestiary]').click();
  await capture(page, testInfo, 'bestiaire');
  const nomsRognes = await page.locator('.coll .card').evaluateAll((cartes) =>
    cartes
      .filter((c) => {
        const nom = c.querySelector('.c-nm');
        return nom.getBoundingClientRect().bottom > c.getBoundingClientRect().bottom || nom.scrollWidth > c.clientWidth;
      })
      .map((c) => c.textContent),
  );
  expect(nomsRognes).toEqual([]);
  await expect(page.locator('.modal > [data-action=closemodal]')).toBeInViewport();
  // La barre d'adresse qui se replie (resize) ne ramène pas la liste en haut.
  const [avant, apres] = await page.evaluate(() => {
    document.querySelector('.modal').scrollTop = 300;
    const position = document.querySelector('.modal').scrollTop;
    window.dispatchEvent(new Event('resize'));
    return [position, document.querySelector('.modal').scrollTop];
  });
  if (testInfo.project.name !== 'desktop') expect(avant).toBe(300);
  expect(apres).toBe(avant);
  await page.locator('.modal > [data-action=closemodal]').click();
  await page.locator('[data-action=newrun]').click();
  const textesCoupes = await page.evaluate((liste) => {
    const { S, E } = window;
    return liste.filter((t) => {
      const run = E.newRun({ seed: 1, kit: { corals: ['table'], bag: [t] } });
      const noeud = E.availableNodes(run)[0];
      E.enterNode(run, noeud.row, noeud.lane);
      S.run = run;
      window.render();
      const carte = document.querySelector('.hand .card');
      return carte.scrollHeight > carte.clientHeight + 1;
    });
  }, especes);
  expect(textesCoupes).toEqual([]);
});

test('grand écran : récif et textes grandissent, sans rien pousser hors de la fenêtre', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'réservé à l’ordinateur');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('./?debug');
  await page.locator('[data-action=newrun]').click();
  await page.locator('[data-action=tipsoff]').click();
  const mesures = await page.evaluate(() => {
    const { S, E } = window;
    const run = E.newRun({
      seed: 1,
      kit: { corals: ['table', 'cerveau', 'anemone', 'bulle'], bag: Array(8).fill('orque') },
    });
    const noeud = E.availableNodes(run)[0];
    E.enterNode(run, noeud.row, noeud.lane);
    S.run = run;
    window.render();
    const rect = (q) => document.querySelector(q).getBoundingClientRect();
    return {
      case: rect('.slot').width,
      texte: parseFloat(getComputedStyle(document.querySelector('.hand .c-tx')).fontSize),
      basDeLaMain: rect('.hand .card').bottom,
      droite: Math.max(...[...document.querySelectorAll('.slot, .btn')].map((e) => e.getBoundingClientRect().right)),
    };
  });
  await capture(page, testInfo, 'grand-ecran');
  expect(mesures.case).toBeGreaterThan(130);
  expect(mesures.texte).toBeGreaterThan(16);
  expect(mesures.basDeLaMain).toBeLessThanOrEqual(1080);
  expect(mesures.droite).toBeLessThanOrEqual(1920);
});

test('téléphone : le récif reste en place, seule la main défile et garde sa position', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'desktop', 'réservé au téléphone');
  await page.goto('./?debug');
  await page.locator('[data-action=newrun]').click();
  await page.locator('[data-action=tipsoff]').click();
  await page.evaluate(() => {
    const { S, E } = window;
    const run = E.newRun({
      seed: 1,
      kit: { corals: ['table', 'cerveau', 'anemone', 'bulle'], bag: Array(9).fill('orque') },
    });
    const noeud = E.availableNodes(run)[0];
    E.enterNode(run, noeud.row, noeud.lane);
    run.dive.hand = run.bag.map((c) => c.id);
    run.dive.draw = [];
    S.run = run;
    window.render();
    document.querySelector('.hand-row').scrollTop = 120;
  });
  const etat = () =>
    page.evaluate(() => ({
      page: document.documentElement.scrollHeight - innerHeight,
      main: document.querySelector('.hand-row').scrollTop,
      basDeLaMain: document.querySelector('.hand').getBoundingClientRect().bottom - innerHeight,
    }));
  expect(await etat()).toMatchObject({ page: 0, main: 120 });
  // Pas de tap() : Playwright ferait lui-même défiler la liste avant d'appuyer.
  await page.locator('.hand .card').nth(4).dispatchEvent('click');
  await expect(page.locator('.hand .card.sel')).toHaveCount(1);
  await capture(page, testInfo, 'main-telephone');
  const apres = await etat();
  expect(apres.main).toBe(120);
  expect(apres.basDeLaMain).toBeLessThanOrEqual(0);
  await page.locator('.slot.target').first().tap();
  await expect(page.locator('.hand .card')).toHaveCount(8);
});

test('une notification ne couvre pas la barre du haut et se ferme d’un appui', async ({ page }, testInfo) => {
  await page.goto('./?debug');
  await page.locator('[data-action=newrun]').click();
  await page.locator('[data-action=tipsoff]').click();
  await page.evaluate(() => {
    const { S, E } = window;
    const run = E.newRun({ seed: 1, kit: { corals: ['table', 'cerveau'], bag: Array(8).fill('crabe') } });
    const noeud = E.availableNodes(run)[0];
    noeud.type = 'rest';
    E.enterNode(run, noeud.row, noeud.lane);
    run.toast = '🐙 Poulpe devient 🦎 Caméléon : Compte comme toutes les familles.';
    S.run = run;
    window.render();
  });
  await capture(page, testInfo, 'notification');
  const toast = page.locator('.toast');
  const banc = await page.locator('[data-action=bag]').boundingBox();
  expect((await toast.boundingBox()).y).toBeGreaterThanOrEqual(banc.y + banc.height);
  await toast.click();
  await expect(toast).toHaveCount(0);
  await page.locator('[data-action=bag]').click();
  await expect(page.locator('.modal')).toBeVisible();
});
