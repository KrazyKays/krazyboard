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

/** Place ces créatures sur le premier corail, dans l'ordre Surface, Flanc ➡, Fond, Flanc ⬅. */
function plongeeAvec(creatures, cond = []) {
  const run = E.newRun({ seed: 1, kit: { corals: ['table'], bag: creatures } });
  const noeud = E.availableNodes(run)[0];
  noeud.cond = cond;
  E.enterNode(run, noeud.row, noeud.lane);
  run.dive.target = Infinity;
  const prises = [];
  ['N', 'E', 'S', 'W'].slice(0, creatures.length).forEach((slot, i) => {
    const id = run.dive.hand.find((h) => !prises.includes(h) && E.inst(run, h).t === creatures[i]);
    if (id === undefined) return;
    prises.push(id);
    E.place(run, id, 0, slot);
  });
  return run;
}

test('Homard au Fond : tout son Éclat est doublé, bonus reçus compris', () => {
  // Flanc ➡ : Crevette (+3 à ses voisins), Fond : Homard (5). (5 + 3) × 2 = 16
  const run = plongeeAvec(['tortue', 'crevette', 'homard']);
  assert.equal(E.scoreTide(run).byKey['0:S'].pts, 16);
});

test('Courant glacé : le Phoque ne rend aucun Remous', () => {
  assert.equal(plongeeAvec(['phoque'], ['glace']).dive.remous, 0);
  const sans = plongeeAvec(['phoque']);
  assert.equal(sans.dive.remous, 3 + 1 + 1); // base, Masque de l'Exploratrice, Phoque
});

test('Tempête : la main et la créature au plus fort Éclat sont emportées, la seconde jusqu’à la fin de la plongée', () => {
  const run = plongeeAvec(['tortue', 'sardine'], ['tempete']);
  const tortue = run.dive.board[0].N.id;
  E.launchTide(run);
  E.nextTide(run);
  assert.equal(run.dive.board[0].N, null);
  assert.ok(run.dive.exhausted.includes(tortue));
  assert.ok(E.inst(run, tortue)); // toujours dans le banc pour la plongée suivante
});

test('Fidèle n’est jamais proposée à une créature qui n’en tirerait rien', () => {
  const run = E.newRun({ seed: 1, kit: { corals: ['table'], bag: ['tortue', 'squille', 'remora', 'crabe'] } });
  run.pending = { purpose: 'mutate', mut: 'fidele' };
  assert.deepEqual(
    run.bag.filter((c) => E.pickable(run, c, 'mutate')).map((c) => c.t),
    ['crabe'],
  );
  run.pending = { purpose: 'mutate', mut: 'echo' };
  assert.equal(run.bag.filter((c) => E.pickable(run, c, 'mutate')).length, 4);
});

test('la Sirène duplique aussi la mutation, le Mult de fusion et la progression', () => {
  const run = E.newRun({ seed: 1, kit: { corals: ['table'], bag: ['crabe'] } });
  Object.assign(run.bag[0], { bonus: 2, mbonus: 1, star: 1, mut: 'echo' });
  run.pending = { purpose: 'duplicate', then: null };
  E.applyPick(run, run.bag[0].id);
  const [original, copie] = run.bag;
  assert.notEqual(copie.id, original.id);
  assert.deepEqual({ ...copie, id: original.id }, original);
});

test('le Coquillage porte-bonheur ne sauve pas une plongée abandonnée', () => {
  const run = plongeeAvec(['crabe']);
  run.artifacts.push('trefle');
  run.dive.target = 100;
  run.dive.score = 90;
  E.surrender(run);
  assert.equal(run.oxygen, run.oxygenMax - 1);
  assert.ok(run.artifacts.includes('trefle'));
});

test('Profondeur 3 : sur un corail, seule la plus forte de chaque espèce marque', () => {
  const run = plongeeAvec(['crabe', 'crabe', 'tortue']);
  E.inst(run, run.dive.board[0].E.id).bonus = 2;
  assert.ok(!E.scoreTide(run).byKey['0:N'].silenced);
  run.depth = 3;
  const { byKey } = E.scoreTide(run);
  assert.deepEqual(
    ['N', 'E', 'S'].map((s) => byKey[`0:${s}`].silenced),
    [true, false, false],
  );
  assert.equal(byKey['0:N'].pts, 0);
});

test('Profondeur 3 : le Mult permanent, Fluo et Écho comptent dans la force', () => {
  for (const plus of [{ mbonus: 3 }, { mut: 'fluo' }, { mut: 'echo' }]) {
    const run = plongeeAvec(['nautile', 'nautile']);
    run.depth = 3;
    Object.assign(E.inst(run, run.dive.board[0].E.id), plus);
    const { byKey } = E.scoreTide(run);
    assert.deepEqual([byKey['0:N'].silenced, byKey['0:E'].silenced], [true, false], JSON.stringify(plus));
  }
});

test('Profondeur 3 : à égalité une seule marque, et deux Sacs plastiques gardent chacun leur malus', () => {
  const egales = plongeeAvec(['crabe', 'crabe']);
  egales.depth = 3;
  assert.deepEqual(
    Object.values(E.scoreTide(egales).byKey).map((x) => x.silenced),
    [false, true],
  );
  const sacs = plongeeAvec(['plastique', 'plastique']);
  sacs.depth = 3;
  assert.ok(Object.values(E.scoreTide(sacs).byKey).every((x) => !x.silenced && x.mult === -2));
});

test('Profondeur 4 : un Sac plastique au départ, puis à chaque zone', () => {
  const sacs = (run) => run.bag.filter((c) => c.t === 'plastique').length;
  assert.equal(sacs(E.newRun({ seed: 1, depth: 3 })), 0);
  const run = E.newRun({ seed: 1, depth: 4 });
  assert.equal(sacs(run), 1);
  run.pos = { row: run.map.rows.length - 1, lane: 1 };
  E.backToMap(run);
  assert.equal(run.zone, 1);
  assert.equal(sacs(run), 2);
});
