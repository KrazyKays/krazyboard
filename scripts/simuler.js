// Fait jouer un bot pour équilibrer le jeu (js/data.js).
//   node scripts/simuler.js [parties] [--plongeur=biologiste] [--profondeur=0] [--famille=poisson] [--habitue] [--conditions]
// --famille : le bot préfère toujours cette famille. --conditions : effet de chaque condition sur le score.
// Par défaut, le bot est un expert : il essaie presque tous les placements. Avec --habitue, il pose ses créatures une par
// une au meilleur endroit sans jamais revenir dessus, ce qui se rapproche d'un bon joueur humain.
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as E from '../js/engine.js';
import { BASE, CONDITIONS, CORALS, CREATURES, DIVERS, SLOTS } from '../js/data.js';

const copie = (o) => JSON.parse(JSON.stringify(o));

// ── Placement ───────────────────────────────────────────────
const cases = (run) => run.dive.board.flatMap((_, ci) => SLOTS.map((s) => [ci, s]));
const estLibre = (run, [ci, s]) => !run.dive.board[ci][s] && !E.isBlocked(run, ci, s);
const total = (run) => E.scoreTide(run).total;

function meilleurePose(run, ids) {
  const d = run.dive;
  let mieux = null;
  const libres = cases(run).filter((c) => estLibre(run, c));
  const vus = new Set();
  for (const id of ids) {
    const i = E.inst(run, id);
    const cle = [i.t, i.bonus, i.mbonus, i.star, i.xp, i.mut].join();
    if (vus.has(cle)) continue; // deux créatures identiques donnent le même résultat
    vus.add(cle);
    const rang = d.hand.indexOf(id);
    d.hand.splice(rang, 1);
    for (const [ci, s] of libres) {
      d.board[ci][s] = { id, lock: false };
      const n = total(run);
      if (!mieux || n > mieux.n) mieux = { n, id, ci, s };
      d.board[ci][s] = null;
    }
    d.hand.splice(rang, 0, id);
  }
  return mieux;
}

// Pose la main au mieux : d'abord les effets de pioche, puis le meilleur gain à chaque fois.
function remplir(run) {
  const d = run.dive;
  const pose = (id) => CREATURES[E.inst(run, id).t].place || E.inst(run, id).mut === 'veloce';
  for (;;) {
    const effets = d.hand.filter((id) => pose(id) && !CREATURES[E.inst(run, id).t].place?.cycle);
    const m = meilleurePose(run, effets.length ? effets : d.hand);
    if (!m || (!effets.length && m.n < total(run))) return;
    E.place(run, m.id, m.ci, m.s);
  }
}

// Échange ou déplace deux à deux (récif et main) tant que le score monte.
function ameliorer(run) {
  const d = run.dive;
  let score = total(run);
  for (let tour = 0; tour < 3; tour++) {
    let mieux = false;
    const lieux = cases(run).filter(([ci, s]) => !E.isBlocked(run, ci, s) && !d.board[ci][s]?.lock);
    for (let a = 0; a < lieux.length; a++) {
      const [ca, sa] = lieux[a];
      for (let b = a + 1; b < lieux.length; b++) {
        const [cb, sb] = lieux[b];
        const [x, y] = [d.board[ca][sa], d.board[cb][sb]];
        if (!x && !y) continue;
        [d.board[ca][sa], d.board[cb][sb]] = [y, x];
        const n = total(run);
        if (n > score) [score, mieux] = [n, true];
        else [d.board[ca][sa], d.board[cb][sb]] = [x, y];
      }
      for (let h = 0; h < d.hand.length; h++) {
        const x = d.board[ca][sa];
        if (!x || CREATURES[E.inst(run, d.hand[h]).t].place) continue;
        d.board[ca][sa] = { id: d.hand[h], lock: false };
        d.hand[h] = x.id;
        const n = total(run);
        if (n > score) [score, mieux] = [n, true];
        else [d.hand[h], d.board[ca][sa]] = [d.board[ca][sa].id, x];
      }
    }
    if (!mieux) return;
  }
}

