// POST /api/seances/:id/dupliquer : { date } -> copie de la séance à cette date.
import { lireJson, route } from "@/serveur/outils";
import { dupliquerSeance } from "@/serveur/requetes-seances";

export const POST = route(async (r, ctx: RouteContext<"/api/seances/[id]/dupliquer">) =>
  Response.json(await dupliquerSeance((await ctx.params).id, String((await lireJson(r)).date ?? "")), { status: 201 }),
);
