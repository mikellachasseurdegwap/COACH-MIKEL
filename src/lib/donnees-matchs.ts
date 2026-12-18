// =====================================================================
// Accès aux données des matchs depuis les pages (appelle /api/matchs/...).
// Utilise appel() de donnees.ts (gestion des erreurs et de la session).
// =====================================================================
import { appel, type Equipe } from "./donnees";
import type { Action, LigneFeuille, Match, MatchListe, SaisieMatch } from "./regles-matchs";
import type { MatchAvecActions } from "./stats-matchs";

/** Joueur tel qu'il apparaît sur une feuille de match. */
export type JoueurMatch = {
  id: string;
  prenom: string;
  nom: string;
  numero: number | null;
  poste: string | null;
};

export type DetailMatch = {
  match: Match;
  feuille: LigneFeuille[];
  actions: Action[];
  joueurs: JoueurMatch[];
};

export type Saison = { equipe: Equipe; matchs: MatchAvecActions[]; joueurs: JoueurMatch[] };

export const listerMatchs = (equipeId?: string) =>
  appel<MatchListe[]>(equipeId ? `/api/matchs?equipe=${encodeURIComponent(equipeId)}` : "/api/matchs");
export const creerMatch = (equipeId: string, m: SaisieMatch) =>
  appel<Match>("/api/matchs", "POST", { ...m, equipe_id: equipeId });
export const lireDetailMatch = (id: string) => appel<DetailMatch>(`/api/matchs/${id}`);
export const modifierMatch = (id: string, m: SaisieMatch) => appel<void>(`/api/matchs/${id}`, "PUT", m);
export const supprimerMatch = (id: string) => appel<void>(`/api/matchs/${id}`, "DELETE");
export const enregistrerFeuille = (id: string, feuille: LigneFeuille[]) =>
  appel<void>(`/api/matchs/${id}/feuille`, "PUT", feuille);
export const envoyerActions = (matchId: string, actions: Action[]) =>
  appel<void>(`/api/matchs/${matchId}/actions`, "POST", actions);
export const supprimerAction = (matchId: string, actionId: string) =>
  appel<void>(`/api/matchs/${matchId}/actions/${actionId}`, "DELETE");
export const lireSaison = (equipeId: string) =>
  appel<Saison>(`/api/matchs/saison?equipe=${encodeURIComponent(equipeId)}`);

/** Nom affiché d'un joueur : "#7 Lina". */
export function nomJoueur(j: Pick<JoueurMatch, "prenom" | "numero"> | undefined): string {
  if (!j) return "Joueur supprimé";
  return j.numero !== null ? `#${j.numero} ${j.prenom}` : j.prenom;
}
