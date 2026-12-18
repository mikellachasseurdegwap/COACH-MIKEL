// =====================================================================
// Requêtes SQL : bibliothèque d'exercices, séances, présences.
// =====================================================================
import { db, ErreurApi } from "./outils";
import {
  PARTIES,
  STATUTS_PRESENCE,
  validerExercice,
  validerSeance,
  type Partie,
  type SaisieExercice,
  type SaisieSeance,
  type StatutPresence,
} from "@/lib/regles";

const texte = (v: unknown, max = 2000) => String(v ?? "").trim().slice(0, max);
const entier = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));

// ------------------------------------------------------------- Exercices

export function lireSaisieExercice(c: Record<string, unknown>): SaisieExercice {
  const e: SaisieExercice = {
    titre: texte(c.titre, 80),
    theme: texte(c.theme, 40) || "Autre",
    categories: Array.isArray(c.categories) ? c.categories.map((x) => texte(x, 30)).filter(Boolean) : [],
    duree_min: Number(c.duree_min ?? 10),
    joueurs_min: entier(c.joueurs_min),
    objectif: texte(c.objectif),
    materiel: texte(c.materiel),
    organisation: texte(c.organisation),
    consignes: texte(c.consignes),
    criteres_reussite: texte(c.criteres_reussite),
    plus_facile: texte(c.plus_facile),
    plus_dur: texte(c.plus_dur),
    securite: texte(c.securite),
    adaptations: texte(c.adaptations),
    favori: c.favori === true,
  };
  if (!validerExercice(e).ok) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return e;
}

const CHAMPS_EX = [
  "titre", "theme", "categories", "duree_min", "joueurs_min", "objectif", "materiel", "organisation",
  "consignes", "criteres_reussite", "plus_facile", "plus_dur", "securite", "adaptations", "favori",
] as const;

export async function listerExercices() {
  const r = await db().query(`select id, ${CHAMPS_EX.join(", ")} from exercices order by favori desc, theme, titre`);
  return r.rows;
}

export async function lireExercice(id: string) {
  const r = await db().query(`select id, ${CHAMPS_EX.join(", ")} from exercices where id = $1`, [id]);
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  return r.rows[0];
}

export async function creerExercice(e: SaisieExercice) {
  const valeurs = CHAMPS_EX.map((c) => e[c]);
  const r = await db().query(
    `insert into exercices (${CHAMPS_EX.join(", ")}) values (${CHAMPS_EX.map((_, i) => `$${i + 1}`).join(", ")})
     returning id, ${CHAMPS_EX.join(", ")}`,
    valeurs,
  );
  return r.rows[0];
}

export async function modifierExercice(id: string, e: SaisieExercice) {
  const r = await db().query(
    `update exercices set ${CHAMPS_EX.map((c, i) => `${c} = $${i + 2}`).join(", ")} where id = $1`,
    [id, ...CHAMPS_EX.map((c) => e[c])],
  );
  if (r.rowCount === 0) throw new ErreurApi(404, "INTROUVABLE");
}

export async function supprimerExercice(id: string) {
  await db().query("delete from exercices where id = $1", [id]);
}

// --------------------------------------------------------------- Séances

export function lireSaisieSeance(c: Record<string, unknown>): SaisieSeance {
  const s: SaisieSeance = {
    equipe_id: texte(c.equipe_id, 40),
    date: texte(c.date, 10),
    heure: texte(c.heure, 8) || null,
    lieu: texte(c.lieu, 120),
    theme: texte(c.theme, 120),
    objectif: texte(c.objectif),
    materiel: texte(c.materiel),
    securite: texte(c.securite),
    bilan: texte(c.bilan, 4000),
  };
  if (!validerSeance(s).ok) throw new ErreurApi(400, "SAISIE_INVALIDE");
  return s;
}

const CHAMPS_SEANCE = `s.id, s.equipe_id, to_char(s.date, 'YYYY-MM-DD') as date, to_char(s.heure, 'HH24:MI') as heure,
  s.lieu, s.theme, s.objectif, s.materiel, s.securite, s.bilan`;

export async function listerSeances(equipeId?: string) {
  const r = await db().query(
    `select ${CHAMPS_SEANCE}, e.nom as equipe_nom,
       coalesce((select sum(duree_min)::int from seance_exercices x where x.seance_id = s.id), 0) as duree_totale,
       (select count(*)::int from presences p where p.seance_id = s.id and p.statut = 'present') as nb_presents
     from seances s join equipes e on e.id = s.equipe_id
     where ($1::uuid is null or s.equipe_id = $1)
     order by s.date desc, s.heure desc nulls last`,
    [equipeId || null],
  );
  return r.rows;
}

