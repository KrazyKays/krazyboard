# AGENTS.md — Krazy Sea (dépôt krazyboard)

Jeu web statique, développé et déployé **uniquement par des agents IA**. Ce fichier fait foi : le lire avant toute tâche, le mettre à jour quand une décision change.

## 1. Vision du jeu
- Concept et points encore inconnus → **`docs/GDD.md`**, à compléter avec le propriétaire via `/grilling`. Règles du jeu en vigueur → **`README.md`** (seule source : ne pas les recopier ailleurs).
- Toute nouvelle mécanique doit servir la boucle principale. En cas de doute : `/prototype` jouable sur téléphone, puis itération.
- Contenu 100 % original (pas de reprise de noms, personnages, assets ou niveaux de jeux existants).
- **Le propriétaire** est développeur : vocabulaire technique bienvenu (sans remplissage). Mais il ne code pas sur ce projet : ne jamais lui demander de modifier du code, de lancer une commande ou d'aller sur GitHub ; les agents décident de l'implémentation et lui soumettent les choix de jeu et les arbitrages qui ont un vrai impact.
- **Ordinateur et téléphone à égalité** (décision du propriétaire, 2026-12-24) : l'affichage se règle séparément pour chacun, sans dégrader l'autre. Le seul testeur est le propriétaire du dépôt, sur téléphone (portrait par défaut) et sur ordinateur.

## 2. Stack (à ne changer que sur décision du propriétaire)
- **HTML / CSS / JavaScript natifs** (modules ES), rendu en DOM. Ni moteur, ni framework, ni dépendance au runtime, ni compilation.
- Le « build » copie seulement le jeu dans `dist/` et y inscrit la version (§5).
- Tests : **`node --test`** (logique), **Playwright** (smoke test : le jeu se charge sans erreur console).
- Node 26 pour la CI (`.nvmrc`), `engines.node: ">=22.12"` (Node des sessions cloud), gestionnaire **npm**, `package-lock.json` commité.
- Dépendances de développement seulement (majeures à respecter au 2026-12-24) : `eslint` et `@eslint/js` ^10, `globals` ^17, `prettier` ^3, `@playwright/test` ^1.66.
- Monter une version majeure = une tâche à part, avec une ligne dans `docs/DECISIONS.md`.
- Aucune dépendance sans justification ; pas de backend, pas de clé API, pas de secret dans le code (tout est public).

## 3. Structure
```
index.html          # page unique
style.css           # styles
manifest.webmanifest, icones/  # « Ajouter à l'écran d'accueil »
js/
  data.js           # contenu et équilibrage (cartes, conditions, zones, BASE…)
  engine.js         # règles du jeu, pures : aucun DOM, déterministes à partir de la graine
  ui.js             # rendu, interactions, sauvegarde localStorage
  debug.js          # panneau ?debug=1
  rapport.js        # texte du rapport de debug (pur)
  maree.js          # déroulé de l'animation et des notes d'une marée (pur)
  son.js            # sons synthétisés (Web Audio), `jouer('pose')`
  effets.js         # bulles à la pose et à la victoire, hors de #app
  version.js        # 'dev' en local, hash du commit après le build
scripts/            # build.js (dist/), serveur.js (serveur statique local), simuler.js (bot d'équilibrage)
tests/              # *.test.js (node --test) + e2e/ (Playwright)
docs/               # GDD.md, DECISIONS.md, conseils/, revue-conseil-2026-11-09.md
.github/workflows/deploy.yml
.claude/            # settings.json (permissions, hooks), rules/, skills/, agents/
```

## 4. Commandes
```bash
npm ci            # installer
npm run dev       # serveur local : http://localhost:8000/krazyboard/
npm run build     # copie du jeu versionnée → dist/
npm test          # node --test
npm run e2e       # build, puis playwright test --trace off
npm run lint      # eslint + prettier --check
node scripts/simuler.js 130 --habitue   # taux de victoire par plongeur, ≈ 1 min chacun ; à relancer après tout changement d'équilibrage
```
Avant chaque commit : `lint`, `test`, `build` doivent passer.
`js/data.js`, `js/engine.js`, `js/ui.js`, `style.css` et `index.html` sont exclus de Prettier (`.prettierignore`), pas d'ESLint : garder leur style existant.

