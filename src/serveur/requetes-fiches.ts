// =====================================================================
// Requêtes SQL : fiches libres.
// =====================================================================
import { db, ErreurApi } from "./outils";
import { lireFiche, type SaisieFiche } from "@/lib/regles-fiches";

export function lireSaisieFiche(corps: Record<string, unknown>): SaisieFiche {
  const f = lireFiche(corps);
  if (!f) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return f;
}

const CHAMPS = "id, titre, format, orientation, equipe_id, seance_id, cases, cree_le, modifie_le";

/** La liste, sans les cases (plus léger), mais avec le nombre de cases. */
export async function listerFiches(seanceId?: string | null) {
  const r = await db().query(
    `select id, titre, format, orientation, equipe_id, seance_id, jsonb_array_length(cases) as nb_cases, modifie_le
       from fiches ${seanceId ? "where seance_id = $1" : ""} order by modifie_le desc`,
    seanceId ? [seanceId] : [],
  );
  return r.rows;
}

export async function lireFicheBase(id: string) {
  const r = await db().query(`select ${CHAMPS} from fiches where id = $1`, [id]);
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

export async function creerFiche(f: SaisieFiche) {
  const r = await db().query(
    `insert into fiches (titre, format, orientation, equipe_id, seance_id, cases)
     values ($1, $2, $3, $4, $5, $6) returning ${CHAMPS}`,
    [f.titre, f.format, f.orientation, f.equipe_id, f.seance_id, JSON.stringify(f.cases)],
  );
  return r.rows[0];
}

export async function modifierFiche(id: string, f: SaisieFiche) {
  const r = await db().query(
    `update fiches set titre = $2, format = $3, orientation = $4, equipe_id = $5, seance_id = $6, cases = $7,
            modifie_le = now()
      where id = $1 returning modifie_le`,
    [id, f.titre, f.format, f.orientation, f.equipe_id, f.seance_id, JSON.stringify(f.cases)],
  );
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

export async function supprimerFiche(id: string) {
  await db().query("delete from fiches where id = $1", [id]);
}

export async function dupliquerFiche(id: string) {
  const r = await db().query(
    `insert into fiches (titre, format, orientation, equipe_id, seance_id, cases)
     select left(titre || ' (copie)', 120), format, orientation, equipe_id, null, cases from fiches where id = $1
     returning ${CHAMPS}`,
    [id],
  );
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

/** Pour l'export RGPD et « tout effacer ». */
export async function exporterFiches() {
  return (await db().query(`select ${CHAMPS} from fiches order by cree_le`)).rows;
}
export async function effacerFiches() {
  await db().query("delete from fiches");
}
