// PUT /api/joueurs/:id/bien-etre : { date, sommeil, fatigue, douleur, humeur, commentaire }
import { lireJson, route } from "@/serveur/outils";
import { enregistrerBienEtre } from "@/serveur/requetes-suivi";

export const PUT = route(async (r, ctx: RouteContext<"/api/joueurs/[id]/bien-etre">) => {
  await enregistrerBienEtre((await ctx.params).id, await lireJson(r));
  return Response.json({ ok: true });
});
