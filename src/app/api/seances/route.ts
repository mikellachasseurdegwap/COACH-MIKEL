// GET /api/seances[?equipe=ID] : la liste.  POST : nouvelle séance.
import { lireJson, route } from "@/serveur/outils";
import { creerSeance, lireSaisieSeance, listerSeances } from "@/serveur/requetes-seances";

export const GET = route(async (r) => {
  const equipe = new URL(r.url).searchParams.get("equipe") ?? undefined;
  return Response.json(await listerSeances(equipe));
});
export const POST = route(async (r) => Response.json(await creerSeance(lireSaisieSeance(await lireJson(r))), { status: 201 }));
