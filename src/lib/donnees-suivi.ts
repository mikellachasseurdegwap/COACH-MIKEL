// Appels au serveur pour le suivi des joueurs.
import { appel } from "./donnees";
import type { Domaine } from "./regles-suivi";

export type Objectif = { id: string; domaine: Domaine; intitule: string; atteint: boolean };
export type Evaluation = { domaine: Domaine; mois: string; note: number };
export type BienEtreJour = { id?: string; date: string; sommeil: number; fatigue: number; douleur: number; humeur: number; commentaire: string };
export type Entretien = { id: string; date: string; notes: string };
export type Suivi = { objectifs: Objectif[]; evaluations: Evaluation[]; bien_etre: BienEtreJour[]; entretiens: Entretien[] };
export type Alerte = { joueur_id: string; prenom: string; nom: string; date: string; raisons: string[] };

export const lireSuivi = (joueurId: string) => appel<Suivi>(`/api/joueurs/${joueurId}/suivi`);
export const ajouterObjectif = (joueurId: string, domaine: Domaine, intitule: string) =>
  appel<Objectif>(`/api/joueurs/${joueurId}/objectifs`, "POST", { domaine, intitule });
export const marquerObjectif = (id: string, atteint: boolean) => appel<void>(`/api/objectifs/${id}`, "PUT", { atteint });
export const supprimerObjectif = (id: string) => appel<void>(`/api/objectifs/${id}`, "DELETE");
export const noter = (joueurId: string, e: Evaluation) => appel<void>(`/api/joueurs/${joueurId}/evaluations`, "PUT", e);
export const enregistrerBienEtre = (joueurId: string, b: BienEtreJour) => appel<void>(`/api/joueurs/${joueurId}/bien-etre`, "PUT", b);
export const ajouterEntretien = (joueurId: string, date: string, notes: string) =>
  appel<Entretien>(`/api/joueurs/${joueurId}/entretiens`, "POST", { date, notes });
export const supprimerEntretien = (id: string) => appel<void>(`/api/entretiens/${id}`, "DELETE");
export const lireAlertes = (equipeId: string) => appel<Alerte[]>(`/api/equipes/${equipeId}/alertes`);