function jouerMaree(run, opts) {
  const d = run.dive;
  const poser = () => {
    remplir(run);
    if (!opts.habitue && d.score + total(run) < d.target) ameliorer(run);
  };
  poser();
  while (d.remous > 0 && d.score + total(run) < d.target) {
    // Rejette ce qui n'a pas trouvé sa place et ce qui rapporte trop peu.
    const score = total(run);
    const poses = cases(run).filter(([ci, s]) => d.board[ci][s] && !d.board[ci][s].lock);
    const faibles = poses.filter(([ci, s]) => {
      const c = d.board[ci][s];
      d.board[ci][s] = null;
      const perte = score - total(run);
      d.board[ci][s] = c;
      return perte < (0.4 * score) / (poses.length || 1);
    });
    for (const [ci, s] of faibles) E.unplace(run, ci, s);
    if (!d.hand.length || !E.doRemous(run, [...d.hand])) break;
    poser();
  }
  if (!E.launchTide(run)) {
    // Main non vide que le bot juge nuisible : on pose quand même une créature.
    const m = meilleurePose(run, d.hand);
    E.place(run, m.id, m.ci, m.s);
    E.launchTide(run);
  }
}

// ── Choix entre les plongées ────────────────────────────────
let des = { rs: 1 }; // hasard du bot, à part : il ne décale pas celui de l'expédition
const tire = (a, n) => E.shuffle(des, [...a]).slice(0, n);

