// GET /api/plays : la liste.  POST /api/plays : créer un play.
import { lireJson, route } from "@/serveur/outils";
import { creerPlay, lireSaisiePlay, listerPlays } from "@/serveur/requetes-plays";

export const GET = route(async () => Response.json(await listerPlays()));

export const POST = route(async (requete) => {
  const saisie = lireSaisiePlay(await lireJson(requete));
  return Response.json(await creerPlay(saisie), { status: 201 });
});
