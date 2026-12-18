// =====================================================================
// Calcul des statistiques à partir de la liste des actions d'un match.
// Rien n'est stocké en double : on rejoue les actions dans l'ordre et on
// en déduit le score, la feuille de stats de chaque joueur, le temps de
// jeu, le +/-, puis les stats avancées (4 facteurs, ratings, sur 40 min).
// Tests : stats-matchs.test.ts
// =====================================================================
import {
  DUREE_PROLONGATION,
  TIRS,
  zoneTir,
  type Action,
  type Match,
  type SaisieMatch,
  type TypeAction,
  type ZoneTir,
} from "./regles-matchs";

/** Points rapportés par chaque action (0 pour les autres). */
export function pointsAction(type: TypeAction): number {
  switch (type) {
    case "tir2_reussi":
    case "adv_2":
      return 2;
    case "tir3_reussi":
    case "adv_3":
      return 3;
    case "lf_reussi":
    case "adv_1":
      return 1;
    default:
      return 0;
  }
}

export const estAdverse = (type: TypeAction) => type.startsWith("adv_");

type Format = Pick<SaisieMatch, "nb_periodes" | "duree_periode">;

/** Temps écoulé depuis le début du match (secondes), prolongations comprises. */
export function tempsAbsolu(periode: number, seconde: number, f: Format): number {
  const normales = Math.min(periode - 1, f.nb_periodes);
  const prolongations = Math.max(0, periode - 1 - f.nb_periodes);
  return normales * f.duree_periode * 60 + prolongations * DUREE_PROLONGATION * 60 + seconde;
}

/** Fin de la période (secondes depuis le début du match). */
export function finPeriode(periode: number, f: Format): number {
  return tempsAbsolu(periode + 1, 0, f);
}

/** Trie les actions dans l'ordre du match (en gardant l'ordre de saisie à temps égal). */
export function trierActions(actions: Action[]): Action[] {
  return actions
    .map((a, i) => ({ a, i }))
    .sort((p, q) => p.a.periode - q.a.periode || p.a.seconde - q.a.seconde || p.i - q.i)
    .map((p) => p.a);
}

/** La ligne de stats d'un joueur (ou de l'équipe) pour un match. */
export type LigneStats = {
  pts: number;
  t2r: number; // tirs à 2 pts réussis
  t2t: number; // tirs à 2 pts tentés
  t3r: number;
  t3t: number;
  lfr: number; // lancers francs réussis
  lft: number;
  ro: number; // rebonds offensifs
  rd: number; // rebonds défensifs
  pd: number; // passes décisives
  int: number; // interceptions
  ctr: number; // contres
  bp: number; // balles perdues
  fautes: number;
  secondes: number; // temps de jeu
  plusMoins: number;
};

export function ligneVide(): LigneStats {
  return {
    pts: 0, t2r: 0, t2t: 0, t3r: 0, t3t: 0, lfr: 0, lft: 0,
    ro: 0, rd: 0, pd: 0, int: 0, ctr: 0, bp: 0, fautes: 0, secondes: 0, plusMoins: 0,
  };
}

/** Ajoute une action à une ligne de stats. */
function compter(l: LigneStats, type: TypeAction) {
  switch (type) {
    case "tir2_reussi": l.t2r++; l.t2t++; l.pts += 2; break;
    case "tir2_rate": l.t2t++; break;
    case "tir3_reussi": l.t3r++; l.t3t++; l.pts += 3; break;
    case "tir3_rate": l.t3t++; break;
    case "lf_reussi": l.lfr++; l.lft++; l.pts += 1; break;
    case "lf_rate": l.lft++; break;
    case "rebond_off": l.ro++; break;
    case "rebond_def": l.rd++; break;
    case "passe_d": l.pd++; break;
    case "interception": l.int++; break;
    case "contre": l.ctr++; break;
    case "balle_perdue": l.bp++; break;
    case "faute": l.fautes++; break;
  }
}

