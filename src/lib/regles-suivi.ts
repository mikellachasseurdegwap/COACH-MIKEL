// =====================================================================
// Règles du suivi des joueurs : domaines, alertes bien-être, graphiques.
// Tests : regles-suivi.test.ts
// =====================================================================

export const DOMAINES = {
  tir: "🎯 Tir",
  dribble: "🏀 Dribble",
  passe: "🤝 Passe",
  defense: "🛡️ Défense",
  physique: "💪 Physique",
  comportement: "😊 Comportement",
} as const;
export type Domaine = keyof typeof DOMAINES;

export type BienEtre = { sommeil: number; fatigue: number; douleur: number; humeur: number };

/**
 * Faut-il alerter le coach ? On reste simple et prudent :
 * douleur forte, gros manque de sommeil, grosse fatigue ou moral bas.
 * Renvoie la liste des raisons (vide = tout va bien).
 */
export function alertesBienEtre(b: BienEtre): string[] {
  const raisons: string[] = [];
  if (b.douleur >= 4) raisons.push("douleur forte");
  else if (b.douleur === 3) raisons.push("douleur");
  if (b.sommeil <= 1) raisons.push("très mal dormi");
  if (b.fatigue >= 5) raisons.push("épuisé");
  if (b.humeur <= 1) raisons.push("moral bas");
  return raisons;
}

/** Message affiché avec une alerte. Jamais de conseil médical. */
export const MESSAGE_ALERTE =
  "Parle avec le joueur (et ses parents si c'est un mineur). En cas de douleur ou si ça dure, oriente vers un professionnel de santé (médecin, kiné). L'appli ne donne pas de conseil médical.";

/** Mois au format "2026-12" pour une date. */
export function moisDe(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "2026-12" -> "déc. 26" */
export function moisCourt(mois: string): string {
  const [a, m] = mois.split("-").map(Number);
  return new Date(a, m - 1, 15).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
}

/** Les n derniers mois, du plus ancien au plus récent : ["2026-07", …, "2026-12"]. */
export function derniersMois(n: number, fin: Date = new Date()): string[] {
  const liste: string[] = [];
  for (let i = n - 1; i >= 0; i--) liste.push(moisDe(new Date(fin.getFullYear(), fin.getMonth() - i, 15)));
  return liste;
}

/**
 * Points d'une courbe (SVG) pour des notes 1 à 5 sur une liste de mois.
 * Les mois sans note sont sautés (la courbe relie les points notés).
 */
export function pointsCourbe(
  mois: string[],
  notes: Record<string, number>,
  largeur: number,
  hauteur: number,
  marge = 10,
): { x: number; y: number; mois: string; note: number }[] {
  const pas = mois.length > 1 ? (largeur - 2 * marge) / (mois.length - 1) : 0;
  return mois.flatMap((m, i) =>
    notes[m] === undefined
      ? []
      : [{ x: marge + i * pas, y: hauteur - marge - ((notes[m] - 1) / 4) * (hauteur - 2 * marge), mois: m, note: notes[m] }],
  );
}

/** Tendance entre les deux dernières notes : "↗", "↘" ou "→" (null si moins de 2 notes). */
export function tendance(notesDansLOrdre: number[]): "↗" | "↘" | "→" | null {
  if (notesDansLOrdre.length < 2) return null;
  const [a, b] = notesDansLOrdre.slice(-2);
  return b > a ? "↗" : b < a ? "↘" : "→";
}
