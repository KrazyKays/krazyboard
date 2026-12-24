// Sons du jeu, synthétisés par Web Audio : aucun fichier à charger.

/** Réglages proposés dans les Options, de « Coupé » à « Fort ». */
export const VOLUMES = {
  off: { name: 'Coupé', k: 0 },
  low: { name: 'Faible', k: 0.25 },
  mid: { name: 'Moyen', k: 0.55 },
  high: { name: 'Fort', k: 1 },
};
let volume = 0;
export function reglerVolume(cle) {
  volume = (VOLUMES[cle] || VOLUMES.mid).k;
}

let ctx = null;
let sortie = null;
function ouvrir() {
  if (!ctx) {
    ctx = new AudioContext();
    // Plusieurs notes à la fois ne doivent pas saturer le haut-parleur du téléphone.
    sortie = ctx.createDynamicsCompressor();
    sortie.connect(ctx.destination);
  }
  // Suspendu avant le premier geste du joueur, ou après un appel téléphonique sur iPhone.
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

function essayer(action) {
  if (!volume) return;
  try {
    ouvrir();
    action?.();
  } catch (e) {
    console.warn('Son indisponible', e); // jamais une raison de bloquer la partie
  }
}
// Safari n'ouvre le son que pendant un geste, or les notes d'une marée partent un peu après l'appui.
for (const geste of ['pointerup', 'click']) document.addEventListener(geste, () => essayer(), true);

/** Une note qui s'éteint. `vers` : fréquence d'arrivée, pour une note qui glisse ; `apres` : départ, en s. */
function note(freq, { vers = freq, duree = 0.25, force = 0.3, forme = 'sine', apres = 0 }) {
  const debut = ctx.currentTime + apres;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = forme;
  osc.frequency.setValueAtTime(freq, debut);
  osc.frequency.exponentialRampToValueAtTime(vers, debut + duree);
  gain.gain.setValueAtTime(0.0001, debut);
  gain.gain.exponentialRampToValueAtTime(force * volume, debut + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
  osc.connect(gain).connect(sortie);
  osc.start(debut);
  osc.stop(debut + duree);
}

const GAMME = [0, 2, 4, 7, 9]; // pentatonique : toutes les notes vont ensemble
const hauteur = (degre) => 330 * 2 ** (Math.floor(degre / 5) + GAMME[degre % 5] / 12);

const SONS = {
  pose: () => note(260, { vers: 620, duree: 0.11, force: 0.6 }),
  creature: (d) => note(hauteur(d), { duree: 0.18, force: 0.35, forme: 'triangle' }),
  corail: (d) => {
    const force = 0.3 + d * 0.04;
    note(hauteur(d) / 2, { duree: 0.5, force, forme: 'triangle' });
    note(hauteur(d + 2), { duree: 0.4, force: force * 0.6 });
    note(hauteur(d + 5), { duree: 0.45, force: force * 0.5 });
  },
  facteur: (d) => {
    note(hauteur(d) / 2, { vers: hauteur(d) * 2, duree: 0.35, force: 0.3, forme: 'triangle' });
    note(hauteur(d + 5), { duree: 0.5, force: 0.35, apres: 0.25 });
  },
  victoire: () =>
    [5, 7, 8, 10].forEach((d, i) =>
      note(hauteur(d), { duree: i === 3 ? 0.8 : 0.2, force: 0.4, forme: 'triangle', apres: i * 0.11 }),
    ),
  triomphe: () => {
    [0, 2, 3, 5, 7, 8, 10].forEach((d, i) =>
      note(hauteur(d), { duree: 0.3, force: 0.4, forme: 'triangle', apres: i * 0.12 }),
    );
    [0, 5, 7, 10].forEach((d) => note(hauteur(d), { duree: 1.6, force: 0.25, forme: 'triangle', apres: 0.84 }));
  },
};

export const jouer = (son, degre = 0) => essayer(() => SONS[son](degre));
