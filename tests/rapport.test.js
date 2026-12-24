import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ajouterErreur, formaterRapport } from '../js/rapport.js';

test('le rapport contient version, appareil, écran et erreurs, une info par ligne', () => {
  const rapport = formaterRapport({
    version: 'abc1234',
    userAgent: 'Mozilla/5.0 (iPhone)',
    ecran: { largeur: 393, hauteur: 852, ratioPixels: 3 },
    erreurs: ['TypeError: x is undefined', 'Promesse rejetée : boom'],
  });
  assert.equal(
    rapport,
    [
      'Krazy Sea abc1234',
      'Appareil : Mozilla/5.0 (iPhone)',
      'Écran : 393×852 @3x',
      'Erreurs (2) :',
      '- TypeError: x is undefined',
      '- Promesse rejetée : boom',
    ].join('\n'),
  );
});

test('le rapport dit explicitement quand il n’y a aucune erreur', () => {
  const ecran = { largeur: 1, hauteur: 1, ratioPixels: 1 };
  assert.match(formaterRapport({ version: 'v', userAgent: 'ua', ecran, erreurs: [] }), /Erreurs : aucune/);
});

test('garde les erreurs les plus anciennes et compte celles au-delà de la limite', () => {
  let erreurs = [];
  for (const e of ['a', 'b', 'c', 'd']) erreurs = ajouterErreur(erreurs, e, 2);
  assert.deepEqual(erreurs, ['a', 'b', '… 2 erreur(s) de plus']);
  assert.deepEqual(ajouterErreur(erreurs, 'e', 2), ['a', 'b', '… 3 erreur(s) de plus']);
});
