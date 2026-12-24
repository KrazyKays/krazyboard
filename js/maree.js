// Déroulé d'une marée : les coraux marquent l'un après l'autre, du plus petit score au plus grand,
// puis les artefacts doublent le total. Pur : durées en ms, à vitesse normale.

const DEBUT = 150;
const PAUSE_CORAL = 700; // au plus ; raccourcie dès 3 coraux pour que la marée dure 2 à 3 s
const PAUSE_FACTEUR = 400;
const FIN = 500;
/** Du premier éclat d'un corail à l'ajout de son score au total. */
export const RETARD_SCORE = 250;
const MONTEE = 300;

/** `marque` : le résultat d'une marée (`dive.last`). */
export function deroule(marque) {
  const actifs = marque.corals.filter((c) => c.n).sort((a, b) => a.score - b.score);
  const pause = Math.min(PAUSE_CORAL, 2000 / actifs.length);
  const coraux = actifs.map((c, rang) => ({ ci: c.ci, score: c.score, n: c.n, rang, t: DEBUT + rang * pause }));
  const suite = DEBUT + actifs.length * pause;
  const facteurs = marque.factors.map((_, i) => suite + i * PAUSE_FACTEUR);
  return { coraux, facteurs, fin: suite + facteurs.length * PAUSE_FACTEUR + FIN };
}

const avance = (t, debut) => 1 - (1 - Math.min(1, Math.max(0, (t - debut) / MONTEE))) ** 3;

/** Total affiché à l'instant `t`. Chaque facteur (Ancre, Sablier) double le total. */
export function totalA({ coraux, facteurs }, t) {
  const somme = coraux.reduce((a, c) => a + c.score * avance(t, c.t + RETARD_SCORE), 0);
  return facteurs.reduce((a, debut) => a * (1 + avance(t, debut)), somme);
}

/**
 * Sons d'une marée, dans l'ordre : une note par créature, un accord quand le corail marque, un élan par artefact.
 * `degre` : hauteur dans la gamme, de plus en plus aiguë d'un corail au suivant.
 */
export function partition({ coraux, facteurs }) {
  const notes = coraux.flatMap(({ n, rang, t }) => [
    ...Array.from({ length: n }, (_, i) => ({ son: 'creature', t: t + i * 60, degre: rang * 2 + i })),
    { son: 'corail', t: t + RETARD_SCORE, degre: rang * 2 },
  ]);
  return [...notes, ...facteurs.map((t, i) => ({ son: 'facteur', t, degre: (coraux.length + i) * 2 }))];
}
