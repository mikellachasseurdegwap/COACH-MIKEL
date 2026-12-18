// DELETE /api/matchs/:id/actions/:actionId : annule une action.
import { route } from "@/serveur/outils";
import { supprimerAction } from "@/serveur/requetes-matchs";

type Ctx = RouteContext<"/api/matchs/[id]/actions/[actionId]">;

export const DELETE = route(async (_r, ctx: Ctx) => {
  const { id, actionId } = await ctx.params;
  await supprimerAction(id, actionId);
  return Response.json({ ok: true });
});
