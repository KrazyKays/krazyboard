# Krazy Sea — Game Design Document

Écrit le 2026-12-24 à partir du code et du README seulement : il décrit **ce qui existe**, pas des intentions. Les intentions manquantes sont listées en §5, à compléter avec `/grilling`.
Règles détaillées et en vigueur : `README.md`. Valeurs chiffrées : `js/data.js`.

## 1. Pitch
Roguelike solo de construction de banc (deck), au tour par tour, dans le navigateur : poser des créatures marines en couronne autour de coraux pour marquer Éclat × Mult, et descendre trois zones jusqu'à leurs gardiens.

## 2. Boucle de jeu
- **Une marée** : piocher une main, poser des créatures autour des coraux, lancer la marée, marquer.
- **Une plongée** : atteindre un objectif de points en 4 marées, avec quelques Remous (défausser pour repiocher).
- **Une expédition** : préparation (2 coraux et 9 créatures tirés au hasard, puis 3 choix parmi 3), puis trois zones (Lagon, Tombant, Abysses) sur une carte à embranchements, chacune fermée par un gardien annoncé d'avance. Un échec coûte de l'oxygène ; à zéro, l'expédition s'arrête.
- **D'une expédition à l'autre** : plongeurs débloqués un par un, 5 Profondeurs de difficulté, bestiaire, Plongée du jour commune à tous.

## 3. Contenu actuel
51 créatures, 11 coraux, 19 artefacts, 7 mutations, 6 écosystèmes, 7 conditions, 12 épaves, 4 plongeurs, 3 zones.

## 4. Présentation actuelle
- Interface en DOM, cartes illustrées par des emojis, logo en pixel art, fonds bleus qui s'assombrissent par zone.
- Aucun son.
- Tutoriel de 9 étapes, puis 23 Découvertes affichées au fil du jeu.
- Tactile, souris (clic ou glisser-déposer) et clavier.

## 5. Points inconnus (à trancher avec le propriétaire)
- **Public et durée** : à qui s'adresse le jeu ? Durée visée d'une plongée et d'une expédition ?
- **Émotion recherchée** : optimisation posée, combos spectaculaires, tension de survie ?
- **Difficulté** : taux de victoire visé pour un joueur débutant et un joueur expérimenté ?
- **Direction artistique** : les emojis sont-ils définitifs ou provisoires ?
- **Son** : l'absence de son est-elle voulue ?
- **Mobile** : le portrait est-il l'orientation de référence ?
- **Suite** : quelles sont les prochaines étapes, et quand le jeu sera-t-il « fini » ?
- **Points ouverts de la revue du 9 novembre 2026** (`docs/revue-conseil-2026-11-09.md`, « Suivi ») : la Tempête sans effet mesurable, les gardiens à recalibrer, et le reste des constats.
