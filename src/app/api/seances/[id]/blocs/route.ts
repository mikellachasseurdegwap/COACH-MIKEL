// PUT /api/seances/:id/blocs : remplace la liste des exercices de la séance.
import { lireJson, route } from "@/serveur/outils";
import { enregistrerBlocs } from "@/serveur/requetes-seances";

export const PUT = route(async (r, ctx: RouteContext<"/api/seances/[id]/blocs">) => {
  await enregistrerBlocs((await ctx.params).id, (await lireJson(r)).blocs);
  return Response.json({ ok: true });
});