// Une créature qui grandit ou éclôt est jugée sur ce qu'elle deviendra.
function mure(c) {
  const def = CREATURES[c.t];
  if (def.evolve) return { ...c, t: def.evolve.into };
  if (c.t === 'lune' || c.t === 'bernard') return { ...c, bonus: c.bonus + 6 };
  if (c.t === 'concombre') return { ...c, bonus: c.bonus + 4 };
  if (c.t === 'nautile') return { ...c, mbonus: c.mbonus + 3 };
  return c;
}
// Score moyen d'une marée avec ces créatures en main, complétées par le banc.
function estime(run, mains, corals = run.corals) {
  let somme = 0;
  for (const main of mains) {
    const r = {
      ...run,
      corals,
      bag: [...run.bag.filter((c) => !main.some((m) => m.id === c.id)), ...main.map(mure)],
    };
    r.dive = {
      board: corals.map(() => ({ N: null, E: null, S: null, W: null })),
      hand: main.map((c) => c.id),
      draw: [],
      discard: [],
      cond: [],
      blocked: [],
      tide: 2,
      tidesMax: 4,
      surge: null,
      phase: 'place',
      remous: 0,
      score: 0,
    };
    remplir(r);
    somme += Math.log(1 + total(r));
  }
  return somme / mains.length;
}
const ECHANTILLONS = 5;
function meilleureCreature(run, options, opts, muts = {}) {
  const restes = Array.from({ length: ECHANTILLONS }, () => tire(run.bag, 7));
  const base = estime(run, restes);
  let mieux = { gain: -Infinity, t: null };
  for (const t of options) {
    const c = { id: 1e6, t, bonus: 0, mbonus: 0, star: 0, xp: 0, mut: muts[t] || null };
    let gain =
      estime(
        run,
        restes.map((r) => [...r.slice(0, 6), c]),
      ) - base;
    if (CREATURES[t].place?.draw) gain += 0.05;
    if (opts.famille && CREATURES[t].fam === opts.famille) gain += 10;
    if (gain > mieux.gain) mieux = { gain, t };
  }
  return mieux;
}
function valeurRecif(run, corals) {
  des = { rs: 77 }; // mêmes mains pour comparer deux récifs
  return estime(
    run,
    Array.from({ length: ECHANTILLONS }, () => tire(run.bag, 7)),
    corals,
  );
}
const RANG = ['boussole', 'sablier', 'filet', 'perle', 'conque', 'ancre', 'prisme', 'ecaille', 'trefle', 'bouteille'];
function meilleurArtefact(run, options) {
  const parFamille = { nasse: 'crustace', hamecon: 'poisson' };
  const note = (a) => {
    if (parFamille[a]) return E.bagFam(run, parFamille[a]) >= 5 ? 9 : 1;
    if (a === 'algues') return run.bag.filter((c) => CREATURES[c.t].sed).length >= 4 ? 9 : 1;
    return RANG.includes(a) ? 10 - RANG.indexOf(a) * 0.8 : 1;
  };
  return [...options].sort((a, b) => note(b) - note(a))[0];
}
const eclat = (c) => (CREATURES[c.t].parasite ? -1 : CREATURES[c.t].pts + c.bonus);
function resoudre(run, opts) {
  while (run.pending) {
    const p = run.pending;
    const bag = run.bag.filter((c) => E.pickable(run, c, p.purpose));
    if (p.purpose === 'mutchoice') {
      const ordre = ['echo', 'fluo', 'geant', 'polyvalent', 'fidele', 'veloce', 'nacre'];
      E.chooseMutation(
        run,
        ordre.find((m) => p.options.includes(m)),
      );
    } else if (p.purpose === 'fortify') {
      const c = [...run.corals].sort((a, b) => CORALS[a.t].mult + a.lvl - CORALS[b.t].mult - b.lvl);
      E.applyPick(run, c.at(-1).id);
    } else if (p.purpose === 'dropcoral') {
      const notes = run.corals.map((c) => [
        valeurRecif(
          run,
          run.corals.filter((k) => k !== c),
        ),
        c.id,
      ]);
      E.applyPick(run, notes.sort((a, b) => b[0] - a[0])[0][1]);
    } else if (p.purpose === 'reorder') {
      run.pending = null;
      E.backToMap(run);
    } else if (p.purpose === 'merge') {
      const base = bag.sort((a, b) => eclat(b) - eclat(a))[0];
      E.applyPick(run, base.id);
      E.applyPick(run, bag.find((c) => c !== base && c.t === base.t).id);
    } else if (['remove', 'sell'].includes(p.purpose)) {
      const garde = (c) => (CREATURES[c.t].rar === 'c' ? 0 : 20) + (CREATURES[c.t].mult ? 8 : 0);
      E.applyPick(run, bag.sort((a, b) => eclat(a) + garde(a) - eclat(b) - garde(b))[0].id);
    } else {
      // Améliorer, muter, dupliquer : la créature au plus fort Éclat, sédentaire ou de la famille suivie d'abord.
      const note = (c) =>
        eclat(c) +
        (CREATURES[c.t].sed ? 6 : 0) -
        (c.mut ? 20 : 0) -
        (CREATURES[c.t].ephem ? 9 : 0) -
        (CREATURES[c.t].copy ? 9 : 0) +
        (opts.famille === CREATURES[c.t].fam ? 4 : 0);
      E.applyPick(run, bag.sort((a, b) => note(b) - note(a))[0].id);
    }
  }
}

