// GET /api/matchs/:id : le match, sa feuille, ses actions et l'effectif.
// PUT : modifier les infos du match.  DELETE : supprimer le match.
import { lireJson, route } from "@/serveur/outils";
import { detailMatch, lireSaisieMatch, modifierMatch, supprimerMatch } from "@/serveur/requetes-matchs";

type Ctx = RouteContext<"/api/matchs/[id]">;

export const GET = route(async (_r, ctx: Ctx) => Response.json(await detailMatch((await ctx.params).id)));

export const PUT = route(async (requete, ctx: Ctx) => {
  await modifierMatch((await ctx.params).id, lireSaisieMatch(await lireJson(requete)));
  return Response.json({ ok: true });
});

export const DELETE = route(async (_r, ctx: Ctx) => {
  await supprimerMatch((await ctx.params).id);
  return Response.json({ ok: true });
});
