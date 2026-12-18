// POST /api/connexion/code : envoie un code de connexion au mail du coach.
import { config, db, envoyerCode, lireJson, route, ErreurApi } from "@/serveur/outils";
import { DUREE_CODE_MS, empreinteCode, memeEmail, nouveauCode } from "@/serveur/session";

export const POST = route(
  async (requete) => {
    const { email } = await lireJson(requete);
    const adresse = String(email ?? "");

    // Mauvaise adresse : on répond pareil, sans rien envoyer (on ne dit pas qui est le coach).
    if (!memeEmail(adresse, config.emailCoach())) return Response.json({ ok: true });

    // Anti-abus : pas plus d'un code toutes les 30 secondes.
    const recent = await db().query(
      "select 1 from codes_connexion where cree_le > now() - interval '30 seconds' limit 1",
    );
    if (recent.rowCount) throw new ErreurApi(429, "TROP_DE_DEMANDES");

    const code = nouveauCode();
    // Un seul code valable à la fois : on efface les anciens.
    await db().query("delete from codes_connexion");
    await db().query("insert into codes_connexion (empreinte, expire_le) values ($1, $2)", [
      empreinteCode(code, config.secret()),
      new Date(Date.now() + DUREE_CODE_MS),
    ]);
    await envoyerCode(config.emailCoach(), code);
    return Response.json({ ok: true });
  },
  { publique: true },
);
