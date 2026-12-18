// GET / PUT /api/profil : le profil du coach.
import { lireJson, route } from "@/serveur/outils";
import { enregistrerProfil, lireProfil } from "@/serveur/requetes";

export const GET = route(async () => Response.json(await lireProfil()));

export const PUT = route(async (requete) => {
  const c = await lireJson(requete);
  await enregistrerProfil({ prenom: String(c.prenom ?? ""), nom: String(c.nom ?? ""), club: String(c.club ?? "") });
  return Response.json({ ok: true });
});
