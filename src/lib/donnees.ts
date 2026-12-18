// =====================================================================
// Accès aux données depuis les pages (équipes, joueurs, profil).
// Les pages appellent ces fonctions, qui parlent au serveur (/api/...).
// À l'étape 6 (hors ligne), on branchera ici le stockage local et la
// synchronisation, sans toucher aux pages.
// =====================================================================
import type { SaisieEquipe, SaisieJoueur } from "./regles";
import { mettreEnAttente, peutAttendre, type Changement } from "./horsligne";

export type Profil = { prenom: string; nom: string; club: string };

export type Equipe = SaisieEquipe & { id: string; cree_le: string; nb_joueurs?: number };

export type Joueur = SaisieJoueur & {
  id: string;
  equipe_id: string;
  accord_parents_le: string | null;
  cree_le: string;
};

/** Erreur renvoyée par le serveur, avec son code (ex. "ACCORD_PARENTS_MANQUANT"). */
export class ErreurServeur extends Error {
  constructor(
    public code: string,
    public statut: number,
  ) {
    super(code);
  }
}

/** Appel au serveur : envoie/reçoit du JSON et lance une ErreurServeur si besoin. */
export async function appel<T>(chemin: string, methode = "GET", corps?: unknown): Promise<T> {
  let reponse: Response;
  try {
    reponse = await fetch(chemin, {
      method: methode,
      headers: corps === undefined ? undefined : { "Content-Type": "application/json" },
      body: corps === undefined ? undefined : JSON.stringify(corps),
      credentials: "same-origin",
    });
  } catch {
    // Pas de réseau : si c'est une modification, on la garde pour plus tard
    // (elle partira toute seule au retour du réseau) et on fait comme si c'était bon.
    if (methode !== "GET" && peutAttendre(methode, chemin)) {
      mettreEnAttente(methode as Changement["methode"], chemin, corps);
      return {} as T;
    }
    throw new ErreurServeur("RESEAU", 0);
  }
  const donnees = await reponse.json().catch(() => ({}));
  if (!reponse.ok) {
    // Session finie : on renvoie vers la connexion.
    if (reponse.status === 401 && typeof window !== "undefined" && !chemin.startsWith("/api/session")) {
      // Rechargement complet voulu (on est hors d'un composant React ici).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/connexion";
    }
    throw new ErreurServeur(String(donnees.erreur ?? "ERREUR_SERVEUR"), reponse.status);
  }
  return donnees as T;
}

// Profil
export const lireProfil = () => appel<Profil>("/api/profil");
export const enregistrerProfil = (p: Profil) => appel<void>("/api/profil", "PUT", p);

// Équipes
export const listerEquipes = () => appel<Equipe[]>("/api/equipes");
export const lireEquipe = (id: string) => appel<Equipe>(`/api/equipes/${id}`);
export const creerEquipe = (e: SaisieEquipe) => appel<Equipe>("/api/equipes", "POST", e);
export const modifierEquipe = (id: string, e: SaisieEquipe) => appel<void>(`/api/equipes/${id}`, "PUT", e);
export const supprimerEquipe = (id: string) => appel<void>(`/api/equipes/${id}`, "DELETE");

// Joueurs
export const listerJoueurs = (equipeId: string) => appel<Joueur[]>(`/api/equipes/${equipeId}/joueurs`);
export const lireJoueur = (id: string) => appel<Joueur>(`/api/joueurs/${id}`);
export const creerJoueur = (equipeId: string, j: SaisieJoueur) =>
  appel<Joueur>(`/api/equipes/${equipeId}/joueurs`, "POST", j);
export const modifierJoueur = (id: string, j: SaisieJoueur) => appel<void>(`/api/joueurs/${id}`, "PUT", j);
export const supprimerJoueur = (id: string) => appel<void>(`/api/joueurs/${id}`, "DELETE");

// Connexion
export const motDePasseChoisi = () => appel<{ motDePasseChoisi: boolean }>("/api/connexion");
export const seConnecter = (motDePasse: string) => appel<void>("/api/connexion", "POST", { motDePasse });
export const lireSession = () => appel<{ connecte: boolean }>("/api/session");
export const seDeconnecter = () => appel<void>("/api/session", "DELETE");

// RGPD
export const exporterMesDonnees = () => appel<unknown>("/api/mes-donnees");
export async function effacerMesDonnees() {
  await appel<void>("/api/mes-donnees", "DELETE");
  await seDeconnecter();
}
