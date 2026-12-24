# Bons et mauvais tests (`node --test`)

Adapté de Matt Pocock (voir `.claude/CREDITS.md`). Les tests vivent dans `tests/*.test.js` ; `plongee()` est défini dans `tests/engine.test.js`.

## Bon : comportement observable
```js
test('une couronne complète d’une seule famille donne +1 Mult puis l’Harmonie ×2', () => {
  const run = plongee(['sardine', 'sardine', 'sardine', 'sardine']); // sur un Corail table, Mult 3
  assert.equal(E.scoreTide(run).corals[0].multTot, 8); // (3 + 1) × 2
});
```
Interface publique uniquement, décrit le QUOI, une assertion logique.

## Mauvais : détail d'implémentation
```js
test('scoreTide appelle multB du corail', () => {
  const espion = mock.method(CORALS.gorgone, 'multB');
  E.scoreTide(run);
  assert.equal(espion.mock.callCount(), 1);
});
```
Signaux : mock d'un module interne, nombre ou ordre d'appels, nom qui décrit le COMMENT.

## Mauvais : tautologique
```js
test('le total additionne les coraux', () => {
  const { corals, total } = E.scoreTide(run);
  assert.equal(total, corals.reduce((a, c) => a + c.score, 0)); // recalcule comme le code
});
```
## Bon : attendu indépendant
Un littéral calculé à la main à partir des règles du README, comme le `8` ci-dessus.

## Hasard et temps
Fixer la graine (`E.newRun({ seed: 42 })`) ou imposer le départ (`kit`) plutôt que de laisser `newRun` tirer une graine au hasard : les tests restent déterministes.
