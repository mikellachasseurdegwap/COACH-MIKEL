// =====================================================================
// Règles du module Matchs (sans base de données, faciles à tester).
// Types partagés entre les pages et le serveur, vérification des saisies.
// Les calculs de stats sont dans stats-matchs.ts.
// Tests : regles-matchs.test.ts
// =====================================================================
import { messageErreur, type Validation } from "./regles";

/** Lieu du match. La clé va en base, le libellé s'affiche. */
export const LIEUX = {
  domicile: "À domicile",
  exterieur: "À l'extérieur",
  neutre: "Terrain neutre",
} as const;
export type Lieu = keyof typeof LIEUX;

export const STATUTS_MATCH = {
  a_venir: "À venir",
  en_cours: "En cours",
  termine: "Terminé",
} as const;
export type StatutMatch = keyof typeof STATUTS_MATCH;

/** Toutes les actions qu'on peut noter pendant un match. */
export const TYPES_ACTION = [
  "tir2_reussi",
  "tir2_rate",
  "tir3_reussi",
  "tir3_rate",
  "lf_reussi",
  "lf_rate",
  "rebond_off",
  "rebond_def",
  "passe_d",
  "interception",
  "contre",
  "balle_perdue",
  "faute",
  "adv_1",
  "adv_2",
  "adv_3",
  "entree",
  "sortie",
] as const;
export type TypeAction = (typeof TYPES_ACTION)[number];

/** Libellés courts pour l'historique des actions. */
export const LIBELLES_ACTION: Record<TypeAction, string> = {
  tir2_reussi: "2 pts réussi",
  tir2_rate: "2 pts raté",
  tir3_reussi: "3 pts réussi",
  tir3_rate: "3 pts raté",
  lf_reussi: "Lancer franc réussi",
  lf_rate: "Lancer franc raté",
  rebond_off: "Rebond offensif",
  rebond_def: "Rebond défensif",
  passe_d: "Passe décisive",
  interception: "Interception",
  contre: "Contre",
  balle_perdue: "Balle perdue",
  faute: "Faute",
  adv_1: "Adversaire +1",
  adv_2: "Adversaire +2",
  adv_3: "Adversaire +3",
  entree: "Entre en jeu",
  sortie: "Sort du jeu",
};

/** Actions qui sont des tirs (pour la carte des tirs). */
export const TIRS: TypeAction[] = ["tir2_reussi", "tir2_rate", "tir3_reussi", "tir3_rate"];

/** Nombre de fautes qui fait sortir un joueur (règle FIBA). */
export const FAUTES_MAX = 5;

/** Les infos qu'on saisit pour un match. */
export type SaisieMatch = {
  jour: string; // "2026-12-20"
  heure: string | null; // "14:30"
  adversaire: string;
  lieu: Lieu;
  competition: string;
  nb_periodes: number;
  duree_periode: number;
  statut: StatutMatch;
  score_nous: number | null;
  score_eux: number | null;
  notes: string;
};

export type Match = SaisieMatch & { id: string; equipe_id: string; cree_le: string };

/** Un match dans la liste, avec le score calculé à partir des actions. */
export type MatchListe = Match & { pts_nous_direct: number; pts_eux_direct: number; nb_actions: number };

/** Une ligne de la feuille de match. */
export type LigneFeuille = { joueur_id: string; cinq_depart: boolean };

/** Une action notée pendant le match. */
export type Action = {
  id: string;
  match_id: string;
  joueur_id: string | null;
  periode: number;
  seconde: number;
  type: TypeAction;
  x: number | null;
  y: number | null;
  cree_le?: string;
};

/**
 * Durée d'une prolongation (minutes) : 5 minutes en FIBA.
 * Les périodes au-delà de nb_periodes sont des prolongations.
 */
export const DUREE_PROLONGATION = 5;

/** Format par défaut selon la catégorie (FFBB : 4 x 6 min en U11, 4 x 10 au-dessus). */
export function formatParDefaut(categorie: string): { nb_periodes: number; duree_periode: number } {
  const m = /^U(\d+)/i.exec(categorie.trim());
  if (m) {
    const age = Number(m[1]);
    if (age <= 9) return { nb_periodes: 4, duree_periode: 5 };
    if (age <= 11) return { nb_periodes: 4, duree_periode: 6 };
    if (age <= 13) return { nb_periodes: 4, duree_periode: 8 };
  }
  return { nb_periodes: 4, duree_periode: 10 };
}