export type ResultatMatch = {
  /** Score calculé à partir des actions. */
  nous: number;
  eux: number;
  /** Score de chaque période : [{ nous, eux }, …] (index 0 = période 1). */
  parPeriode: { nous: number; eux: number }[];
  /** Stats par joueur (clé = id du joueur). */
  joueurs: Record<string, LigneStats>;
  /** Total de l'équipe. */
  equipe: LigneStats;
  /** Joueurs sur le terrain à la fin des actions. */
  surTerrain: string[];
};

/**
 * Rejoue toutes les actions d'un match.
 * - `tempsFin` : jusqu'où compter le temps des joueurs encore sur le terrain
 *   (par défaut : la fin de la dernière période où il s'est passé quelque chose).
 */
export function calculerMatch(actionsBrutes: Action[], f: Format, tempsFin?: number): ResultatMatch {
  const actions = trierActions(actionsBrutes);
  const joueurs: Record<string, LigneStats> = {};
  const parPeriode: { nous: number; eux: number }[] = [];
  const entree = new Map<string, number>(); // joueur sur le terrain -> moment où il est entré
  let nous = 0;
  let eux = 0;

  const ligne = (id: string) => (joueurs[id] ??= ligneVide());

  for (const a of actions) {
    const t = tempsAbsolu(a.periode, a.seconde, f);
    while (parPeriode.length < a.periode) parPeriode.push({ nous: 0, eux: 0 });
    const pts = pointsAction(a.type);

    if (estAdverse(a.type)) {
      eux += pts;
      parPeriode[a.periode - 1].eux += pts;
      for (const id of entree.keys()) ligne(id).plusMoins -= pts;
      continue;
    }
    if (!a.joueur_id) continue;
    const l = ligne(a.joueur_id);

    if (a.type === "entree") {
      if (!entree.has(a.joueur_id)) entree.set(a.joueur_id, t);
      continue;
    }
    if (a.type === "sortie") {
      const debut = entree.get(a.joueur_id);
      if (debut !== undefined) {
        l.secondes += Math.max(0, t - debut);
        entree.delete(a.joueur_id);
      }
      continue;
    }

    compter(l, a.type);
    if (pts > 0) {
      nous += pts;
      parPeriode[a.periode - 1].nous += pts;
      for (const id of entree.keys()) ligne(id).plusMoins += pts;
    }
  }

  // Les joueurs encore sur le terrain jouent jusqu'à la fin.
  const derniere = actions.length ? actions[actions.length - 1].periode : 1;
  const fin = tempsFin ?? finPeriode(derniere, f);
  for (const [id, debut] of entree) ligne(id).secondes += Math.max(0, fin - debut);

  // Total d'équipe : somme des joueurs, sauf le +/- qui est l'écart de score.
  const equipe = { ...additionner(Object.values(joueurs)), plusMoins: nous - eux };
  return { nous, eux, parPeriode, joueurs, equipe, surTerrain: [...entree.keys()] };
}

/** Additionne plusieurs lignes de stats, case par case. */
export function additionner(lignes: LigneStats[]): LigneStats {
  const total = ligneVide();
  for (const l of lignes) {
    for (const cle of Object.keys(total) as (keyof LigneStats)[]) total[cle] += l[cle];
  }
  return total;
}

/** Pourcentage (0 à 100, arrondi) ou null si rien n'a été tenté. */
export function pourcentage(reussis: number, tentes: number): number | null {
  return tentes > 0 ? Math.round((reussis / tentes) * 100) : null;
}

/**
 * Évaluation (formule FIBA simplifiée) :
 * points + rebonds + passes + interceptions + contres
 * − tirs ratés − lancers ratés − balles perdues − fautes.
 */
export function evaluation(l: LigneStats): number {
  const rates = l.t2t - l.t2r + (l.t3t - l.t3r) + (l.lft - l.lfr);
  return l.pts + l.ro + l.rd + l.pd + l.int + l.ctr - rates - l.bp - l.fautes;
}

export const rebonds = (l: LigneStats) => l.ro + l.rd;
export const tirsTentes = (l: LigneStats) => l.t2t + l.t3t;
export const tirsReussis = (l: LigneStats) => l.t2r + l.t3r;

