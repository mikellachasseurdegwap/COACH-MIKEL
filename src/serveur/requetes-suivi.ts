// =====================================================================
// Requêtes SQL du suivi des joueurs : objectifs, notes, bien-être, entretiens.
// =====================================================================
import { db, ErreurApi } from "./outils";
import { DOMAINES, alertesBienEtre, type Domaine } from "@/lib/regles-suivi";

const note15 = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return n;
};
const domaine = (v: unknown): Domaine => {
  const d = String(v);
  if (!(d in DOMAINES)) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return d as Domaine;
};
const dateIso = (v: unknown) => {
  const d = String(v ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return d;
};

async function verifierJoueur(id: string) {
  const r = await db().query("select 1 from joueurs where id = $1", [id]);
  if (!r.rowCount) throw new ErreurApi(404, "INTROUVABLE");
}

/** Tout le suivi d'un joueur en un appel. */
export async function lireSuivi(joueurId: string) {
  await verifierJoueur(joueurId);
  const [objectifs, evaluations, bienEtre, entretiens] = await Promise.all([
    db().query("select id, domaine, intitule, atteint from objectifs where joueur_id = $1 order by atteint, cree_le", [joueurId]),
    db().query("select domaine, mois, note from evaluations where joueur_id = $1 order by mois", [joueurId]),
    db().query(
      `select id, to_char(date, 'YYYY-MM-DD') as date, sommeil, fatigue, douleur, humeur, commentaire
       from bien_etre where joueur_id = $1 order by date desc limit 30`,
      [joueurId],
    ),
    db().query(
      "select id, to_char(date, 'YYYY-MM-DD') as date, notes from entretiens where joueur_id = $1 order by date desc",
      [joueurId],
    ),
  ]);
  return { objectifs: objectifs.rows, evaluations: evaluations.rows, bien_etre: bienEtre.rows, entretiens: entretiens.rows };
}

export async function ajouterObjectif(joueurId: string, c: Record<string, unknown>) {
  await verifierJoueur(joueurId);
  const intitule = String(c.intitule ?? "").trim().slice(0, 200);
  if (!intitule) throw new ErreurApi(400, "SAISIE_INVALIDE");
  const r = await db().query(
    "insert into objectifs (joueur_id, domaine, intitule) values ($1, $2, $3) returning id, domaine, intitule, atteint",
    [joueurId, domaine(c.domaine), intitule],
  );
  return r.rows[0];
}

export async function modifierObjectif(id: string, c: Record<string, unknown>) {
  await db().query("update objectifs set atteint = $2 where id = $1", [id, c.atteint === true]);
}

export async function supprimerObjectif(id: string) {
  await db().query("delete from objectifs where id = $1", [id]);
}

export async function noter(joueurId: string, c: Record<string, unknown>) {
  await verifierJoueur(joueurId);
  const mois = String(c.mois ?? "");
  if (!/^\d{4}-\d{2}$/.test(mois)) throw new ErreurApi(400, "SAISIE_INVALIDE");
  await db().query(
    `insert into evaluations (joueur_id, domaine, mois, note) values ($1, $2, $3, $4)
     on conflict (joueur_id, domaine, mois) do update set note = $4`,
    [joueurId, domaine(c.domaine), mois, note15(c.note)],
  );
}

export async function enregistrerBienEtre(joueurId: string, c: Record<string, unknown>) {
  await verifierJoueur(joueurId);
  await db().query(
    `insert into bien_etre (joueur_id, date, sommeil, fatigue, douleur, humeur, commentaire)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (joueur_id, date) do update set sommeil = $3, fatigue = $4, douleur = $5, humeur = $6, commentaire = $7`,
    [joueurId, dateIso(c.date), note15(c.sommeil), note15(c.fatigue), note15(c.douleur), note15(c.humeur), String(c.commentaire ?? "").slice(0, 500)],
  );
}

export async function ajouterEntretien(joueurId: string, c: Record<string, unknown>) {
  await verifierJoueur(joueurId);
  const notes = String(c.notes ?? "").trim().slice(0, 4000);
  if (!notes) throw new ErreurApi(400, "SAISIE_INVALIDE");
  const r = await db().query(
    "insert into entretiens (joueur_id, date, notes) values ($1, $2, $3) returning id, to_char(date, 'YYYY-MM-DD') as date, notes",
    [joueurId, dateIso(c.date), notes],
  );
  return r.rows[0];
}

export async function supprimerEntretien(id: string) {
  await db().query("delete from entretiens where id = $1", [id]);
}

/** Joueurs d'une équipe dont le dernier ressenti (3 derniers jours) demande de l'attention. */
export async function alertesEquipe(equipeId: string) {
  const r = await db().query(
    `select distinct on (j.id) j.id as joueur_id, j.prenom, j.nom, to_char(b.date, 'YYYY-MM-DD') as date,
            b.sommeil, b.fatigue, b.douleur, b.humeur
     from joueurs j join bien_etre b on b.joueur_id = j.id
     where j.equipe_id = $1 and b.date >= current_date - 3
     order by j.id, b.date desc`,
    [equipeId],
  );
  return r.rows
    .map((x) => ({ ...x, raisons: alertesBienEtre(x) }))
    .filter((x) => x.raisons.length > 0);
}