/** Nom d'une période : Q1…Q4 puis P1, P2 pour les prolongations. */
export function nomPeriode(periode: number, nbPeriodes: number): string {
  return periode <= nbPeriodes ? `Q${periode}` : `P${periode - nbPeriodes}`;
}

/** Durée d'une période en secondes (prolongation comprise). */
export function dureePeriodeSecondes(periode: number, m: Pick<SaisieMatch, "nb_periodes" | "duree_periode">) {
  return (periode <= m.nb_periodes ? m.duree_periode : DUREE_PROLONGATION) * 60;
}

/** Affiche des secondes en "mm:ss". */
export function formatChrono(secondes: number): string {
  const s = Math.max(0, Math.floor(secondes));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Les champs modifiables d'un match (pour le renvoyer au serveur). */
export function saisieDe(m: SaisieMatch): SaisieMatch {
  const { jour, heure, adversaire, lieu, competition, nb_periodes, duree_periode, statut, score_nous, score_eux, notes } = m;
  return { jour, heure, adversaire, lieu, competition, nb_periodes, duree_periode, statut, score_nous, score_eux, notes };
}

/** Date lisible : "sam. 20 déc. · 14:30". */
export function dateCourte(jour: string, heure: string | null): string {
  const d = new Date(`${jour}T12:00:00`);
  const texte = d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
  return heure ? `${texte} · ${heure}` : texte;
}

/** Match nouveau : valeurs de départ du formulaire. */
export function matchVide(categorie = "", jour = new Date().toISOString().slice(0, 10)): SaisieMatch {
  return {
    jour,
    heure: null,
    adversaire: "",
    lieu: "domicile",
    competition: "",
    ...formatParDefaut(categorie),
    statut: "a_venir",
    score_nous: null,
    score_eux: null,
    notes: "",
  };
}

function entierEntre(v: unknown, min: number, max: number): boolean {
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}

/** Vérifie un match avant de l'enregistrer. */
export function validerMatch(m: SaisieMatch): Validation<SaisieMatch> {
  const erreurs: Validation<SaisieMatch>["erreurs"] = {};

  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.jour) || Number.isNaN(Date.parse(m.jour))) {
    erreurs.jour = "Choisis une date.";
  }
  if (m.heure !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(m.heure)) {
    erreurs.heure = "Heure attendue : 14:30.";
  }
  const adv = m.adversaire.trim();
  if (!adv) erreurs.adversaire = "Contre qui ?";
  else if (adv.length > 60) erreurs.adversaire = "60 caractères maximum.";

  if (!(m.lieu in LIEUX)) erreurs.lieu = "Lieu inconnu.";
  if (m.competition.trim().length > 60) erreurs.competition = "60 caractères maximum.";
  if (!entierEntre(m.nb_periodes, 1, 8)) erreurs.nb_periodes = "Entre 1 et 8 périodes.";
  if (!entierEntre(m.duree_periode, 1, 20)) erreurs.duree_periode = "Entre 1 et 20 minutes.";
  if (!(m.statut in STATUTS_MATCH)) erreurs.statut = "Statut inconnu.";
  if (m.score_nous !== null && !entierEntre(m.score_nous, 0, 300)) erreurs.score_nous = "Score entre 0 et 300.";
  if (m.score_eux !== null && !entierEntre(m.score_eux, 0, 300)) erreurs.score_eux = "Score entre 0 et 300.";
  if (m.notes.length > 2000) erreurs.notes = "2000 caractères maximum.";

  return { ok: Object.keys(erreurs).length === 0, erreurs };
}

