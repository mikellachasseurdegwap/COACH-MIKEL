// GET /api/equipes/:id/assiduite : présences et ressenti moyen par joueur.
import { route } from "@/serveur/outils";
import { assiduite } from "@/serveur/requetes-seances";

export const GET = route(async (_r, ctx: RouteContext<"/api/equipes/[id]/assiduite">) =>
  Response.json(await assiduite((await ctx.params).id)),
);
