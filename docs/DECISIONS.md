# Décisions

Une ligne par décision non triviale : `AAAA-MM-JJ — décision — raison`. Les règles de jeu en vigueur sont dans `README.md` ; ce fichier garde l'historique et les raisons. Avant cette date : historique git et `docs/revue-conseil-2026-11-09.md`.

- 2026-12-24 — Mise en place de la méthode de travail du projet KrazySpell (skills, personas, règles, hook, permissions, AGENTS.md, CI, déploiement) — demande du propriétaire : même façon de travailler sur tous ses jeux. Provenance : `.claude/CREDITS.md`.
- 2026-12-24 — Livraison automatique via `/livrer` à la fin de chaque développement demandé, une fois cette mise en place mergée — demande du propriétaire, qui ne passe pas par GitHub.
- 2026-12-24 — Stack inchangée : JS natif sans TypeScript, Vite ni Vitest ; tests avec `node --test` — le jeu n'a pas de compilation et Node fournit déjà le nécessaire.
- 2026-12-24 — Build = copie dans `dist/` avec le hash du commit et `?v=<hash>` sur les JS et CSS — version visible par le testeur, et pas de mélange de deux versions dans le cache de 10 min de Pages. Le README et `docs/` ne sont plus publiés sur le site.
- 2026-12-24 — Fichiers existants du jeu exclus de Prettier, pas d'ESLint — les reformater réécrirait presque tout sans bénéfice.
- 2026-12-24 — Règles du jeu gardées dans le README, GDD limité à la vision et aux points inconnus — une seule source.
- 2026-12-24 — Nouvelles clés `localStorage` préfixées `krazyboard-`, clés `krazy-sea-…` conservées — origine partagée entre les jeux du propriétaire, sauvegardes à ne pas perdre.
- 2026-12-24 — Vision, principes et chemin vers la 1.0 fixés via `/grilling` (`docs/GDD.md` §5 à §8) — validés par le propriétaire.
- 2026-12-24 — Plafonds de multiplicateurs conservés, combos mis en valeur par la mise en scène — sans plafond, un bon moteur gagnait chaque plongée en 1 ou 2 marées.
- 2026-12-24 — Bot de simulation gardé dans le dépôt (`scripts/simuler.js`), en deux niveaux : expert et `--habitue`, qui ne revient pas sur ses poses. L'équilibrage vise 1 victoire sur 3 pour l'habitué avec l'Exploratrice — les scripts de la revue du 9 novembre étaient perdus, et le bot expert joue trop bien pour servir de cible.
- 2026-12-24 — Poissons renforcés par leur écosystème (+3 Éclat, puis +4 Éclat et +2 Mult) et par des cartes faibles (Poisson-clown, Rémora, Murène, Baudroie) ; l'Hameçon doré ne change pas — il rendait le Biologiste trop fort. Expéditions gagnées en suivant les Poissons : 8 % → 28 % (autres familles : 27 à 53 %).
- 2026-12-24 — La Tempête emporte la créature au plus fort Éclat, et non une créature au hasard — le joueur peut l'anticiper. Effet mesuré : −15 % de score, contre 0 avant.
- 2026-12-24 — Gardiens recalibrés (`bossX` [1 ; 1,03 ; 1,12] → [1,25 ; 1,5 ; 1,45]) sauf dans le tutoriel, conditions remesurées — expéditions gagnées par l'habitué : 51 % → 38 % en moyenne.
- 2026-12-24 — La Profondeur suivante se débloque par une victoire ; celles déjà acquises restent. Profondeur 1 à +10 % (au lieu de +20 %) et Profondeur 2 à +5 % (au lieu de +10 %) — avec les nouveaux gardiens, l'habitué n'y gagnait plus que 8 % du temps ; il en gagne maintenant environ 20 %.
- 2026-12-24 — Idées mesurées pour les Profondeurs 3 et 4 (habitué, Exploratrice et Chasseuse, 36 % de victoires sans elles), choix au propriétaire : « Territoires » (sur un corail, une seconde créature de la même espèce ne marque rien) 32 % ; « Eaux polluées » (2 Sacs plastiques au départ, 1 de plus par zone) 19 % ; récif limité à 3 ou 2 coraux : aucun effet sur la difficulté.
- 2026-12-24 — Profondeur 3 = « Territoires », Profondeur 4 = « Eaux polluées » (choix du propriétaire), à la place de −1 🫧 et des prix à +25 % — elles changent la façon de jouer. Un Sac plastique au départ au lieu des 2 prévus : avec 2, l'habitué tombait à 9 % en Profondeur 4. Mesuré (Exploratrice et Chasseuse, moyenne) : Profondeurs 2 / 3 / 4 / 5 à 20 / 20 / 14 / 5 % de victoires.
