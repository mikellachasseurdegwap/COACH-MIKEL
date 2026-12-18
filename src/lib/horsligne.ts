// =====================================================================
// Mode hors ligne : file d'attente des changements.
// Au bord du terrain sans réseau, les changements (présences, notes, stats…)
// sont gardés sur l'appareil puis envoyés quand le réseau revient.
// Fonctions pures testées dans horsligne.test.ts.
// =====================================================================

export type Changement = {
  id: string;
  chemin: string;
  methode: "POST" | "PUT" | "DELETE" | "PATCH";
  corps?: unknown;
  le: number;
};

const CLE = "coach-mikel-file-attente";

/**
 * Peut-on mettre ce changement en attente ?
 * Oui pour les modifications (PUT, DELETE, PATCH) : l'appli n'a pas besoin de la réponse.
 * Pour les créations (POST), seulement celles listées ici (la page n'utilise pas la réponse).
 */
// Les actions de match ont leur propre file (page /matchs/[id]/direct).
const POST_EN_ATTENTE = [/^\/api\/joueurs\/[^/]+\/entretiens$/];
export function peutAttendre(methode: string, chemin: string): boolean {
  if (chemin.startsWith("/api/connexion") || chemin.startsWith("/api/session") || chemin.startsWith("/api/mes-donnees")) return false;
  if (methode === "PUT" || methode === "DELETE" || methode === "PATCH") return true;
  return methode === "POST" && POST_EN_ATTENTE.some((r) => r.test(chemin));
}

/**
 * Ajoute un changement à la file. Si le même PUT (même adresse) attend déjà,
 * on garde seulement le dernier : inutile d'envoyer 5 fois la même présence.
 * Exception : les PUT sur /presences ou /evaluations ou /bien-etre visent des joueurs différents
 * avec la même adresse, donc on compare aussi le corps (joueur, domaine, date).
 */
export function ajouterALaFile(file: Changement[], c: Changement): Changement[] {
  if (c.methode !== "PUT") return [...file, c];
  const cleCorps = (x: Changement) => {
    const b = (x.corps ?? {}) as Record<string, unknown>;
    return [b.joueur_id, b.domaine, b.mois, b.date].join("|");
  };
  return [...file.filter((x) => !(x.methode === "PUT" && x.chemin === c.chemin && cleCorps(x) === cleCorps(c))), c];
}

// ----------------------------------------------- Stockage sur l'appareil

export function lireFile(): Changement[] {
  if (typeof localStorage === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? "[]");
  } catch {
    return [];
  }
}

function ecrireFile(file: Changement[]) {
  localStorage.setItem(CLE, JSON.stringify(file));
  window.dispatchEvent(new CustomEvent("coach-mikel-file", { detail: file.length }));
}

export function mettreEnAttente(methode: Changement["methode"], chemin: string, corps?: unknown) {
  const c: Changement = { id: crypto.randomUUID(), chemin, methode, corps, le: Date.now() };
  ecrireFile(ajouterALaFile(lireFile(), c));
}

let synchroEnCours = false;

/**
 * Envoie les changements en attente, dans l'ordre.
 * S'arrête au premier échec réseau (on réessaiera plus tard).
 * Un changement refusé par le serveur (ex. élément supprimé) est abandonné.
 */
export async function synchroniser(): Promise<{ envoyes: number; restants: number }> {
  if (synchroEnCours || typeof window === "undefined") return { envoyes: 0, restants: lireFile().length };
  synchroEnCours = true;
  let envoyes = 0;
  try {
    for (const c of lireFile()) {
      let reponse: Response;
      try {
        reponse = await fetch(c.chemin, {
          method: c.methode,
          headers: c.corps === undefined ? undefined : { "Content-Type": "application/json" },
          body: c.corps === undefined ? undefined : JSON.stringify(c.corps),
          credentials: "same-origin",
        });
      } catch {
        break; // toujours pas de réseau
      }
      if (reponse.status === 401) break; // session finie : on garde la file pour après la reconnexion
      if (reponse.status === 503) break; // réponse du service worker hors ligne
      ecrireFile(lireFile().filter((x) => x.id !== c.id));
      if (reponse.ok) envoyes++;
    }
  } finally {
    synchroEnCours = false;
  }
  return { envoyes, restants: lireFile().length };
}
