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
