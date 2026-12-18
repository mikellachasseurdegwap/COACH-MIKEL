// GET /api/joueurs/:id/suivi : objectifs, notes mensuelles, bien-être, entretiens.
import { route } from "@/serveur/outils";
import { lireSuivi } from "@/serveur/requetes-suivi";

export const GET = route(async (_r, ctx: RouteContext<"/api/joueurs/[id]/suivi">) => Response.json(await lireSuivi((await ctx.params).id)));