/** Une séance complète : infos, équipe, exercices, présences (tous les joueurs de l'équipe). */
export async function lireSeance(id: string) {
  const s = await db().query(
    `select ${CHAMPS_SEANCE}, e.nom as equipe_nom, e.categorie as equipe_categorie
     from seances s join equipes e on e.id = s.equipe_id where s.id = $1`,
    [id],
  );
  if (!s.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  const [blocs, presences] = await Promise.all([
    db().query(
      `select b.id, b.exercice_id, b.titre, b.partie, b.ordre, b.duree_min, b.notes,
              x.objectif, x.organisation, x.consignes, x.criteres_reussite, x.plus_facile, x.plus_dur,
              x.securite, x.adaptations, x.materiel
       from seance_exercices b left join exercices x on x.id = b.exercice_id
       where b.seance_id = $1
       order by case b.partie when 'echauffement' then 0 when 'corps' then 1 else 2 end, b.ordre`,
      [id],
    ),
    db().query(
      `select j.id as joueur_id, j.prenom, j.nom, j.numero,
              coalesce(p.statut, 'present') as statut, p.ressenti, (p.joueur_id is not null) as saisi
       from joueurs j left join presences p on p.joueur_id = j.id and p.seance_id = $1
       where j.equipe_id = $2
       order by j.numero nulls last, j.prenom`,
      [id, s.rows[0].equipe_id],
    ),
  ]);
  return { ...s.rows[0], blocs: blocs.rows, presences: presences.rows };
}

export async function creerSeance(s: SaisieSeance) {
  const r = await db().query(
    `insert into seances (equipe_id, date, heure, lieu, theme, objectif, materiel, securite, bilan)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
    [s.equipe_id, s.date, s.heure, s.lieu, s.theme, s.objectif, s.materiel, s.securite, s.bilan],
  );
  return r.rows[0] as { id: string };
}

export async function modifierSeance(id: string, s: SaisieSeance) {
  const r = await db().query(
    `update seances set equipe_id = $2, date = $3, heure = $4, lieu = $5, theme = $6, objectif = $7,
       materiel = $8, securite = $9, bilan = $10 where id = $1`,
    [id, s.equipe_id, s.date, s.heure, s.lieu, s.theme, s.objectif, s.materiel, s.securite, s.bilan],
  );
  if (r.rowCount === 0) throw new ErreurApi(404, "INTROUVABLE");
}

export async function supprimerSeance(id: string) {
  await db().query("delete from seances where id = $1", [id]);
}

/** Copie une séance (même contenu) à une nouvelle date. */
export async function dupliquerSeance(id: string, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ErreurApi(400, "SAISIE_INVALIDE");
  const r = await db().query(
    `insert into seances (equipe_id, date, heure, lieu, theme, objectif, materiel, securite)
     select equipe_id, $2, heure, lieu, theme, objectif, materiel, securite from seances where id = $1
     returning id`,
    [id, date],
  );
  if (!r.rows[0]) throw new ErreurApi(404, "INTROUVABLE");
  await db().query(
    `insert into seance_exercices (seance_id, exercice_id, titre, partie, ordre, duree_min, notes)
     select $2, exercice_id, titre, partie, ordre, duree_min, notes from seance_exercices where seance_id = $1`,
    [id, r.rows[0].id],
  );
  return r.rows[0] as { id: string };
}

// ------------------------------------------------- Exercices d'une séance

type Bloc = { exercice_id: string | null; titre: string; partie: Partie; duree_min: number; notes: string };

/** Remplace toute la liste des exercices d'une séance (ordre compris). */
export async function enregistrerBlocs(seanceId: string, brut: unknown) {
  if (!Array.isArray(brut) || brut.length > 40) throw new ErreurApi(400, "SAISIE_INVALIDE");
  const blocs: Bloc[] = brut.map((b: Record<string, unknown>) => {
    const partie = String(b.partie) as Partie;
    const duree = Number(b.duree_min);
    const titre = texte(b.titre, 80);
    if (!(partie in PARTIES) || !Number.isInteger(duree) || duree < 1 || duree > 120 || !titre) {
      throw new ErreurApi(400, "SAISIE_INVALIDE");
    }
    return { exercice_id: b.exercice_id ? String(b.exercice_id) : null, titre, partie, duree_min: duree, notes: texte(b.notes) };
  });

  const client = await db().connect();
  try {
    await client.query("begin");
    const existe = await client.query("select 1 from seances where id = $1", [seanceId]);
    if (!existe.rowCount) throw new ErreurApi(404, "INTROUVABLE");
    await client.query("delete from seance_exercices where seance_id = $1", [seanceId]);
    for (const [i, b] of blocs.entries()) {
      await client.query(
        `insert into seance_exercices (seance_id, exercice_id, titre, partie, ordre, duree_min, notes)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [seanceId, b.exercice_id, b.titre, b.partie, i, b.duree_min, b.notes],
      );
    }
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}

// -------------------------------------------------------------- Présences

export async function enregistrerPresence(seanceId: string, c: Record<string, unknown>) {
  const statut = String(c.statut ?? "present") as StatutPresence;
  const ressenti = entier(c.ressenti);
  if (!(statut in STATUTS_PRESENCE) || (ressenti !== null && (ressenti < 1 || ressenti > 5))) {
    throw new ErreurApi(400, "SAISIE_INVALIDE");
  }
  // On vérifie que le joueur est bien dans l'équipe de la séance.
  const r = await db().query(
    `insert into presences (seance_id, joueur_id, statut, ressenti)
     select s.id, j.id, $3, $4 from seances s join joueurs j on j.equipe_id = s.equipe_id
     where s.id = $1 and j.id = $2
     on conflict (seance_id, joueur_id) do update set statut = $3, ressenti = $4`,
    [seanceId, texte(c.joueur_id, 40), statut, ressenti],
  );
  if (r.rowCount === 0) throw new ErreurApi(404, "INTROUVABLE");
}

/** Assiduité de chaque joueur d'une équipe (séances où la présence a été notée). */
export async function assiduite(equipeId: string) {
  const r = await db().query(
    `select j.id as joueur_id, j.prenom, j.nom,
            count(p.*)::int as seances_notees,
            count(p.*) filter (where p.statut = 'present')::int as presences,
            round(avg(p.ressenti)::numeric, 1)::float as ressenti_moyen
     from joueurs j left join presences p on p.joueur_id = j.id
     where j.equipe_id = $1
     group by j.id order by j.prenom`,
    [equipeId],
  );
  return r.rows;
}
