// GET /api/matchs?equipe=ID : le calendrier (toutes les équipes si pas d'équipe).
// POST /api/matchs : créer un match ({ equipe_id, ...infos }).
import { lireJson, route } from "@/serveur/outils";
import { lireEquipe } from "@/serveur/requetes";
import { creerMatch, lireSaisieMatch, listerMatchs } from "@/serveur/requetes-matchs";

export const GET = route(async (requete) => {
  const equipe = new URL(requete.url).searchParams.get("equipe");
  return Response.json(await listerMatchs(equipe || null));
});

export const POST = route(async (requete) => {
  const corps = await lireJson(requete);
  const equipe = await lireEquipe(String(corps.equipe_id ?? "")); // 404 si l'équipe n'existe pas
  const match = await creerMatch(equipe.id, lireSaisieMatch(corps));
  return Response.json(match, { status: 201 });
});
