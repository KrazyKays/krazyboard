# <img src="favicon.svg" width="32" alt=""> Krazy Sea

**Roguelike solo** jouable dans le navigateur : composez des **couronnes de créatures** autour de vos coraux,
déclenchez des combos à chaque marée, choisissez votre route à travers trois zones et affrontez les gardiens
des profondeurs.

100 % statique (HTML / CSS / JavaScript modules, aucune dépendance, aucune compilation) : parfait pour GitHub Pages.

## Jouer

- En local : `npm run dev` puis ouvrir <http://localhost:8000/krazyboard/>
  (les modules ES ne se chargent pas en `file://`).
- En ligne : <https://krazykays.github.io/krazyboard/>

Un **tutoriel** interactif est proposé sur l'écran titre. Il se limite au cœur du jeu, sur la première marée d'une expédition au départ fixé :
l'objectif, la main, poser une créature, les voisins, la Crevette nettoyeuse, le Mult (une Méduse fait passer l'Anémone de ×1 à ×4),
Éclat × Mult et lancer la marée (9 étapes). Le joueur peut ensuite finir cette expédition, qui compte comme une vraie et garde sa propre
sauvegarde. Ses objectifs sont allégés (×0,5) pour que la première partie puisse se gagner.

Le reste du jeu arrive par les **Découvertes** 💡 : chaque règle avancée (couronnes, ponts, Remous, carte, gardien, écosystèmes, comptoir,
épaves, nurserie, artefacts, mutations…) est présentée la première fois qu'elle apparaît à l'écran, toujours dans le même ordre et au plus une
par marée ou par écran. Celles que le tutoriel a déjà fait pratiquer (après la marée, lire une carte au survol) sont considérées comme lues. Elles se désactivent depuis la bulle ou l'écran titre ; relancer le tutoriel les reprend depuis le début.
Un joueur qui avait déjà des expéditions avant leur arrivée les trouve désactivées.
Sur ordinateur, tout le jeu tient dans la fenêtre, sans défilement (sauf la préparation, si la fenêtre est basse et le kit de départ varié). Une créature, un corail ou un artefact proposé se prend avec son bouton « Prendre ». Sur écran tactile, toucher une pastille ou une carte affiche sa bulle,
et toucher une étape de la carte la décrit avant d'y entrer (« Y aller »). Au clavier, Tab parcourt les éléments jouables,
Entrée ou Espace les active et Échap annule.

Le bouton **Effacer mes données** des Options supprime, après confirmation, la sauvegarde et la progression stockées dans ce navigateur.

## Lire une carte

- **Type** : le bandeau, la forme et le fond distinguent les 🐾 créatures (carte ivoire), les 🪸 coraux (carte saumon en arche),
  les 🏺 artefacts (plaque dorée) et les 🧬 mutations (cartouche violet en pointillés).
- **Survol** : les popups définissent les mots-clés cités (Sédentaire, Éphémère, Voisin…) et montrent les cartes liées :
  forme éclose d'un Œuf de requin, Anémone du Poisson-clown, artefact d'un plongeur, carte gagnée dans une épave.

## Le cœur du jeu : la couronne

Chaque **corail** est le centre d'une couronne de 4 emplacements : Surface ⬆, Fond ⬇ et deux Flancs ⬅ ➡.
À chaque **marée**, vous piochez des créatures dans votre **banc** et vous les placez autour de vos coraux.
Quand vous lancez la marée, chaque corail marque :

> **Éclat** (somme des créatures posées) × **Mult** (celui du corail, plus les bonus)

Toute la profondeur tactique vient des **associations** :

