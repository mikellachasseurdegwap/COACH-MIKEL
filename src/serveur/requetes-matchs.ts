// =====================================================================
// Requêtes SQL du module Matchs (calendrier, feuille de match, actions).
// Les routes /api/matchs/... appellent ces fonctions.
// =====================================================================
import { db, ErreurApi } from "./outils";
import {
  lireSaisieMatchBrute,
  validerAction,
  validerMatch,
  type Action,
  type LigneFeuille,
  type SaisieMatch,
} from "@/lib/regles-matchs";

const CHAMPS_MATCH = `m.id, m.equipe_id, m.jour, to_char(m.heure, 'HH24:MI') as heure, m.adversaire, m.lieu,
  m.competition, m.nb_periodes, m.duree_periode, m.statut, m.score_nous, m.score_eux, m.notes, m.cree_le`;

const CHAMPS_ACTION = "id, match_id, joueur_id, periode, seconde, type, x, y, cree_le";

/** Points de chaque type d'action, en SQL (même règle que pointsAction dans stats-matchs.ts). */
const POINTS_SQL = `case a.type when 'tir2_reussi' then 2 when 'tir3_reussi' then 3 when 'lf_reussi' then 1
  when 'adv_1' then 1 when 'adv_2' then 2 when 'adv_3' then 3 else 0 end`;

/** Transforme le corps reçu en saisie de match, et la vérifie. */
export function lireSaisieMatch(corps: Record<string, unknown>): SaisieMatch {
  const m = lireSaisieMatchBrute(corps);
  if (!validerMatch(m).ok) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return m;
}

// --------------------------------------------------------------- Matchs

/** Les matchs d'une équipe (ou de toutes), avec le score calculé à partir des actions. */
export async function listerMatchs(equipeId: string | null) {
  const r = await db().query(
    `select ${CHAMPS_MATCH},
       coalesce(sum(${POINTS_SQL}) filter (where a.type not like 'adv_%'), 0)::int as pts_nous_direct,
       coalesce(sum(${POINTS_SQL}) filter (where a.type like 'adv_%'), 0)::int as pts_eux_direct,
       count(a.id)::int as nb_actions
     from matchs m left join match_actions a on a.match_id = m.id
     where ($1::uuid is null or m.equipe_id = $1)
     group by m.id
     order by m.jour, m.heure nulls last`,
    [equipeId],
  );
  return r.rows;
}