function comptoir(run, opts) {
  const s = run.shop;
  if (run.oxygen < Math.min(3, run.oxygenMax)) E.shopHeal(run);
  for (const c of run.bag.filter((x) => CREATURES[x.t].parasite)) {
    if (run.pearls < run.removeCost || run.bag.length <= BASE.minBag) break;
    run.pending = { purpose: 'remove', cost: run.removeCost, then: null };
    E.applyPick(run, c.id);
  }
  const a = meilleurArtefact(
    run,
    s.ar.filter(Boolean).map((x) => x.a),
  );
  if (a)
    E.shopBuy(
      run,
      'ar',
      s.ar.findIndex((x) => x.a === a),
    );
  for (const kind of ['cr', 'mu']) {
    if (kind === 'cr') {
      const m = meilleureCreature(
        run,
        s.cr.map((x) => x.t),
        opts,
      );
      if (m.gain > 0.05)
        E.shopBuy(
          run,
          'cr',
          s.cr.findIndex((x) => x?.t === m.t),
        );
    } else if (E.shopBuy(run, 'mu', 0)) resoudre(run, opts);
  }
  // Garde de quoi payer le second choix de la nurserie.
  while (run.pearls - E.fortifyCost(run) >= E.restCost(run) && E.shopFortify(run)) resoudre(run, opts);
  E.backToMap(run);
}
function epave(run, opts) {
  const pref = {
    galion: run.oxygen >= 3 ? [1, 2] : [2],
    sardines: opts.famille === 'poisson' ? [0] : [1],
    sirene: [1, 0, 2],
    chaud: [0],
    pecheurs: [1, 0, 2],
    grotte: [0],
    mue: [0, 1],
    epave: run.corals.length < 4 ? [0, 1] : [1],
    decharge: [1],
    courant: [1, 2],
    source: [0],
    frai: [0, 1],
  }[run.event.id];
  for (const i of pref) if (E.eventChoose(run, i)) break;
  resoudre(run, opts);
  if (run.phase === 'event') E.backToMap(run);
}
function nurserie(run, opts) {
  for (let i = 0; i < 2 && run.phase === 'rest'; i++) {
    if (!(run.oxygen <= 2 && E.restChoose(run, 'heal'))) {
      if (!E.restChoose(run, i ? 'fortify' : 'mutate')) break;
      resoudre(run, opts);
    }
  }
  if (run.phase === 'rest') E.restLeave(run);
}

// ── Expédition ──────────────────────────────────────────────
/** Score de cette plongée jouée jusqu'au bout depuis l'état actuel, avec d'autres conditions. */
function scoreAvec(run, node, cond, opts) {
  const r = copie(run);
  r.dive = E.startDive(r, { ...node, cond });
  r.dive.target = Infinity;
  while (!r.dive.ended) {
    jouerMaree(r, opts);
    if (!r.dive.ended) E.nextTide(r);
  }
  return r.dive.score;
}

export function jouer(seed, opts) {
  const run = E.newRun({ seed, diverId: opts.plongeur, depth: opts.profondeur });
  des = { rs: seed };
  const stats = { plongees: [], cond: [] };
  while (run.phase !== 'end') {
    if (run.phase === 'draft') E.draftChoose(run, meilleureCreature(run, run.draft.options, opts).t);
    else if (run.phase === 'map') {
      const note = {
        elite: run.oxygen >= 2 ? 3 : -1,
        shop: run.pearls >= 12 ? 4 : 1,
        event: 2,
        dive: 2,
        rest: 0,
        boss: 0,
      };
      const n = E.shuffle(des, E.availableNodes(run)).sort((a, b) => note[b.type] - note[a.type])[0];
      if (opts.conditions && n.cond) {
        const nu = scoreAvec(run, n, [], opts);
        for (const k of Object.keys(CONDITIONS)) {
          if (run.zone || !['leviathan', 'siphon'].includes(k)) {
            stats.cond.push([k, run.zone, Math.log((1 + scoreAvec(run, n, [k], opts)) / (1 + nu)), run.corals.length]);
          }
        }
      }
      E.enterNode(run, n.row, n.lane);
    } else if (run.phase === 'dive') {
      const d = run.dive;
      const zone = run.zone;
      jouerMaree(run, opts);
      if (d.ended) {
        stats.plongees.push({
          zone,
          type: d.type,
          cond: d.cond,
          retry: !!d.retry,
          win: d.ended === 'win',
          r: d.score / d.target,
          marees: d.tide,
        });
      }
      E.nextTide(run);
    } else if (run.phase === 'reward') {
      const st = run.reward.stages[0];
      if (st.kind === 'creature') {
        const m = meilleureCreature(run, st.options, opts, st.muts);
        E.rewardChoose(run, m.gain > 0 ? m.t : null);
      } else if (st.kind === 'artifact') E.rewardChoose(run, meilleurArtefact(run, st.options));
      else if (st.kind === 'coral') {
        const plein = E.reefFull(run);
        const notes = st.options.map((t) => [valeurRecif(run, [...run.corals, { id: 1e6, t, lvl: 0 }]), t]);
        E.rewardChoose(run, plein ? null : notes.sort((a, b) => b[0] - a[0])[0][1]);
      } else E.rewardChoose(run, ['echo', 'fluo', 'geant'].find((m) => st.options.includes(m)) || st.options[0]);
      resoudre(run, opts);
    } else if (run.phase === 'shop') comptoir(run, opts);
    else if (run.phase === 'event') epave(run, opts);
    else if (run.phase === 'rest') nurserie(run, opts);
  }
  return {
    win: run.end.win,
    zone: run.end.zone,
    oxygene: run.oxygen,
    perles: run.pearls,
    artefacts: run.artifacts,
    ...stats,
  };
}

