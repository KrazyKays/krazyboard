# Krazy Sea — Game Design Document

Vision validée par le propriétaire le 2026-12-24 (`/grilling`).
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

## 5. Vision
- **Public** : amateurs de roguelikes à cartes. Le tutoriel accueille les curieux.
- **Émotion principale** : l'explosion d'un combo. L'optimisation posée et la tension de la survie la servent.
- **Format** : 30 à 45 min pour une expédition menée au bout, jouable en plusieurs fois.
- **Téléphone** : le portrait est la référence ; le paysage reste utilisable.
- **Difficulté** : environ 1 victoire sur 3 pour un habitué du genre, sans Profondeur.
- **Ambition** : un jeu à terminer, avec une 1.0 définie (§7). Une diffusion large reste possible ensuite.

## 6. Principes
- Les multiplicateurs restent plafonnés : le spectacle vient de la mise en scène, pas de scores démesurés.
- Pas de pose automatique : trouver le bon placement est le cœur du jeu.
- Contenu gelé jusqu'à la 1.0 : on améliore l'existant.
- Les emojis sont définitifs, avec un habillage plus soigné (cadres, fonds, effets).
- Son doux et marin (bulles, gouttes, carillons), sans musique.

## 7. Chemin vers la 1.0
Dans cet ordre. Hors de cette liste, seuls les bugs passent avant la 1.0.
- [x] **1. Téléphone** : lire une créature ou un corail avant de le prendre, boutons ≥ 44 px, « Touchez » au lieu de « Survolez », marges d'encoche, icône d'écran d'accueil.
- [ ] **2. Équilibrage**
  - Revérifier et corriger d'abord les bugs restants de `docs/revue-conseil-2026-11-09.md`, car ils changent les scores.
  - Renforcer les Poissons et le Biologiste.
  - La Tempête emporte aussi une créature du récif (effet exact à ajuster par simulation).
  - Recalibrer les gardiens.
  - Remplacer les Profondeurs 3 et 4 par des contraintes qui changent la façon de jouer : 2 ou 3 idées mesurées à soumettre au propriétaire.
  - Débloquer la Profondeur suivante par une victoire, sans retirer celles déjà acquises.
- [ ] **3. Marée** : les coraux marquent l'un après l'autre (2-3 s), avec un effet qui monte jusqu'au total. « Rapide » et « Instantanée » restent.
- [ ] **4. Son** : pose, score, combo, victoire ; les notes montent pendant le combo. Activé par défaut, volume et coupure dans les Options.
- [ ] **5. Habillage** : cadres, fonds et effets.

## 8. À mesurer
- La durée réelle d'une expédition : jamais mesurée.
- Le taux de victoire d'un vrai joueur : le bot de simulation joue mieux que la moyenne.
