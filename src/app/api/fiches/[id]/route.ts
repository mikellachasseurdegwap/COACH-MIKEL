// GET / PUT / DELETE /api/fiches/:id
import { lireJson, route } from "@/serveur/outils";
import { lireFicheBase, lireSaisieFiche, modifierFiche, supprimerFiche } from "@/serveur/requetes-fiches";

type Ctx = RouteContext<"/api/fiches/[id]">;

export const GET = route(async (_r, ctx: Ctx) => Response.json(await lireFicheBase((await ctx.params).id)));

export const PUT = route(async (requete, ctx: Ctx) => {
  const r = await modifierFiche((await ctx.params).id, lireSaisieFiche(await lireJson(requete)));
  return Response.json({ ok: true, modifie_le: r.modifie_le });
});

export const DELETE = route(async (_r, ctx: Ctx) => {
  await supprimerFiche((await ctx.params).id);
  return Response.json({ ok: true });
});
