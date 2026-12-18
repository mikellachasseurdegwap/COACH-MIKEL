// =====================================================================
// Requêtes SQL des plays animés.
// Les routes /api/plays/... appellent ces fonctions.
// =====================================================================
import { db, ErreurApi } from "./outils";
import { lireContenu, validerPlay, type SaisiePlay, type Terrain } from "@/lib/regles-plays";

const CHAMPS = "id, titre, terrain, equipe_id, theme, notes, contenu, favori, cree_le, modifie_le";

/** Transforme le corps reçu en saisie de play, et la vérifie (le dessin est nettoyé). */
export function lireSaisiePlay(corps: Record<string, unknown>): SaisiePlay & { favori: boolean } {
  const terrain: Terrain = corps.terrain === "complet" ? "complet" : "demi";
  const contenu = lireContenu(corps.contenu, terrain);
  if (!contenu) throw new ErreurApi(400, "SAISIE_INVALIDE");
  const equipe = typeof corps.equipe_id === "string" && corps.equipe_id ? corps.equipe_id : null;
  const p = {
    titre: String(corps.titre ?? "").trim(),
    terrain,
    equipe_id: equipe,
    theme: String(corps.theme ?? "").trim(),
    notes: String(corps.notes ?? ""),
    contenu,
    favori: corps.favori === true,
  };
  if (!validerPlay(p).ok) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return p;
}

/** La liste, sans le dessin complet (plus léger), avec le nombre d'étapes. */
export async function listerPlays() {
  const r = await db().query(
    `select id, titre, terrain, equipe_id, theme, favori, cree_le, modifie_le,
            coalesce(jsonb_array_length(contenu -> 'etapes'), 0) as nb_etapes
     from plays order by favori desc, modifie_le desc`,
  );
  return r.rows;
}

export async function lirePlay(id: string) {
  const r = await db().query(`select ${CHAMPS} from plays where id = $1`, [id]);
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

export async function creerPlay(p: SaisiePlay & { favori: boolean }) {
  const r = await db().query(
    `insert into plays (titre, terrain, equipe_id, theme, notes, contenu, favori)
     values ($1, $2, $3, $4, $5, $6, $7) returning ${CHAMPS}`,
    [p.titre, p.terrain, p.equipe_id, p.theme, p.notes, JSON.stringify(p.contenu), p.favori],
  );
  return r.rows[0];
}

export async function modifierPlay(id: string, p: SaisiePlay & { favori: boolean }) {
  const r = await db().query(
    `update plays set titre = $2, terrain = $3, equipe_id = $4, theme = $5, notes = $6, contenu = $7,
            favori = $8, modifie_le = now()
     where id = $1 returning modifie_le`,
    [id, p.titre, p.terrain, p.equipe_id, p.theme, p.notes, JSON.stringify(p.contenu), p.favori],
  );
  if (r.rowCount === 0) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

export async function supprimerPlay(id: string) {
  await db().query("delete from plays where id = $1", [id]);
}

/** Copie un play (pratique pour faire une variante). */
export async function dupliquerPlay(id: string) {
  const r = await db().query(
    `insert into plays (titre, terrain, equipe_id, theme, notes, contenu)
     select left('Copie de ' || titre, 80), terrain, equipe_id, theme, notes, contenu from plays where id = $1
     returning ${CHAMPS}`,
    [id],
  );
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

/** Pour l'export RGPD (« tout exporter »). */
export async function exporterPlays() {
  const r = await db().query("select * from plays order by cree_le");
  return r.rows;
}

/** Pour « tout effacer » (RGPD). */
export async function effacerPlays() {
  await db().query("delete from plays");
}
