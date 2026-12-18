// GET /api/equipes : la liste.  POST /api/equipes : créer une équipe.
import { lireJson, route } from "@/serveur/outils";
import { creerEquipe, lireSaisieEquipe, listerEquipes } from "@/serveur/requetes";

export const GET = route(async () => Response.json(await listerEquipes()));

export const POST = route(async (requete) => {
  const saisie = lireSaisieEquipe(await lireJson(requete));
  return Response.json(await creerEquipe(saisie), { status: 201 });
});
