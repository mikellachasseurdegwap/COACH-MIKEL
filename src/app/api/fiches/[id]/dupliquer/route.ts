// POST /api/fiches/:id/dupliquer : copie (pour réutiliser une fiche comme modèle).
import { route } from "@/serveur/outils";
import { dupliquerFiche } from "@/serveur/requetes-fiches";

export const POST = route(async (_r, ctx: RouteContext<"/api/fiches/[id]/dupliquer">) =>
  Response.json(await dupliquerFiche((await ctx.params).id), { status: 201 }),
);
