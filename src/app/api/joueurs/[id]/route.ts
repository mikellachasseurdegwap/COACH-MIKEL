// GET / PUT / DELETE /api/joueurs/:id
import { lireJson, route } from "@/serveur/outils";
import { lireJoueur, lireSaisieJoueur, modifierJoueur, supprimerJoueur } from "@/serveur/requetes";

type Ctx = RouteContext<"/api/joueurs/[id]">;

export const GET = route(async (_r, ctx: Ctx) => Response.json(await lireJoueur((await ctx.params).id)));

export const PUT = route(async (requete, ctx: Ctx) => {
  await modifierJoueur((await ctx.params).id, lireSaisieJoueur(await lireJson(requete)));
  return Response.json({ ok: true });
});

export const DELETE = route(async (_r, ctx: Ctx) => {
  await supprimerJoueur((await ctx.params).id);
  return Response.json({ ok: true });
});
