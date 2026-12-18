// GET / PUT / DELETE /api/plays/:id
import { lireJson, route } from "@/serveur/outils";
import { lirePlay, lireSaisiePlay, modifierPlay, supprimerPlay } from "@/serveur/requetes-plays";

type Ctx = RouteContext<"/api/plays/[id]">;

export const GET = route(async (_r, ctx: Ctx) => Response.json(await lirePlay((await ctx.params).id)));

export const PUT = route(async (requete, ctx: Ctx) => {
  const r = await modifierPlay((await ctx.params).id, lireSaisiePlay(await lireJson(requete)));
  return Response.json({ ok: true, modifie_le: r.modifie_le });
});

export const DELETE = route(async (_r, ctx: Ctx) => {
  await supprimerPlay((await ctx.params).id);
  return Response.json({ ok: true });
});
