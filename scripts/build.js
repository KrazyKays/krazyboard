// Copie le jeu dans dist/ (rien n'est compilé) et y inscrit le hash court du commit :
// - dans js/version.js, pour la version affichée dans le jeu ;
// - en `?v=<hash>` sur chaque JS et CSS : Pages les garde 10 min en cache, et sans cela un
//   navigateur peut mélanger les fichiers de deux versions juste après un déploiement.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

process.chdir(new URL('..', import.meta.url).pathname);
const hash = execSync('git rev-parse --short=7 HEAD').toString().trim();

rmSync('dist', { recursive: true, force: true });
for (const f of ['index.html', 'style.css', 'favicon.svg', 'manifest.webmanifest', 'icones', '.nojekyll', 'js'])
  cpSync(f, `dist/${f}`, { recursive: true });
// Prototypes jetables (skill prototype), publiés tels quels.
if (existsSync('prototypes')) cpSync('prototypes', 'dist/prototypes', { recursive: true });

function remplacer(fichier, motif, par) {
  const avant = readFileSync(fichier, 'utf8');
  const apres = avant.replace(motif, par);
  if (apres === avant) throw new Error(`${fichier} : rien à remplacer (${motif})`);
  writeFileSync(fichier, apres);
}

remplacer('dist/js/version.js', "'dev'", `'${hash}'`);
remplacer('dist/index.html', /(src|href)="([^":]+\.(?:js|css))"/g, `$1="$2?v=${hash}"`);
for (const f of readdirSync('dist/js')) {
  const chemin = `dist/js/${f}`;
  if (/from '\.\//.test(readFileSync(chemin, 'utf8'))) {
    remplacer(chemin, /from '(\.\/[^']+\.js)'/g, `from '$1?v=${hash}'`);
  }
}
console.log(`dist/ prêt, version ${hash}`);
