// PUT /api/objectifs/:id { atteint } · DELETE /api/objectifs/:id
import { lireJson, route } from "@/serveur/outils";
import { modifierObjectif, supprimerObjectif } from "@/serveur/requetes-suivi";

type Ctx = RouteContext<"/api/objectifs/[id]">;
export const PUT = route(async (r, ctx: Ctx) => {
  await modifierObjectif((await ctx.params).id, await lireJson(r));
  return Response.json({ ok: true });
});
export const DELETE = route(async (_r, ctx: Ctx) => {
  await supprimerObjectif((await ctx.params).id);
  return Response.json({ ok: true });
});
