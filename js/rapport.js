// Rapport « ?debug=1 » que le propriétaire colle dans le chat (il n'a pas de console sur téléphone).

export function formaterRapport({ version, userAgent, ecran, erreurs }) {
  const lignes = [
    `Krazy Sea ${version}`,
    `Appareil : ${userAgent}`,
    `Écran : ${ecran.largeur}×${ecran.hauteur} @${ecran.ratioPixels}x`,
  ];
  if (erreurs.length === 0) lignes.push('Erreurs : aucune');
  else lignes.push(`Erreurs (${erreurs.length}) :`, ...erreurs.map((e) => `- ${e}`));
  return lignes.join('\n');
}

const PREFIXE_SURPLUS = '… ';

/** Garde les `max` premières erreurs (la première est souvent la cause) et compte les suivantes. */
export function ajouterErreur(erreurs, erreur, max) {
  if (erreurs.length < max) return [...erreurs, erreur];
  const surplus = erreurs[max]?.startsWith(PREFIXE_SURPLUS) ? Number.parseInt(erreurs[max].slice(2)) : 0;
  return [...erreurs.slice(0, max), `${PREFIXE_SURPLUS}${surplus + 1} erreur(s) de plus`];
}