- **Voisins** : chaque emplacement touche ses deux voisins, et la case d'en face est son **opposée**
  (la Crevette nettoyeuse donne +3 à ses voisins, la Physalie leur retire de l'Éclat, le Calmar copie la créature opposée…).
- **Ponts** 🔗 : le Flanc ➡ d'un corail touche le Flanc ⬅ du corail suivant. Le lien s'illumine quand les deux créatures sont posées.
- **Position** : certaines créatures brillent en Surface ou au Fond (Raie manta, Homard, Étoile de mer).
- **Couronnes** : 💠 complète (+1 Mult) · 🎯 **Harmonie**, une seule famille (Mult ×2) · 🌈 **Mosaïque**, que des familles différentes (Mult ×1,5).
- **Coraux** : chacun a son propre penchant (l'Anémone renforce les Poissons, la Gorgone aime être bien remplie,
  le Corail noir n'a que 3 emplacements mais un Mult de 5…).

Une plongée = atteindre un **objectif** en 4 marées, avec quelques **Remous** 🌀 (défausser pour repiocher).
La **Marée montante** 🌊 : à partir de la deuxième marée, la mer monte sur un corail tiré au hasard (jamais le même deux fois de suite),
annoncé avant la pose : il gagne +2 Mult par marée déjà jouée. Chaque marée invite donc à jouer autrement, et les dernières rapportent davantage.
(Mesuré par simulation contre l'ancienne règle, +1 Mult sur tous les coraux : même score moyen avec 2, 3 ou 4 coraux.)
Une plongée sans espoir peut être abandonnée (🏳️ **Remonter**) : elle compte alors comme ratée.
Les créatures non posées restent en main, et les **Sédentaires** restent sur le récif d'une marée à l'autre.
Tout se joue au clic ou en **glisser-déposer** (souris et tactile) : poser une créature, la déplacer ou l'échanger sur le récif,
la reprendre en main ou choisir l'ordre de sa main.

Chaque bonus actif s'affiche près de son corail avec sa valeur (`💠 Couronne complète +1M`, `🎯 Harmonie ×2M`…) ;
une pastille pâle signale qu'il ne manque plus qu'une créature pour compléter la couronne.

## Construire son banc

Aucune expédition ne commence pareil : **2 coraux** et **9 créatures communes** sont tirés au hasard, puis vous faites
**3 choix de 1 créature parmi 3** pour donner une direction à votre récif. Chaque offre indique ce qu'elle apporte.

- **Récif limité** 🪸 : 4 coraux au maximum. En prendre un cinquième oblige à en retirer un parmi les 5.
- **Écosystèmes** 🌿 : le nombre de créatures d'une même famille dans le banc débloque un bonus à deux paliers.
- **Mutations** 🧬 : un modificateur posé sur une créature précise (Écho, Fidèle, Caméléon, Géante…). Nurserie, comptoir,
  épaves et gardiens en proposent, et certaines récompenses sont déjà mutées.
- **Fusion** ★ : deux créatures identiques n'en font plus qu'une (Éclat additionné, +1 Mult permanent).
- **Offres orientées** : les récompenses et le comptoir penchent vers votre récif et votre banc, la dernière offre restant libre pour bifurquer.
  La récompense et le comptoir rappellent la composition du banc par famille, en soulignant les familles proposées.
- **Mots-clés** : **Éphémère** (une fois par plongée), **Fidèle** (revient en main), **Éclosion** (devient une autre créature pour toujours ;
  une marée compte même réduite au silence : un Œuf de requin couvé à côté d'un Requin nourrit le Requin et avance vers l'éclosion).
- **Banc épais ou banc affûté** : le Krill et les Anchois aiment les grands bancs ou les copies, l'Hippocampe veut un banc fin, la Murène se nourrit de la défausse.
- **Parasites** ☣️ : le prix de certaines épaves. Ils encombrent le banc jusqu'à ce que vous les relâchiez ou qu'un Orque ou un Labre s'en charge.

## Le côté roguelike

- **Carte à embranchements** pour chacune des 3 zones (Lagon → Tombant → Abysses) : 🤿 plongées, 💀 plongées
  périlleuses (avec condition, rapportent un artefact), ❓ épaves (événements à choix), 🛖 comptoir, 🍼 nurserie.
  Aucun nœud n'offre tout ce qu'offre son voisin avec des choix en plus : chaque route en ferme d'autres.
- **Gardiens** 🛡️ annoncés dès l'entrée dans la zone (Kraken, Tempête, Léviathan, Courant glacé…) : on construit
  son récif en conséquence. La **Tempête** défausse la main après chaque marée et emporte, jusqu'à la fin de la plongée, la créature du récif
  au plus fort Éclat. Vaincre un gardien fait pousser un **nouveau corail** et rend 1 🫧. Sur la carte, le panneau du gardien compare la meilleure
  marée de votre dernière plongée, freinée de l'effet moyen de ses conditions, au rythme qu'il faudra tenir contre lui.
  Chaque condition (gardiens et plongées périlleuses) baisse l'objectif à proportion de ce qu'elle coûte en moyenne, mesuré par simulation,
  pour qu'aucune ne soit beaucoup plus dure qu'une autre ; seule la condition ajoutée par la Profondeur 5 n'est pas compensée.
- **Oxygène** 🫧 : une plongée ratée coûte 1 bulle ; à zéro, l'expédition s'arrête. Rater un gardien en coûte 2 pour une seule
  seconde chance, s'il en reste au moins 1 ensuite ; sinon l'expédition prend fin. Vaincre un gardien rend 1 bulle (et non plus le plein).
- **Économie** : des perles pour chaque victoire, et un bonus pour chaque marée non utilisée.
  Elles se dépensent au comptoir (dont « Fortifier un corail », de plus en plus cher) et à la nurserie avant chaque gardien :
  un premier choix y est offert, un second s'achète (10, 15 puis 20 perles selon la zone).
- **Changements permanents** : créatures qui grandissent (Poisson-lune, Bernard-l'ermite), prédateurs qui dévorent
  leurs voisins pour toujours (Orque), améliorations ★ à la nurserie, coraux fortifiés, banc à affiner au comptoir.
- **19 artefacts** qui changent les règles (Boussole, Écaille de sirène, Sablier, Bourse de nacre…).
- **Méta-progression** : 4 plongeurs (un artefact et un penchant qui oriente les tirages ; le premier choix de la préparation propose
  deux créatures de ce penchant, marquées « Penchant du … »). Un seul nouveau plongeur rejoint le joueur à la fin de chaque expédition,
  même si plusieurs conditions ont été remplies : les autres attendent les expéditions suivantes. 5 niveaux de **Profondeur** (difficulté :
  gagner à sa Profondeur la plus difficile débloque la suivante). Profondeur 3, **Territoires** : sur un même corail, une seule créature
  de chaque espèce marque, la plus forte (parasites exclus). Profondeur 4, **Eaux polluées** : un Sac plastique rejoint le banc au départ,
  puis à chaque nouvelle zone. S'y ajoute un **bestiaire** à compléter.
- **Plongée du jour** 📅 : même départ et mêmes cartes pour tout le monde (chaque zone est tirée de la graine du jour, quels que soient
  les choix). Seul le premier essai est classé, par progression puis par points marqués ; les suivants se jouent hors classement.
  Le résultat se copie pour être partagé. Le jour change à minuit, heure locale. Elle a sa propre sauvegarde, comme l'expédition du tutoriel :
  lancer une expédition normale ne la touche pas, et inversement.
- Les expéditions sont **déterministes** à partir de leur graine et sauvegardées automatiquement (localStorage, effaçable depuis les Options).
  Commencer une partie qui en remplacerait une autre en cours demande confirmation.

## Structure

```
index.html        page unique
style.css         styles
manifest.webmanifest, icones/   installation sur l'écran d'accueil
js/data.js        créatures, coraux, mutations, écosystèmes, artefacts, conditions, plongeurs, objectifs (tout l'équilibrage)
js/engine.js      règles du jeu, carte, plongées, score, boutique, événements (sans affichage)
js/ui.js          rendu et interactions (animation de la marée minutée dans js/maree.js)
js/son.js         sons synthétisés dans le navigateur (volume dans les Options)
js/effets.js      bulles à la pose et à la victoire
js/debug.js       panneau ?debug=1 (texte du rapport dans js/rapport.js)
js/version.js     version affichée, remplie au build
scripts/          build, serveur local et simulation d'équilibrage (simuler.js)
tests/            tests du moteur et smoke test Playwright
```

Ajouter `?debug` à l'URL expose `S`, `E` et `render` dans la console. `?debug=1` affiche en plus les FPS, les erreurs
et un bouton « Copier le rapport ». La version (hash du commit) est en bas de l'écran titre.

Méthode de travail, commandes et conventions : `AGENTS.md`. Vision et points à trancher : `docs/GDD.md`.

## Déploiement GitHub Pages

Le workflow `.github/workflows/deploy.yml` vérifie chaque PR (lint, tests, build, smoke test), puis revérifie et publie
le jeu (`dist/`) à chaque push sur `main`. Réglage : **Settings → Pages → Source : GitHub Actions**.