export async function lireMatch(id: string) {
  const r = await db().query(`select ${CHAMPS_MATCH} from matchs m where m.id = $1`, [id]);
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

export async function creerMatch(equipeId: string, m: SaisieMatch) {
  const r = await db().query(
    `insert into matchs (equipe_id, jour, heure, adversaire, lieu, competition, nb_periodes, duree_periode,
                         statut, score_nous, score_eux, notes)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`,
    [equipeId, m.jour, m.heure, m.adversaire, m.lieu, m.competition, m.nb_periodes, m.duree_periode,
     m.statut, m.score_nous, m.score_eux, m.notes],
  );
  return lireMatch(r.rows[0].id);
}

export async function modifierMatch(id: string, m: SaisieMatch) {
  const r = await db().query(
    `update matchs set jour = $2, heure = $3, adversaire = $4, lieu = $5, competition = $6, nb_periodes = $7,
            duree_periode = $8, statut = $9, score_nous = $10, score_eux = $11, notes = $12
     where id = $1`,
    [id, m.jour, m.heure, m.adversaire, m.lieu, m.competition, m.nb_periodes, m.duree_periode,
     m.statut, m.score_nous, m.score_eux, m.notes],
  );
  if (r.rowCount === 0) throw new ErreurApi(404, "INTROUVABLE");
}

export async function supprimerMatch(id: string) {
  await db().query("delete from matchs where id = $1", [id]);
}

/** Tout ce qu'il faut pour la page d'un match : le match, la feuille, les actions, l'effectif. */
export async function detailMatch(id: string) {
  const match = await lireMatch(id);
  const [feuille, actions, joueurs] = await Promise.all([
    db().query("select joueur_id, cinq_depart from match_joueurs where match_id = $1", [id]),
    db().query(`select ${CHAMPS_ACTION} from match_actions where match_id = $1 order by periode, seconde, cree_le`, [id]),
    db().query(
      "select id, prenom, nom, numero, poste from joueurs where equipe_id = $1 order by numero nulls last, prenom",
      [match.equipe_id],
    ),
  ]);
  return { match, feuille: feuille.rows, actions: actions.rows, joueurs: joueurs.rows };
}

// --------------------------------------------------------- Feuille de match

/** Remplace la feuille de match (seuls les joueurs de l'équipe sont acceptés). */
export async function enregistrerFeuille(matchId: string, lignes: LigneFeuille[]) {
  const match = await lireMatch(matchId);
  const client = await db().connect();
  try {
    await client.query("begin");
    await client.query("delete from match_joueurs where match_id = $1", [matchId]);
    if (lignes.length > 0) {
      const r = await client.query(
        `insert into match_joueurs (match_id, joueur_id, cinq_depart)
         select $1, l.joueur_id, l.cinq_depart
         from jsonb_to_recordset($2::jsonb) as l(joueur_id uuid, cinq_depart boolean)
         join joueurs j on j.id = l.joueur_id and j.equipe_id = $3`,
        [matchId, JSON.stringify(lignes), match.equipe_id],
      );
      if (r.rowCount !== lignes.length) throw new ErreurApi(400, "JOUEUR_HORS_EQUIPE");
    }
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}

/** Lit la feuille envoyée par la page. */
export function lireFeuille(corps: unknown): LigneFeuille[] {
  if (!Array.isArray(corps) || corps.length > 30) throw new ErreurApi(400, "SAISIE_INVALIDE");
  const vus = new Set<string>();
  return corps.map((l) => {
    const id = String(l?.joueur_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id) || vus.has(id)) throw new ErreurApi(400, "SAISIE_INVALIDE");
    vus.add(id);
    return { joueur_id: id, cinq_depart: l?.cinq_depart === true };
  });
}

// ---------------------------------------------------------------- Actions

/**
 * Ajoute une ou plusieurs actions. Une action déjà reçue (même id) est ignorée :
 * le téléphone peut renvoyer sans risque après une coupure de réseau.
 */
export async function ajouterActions(matchId: string, brutes: unknown[]) {
  if (brutes.length === 0 || brutes.length > 500) throw new ErreurApi(400, "ACTION_INVALIDE");
  const actions: Action[] = [];
  for (const b of brutes) {
    const a = b && typeof b === "object" ? validerAction(b as Record<string, unknown>, matchId) : null;
    if (!a) throw new ErreurApi(400, "ACTION_INVALIDE");
    actions.push(a);
  }
  const match = await lireMatch(matchId);
  // Les joueurs doivent être dans l'équipe du match.
  const ids = [...new Set(actions.map((a) => a.joueur_id).filter((j): j is string => j !== null))];
  if (ids.length > 0) {
    const r = await db().query("select count(*)::int as n from joueurs where id = any($1::uuid[]) and equipe_id = $2", [
      ids,
      match.equipe_id,
    ]);
    if (r.rows[0].n !== ids.length) throw new ErreurApi(400, "JOUEUR_HORS_EQUIPE");
  }
  await db().query(
    `insert into match_actions (id, match_id, joueur_id, periode, seconde, type, x, y)
     select a.id, $1, a.joueur_id, a.periode, a.seconde, a.type, a.x, a.y
     from jsonb_to_recordset($2::jsonb)
       as a(id uuid, joueur_id uuid, periode int, seconde int, type text, x real, y real)
     on conflict (id) do nothing`,
    [matchId, JSON.stringify(actions)],
  );
  // Le match passe "en cours" dès la première action.
  await db().query("update matchs set statut = 'en_cours' where id = $1 and statut = 'a_venir'", [matchId]);
}

export async function supprimerAction(matchId: string, actionId: string) {
  await db().query("delete from match_actions where id = $1 and match_id = $2", [actionId, matchId]);
}

// ---------------------------------------------------------------- Saison

/** Tous les matchs d'une équipe avec leurs actions (pour les stats de la saison). */
export async function saisonEquipe(equipeId: string) {
  const [matchs, actions, joueurs] = await Promise.all([
    db().query(`select ${CHAMPS_MATCH} from matchs m where m.equipe_id = $1 order by m.jour, m.heure nulls last`, [
      equipeId,
    ]),
    db().query(
      `select ${CHAMPS_ACTION.split(", ").map((c) => "a." + c).join(", ")}
       from match_actions a join matchs m on m.id = a.match_id
       where m.equipe_id = $1 order by a.periode, a.seconde, a.cree_le`,
      [equipeId],
    ),
    db().query("select id, prenom, nom, numero, poste from joueurs where equipe_id = $1 order by numero nulls last, prenom", [
      equipeId,
    ]),
  ]);
  const parMatch = new Map<string, Action[]>();
  for (const a of actions.rows as Action[]) {
    const liste = parMatch.get(a.match_id) ?? [];
    liste.push(a);
    parMatch.set(a.match_id, liste);
  }
  return {
    matchs: matchs.rows.map((m) => ({ ...m, actions: parMatch.get(m.id) ?? [] })),
    joueurs: joueurs.rows,
  };
}

// ------------------------------------------------------------------ RGPD

/** Pour l'export « mes données ». */
export async function exporterMatchs() {
  const [matchs, feuilles, actions] = await Promise.all([
    db().query("select * from matchs order by jour"),
    db().query("select * from match_joueurs"),
    db().query("select * from match_actions order by match_id, periode, seconde"),
  ]);
  return { matchs: matchs.rows, feuilles_de_match: feuilles.rows, actions_de_match: actions.rows };
}
