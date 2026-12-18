// =====================================================================
// Règles métier de Coach Mikel (sans base de données, faciles à tester).
// Les tests sont dans regles.test.ts.
// =====================================================================

/** Âge en dessous duquel il faut l'accord des parents (RGPD, France). */
export const AGE_ACCORD_PARENTS = 15;

/** Catégories proposées pour une équipe ou un joueur. */
export const CATEGORIES = [
  "U7",
  "U9",
  "U11",
  "U13",
  "U15",
  "U17",
  "U18",
  "U20",
  "U21",
  "Seniors",
  "Loisirs",
  "Basket santé",
  "Handibasket",
] as const;

/** Postes possibles. La clé va en base, le libellé s'affiche. */
export const POSTES = {
  meneur: "Meneur (1)",
  arriere: "Arrière (2)",
  ailier: "Ailier (3)",
  ailier_fort: "Ailier fort (4)",
  pivot: "Pivot (5)",
} as const;

export type Poste = keyof typeof POSTES;

/** Les infos qu'on saisit pour une équipe. */
export type SaisieEquipe = {
  nom: string;
  categorie: string;
  saison: string;
};

/** Les infos qu'on saisit pour un joueur. */
export type SaisieJoueur = {
  prenom: string;
  nom: string;
  annee_naissance: number | null;
  numero: number | null;
  poste: Poste | null;
  categorie: string;
  accord_parents: boolean;
};

/** Résultat d'une validation : la liste des erreurs, champ par champ. */
export type Validation<T> = {
  ok: boolean;
  erreurs: Partial<Record<keyof T, string>>;
};

/**
 * Faut-il l'accord des parents ?
 * On ne connaît que l'année de naissance, donc on prend la marge de sécurité :
 * si (année en cours - année de naissance) <= 15, le joueur a peut-être moins
 * de 15 ans -> on demande l'accord.
 */
export function besoinAccordParents(
  anneeNaissance: number,
  anneeActuelle: number = new Date().getFullYear(),
): boolean {
  return anneeActuelle - anneeNaissance <= AGE_ACCORD_PARENTS;
}

/**
 * Saison en cours, au format "2026-2027".
 * La saison de basket commence en juillet : à partir de juillet,
 * on passe à la saison suivante.
 */
export function saisonActuelle(date: Date = new Date()): string {
  const annee = date.getFullYear();
  const debut = date.getMonth() >= 6 ? annee : annee - 1; // getMonth() : 0 = janvier, 6 = juillet
  return `${debut}-${debut + 1}`;
}

/** Vérifie une équipe avant de l'enregistrer. */
export function validerEquipe(e: SaisieEquipe): Validation<SaisieEquipe> {
  const erreurs: Validation<SaisieEquipe>["erreurs"] = {};

  const nom = e.nom.trim();
  if (!nom) erreurs.nom = "Donne un nom à l'équipe.";
  else if (nom.length > 60) erreurs.nom = "60 caractères maximum.";

  if (!e.categorie.trim()) erreurs.categorie = "Choisis une catégorie.";

  const m = /^(\d{4})-(\d{4})$/.exec(e.saison.trim());
  if (!m || Number(m[2]) !== Number(m[1]) + 1) {
    erreurs.saison = "Format attendu : 2026-2027.";
  }

  return { ok: Object.keys(erreurs).length === 0, erreurs };
}

/** Vérifie un joueur avant de l'enregistrer. */
export function validerJoueur(
  j: SaisieJoueur,
  anneeActuelle: number = new Date().getFullYear(),
): Validation<SaisieJoueur> {
  const erreurs: Validation<SaisieJoueur>["erreurs"] = {};

  const prenom = j.prenom.trim();
  if (!prenom) erreurs.prenom = "Le prénom est obligatoire.";
  else if (prenom.length > 40) erreurs.prenom = "40 caractères maximum.";

  if (j.nom.trim().length > 40) erreurs.nom = "40 caractères maximum.";

  const annee = j.annee_naissance;
  if (annee === null || !Number.isInteger(annee)) {
    erreurs.annee_naissance = "L'année de naissance est obligatoire.";
  } else if (annee < 1930 || annee > anneeActuelle - 3) {
    erreurs.annee_naissance = "Cette année ne semble pas bonne.";
  }

  if (j.numero !== null && (!Number.isInteger(j.numero) || j.numero < 0 || j.numero > 99)) {
    erreurs.numero = "Un numéro entre 0 et 99.";
  }

  if (j.poste !== null && !(j.poste in POSTES)) {
    erreurs.poste = "Poste inconnu.";
  }

  if (
    annee !== null &&
    !erreurs.annee_naissance &&
    besoinAccordParents(annee, anneeActuelle) &&
    !j.accord_parents
  ) {
    erreurs.accord_parents = "Moins de 15 ans : coche l'accord des parents.";
  }

  return { ok: Object.keys(erreurs).length === 0, erreurs };
}

/** Nettoie la saisie (espaces en trop) avant l'envoi en base. */
export function nettoyerJoueur(j: SaisieJoueur): SaisieJoueur {
  return { ...j, prenom: j.prenom.trim(), nom: j.nom.trim(), categorie: j.categorie.trim() };
}

/** Trie les joueurs : par numéro, puis par prénom. Les sans-numéro à la fin. */
export function trierJoueurs<T extends { numero: number | null; prenom: string }>(liste: T[]): T[] {
  return [...liste].sort((a, b) => {
    if (a.numero === null && b.numero !== null) return 1;
    if (a.numero !== null && b.numero === null) return -1;
    if (a.numero !== null && b.numero !== null && a.numero !== b.numero) return a.numero - b.numero;
    return a.prenom.localeCompare(b.prenom, "fr");
  });
}

/** Phrases simples pour chaque code d'erreur renvoyé par le serveur. */
const MESSAGES: Record<string, string> = {
  ACCORD_PARENTS_MANQUANT: "Moins de 15 ans : il faut l'accord des parents.",
  RESEAU: "Pas de réseau. Réessaie dans un moment.",
  TROP_DE_DEMANDES: "Attends 30 secondes avant de redemander un code.",
  CODE_FAUX: "Code faux. Vérifie et réessaie.",
  CODE_EXPIRE: "Code trop vieux ou trop d'essais. Demande un nouveau code.",
  MAIL_NON_ENVOYE: "Le mail n'est pas parti. Réessaie dans un moment.",
  INTROUVABLE: "Introuvable : cet élément a peut-être été supprimé.",
  SAISIE_INVALIDE: "Une information n'est pas bonne. Vérifie le formulaire.",
  NON_CONNECTE: "Tu n'es plus connecté. Reconnecte-toi.",
};

/** Transforme une erreur (code serveur ou autre) en phrase simple. */
export function messageErreur(erreur: unknown): string {
  const code =
    erreur && typeof erreur === "object" && "code" in erreur
      ? String((erreur as { code: unknown }).code)
      : erreur && typeof erreur === "object" && "message" in erreur
        ? String((erreur as { message: unknown }).message)
        : String(erreur ?? "");
  for (const [cle, texte] of Object.entries(MESSAGES)) {
    if (code.includes(cle)) return texte;
  }
  return "Oups, ça n'a pas marché. Réessaie.";
}
