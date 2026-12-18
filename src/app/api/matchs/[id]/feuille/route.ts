// PUT /api/matchs/:id/feuille : enregistre la feuille de match
// (liste de { joueur_id, cinq_depart }).
import { route } from "@/serveur/outils";
import { enregistrerFeuille, lireFeuille } from "@/serveur/requetes-matchs";

type Ctx = RouteContext<"/api/matchs/[id]/feuille">;

export const PUT = route(async (requete, ctx: Ctx) => {
  const corps = await requete.json().catch(() => null);
  await enregistrerFeuille((await ctx.params).id, lireFeuille(corps));
  return Response.json({ ok: true });
});
