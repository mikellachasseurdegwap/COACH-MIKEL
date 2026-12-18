// GET / PUT / DELETE /api/seances/:id
import { lireJson, route } from "@/serveur/outils";
import { lireSaisieSeance, lireSeance, modifierSeance, supprimerSeance } from "@/serveur/requetes-seances";

type Ctx = RouteContext<"/api/seances/[id]">;

export const GET = route(async (_r, ctx: Ctx) => Response.json(await lireSeance((await ctx.params).id)));
export const PUT = route(async (r, ctx: Ctx) => {
  await modifierSeance((await ctx.params).id, lireSaisieSeance(await lireJson(r)));
  return Response.json({ ok: true });
});
export const DELETE = route(async (_r, ctx: Ctx) => {
  await supprimerSeance((await ctx.params).id);
  return Response.json({ ok: true });
});
