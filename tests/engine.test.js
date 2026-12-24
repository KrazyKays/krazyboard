import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as E from '../js/engine.js';

/** Une plongée prête à marquer : un Corail table (Mult 3) et les créatures données, posées dans l'ordre. */
function plongee(creatures) {
  const run = E.newRun({ seed: 1, kit: { corals: ['table'], bag: creatures } });
  const noeud = E.availableNodes(run)[0];
  E.enterNode(run, noeud.row, noeud.lane);
  ['N', 'E', 'S', 'W'].slice(0, creatures.length).forEach((slot) => E.place(run, run.dive.hand[0], 0, slot));
  return run;
}

test('la même graine donne la même expédition, une autre graine une autre', () => {
  assert.deepEqual(E.newRun({ seed: 42 }), E.newRun({ seed: 42 }));
  assert.notDeepEqual(E.newRun({ seed: 42 }).bag, E.newRun({ seed: 43 }).bag);
});

test('une expédition sauvegardée puis rechargée continue à l’identique', () => {
  const run = E.newRun({ seed: 7 });
  const rechargee = JSON.parse(JSON.stringify(run));
  for (const r of [run, rechargee]) {
    while (r.phase === 'draft') E.draftChoose(r, r.draft.options[0]);
    const noeud = E.availableNodes(r)[0];
    E.enterNode(r, noeud.row, noeud.lane);
  }
  assert.equal(run.phase, 'dive');
  assert.deepEqual(rechargee, run);
});

test('un corail marque Éclat × Mult', () => {
  const { eclat, mult, score } = E.scoreTide(plongee(['sardine'])).corals[0];
  assert.ok(eclat > 0);
  assert.equal(mult, 3);
  assert.equal(score, eclat * 3);
});

test('une couronne complète d’une seule famille donne +1 Mult puis l’Harmonie ×2', () => {
  const { eclat, multTot, score } = E.scoreTide(plongee(['sardine', 'sardine', 'sardine', 'sardine'])).corals[0];
  assert.equal(multTot, 8); // (3 + 1) × 2
  assert.equal(score, eclat * 8);
});

test('le tutoriel suit sa carte imposée, de la première plongée au gardien', () => {
  const run = E.tutorialRun();
  assert.equal(run.phase, 'dive');
  assert.deepEqual(
    run.map.rows.map((rangee) => rangee.filter(Boolean).map((n) => n.type)),
    [['dive'], ['event', 'shop'], ['elite', 'dive'], ['rest'], ['boss']],
  );
});
