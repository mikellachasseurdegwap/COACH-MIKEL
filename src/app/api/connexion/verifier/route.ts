// POST /api/connexion/verifier : vérifie le code et ouvre la session (cookie).
import { config, db, lireJson, route, ErreurApi } from "@/serveur/outils";
import { DUREE_SESSION_MS, ESSAIS_MAX, NOM_COOKIE, creerJeton, empreinteCode } from "@/serveur/session";

export const POST = route(
  async (requete) => {
    const { code } = await lireJson(requete);
    const r = await db().query(
      "select id, empreinte, essais from codes_connexion where expire_le > now() order by id desc limit 1",
    );
    const ligne = r.rows[0];
    if (!ligne || ligne.essais >= ESSAIS_MAX) throw new ErreurApi(400, "CODE_EXPIRE");

    if (ligne.empreinte !== empreinteCode(String(code ?? ""), config.secret())) {
      await db().query("update codes_connexion set essais = essais + 1 where id = $1", [ligne.id]);
      throw new ErreurApi(400, "CODE_FAUX");
    }

    // Code bon : on l'efface pour qu'il ne serve qu'une fois.
    await db().query("delete from codes_connexion");
    const securise = new URL(requete.url).protocol === "https:";
    const cookie = [
      `${NOM_COOKIE}=${creerJeton(config.secret())}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      `Max-Age=${Math.floor(DUREE_SESSION_MS / 1000)}`,
      securise || process.env.NODE_ENV === "production" ? "Secure" : "",
    ]
      .filter(Boolean)
      .join("; ");
    return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie } });
  },
  { publique: true },
);
