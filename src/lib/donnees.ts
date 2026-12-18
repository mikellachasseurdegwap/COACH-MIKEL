// =====================================================================
// Accès aux données (équipes, joueurs, profil).
// Toutes les pages passent par ce fichier : à l'étape 6 (hors ligne),
// on branchera ici le stockage local et la synchronisation, sans toucher aux pages.
// =====================================================================
import { supabase } from "./supabase";
import { nettoyerJoueur, type SaisieEquipe, type SaisieJoueur } from "./regles";

export type Profil = {
  id: string;
  prenom: string;
  nom: string;
  club: string;
};

export type Equipe = SaisieEquipe & {
  id: string;
  cree_le: string;
  nb_joueurs?: number;
};

export type Joueur = SaisieJoueur & {
  id: string;
  equipe_id: string;
  accord_parents_le: string | null;
  cree_le: string;
};

/** Lance l'erreur Supabase si elle existe, sinon renvoie les données. */
function verifier<T>(reponse: { data: T | null; error: unknown }): T {
  if (reponse.error) throw reponse.error;
  return reponse.data as T;
}

// ---------------------------------------------------------------- Profil

export async function lireProfil(): Promise<Profil | null> {
  const r = await supabase().from("profils").select("id, prenom, nom, club").maybeSingle();
  return verifier(r);
}

export async function enregistrerProfil(p: Profil): Promise<void> {
  // upsert : crée le profil s'il n'existe pas encore, sinon le met à jour.
  const r = await supabase()
    .from("profils")
    .upsert({ id: p.id, prenom: p.prenom.trim(), nom: p.nom.trim(), club: p.club.trim() });
  verifier(r);
}

// --------------------------------------------------------------- Équipes

export async function listerEquipes(): Promise<Equipe[]> {
  const r = await supabase()
    .from("equipes")
    .select("id, nom, categorie, saison, cree_le, joueurs(count)")
    .order("cree_le", { ascending: true });
  const lignes = verifier(r) as (Equipe & { joueurs: { count: number }[] })[];
  return lignes.map(({ joueurs, ...e }) => ({ ...e, nb_joueurs: joueurs?.[0]?.count ?? 0 }));
}

export async function lireEquipe(id: string): Promise<Equipe | null> {
  const r = await supabase()
    .from("equipes")
    .select("id, nom, categorie, saison, cree_le")
    .eq("id", id)
    .maybeSingle();
  return verifier(r);
}

export async function creerEquipe(e: SaisieEquipe): Promise<Equipe> {
  const r = await supabase()
    .from("equipes")
    .insert({ nom: e.nom.trim(), categorie: e.categorie, saison: e.saison.trim() })
    .select("id, nom, categorie, saison, cree_le")
    .single();
  return verifier(r);
}

export async function modifierEquipe(id: string, e: SaisieEquipe): Promise<void> {
  const r = await supabase()
    .from("equipes")
    .update({ nom: e.nom.trim(), categorie: e.categorie, saison: e.saison.trim() })
    .eq("id", id);
  verifier(r);
}

/** Supprime l'équipe ET ses joueurs (cascade en base). */
export async function supprimerEquipe(id: string): Promise<void> {
  verifier(await supabase().from("equipes").delete().eq("id", id));
}

// --------------------------------------------------------------- Joueurs

const CHAMPS_JOUEUR =
  "id, equipe_id, prenom, nom, annee_naissance, numero, poste, categorie, accord_parents, accord_parents_le, cree_le";

export async function listerJoueurs(equipeId: string): Promise<Joueur[]> {
  const r = await supabase().from("joueurs").select(CHAMPS_JOUEUR).eq("equipe_id", equipeId);
  return verifier(r);
}

export async function lireJoueur(id: string): Promise<Joueur | null> {
  const r = await supabase().from("joueurs").select(CHAMPS_JOUEUR).eq("id", id).maybeSingle();
  return verifier(r);
}

export async function creerJoueur(equipeId: string, j: SaisieJoueur): Promise<Joueur> {
  const r = await supabase()
    .from("joueurs")
    .insert({ ...nettoyerJoueur(j), equipe_id: equipeId })
    .select(CHAMPS_JOUEUR)
    .single();
  return verifier(r);
}

export async function modifierJoueur(id: string, j: SaisieJoueur): Promise<void> {
  verifier(await supabase().from("joueurs").update(nettoyerJoueur(j)).eq("id", id));
}

export async function supprimerJoueur(id: string): Promise<void> {
  verifier(await supabase().from("joueurs").delete().eq("id", id));
}

// ------------------------------------------------------------------ RGPD

/** Rassemble TOUTES les données du coach dans un seul objet (export JSON). */
export async function exporterMesDonnees() {
  const s = supabase();
  const { data: utilisateur } = await s.auth.getUser();
  const [profil, equipes, joueurs] = await Promise.all([
    s.from("profils").select("*").maybeSingle(),
    s.from("equipes").select("*"),
    s.from("joueurs").select("*"),
  ]);
  return {
    application: "Coach Mikel",
    exporte_le: new Date().toISOString(),
    compte: { email: utilisateur.user?.email ?? null },
    profil: verifier(profil),
    equipes: verifier(equipes),
    joueurs: verifier(joueurs),
  };
}

/** Supprime le compte et toutes ses données (fonction SQL supprimer_mon_compte). */
export async function supprimerMonCompte(): Promise<void> {
  const s = supabase();
  verifier(await s.rpc("supprimer_mon_compte"));
  await s.auth.signOut();
}