## 5. Déploiement GitHub Pages
- Workflow `.github/workflows/deploy.yml` : sur chaque PR vers `main`, vérifications seules (lint, tests, build, e2e) ; sur push `main` + `workflow_dispatch`, vérifications puis déploiement. **Aucun merge sans CI de la PR verte.**
  Jobs : `build` = `actions/checkout` → `actions/setup-node` (cache npm) → `npm ci` → lint/test/build/e2e → `actions/upload-pages-artifact` (`dist/`, hors PR) ; `deploy` (hors PR) = `actions/configure-pages` → `actions/deploy-pages`.
  Permissions : `contents: read` pour tout le workflow, `pages: write` + `id-token: write` sur le seul job `deploy` ; `concurrency: pages` (un groupe par PR pour les vérifications).
- Utiliser les **dernières versions majeures** des actions officielles (au 2026-12-24 : `checkout@v7`, `setup-node@v7`, `configure-pages@v6`, `upload-pages-artifact@v5`, `deploy-pages@v5`). Vérifier avec `git ls-remote --tags https://github.com/actions/<nom>`.
- Le site est servi sous `/krazyboard/` : chemins toujours relatifs, jamais commençant par `/`.
- `scripts/build.js` ajoute `?v=<hash>` aux JS et CSS (Pages les garde 10 min en cache). Il suit la forme `from './x.js'` des imports : la garder. Un nouveau fichier ou dossier à publier s'ajoute à sa liste.
- Réglage Pages (humain, déjà en place) : *Settings → Pages → Source : GitHub Actions*.

## 6. Règles de dev pour les agents
- **Toujours jouable** : chaque commit laisse le jeu lançable. Petits incréments verticaux (une feature complète > trois à moitié).
- Règles dans `js/engine.js` (pur, testé selon le skill `tdd`), rendu dans `js/ui.js`, contenu et équilibrage dans `js/data.js` uniquement.
- **Hasard** : dans le moteur, toujours `rnd(run)` ou un tirage à part dérivé de la graine (`seedFrom`), jamais `Math.random()` : la Plongée du jour doit être la même pour tous. Ajouter un tirage décale tous les suivants. Seule exception : la graine d'une nouvelle expédition.
- **Rendu** : `render()` réécrit tout l'écran. Aucun état dans le DOM ; les actions passent par `data-action` et la table `handlers`.
- **Sauvegarde** : `localStorage`, partagé avec les autres jeux de `krazykays.github.io`.
  - Clés existantes : `krazy-sea-run-v3`, `krazy-sea-tuto-run-v1`, `krazy-sea-daily-run-v1`, `krazy-sea-meta-v2`. Ne pas les renommer sans migration.
  - Toute **nouvelle** clé est préfixée `krazyboard-`. « Effacer mes données » ne vise que `KEY_PREFIX` (`krazy-sea-`) : l'étendre à la première clé `krazyboard-`.
  - Changer la forme d'une expédition (`run`) impose une compatibilité ou un nouveau `SAVE_VERSION` (`js/engine.js`), qui abandonne les expéditions en cours : le dire au propriétaire.
- Perf : fluide sur mobile milieu de gamme, JS total < 100 Ko **gzip** (≈ 65 Ko au 2026-12-24).
- Entrées : **Pointer Events** (un seul code pour tactile + souris) + clavier. Aucune info au survol seul : au toucher, la bulle s'ouvre.
- Grand écran (≥ 1200×800) : la taille du `rem` et des cartes suit la fenêtre (haut de `style.css`). Écrire largeurs et textes en `rem`, pas en `px`.
- Consigne qui dépend de l'appareil (« Survolez » / « Touchez ») : `parGeste()`. Encoche : variables CSS `--safe-*`.
- Pour tout nouvel écran : zones tactiles ≥ 44 px, jouable au pouce, unités `dvh`, pas d'info portée par la seule couleur, `prefers-reduced-motion` respecté.
- **Pas de service worker** tant qu'il n'est pas demandé (risque de version périmée en cache pendant les tests). Ne pas compter sur l'API Fullscreen ni le verrouillage d'orientation (non pris en charge sur iPhone).
- Simplicité (plus petit changement complet, pas de code mort ni de TODO sans issue, commentaires pour le *pourquoi*) : `.claude/rules/simplicite.md`, toujours chargé.

