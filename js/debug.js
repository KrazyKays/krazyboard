// Mode `?debug=1` : FPS, erreurs JS et bouton « Copier le rapport », par-dessus le jeu.
// Chargé avant ui.js par index.html pour capter aussi les erreurs de démarrage du jeu.
import { ajouterErreur, formaterRapport } from './rapport.js';
import { VERSION } from './version.js';

const MAX_ERREURS = 5;

function installer() {
  let erreurs = [];
  let fps = '–';

  const panneau = document.createElement('div');
  panneau.id = 'debug';
  // Au-dessus des bulles et du glisser (z-index 90 dans style.css) ; seul le bouton prend les touchers.
  panneau.style.cssText =
    'position:fixed;left:calc(8px + var(--safe-left));bottom:calc(8px + var(--safe-bottom));z-index:100;max-width:70vw;padding:4px 8px;border-radius:8px;' +
    'background:rgba(0,0,0,.7);color:#fff;font:12px/1.4 monospace;pointer-events:none';
  const etat = document.createElement('pre');
  etat.style.cssText = 'margin:0;white-space:pre-wrap;overflow-wrap:anywhere';
  const bouton = document.createElement('button');
  bouton.textContent = 'Copier le rapport';
  bouton.style.cssText = 'min-height:44px;padding:0 12px;pointer-events:auto';
  const secours = document.createElement('textarea');
  secours.readOnly = true;
  secours.hidden = true;
  secours.style.pointerEvents = 'auto';
  panneau.append(etat, bouton, secours);
  document.body.append(panneau);

  const afficher = () => {
    etat.textContent = [`v${VERSION} · ${fps} FPS`, ...erreurs].join('\n');
  };
  const noter = (message) => {
    erreurs = ajouterErreur(erreurs, message, MAX_ERREURS);
    afficher();
  };
  window.addEventListener('error', (e) => noter(`${e.message} (${e.filename}:${e.lineno})`));
  window.addEventListener('unhandledrejection', (e) => noter(`Promesse rejetée : ${String(e.reason)}`));

  bouton.addEventListener('click', () => {
    const texte = formaterRapport({
      version: VERSION,
      userAgent: navigator.userAgent,
      ecran: { largeur: innerWidth, hauteur: innerHeight, ratioPixels: devicePixelRatio },
      erreurs,
    });
    // Appel synchrone (Safari exige le geste) ; sans contexte sécurisé, navigator.clipboard est absent.
    const copie = navigator.clipboard?.writeText(texte) ?? Promise.reject(new Error('presse-papiers absent'));
    copie
      .then(() => {
        bouton.textContent = 'Copié !';
        setTimeout(() => (bouton.textContent = 'Copier le rapport'), 1500);
      })
      // Presse-papiers refusé (navigateur, iframe) : on montre le texte à copier à la main.
      .catch(() => {
        secours.value = texte;
        secours.hidden = false;
        secours.select();
      });
  });

  let images = 0;
  let debut = performance.now();
  const compter = (t) => {
    images++;
    if (t - debut >= 500) {
      fps = Math.round((images * 1000) / (t - debut));
      images = 0;
      debut = t;
      afficher();
    }
    requestAnimationFrame(compter);
  };
  requestAnimationFrame(compter);
  afficher();
}

if (new URLSearchParams(location.search).get('debug') === '1') installer();
