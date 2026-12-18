// GET /api/equipes/:id/joueurs : l'effectif.  POST : ajouter un joueur.
import { lireJson, route } from "@/serveur/outils";
import { creerJoueur, lireEquipe, lireSaisieJoueur, listerJoueurs } from "@/serveur/requetes";

type Ctx = RouteContext<"/api/equipes/[id]/joueurs">;

export const GET = route(async (_r, ctx: Ctx) => Response.json(await listerJoueurs((await ctx.params).id)));

export const POST = route(async (requete, ctx: Ctx) => {
  const { id } = await ctx.params;
  await lireEquipe(id); // 404 si l'équipe n'existe pas
  const joueur = await creerJoueur(id, lireSaisieJoueur(await lireJson(requete)));
  return Response.json(joueur, { status: 201 });
});
