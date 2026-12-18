// =====================================================================
// GET  /api/connexion : le mot de passe est-il déjà choisi ?
// POST /api/connexion : { motDePasse } -> ouvre la session (cookie 1 an).
//   - Si aucun mot de passe n'existe encore (toute première ouverture),
//     celui-ci devient LE mot de passe du coach.
//   - 10 essais ratés en 15 minutes = blocage de 15 minutes.
// =====================================================================
import { config, db, lireJson, route, ErreurApi } from "@/serveur/outils";
import {
  DUREE_SESSION_MS,
  ESSAIS_MAX,
  NOM_COOKIE,
  creerJeton,
  empreinteMotDePasse,
  motDePasseCorrect,
  motDePasseAssezLong,
} from "@/serveur/session";

export const GET = route(
  async () => {
    const r = await db().query("select 1 from acces where id = 1");
    return Response.json({ motDePasseChoisi: r.rowCount === 1 });
  },
  { publique: true },
);

export const POST = route(
  async (requete) => {
    const { motDePasse } = await lireJson(requete);
    const mdp = String(motDePasse ?? "");

    const rates = await db().query(
      "select count(*)::int as n from essais_connexion where le > now() - interval '15 minutes'",
    );
    if (rates.rows[0].n >= ESSAIS_MAX) throw new ErreurApi(429, "TROP_D_ESSAIS");

    const r = await db().query("select empreinte from acces where id = 1");
    if (r.rowCount === 0) {
      // Toute première fois : on enregistre le mot de passe choisi.
      if (!motDePasseAssezLong(mdp)) throw new ErreurApi(400, "MOT_DE_PASSE_COURT");
      const ins = await db().query(
        "insert into acces (id, empreinte) values (1, $1) on conflict (id) do nothing",
        [await empreinteMotDePasse(mdp)],
      );
      // Si quelqu'un l'a choisi une fraction de seconde avant : on refuse.
      if (ins.rowCount === 0) throw new ErreurApi(409, "DEJA_CHOISI");
    } else if (!(await motDePasseCorrect(mdp, r.rows[0].empreinte))) {
      await db().query("insert into essais_connexion default values");
      throw new ErreurApi(400, "MOT_DE_PASSE_FAUX");
    }

    await db().query("delete from essais_connexion where le < now() - interval '1 day'");
    const securise = new URL(requete.url).protocol === "https:" || process.env.NODE_ENV === "production";
    const cookie = [
      `${NOM_COOKIE}=${creerJeton(config.secret())}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      `Max-Age=${Math.floor(DUREE_SESSION_MS / 1000)}`,
      securise ? "Secure" : "",
    ]
      .filter(Boolean)
      .join("; ");
    return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie } });
  },
  { publique: true },
);
