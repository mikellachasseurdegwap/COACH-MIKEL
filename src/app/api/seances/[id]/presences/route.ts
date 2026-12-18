// PUT /api/seances/:id/presences : { joueur_id, statut, ressenti }
import { lireJson, route } from "@/serveur/outils";
import { enregistrerPresence } from "@/serveur/requetes-seances";

export const PUT = route(async (r, ctx: RouteContext<"/api/seances/[id]/presences">) => {
  await enregistrerPresence((await ctx.params).id, await lireJson(r));
  return Response.json({ ok: true });
});
