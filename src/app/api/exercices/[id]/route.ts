// GET / PUT / DELETE /api/exercices/:id
import { lireJson, route } from "@/serveur/outils";
import { lireExercice, lireSaisieExercice, modifierExercice, supprimerExercice } from "@/serveur/requetes-seances";

type Ctx = RouteContext<"/api/exercices/[id]">;

export const GET = route(async (_r, ctx: Ctx) => Response.json(await lireExercice((await ctx.params).id)));
export const PUT = route(async (r, ctx: Ctx) => {
  await modifierExercice((await ctx.params).id, lireSaisieExercice(await lireJson(r)));
  return Response.json({ ok: true });
});
export const DELETE = route(async (_r, ctx: Ctx) => {
  await supprimerExercice((await ctx.params).id);
  return Response.json({ ok: true });
});