// ── Lancement ───────────────────────────────────────────────
const pct = (n, sur) => (sur ? `${((100 * n) / sur).toFixed(0)} %` : '–');
function rapport(titre, parties) {
  const n = parties.length;
  const g = parties.filter((p) => p.win).length;
  const marge = Math.round(196 * Math.sqrt(((g / n) * (1 - g / n)) / n));
  console.log(`\n${titre} : ${pct(g, n)} de victoires (±${marge}, ${n} parties)`);
  const pl = parties.flatMap((p) => p.plongees);
  for (const [type, nom] of [
    ['dive', 'plongées'],
    ['elite', 'périlleuses'],
    ['boss', 'gardiens (1er essai)'],
  ]) {
    console.log(
      `  ${nom} : ${[0, 1, 2]
        .map((z) => {
          const l = pl.filter((d) => d.zone === z && d.type === type && !d.retry);
          return pct(l.filter((d) => d.win).length, l.length);
        })
        .join(' / ')}`,
    );
  }
  const gardiens = Object.keys(CONDITIONS).map((k) => {
    const l = pl.filter((d) => d.type === 'boss' && !d.retry && d.cond.length === 1 && d.cond[0] === k);
    return `${k} ${pct(l.filter((d) => d.win).length, l.length)}`;
  });
  console.log(`  gardiens à une condition : ${gardiens.join(', ')}`);
  const cond = parties.flatMap((p) => p.cond);
  if (!cond.length) return;
  console.log('  effet des conditions (zones 0 / 1 / 2, ensemble) :');
  const x = (l) => (l.length ? `×${Math.exp(l.reduce((a, c) => a + c[2], 0) / l.length).toFixed(2)}` : '–');
  for (const k of Object.keys(CONDITIONS)) {
    const l = cond.filter((c) => c[0] === k);
    console.log(`    ${k.padEnd(10)} ${[0, 1, 2].map((z) => x(l.filter((c) => c[1] === z))).join(' / ')}, ${x(l)}`);
  }
}

if (isMainThread) {
  const args = process.argv.slice(2);
  const opt = (nom) => args.find((a) => a.startsWith(`--${nom}`))?.split('=')[1];
  const n = Number(args.find((a) => !a.startsWith('--')) ?? 200);
  const opts = {
    profondeur: Number(opt('profondeur') ?? 0),
    famille: opt('famille'),
    conditions: args.includes('--conditions'),
    habitue: args.includes('--habitue'),
  };
  for (const plongeur of opt('plongeur')?.split(',') ?? Object.keys(DIVERS)) {
    const fils = Math.max(1, availableParallelism() - 1);
    const lots = await Promise.all(
      Array.from(
        { length: fils },
        (_, i) =>
          new Promise((ok, ko) => {
            new Worker(new URL(import.meta.url), { workerData: { ...opts, plongeur, n, i, fils } })
              .on('message', ok)
              .on('error', ko);
          }),
      ),
    );
    rapport(
      `${DIVERS[plongeur].name}, Profondeur ${opts.profondeur}${opts.famille ? `, ${opts.famille}` : ''}${opts.habitue ? ', habitué' : ', expert'}`,
      lots.flat(),
    );
  }
} else {
  const parties = [];
  // Mêmes graines d'un lancement à l'autre : on compare deux réglages sur les mêmes expéditions.
  for (let s = workerData.i; s < workerData.n; s += workerData.fils) parties.push(jouer(s + 1, workerData));
  parentPort.postMessage(parties);
}
