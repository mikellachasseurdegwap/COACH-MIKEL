// DELETE /api/entretiens/:id
import { route } from "@/serveur/outils";
import { supprimerEntretien } from "@/serveur/requetes-suivi";

export const DELETE = route(async (_r, ctx: RouteContext<"/api/entretiens/[id]">) => {
  await supprimerEntretien((await ctx.params).id);
  return Response.json({ ok: true });
});