/** Transforme un objet reçu (formulaire ou corps JSON) en saisie de match propre. */
export function lireSaisieMatchBrute(corps: Record<string, unknown>): SaisieMatch {
  const nombre = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
  const texte = (v: unknown) => String(v ?? "").trim();
  const heure = texte(corps.heure).slice(0, 5);
  return {
    jour: texte(corps.jour),
    heure: heure || null,
    adversaire: texte(corps.adversaire),
    lieu: texte(corps.lieu || "domicile") as Lieu,
    competition: texte(corps.competition),
    nb_periodes: Number(corps.nb_periodes ?? 4),
    duree_periode: Number(corps.duree_periode ?? 10),
    statut: texte(corps.statut || "a_venir") as StatutMatch,
    score_nous: nombre(corps.score_nous),
    score_eux: nombre(corps.score_eux),
    notes: String(corps.notes ?? ""),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Vérifie une action reçue. Renvoie l'action propre, ou null si elle n'est pas bonne. */
export function validerAction(a: Record<string, unknown>, matchId: string): Action | null {
  const type = String(a.type ?? "") as TypeAction;
  if (!TYPES_ACTION.includes(type)) return null;
  if (typeof a.id !== "string" || !UUID.test(a.id)) return null;
  const adverse = type.startsWith("adv_");
  const joueur = a.joueur_id === null || a.joueur_id === undefined ? null : String(a.joueur_id);
  if (adverse !== (joueur === null)) return null;
  if (joueur !== null && !UUID.test(joueur)) return null;
  if (!entierEntre(a.periode, 1, 12) || !entierEntre(a.seconde, 0, 3600)) return null;
  const coord = (v: unknown) => (typeof v === "number" && v >= 0 && v <= 1 ? v : null);
  const x = TIRS.includes(type) ? coord(a.x) : null;
  const y = x === null ? null : coord(a.y);
  return {
    id: a.id,
    match_id: matchId,
    joueur_id: joueur,
    periode: a.periode as number,
    seconde: a.seconde as number,
    type,
    x: y === null ? null : x,
    y,
  };
}

// ---------------------------------------------------------------------
// Terrain (carte des tirs). Demi-terrain FIBA : 15 m de large, 14 m de long.
// x : 0 = gauche, 1 = droite. y : 0 = ligne de fond, 1 = ligne médiane.
// ---------------------------------------------------------------------
export const TERRAIN = {
  largeur: 15,
  longueur: 14,
  panier: { x: 7.5, y: 1.575 },
  rayon3pts: 6.75,
  coin3pts: 0.9, // distance de la ligne à 3 pts à la ligne de touche, dans les coins
  raquette: { largeur: 4.9, profondeur: 5.8 },
} as const;

/** Distance (mètres) entre un point du terrain (0-1) et le panier. */
export function distancePanier(x: number, y: number): number {
  const dx = x * TERRAIN.largeur - TERRAIN.panier.x;
  const dy = y * TERRAIN.longueur - TERRAIN.panier.y;
  return Math.hypot(dx, dy);
}

/** Le tir est-il derrière la ligne à 3 points ? (sert à proposer 2 ou 3 pts) */
export function estTroisPoints(x: number, y: number): boolean {
  const xm = x * TERRAIN.largeur;
  // Dans les coins, la ligne est droite, à 0,9 m de la touche.
  if (xm <= TERRAIN.coin3pts || xm >= TERRAIN.largeur - TERRAIN.coin3pts) return true;
  return distancePanier(x, y) > TERRAIN.rayon3pts;
}

export type ZoneTir = "raquette" | "mi_distance" | "trois_points";
export const ZONES_TIR: Record<ZoneTir, string> = {
  raquette: "Raquette",
  mi_distance: "Mi-distance",
  trois_points: "3 points",
};

/** Zone d'un tir : raquette, mi-distance ou 3 points. */
export function zoneTir(x: number, y: number, type: TypeAction): ZoneTir {
  if (type.startsWith("tir3")) return "trois_points";
  const xm = x * TERRAIN.largeur;
  const ym = y * TERRAIN.longueur;
  const demi = TERRAIN.raquette.largeur / 2;
  if (Math.abs(xm - TERRAIN.panier.x) <= demi && ym <= TERRAIN.raquette.profondeur) return "raquette";
  return "mi_distance";
}

/** Phrases simples pour les erreurs propres aux matchs. */
export const MESSAGES_MATCHS: Record<string, string> = {
  JOUEUR_HORS_EQUIPE: "Ce joueur n'est pas dans cette équipe.",
  ACTION_INVALIDE: "Cette action n'est pas valable.",
};

/** Comme messageErreur(), avec en plus les erreurs propres aux matchs. */
export function messageErreurMatch(erreur: unknown): string {
  const code = erreur && typeof erreur === "object" && "code" in erreur ? String(erreur.code) : "";
  return MESSAGES_MATCHS[code] ?? messageErreur(erreur);
}
