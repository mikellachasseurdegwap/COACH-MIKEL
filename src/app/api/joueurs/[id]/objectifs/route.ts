// POST /api/joueurs/:id/objectifs : { domaine, intitule }
import { lireJson, route } from "@/serveur/outils";
import { ajouterObjectif } from "@/serveur/requetes-suivi";

export const POST = route(async (r, ctx: RouteContext<"/api/joueurs/[id]/objectifs">) =>
  Response.json(await ajouterObjectif((await ctx.params).id, await lireJson(r)), { status: 201 }),
);