/** Possessions estimées : tirs tentés − rebonds off. + balles perdues + 0,44 × lancers tentés. */
export function possessions(l: LigneStats): number {
  return tirsTentes(l) - l.ro + l.bp + 0.44 * l.lft;
}

/** Stats avancées d'équipe pour un ou plusieurs matchs. */
export type StatsAvancees = {
  possessions: number;
  /** Les 4 facteurs (Dean Oliver), côté attaque. On ne note pas les rebonds adverses,
   *  donc le 3e facteur est donné en rebonds offensifs par match. */
  efg: number | null; // adresse effective (%) : (tirs réussis + 0,5 × 3 pts réussis) / tirs tentés
  tov: number | null; // balles perdues pour 100 possessions (%)
  ro: number; // rebonds offensifs
  ftr: number | null; // lancers réussis pour 100 tirs tentés
  ts: number | null; // adresse réelle (%) : points / (2 × (tirs tentés + 0,44 × lancers tentés))
  ratingOff: number | null; // points marqués pour 100 possessions
  ratingDef: number | null; // points encaissés pour 100 possessions (même nombre de possessions)
  ratingNet: number | null;
};

const arrondi1 = (n: number) => Math.round(n * 10) / 10;

export function statsAvancees(l: LigneStats, ptsEncaisses: number): StatsAvancees {
  const fga = tirsTentes(l);
  const poss = possessions(l);
  const parPoss = (n: number) => (poss > 0 ? arrondi1((n / poss) * 100) : null);
  const ratingOff = parPoss(l.pts);
  const ratingDef = parPoss(ptsEncaisses);
  return {
    possessions: arrondi1(poss),
    efg: fga > 0 ? arrondi1(((tirsReussis(l) + 0.5 * l.t3r) / fga) * 100) : null,
    tov: parPoss(l.bp),
    ro: l.ro,
    ftr: fga > 0 ? arrondi1((l.lfr / fga) * 100) : null,
    ts: fga + l.lft > 0 ? arrondi1((l.pts / (2 * (fga + 0.44 * l.lft))) * 100) : null,
    ratingOff,
    ratingDef,
    ratingNet: ratingOff !== null && ratingDef !== null ? arrondi1(ratingOff - ratingDef) : null,
  };
}

/** Une stat ramenée sur 40 minutes de jeu (null si moins d'une minute jouée). */
export function sur40(valeur: number, secondes: number): number | null {
  return secondes >= 60 ? arrondi1((valeur * 2400) / secondes) : null;
}

// ---------------------------------------------------------------------
// Score d'un match : celui des actions s'il y en a, sinon celui saisi à la main.
// ---------------------------------------------------------------------
export function scoreFinal(
  m: Pick<Match, "score_nous" | "score_eux">,
  direct: { nous: number; eux: number; nbActions: number },
): { nous: number; eux: number } | null {
  if (direct.nbActions > 0 && direct.nous + direct.eux > 0) return { nous: direct.nous, eux: direct.eux };
  if (m.score_nous !== null && m.score_eux !== null) return { nous: m.score_nous, eux: m.score_eux };
  return null;
}

export type Issue = "victoire" | "defaite" | "nul";
export function issue(score: { nous: number; eux: number } | null): Issue | null {
  if (!score) return null;
  return score.nous > score.eux ? "victoire" : score.nous < score.eux ? "defaite" : "nul";
}

// ---------------------------------------------------------------------
// Carte des tirs : adresse par zone.
// ---------------------------------------------------------------------
export type AdresseZone = Record<ZoneTir, { reussis: number; tentes: number }>;

export function adresseParZone(actions: Action[], joueurId?: string): AdresseZone {
  const res: AdresseZone = {
    raquette: { reussis: 0, tentes: 0 },
    mi_distance: { reussis: 0, tentes: 0 },
    trois_points: { reussis: 0, tentes: 0 },
  };
  for (const a of actions) {
    if (!TIRS.includes(a.type) || a.x === null || a.y === null) continue;
    if (joueurId && a.joueur_id !== joueurId) continue;
    const z = res[zoneTir(a.x, a.y, a.type)];
    z.tentes++;
    if (a.type.endsWith("_reussi")) z.reussis++;
  }
  return res;
}

