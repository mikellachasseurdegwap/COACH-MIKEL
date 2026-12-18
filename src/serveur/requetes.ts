// =====================================================================
// Requêtes SQL de l'appli (équipes, joueurs, profil).
// Les routes /api/... appellent ces fonctions après avoir vérifié la saisie.
// =====================================================================
import { db, ErreurApi } from "./outils";
import {
  nettoyerJoueur,
  validerEquipe,
  validerJoueur,
  type Poste,
  type SaisieEquipe,
  type SaisieJoueur,
} from "@/lib/regles";

const CHAMPS_JOUEUR =
  "id, equipe_id, prenom, nom, annee_naissance, numero, poste, categorie, accord_parents, accord_parents_le, cree_le";

/** Transforme le corps reçu en saisie d'équipe, et la vérifie. */
export function lireSaisieEquipe(corps: Record<string, unknown>): SaisieEquipe {
  const e: SaisieEquipe = {
    nom: String(corps.nom ?? "").trim(),
    categorie: String(corps.categorie ?? "").trim(),
    saison: String(corps.saison ?? "").trim(),
  };
  if (!validerEquipe(e).ok) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return e;
}

/** Transforme le corps reçu en saisie de joueur, et la vérifie. */
export function lireSaisieJoueur(corps: Record<string, unknown>): SaisieJoueur {
  const nombre = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
  const j: SaisieJoueur = nettoyerJoueur({
    prenom: String(corps.prenom ?? ""),
    nom: String(corps.nom ?? ""),
    annee_naissance: nombre(corps.annee_naissance),
    numero: nombre(corps.numero),
    poste: (corps.poste ? String(corps.poste) : null) as Poste | null,
    categorie: String(corps.categorie ?? ""),
    accord_parents: corps.accord_parents === true,
  });
  const v = validerJoueur(j);
  if (!v.ok) {
    throw new ErreurApi(400, v.erreurs.accord_parents ? "ACCORD_PARENTS_MANQUANT" : "SAISIE_INVALIDE");
  }
  return j;
}

// ---------------------------------------------------------------- Profil

export async function lireProfil() {
  const r = await db().query("select prenom, nom, club from profil where id = 1");
  return r.rows[0] ?? { prenom: "", nom: "", club: "" };
}

export async function enregistrerProfil(p: { prenom: string; nom: string; club: string }) {
  await db().query(
    `insert into profil (id, prenom, nom, club) values (1, $1, $2, $3)
     on conflict (id) do update set prenom = $1, nom = $2, club = $3`,
    [p.prenom.slice(0, 40), p.nom.slice(0, 40), p.club.slice(0, 80)],
  );
}

// --------------------------------------------------------------- Équipes

export async function listerEquipes() {
  const r = await db().query(
    `select e.id, e.nom, e.categorie, e.saison, e.cree_le,
            (select count(*)::int from joueurs j where j.equipe_id = e.id) as nb_joueurs
     from equipes e order by e.cree_le`,
  );
  return r.rows;
}

export async function lireEquipe(id: string) {
  const r = await db().query("select id, nom, categorie, saison, cree_le from equipes where id = $1", [id]);
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

export async function creerEquipe(e: SaisieEquipe) {
  const r = await db().query(
    "insert into equipes (nom, categorie, saison) values ($1, $2, $3) returning id, nom, categorie, saison, cree_le",
    [e.nom, e.categorie, e.saison],
  );
  return r.rows[0];
}

export async function modifierEquipe(id: string, e: SaisieEquipe) {
  const r = await db().query("update equipes set nom = $2, categorie = $3, saison = $4 where id = $1", [
    id,
    e.nom,
    e.categorie,
    e.saison,
  ]);
  if (r.rowCount === 0) throw new ErreurApi(404, "INTROUVABLE");
}

export async function supprimerEquipe(id: string) {
  await db().query("delete from equipes where id = $1", [id]);
}

// --------------------------------------------------------------- Joueurs

export async function listerJoueurs(equipeId: string) {
  const r = await db().query(`select ${CHAMPS_JOUEUR} from joueurs where equipe_id = $1`, [equipeId]);
  return r.rows;
}

export async function lireJoueur(id: string) {
  const r = await db().query(`select ${CHAMPS_JOUEUR} from joueurs where id = $1`, [id]);
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

export async function creerJoueur(equipeId: string, j: SaisieJoueur) {
  const r = await db().query(
    `insert into joueurs (equipe_id, prenom, nom, annee_naissance, numero, poste, categorie, accord_parents)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${CHAMPS_JOUEUR}`,
    [equipeId, j.prenom, j.nom, j.annee_naissance, j.numero, j.poste, j.categorie, j.accord_parents],
  );
  return r.rows[0];
}

export async function modifierJoueur(id: string, j: SaisieJoueur) {
  const r = await db().query(
    `update joueurs set prenom = $2, nom = $3, annee_naissance = $4, numero = $5, poste = $6,
            categorie = $7, accord_parents = $8 where id = $1`,
    [id, j.prenom, j.nom, j.annee_naissance, j.numero, j.poste, j.categorie, j.accord_parents],
  );
  if (r.rowCount === 0) throw new ErreurApi(404, "INTROUVABLE");
}

export async function supprimerJoueur(id: string) {
  await db().query("delete from joueurs where id = $1", [id]);
}

// ------------------------------------------------------------------ RGPD

export async function exporterTout() {
  const [profil, equipes, joueurs] = await Promise.all([
    lireProfil(),
    db().query("select * from equipes order by cree_le"),
    db().query("select * from joueurs order by cree_le"),
  ]);
  return {
    application: "Coach Mikel",
    exporte_le: new Date().toISOString(),
    profil,
    equipes: equipes.rows,
    joueurs: joueurs.rows,
  };
}

/** Efface toutes les données (équipes, joueurs, profil, codes). */
export async function effacerTout() {
  await db().query(
    "begin; delete from joueurs; delete from equipes; delete from codes_connexion; update profil set prenom = '', nom = '', club = ''; commit;",
  );
}
