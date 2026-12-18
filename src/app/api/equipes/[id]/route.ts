// GET / PUT / DELETE /api/equipes/:id
import { lireJson, route } from "@/serveur/outils";
import { lireEquipe, lireSaisieEquipe, modifierEquipe, supprimerEquipe } from "@/serveur/requetes";

type Ctx = RouteContext<"/api/equipes/[id]">;

export const GET = route(async (_r, ctx: Ctx) => Response.json(await lireEquipe((await ctx.params).id)));

export const PUT = route(async (requete, ctx: Ctx) => {
  await modifierEquipe((await ctx.params).id, lireSaisieEquipe(await lireJson(requete)));
  return Response.json({ ok: true });
});

export const DELETE = route(async (_r, ctx: Ctx) => {
  await supprimerEquipe((await ctx.params).id);
  return Response.json({ ok: true });
});
