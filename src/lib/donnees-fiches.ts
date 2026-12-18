// Appels au serveur pour les fiches libres.
import { appel } from "./donnees";
import type { FormatPage, Orientation, SaisieFiche } from "./regles-fiches";

export type ResumeFiche = {
  id: string;
  titre: string;
  format: FormatPage;
  orientation: Orientation;
  equipe_id: string | null;
  seance_id: string | null;
  nb_cases: number;
  modifie_le: string;
};
export type Fiche = SaisieFiche & {
  id: string;
  cree_le: string;
  modifie_le: string;
};

export const listerFiches = (seanceId?: string) =>
  appel<ResumeFiche[]>(`/api/fiches${seanceId ? `?seance=${seanceId}` : ""}`);
export const lireFiche = (id: string) => appel<Fiche>(`/api/fiches/${id}`);
export const creerFiche = (f: SaisieFiche) =>
  appel<Fiche>("/api/fiches", "POST", f);
export const modifierFiche = (id: string, f: SaisieFiche) =>
  appel<{ ok: true; modifie_le: string }>(`/api/fiches/${id}`, "PUT", f);
export const supprimerFiche = (id: string) =>
  appel<void>(`/api/fiches/${id}`, "DELETE");
export const dupliquerFiche = (id: string) =>
  appel<Fiche>(`/api/fiches/${id}/dupliquer`, "POST");
