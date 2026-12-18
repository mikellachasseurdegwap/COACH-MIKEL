// Appels au serveur pour la bibliothèque, les séances et les présences.
import { appel } from "./donnees";
import type { Partie, SaisieExercice, SaisieSeance, StatutPresence } from "./regles";

export type Exercice = SaisieExercice & { id: string };

export type SeanceResume = SaisieSeance & {
  id: string;
  equipe_nom: string;
  duree_totale: number;
  nb_presents: number;
};

export type Bloc = {
  id?: string;
  exercice_id: string | null;
  titre: string;
  partie: Partie;
  duree_min: number;
  notes: string;
  // Infos de l'exercice (lecture seule, pour la fiche)
  objectif?: string;
  organisation?: string;
  consignes?: string;
  criteres_reussite?: string;
  plus_facile?: string;
  plus_dur?: string;
  securite?: string;
  adaptations?: string;
  materiel?: string;
};

export type Presence = {
  joueur_id: string;
  prenom: string;
  nom: string;
  numero: number | null;
  statut: StatutPresence;
  ressenti: number | null;
  saisi: boolean;
};

export type Seance = SeanceResume & { equipe_categorie: string; blocs: Bloc[]; presences: Presence[] };

export const listerExercices = () => appel<Exercice[]>("/api/exercices");
export const lireExercice = (id: string) => appel<Exercice>(`/api/exercices/${id}`);
export const creerExercice = (e: SaisieExercice) => appel<Exercice>("/api/exercices", "POST", e);
export const modifierExercice = (id: string, e: SaisieExercice) => appel<void>(`/api/exercices/${id}`, "PUT", e);
export const supprimerExercice = (id: string) => appel<void>(`/api/exercices/${id}`, "DELETE");

export const listerSeances = (equipeId?: string) =>
  appel<SeanceResume[]>(`/api/seances${equipeId ? `?equipe=${equipeId}` : ""}`);
export const lireSeance = (id: string) => appel<Seance>(`/api/seances/${id}`);
export const creerSeance = (s: SaisieSeance) => appel<{ id: string }>("/api/seances", "POST", s);
export const modifierSeance = (id: string, s: SaisieSeance) => appel<void>(`/api/seances/${id}`, "PUT", s);
export const supprimerSeance = (id: string) => appel<void>(`/api/seances/${id}`, "DELETE");
export const dupliquerSeance = (id: string, date: string) =>
  appel<{ id: string }>(`/api/seances/${id}/dupliquer`, "POST", { date });
export const enregistrerBlocs = (id: string, blocs: Bloc[]) => appel<void>(`/api/seances/${id}/blocs`, "PUT", { blocs });
export const enregistrerPresence = (id: string, p: { joueur_id: string; statut: StatutPresence; ressenti: number | null }) =>
  appel<void>(`/api/seances/${id}/presences`, "PUT", p);

export type Assiduite = { joueur_id: string; prenom: string; nom: string; seances_notees: number; presences: number; ressenti_moyen: number | null };
export const lireAssiduite = (equipeId: string) => appel<Assiduite[]>(`/api/equipes/${equipeId}/assiduite`);
