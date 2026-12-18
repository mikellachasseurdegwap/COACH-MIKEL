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
  MOT_DE_PASSE_FAUX: "Mot de passe faux. Réessaie.",
  MOT_DE_PASSE_COURT: "Au moins 8 caractères, s'il te plaît.",
  TROP_D_ESSAIS: "Trop d'essais ratés. Attends 15 minutes.",
  DEJA_CHOISI: "Le mot de passe est déjà choisi. Recharge la page.",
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

// =====================================================================
// Étape 2 : exercices et séances
// =====================================================================

/** Thèmes de la bibliothèque. */
export const THEMES = [
  "Échauffement",
  "Dribble",
  "Passe",
  "Tir",
  "Défense",
  "Rebond",
  "Jeu rapide",
  "Systèmes",
  "Jeu",
  "Physique",
  "Retour au calme",
  "Autre",
] as const;

/** Les 3 parties d'une séance, dans l'ordre. */
export const PARTIES = {
  echauffement: "Échauffement",
  corps: "Corps de séance",
  retour_calme: "Retour au calme",
} as const;
export type Partie = keyof typeof PARTIES;

/** Statuts de présence (l'appui sur un joueur passe au suivant). */
export const STATUTS_PRESENCE = {
  present: { label: "Présent", icone: "✅" },
  absent: { label: "Absent", icone: "❌" },
  excuse: { label: "Excusé", icone: "📝" },
  blesse: { label: "Blessé", icone: "🩹" },
} as const;
export type StatutPresence = keyof typeof STATUTS_PRESENCE;

export function statutSuivant(s: StatutPresence): StatutPresence {
  const ordre = Object.keys(STATUTS_PRESENCE) as StatutPresence[];
  return ordre[(ordre.indexOf(s) + 1) % ordre.length];
}

export type SaisieExercice = {
  titre: string;
  theme: string;
  categories: string[];
  duree_min: number;
  joueurs_min: number | null;
  objectif: string;
  materiel: string;
  organisation: string;
  consignes: string;
  criteres_reussite: string;
  plus_facile: string;
  plus_dur: string;
  securite: string;
  adaptations: string;
  favori: boolean;
};

export const EXERCICE_VIDE: SaisieExercice = {
  titre: "",
  theme: "Dribble",
  categories: [],
  duree_min: 10,
  joueurs_min: null,
  objectif: "",
  materiel: "",
  organisation: "",
  consignes: "",
  criteres_reussite: "",
  plus_facile: "",
  plus_dur: "",
  securite: "",
  adaptations: "",
  favori: false,
};

export function validerExercice(e: SaisieExercice): Validation<SaisieExercice> {
  const erreurs: Validation<SaisieExercice>["erreurs"] = {};
  const titre = e.titre.trim();
  if (!titre) erreurs.titre = "Donne un titre à l'exercice.";
  else if (titre.length > 80) erreurs.titre = "80 caractères maximum.";
  if (!Number.isInteger(e.duree_min) || e.duree_min < 1 || e.duree_min > 120) {
    erreurs.duree_min = "Une durée entre 1 et 120 minutes.";
  }
  if (e.joueurs_min !== null && (!Number.isInteger(e.joueurs_min) || e.joueurs_min < 1 || e.joueurs_min > 40)) {
    erreurs.joueurs_min = "Entre 1 et 40 joueurs.";
  }
  return { ok: Object.keys(erreurs).length === 0, erreurs };
}

export type SaisieSeance = {
  equipe_id: string;
  date: string; // "2026-12-18"
  heure: string | null; // "18:30"
  lieu: string;
  theme: string;
  objectif: string;
  materiel: string;
  securite: string;
  bilan: string;
};

export function validerSeance(s: SaisieSeance): Validation<SaisieSeance> {
  const erreurs: Validation<SaisieSeance>["erreurs"] = {};
  if (!s.equipe_id) erreurs.equipe_id = "Choisis une équipe.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || Number.isNaN(Date.parse(s.date))) {
    erreurs.date = "Choisis une date.";
  }
  if (s.heure && !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(s.heure)) erreurs.heure = "Heure non valable.";
  return { ok: Object.keys(erreurs).length === 0, erreurs };
}

/** Durée totale d'une séance, en minutes. */
export function dureeTotale(blocs: { duree_min: number }[]): number {
  return blocs.reduce((t, b) => t + (Number.isFinite(b.duree_min) ? b.duree_min : 0), 0);
}

/**
 * Calcule l'heure de début de chaque bloc à partir de l'heure de la séance.
 * Ex. : séance à 18:00, blocs de 10 et 20 min -> ["18:00", "18:10"].
 */
export function horaires(heureDebut: string | null, blocs: { duree_min: number }[]): (string | null)[] {
  if (!heureDebut) return blocs.map(() => null);
  const [h, m] = heureDebut.split(":").map(Number);
  let minutes = h * 60 + m;
  return blocs.map((b) => {
    const texte = `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    minutes += b.duree_min;
    return texte;
  });
}

/** Taux de présence en % (présents / joueurs comptés), arrondi. null si personne. */
export function tauxPresence(statuts: StatutPresence[]): number | null {
  if (statuts.length === 0) return null;
  return Math.round((100 * statuts.filter((s) => s === "present").length) / statuts.length);
}

/** Filtre la bibliothèque : texte, thème, catégorie, "adaptés" (mode inclusif), favoris. */
export function filtrerExercices<
  T extends { titre: string; theme: string; categories: string[]; objectif: string; adaptations: string; favori: boolean },
>(
  liste: T[],
  f: { texte?: string; theme?: string; categorie?: string; adaptes?: boolean; favoris?: boolean },
): T[] {
  const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const texte = sansAccent(f.texte?.trim() ?? "");
  return liste.filter(
    (e) =>
      (!texte || sansAccent(`${e.titre} ${e.objectif} ${e.theme}`).includes(texte)) &&
      (!f.theme || e.theme === f.theme) &&
      (!f.categorie || e.categories.length === 0 || e.categories.includes(f.categorie)) &&
      (!f.adaptes || e.adaptations.trim() !== "") &&
      (!f.favoris || e.favori),
  );
}
