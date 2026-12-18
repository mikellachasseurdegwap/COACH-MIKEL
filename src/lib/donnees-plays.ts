// =====================================================================
// Appels au serveur pour les plays animés (utilisés par les pages /plays).
// =====================================================================
import { appel } from "./donnees";
import type { ContenuPlay, SaisiePlay, Terrain } from "./regles-plays";

/** Un play dans la liste (sans le dessin). */
export type ResumePlay = {
  id: string;
  titre: string;
  terrain: Terrain;
  equipe_id: string | null;
  theme: string;
  favori: boolean;
  nb_etapes: number;
  cree_le: string;
  modifie_le: string;
};

/** Un play complet, avec son dessin. */
export type Play = Omit<ResumePlay, "nb_etapes"> & { notes: string; contenu: ContenuPlay };

export type EnregistrementPlay = SaisiePlay & { favori: boolean };

export const listerPlays = () => appel<ResumePlay[]>("/api/plays");
export const lirePlay = (id: string) => appel<Play>(`/api/plays/${id}`);
export const creerPlay = (p: EnregistrementPlay) => appel<Play>("/api/plays", "POST", p);
export const modifierPlay = (id: string, p: EnregistrementPlay) =>
  appel<{ ok: true; modifie_le: string }>(`/api/plays/${id}`, "PUT", p);
export const supprimerPlay = (id: string) => appel<void>(`/api/plays/${id}`, "DELETE");
export const dupliquerPlay = (id: string) => appel<Play>(`/api/plays/${id}/dupliquer`, "POST");