## 7. Tests par le propriétaire (sur téléphone)
Il n'a pas de console sur téléphone : le jeu doit lui donner les infos lui-même.
- Version (hash court du commit) à la fin de la ligne de statistiques de l'écran titre.
- `?debug=1` : FPS, erreurs JS (`error` / `unhandledrejection`) affichées à l'écran, bouton « Copier le rapport » (version, user agent, taille d'écran, erreurs) à coller dans le chat. `?debug` (quelle que soit sa valeur) expose aussi `S`, `E` et `render` dans la console.
- Playwright avec émulation d'appareils (`devices['iPhone 15']`, `devices['Pixel 7']`) et un profil desktop.
  - Sessions cloud : **seul Chromium** est installé (`/opt/pw-browsers/chromium`), pas de WebKit, et `npx playwright install` y est inutile. `playwright.config.js` en tient compte. En CI : `npx playwright install --with-deps chromium`.
  - Le serveur de test sert `dist/` sous `/krazyboard/`, comme en ligne.
  - Captures d'écran de vérification dans `test-results/` (ignoré par git).
- Fin de chaque tâche : donner l'URL en ligne, ce qu'il faut tester (2 à 5 points concrets) et ce qui n'a pas été vérifié.

## 8. Sessions cloud (claude.ai/code)
- Conteneur neuf à chaque session : le hook `.claude/hooks/session-start.sh` lance `npm ci`. Ne pas le contourner par un `npm install` qui réécrirait le lockfile.
- Réseau restreint (registres npm, GitHub ; pas de CDN arbitraire) : aucune ressource chargée depuis un CDN au runtime.
- Pousser uniquement sur la branche de travail désignée par la session ; jamais sur `main` directement (`git push origin main` est refusé par `.claude/settings.json`).
- Le propriétaire ne peut tester sur téléphone qu'après merge sur `main` (un seul site Pages). Donc : PR petites, mergeables vite, et le jeu reste jouable à chaque merge.

## 9. Skills, règles et personas
| Outil | Quand | Déclenchement |
|---|---|---|
| `/grilling` | Compléter le GDD, clarifier une idée floue avec le propriétaire | demande ou auto |
| `/conseil` | Avis de personas experts sur une décision | demande seulement |
| `/prototype` | Trancher une question de design avant de l'intégrer | demande ou auto |
| `tdd` | Toute logique non triviale de `js/engine.js` | auto |
| `diagnostic` | Bug signalé, rapport `?debug=1`, lenteur | auto |
| `/livrer` | Mettre en ligne (vérifs → merge → Pages → rapport) | auto à la fin de chaque développement, ou demande |
| `/passation` | Repartir dans une nouvelle session | demande seulement |
| `rules/simplicite.md` | Tout code | toujours |
- Personas de `/conseil` dans `.claude/agents/` : `game-designer`, `ux-mobile`, `tech-lead`, `directeur-artistique`, `joueur-critique` (consultatifs, lecture seule). Un persona demandé qui n'existe pas est créé sur le même modèle. Comptes rendus : `docs/conseils/`. Une première revue, avec ses chiffres de simulation et ses points ouverts : `docs/revue-conseil-2026-11-09.md`.
- Skills intégrés à Claude Code utiles ici : `code-review` (utilisé par `/livrer`), `simplify`, `security-review`.
- Skill tiers : copie adaptée et figée dans le dépôt, lue en entier avant intégration, licence compatible, provenance dans `.claude/CREDITS.md`. Pas de plugin avec hooks ou scripts non lus.

## 10. Workflow Git
- Branche de travail → PR vers `main` → CI de la PR verte → merge = déploiement automatique. Le skill `.claude/skills/livrer/` fait tout ce trajet (vérifs, PR, attente de la CI, merge, suivi du déploiement, contrôle en ligne, rapport). **Livraison automatique** (décidée par le propriétaire le 2026-12-24, valable une fois mergée la PR de mise en place de cette méthode) : à la fin de chaque développement qu'il a demandé, l'agent lance `/livrer` lui-même, sans attendre. Le skill s'arrête sans merger si une vérification échoue (lint, tests, build, e2e, revue de code, captures, CI de la PR, déploiement) et l'agent explique ce qui bloque. Hors de ce cas (travail exploratoire, question, prototype jetable), ne pas merger sans demande explicite.
- Commits courts, impératifs, en français (`Ajoute l'épave du courant de fond`).
- Décision d'architecture ou de design non triviale → une ligne datée dans `docs/DECISIONS.md`.
- Vérifier le jeu en vrai (Playwright / capture d'écran) avant d'annoncer une feature terminée ; signaler honnêtement ce qui n'a pas été testé.

## 11. Definition of Done
1. Conforme au GDD et au README (ou documents mis à jour).
2. Lint, tests, build verts en CI.
3. Testé par Playwright (mobile + desktop), aucune erreur console.
4. Déployé sur `https://krazykays.github.io/krazyboard/`, points à tester sur téléphone fournis au propriétaire.