// ---------------------------------------------------------------------
// Saison : moyennes et évolution, sur plusieurs matchs.
// ---------------------------------------------------------------------
export type MatchAvecActions = Match & { actions: Action[] };

export type BilanJoueur = {
  joueur_id: string;
  matchs: number; // matchs où le joueur a joué ou a une action
  total: LigneStats;
  /** Évolution match par match (dans l'ordre des dates). */
  parMatch: { match_id: string; jour: string; adversaire: string; ligne: LigneStats; eval: number }[];
};

export type BilanSaison = {
  victoires: number;
  defaites: number;
  nuls: number;
  ptsMarques: number; // somme sur les matchs avec un score
  ptsEncaisses: number;
  matchsAvecScore: number;
  /** Total d'équipe sur les matchs avec stats en direct. */
  equipe: LigneStats;
  ptsEncaissesDirect: number;
  matchsAvecStats: number;
  joueurs: BilanJoueur[];
  /** Évolution du score, match par match (matchs avec un score). */
  evolution: { match_id: string; jour: string; adversaire: string; nous: number; eux: number }[];
};

/** A-t-il vraiment joué ? (du temps de jeu ou au moins une action) */
function aJoue(l: LigneStats): boolean {
  const { secondes, plusMoins, ...reste } = l;
  return secondes > 0 || plusMoins !== 0 || Object.values(reste).some((v) => v > 0);
}

export function bilanSaison(matchs: MatchAvecActions[]): BilanSaison {
  const tries = [...matchs].sort((a, b) => a.jour.localeCompare(b.jour) || (a.heure ?? "").localeCompare(b.heure ?? ""));
  const bilan: BilanSaison = {
    victoires: 0, defaites: 0, nuls: 0, ptsMarques: 0, ptsEncaisses: 0, matchsAvecScore: 0,
    equipe: ligneVide(), ptsEncaissesDirect: 0, matchsAvecStats: 0, joueurs: [], evolution: [],
  };
  const parJoueur = new Map<string, BilanJoueur>();

  for (const m of tries) {
    const r = calculerMatch(m.actions, m);
    const score = scoreFinal(m, { nous: r.nous, eux: r.eux, nbActions: m.actions.length });
    if (score && m.statut === "termine") {
      const i = issue(score);
      if (i === "victoire") bilan.victoires++;
      else if (i === "defaite") bilan.defaites++;
      else bilan.nuls++;
    }
    if (score) {
      bilan.ptsMarques += score.nous;
      bilan.ptsEncaisses += score.eux;
      bilan.matchsAvecScore++;
      bilan.evolution.push({ match_id: m.id, jour: m.jour, adversaire: m.adversaire, ...score });
    }
    if (m.actions.length === 0) continue;

    bilan.matchsAvecStats++;
    bilan.equipe = additionner([bilan.equipe, r.equipe]);
    bilan.ptsEncaissesDirect += r.eux;

    for (const [id, l] of Object.entries(r.joueurs)) {
      if (!aJoue(l)) continue;
      const b = parJoueur.get(id) ?? { joueur_id: id, matchs: 0, total: ligneVide(), parMatch: [] };
      b.matchs++;
      b.total = additionner([b.total, l]);
      b.parMatch.push({ match_id: m.id, jour: m.jour, adversaire: m.adversaire, ligne: l, eval: evaluation(l) });
      parJoueur.set(id, b);
    }
  }
  bilan.joueurs = [...parJoueur.values()];
  return bilan;
}

/** Moyenne par match d'une ligne de stats (arrondie à 0,1). */
export function moyenne(l: LigneStats, nbMatchs: number): LigneStats {
  const res = ligneVide();
  if (nbMatchs <= 0) return res;
  for (const cle of Object.keys(res) as (keyof LigneStats)[]) res[cle] = arrondi1(l[cle] / nbMatchs);
  return res;
}
