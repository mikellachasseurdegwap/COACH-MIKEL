// GET /api/matchs/saison?equipe=ID : tous les matchs de l'équipe avec leurs
// actions et l'effectif, pour calculer les stats de la saison.
import { route } from "@/serveur/outils";
import { lireEquipe } from "@/serveur/requetes";
import { saisonEquipe } from "@/serveur/requetes-matchs";

export const GET = route(async (requete) => {
  const equipe = await lireEquipe(new URL(requete.url).searchParams.get("equipe") ?? "");
  return Response.json({ equipe, ...(await saisonEquipe(equipe.id)) });
});
