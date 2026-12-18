// POST /api/matchs/:id/actions : ajoute une action (ou une liste d'actions)
// notée pendant le match. Renvoyer la même action ne la double pas.
import { route } from "@/serveur/outils";
import { ajouterActions } from "@/serveur/requetes-matchs";

type Ctx = RouteContext<"/api/matchs/[id]/actions">;

export const POST = route(async (requete, ctx: Ctx) => {
  const corps = await requete.json().catch(() => null);
  await ajouterActions((await ctx.params).id, Array.isArray(corps) ? corps : [corps]);
  return Response.json({ ok: true }, { status: 201 });
});
