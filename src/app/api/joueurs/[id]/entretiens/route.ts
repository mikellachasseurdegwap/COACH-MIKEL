// POST /api/joueurs/:id/entretiens : { date, notes }
import { lireJson, route } from "@/serveur/outils";
import { ajouterEntretien } from "@/serveur/requetes-suivi";

export const POST = route(async (r, ctx: RouteContext<"/api/joueurs/[id]/entretiens">) =>
  Response.json(await ajouterEntretien((await ctx.params).id, await lireJson(r)), { status: 201 }),
);
