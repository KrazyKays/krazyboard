import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deroule, totalA } from '../js/maree.js';

const corail = (ci, score, n = 1) => ({ ci, score, n });

test('les coraux occupés marquent du plus petit score au plus grand', () => {
  const { coraux } = deroule({ corals: [corail(0, 90), corail(1, 0, 0), corail(2, 40)], factors: [] });
  assert.deepEqual(
    coraux.map((c) => c.ci),
    [2, 0],
  );
});

test('le total monte sans jamais redescendre et finit au score exact, facteurs compris', () => {
  for (const factors of [[], ['⚓ Ancre ×2'], ['⚓ Ancre ×2', '⏳ Sablier ×2']]) {
    const d = deroule({ corals: [corail(0, 91), corail(1, 40), corail(2, 7), corail(3, 1234)], factors });
    assert.equal(totalA(d, 0), 0);
    let avant = 0;
    for (let t = 0; t <= d.fin; t += 10) {
      assert.ok(totalA(d, t) >= avant);
      avant = totalA(d, t);
    }
    assert.equal(avant, 1372 * 2 ** factors.length);
  }
});

test('une marée dure au plus 3,1 s, même avec 4 coraux et un artefact', () => {
  for (const n of [1, 2, 3, 4]) {
    const { fin } = deroule({ corals: Array.from({ length: n }, (_, ci) => corail(ci, 10)), factors: ['⚓ Ancre ×2'] });
    assert.ok(fin <= 3100, `${n} coraux : ${fin} ms`);
  }
});
