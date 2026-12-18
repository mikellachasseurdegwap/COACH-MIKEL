// PUT /api/joueurs/:id/evaluations : { domaine, mois, note }
import { lireJson, route } from "@/serveur/outils";
import { noter } from "@/serveur/requetes-suivi";

export const PUT = route(async (r, ctx: RouteContext<"/api/joueurs/[id]/evaluations">) => {
  await noter((await ctx.params).id, await lireJson(r));
  return Response.json({ ok: true });
});
